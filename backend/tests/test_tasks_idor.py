from fastapi.testclient import TestClient
from tests.conftest import auth_headers, register_and_login


def test_task_lifecycle_comments_activity_and_idor_protection(client: TestClient) -> None:
    admin_token, _ = register_and_login(
        client, name="Admin", email="admin@task.dev", role="admin"
    )
    pm_token, pm_user = register_and_login(
        client, name="PM", email="pm@task.dev", role="project_manager"
    )
    dev1_token, dev1 = register_and_login(
        client, name="Dev One", email="dev1@task.dev", role="developer"
    )
    dev2_token, _ = register_and_login(
        client, name="Dev Two", email="dev2@task.dev", role="developer"
    )

    proj = client.post(
        "/api/v1/projects",
        headers=auth_headers(admin_token),
        json={
            "code": "SEC",
            "name": "Security API",
            "description": "RBAC and IDOR protection",
            "status": "Active",
            "projectManagerId": pm_user["id"],
            "developerIds": [dev1["id"]],
            "startDate": "2026-12-01",
            "endDate": "2026-12-31",
        },
    ).json()

    task_res = client.post(
        "/api/v1/tasks",
        headers=auth_headers(pm_token),
        json={
            "title": "Enforce task IDOR guard",
            "description": "Ensure private tasks cannot be accessed by other developers",
            "projectId": proj["id"],
            "assigneeId": dev1["id"],
            "priority": "Critical",
            "status": "Pending",
            "startDate": "2026-12-02",
            "dueDate": "2026-12-10",
        },
    )
    assert task_res.status_code == 201
    task_id = task_res.json()["id"]

    # Dev2 (not assigned) cannot view or modify Dev1's task (IDOR blocked)
    assert client.get(f"/api/v1/tasks/{task_id}", headers=auth_headers(dev2_token)).status_code == 403
    assert (
        client.patch(
            f"/api/v1/tasks/{task_id}",
            headers=auth_headers(dev2_token),
            json={"status": "In Progress"},
        ).status_code
        == 403
    )

    # Dev1 cannot directly mark Completed (must submit In Review)
    assert (
        client.patch(
            f"/api/v1/tasks/{task_id}",
            headers=auth_headers(dev1_token),
            json={"status": "Completed"},
        ).status_code
        == 403
    )

    # Dev1 submits for review & adds comment; PM approves Completed
    assert (
        client.patch(
            f"/api/v1/tasks/{task_id}",
            headers=auth_headers(dev1_token),
            json={"status": "In Review"},
        ).status_code
        == 200
    )
    assert (
        client.post(
            f"/api/v1/tasks/{task_id}/comments",
            headers=auth_headers(dev1_token),
            json={"content": "Ready for PM review."},
        ).status_code
        == 201
    )
    assert (
        client.patch(
            f"/api/v1/tasks/{task_id}",
            headers=auth_headers(pm_token),
            json={"status": "Completed"},
        ).status_code
        == 200
    )

    logs = client.get(f"/api/v1/tasks/{task_id}/activity", headers=auth_headers(pm_token)).json()
    assert len(logs) >= 4
    analytics = client.get("/api/v1/analytics/dashboard", headers=auth_headers(pm_token)).json()
    assert analytics["completedTasks"] == 1
    assert analytics["completionPercentage"] == 100
