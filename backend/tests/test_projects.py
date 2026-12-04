from fastapi.testclient import TestClient
from tests.conftest import auth_headers, register_and_login


def test_admin_project_crud_and_role_scoping(client: TestClient) -> None:
    admin_token, _ = register_and_login(
        client, name="Admin", email="admin@proj.dev", role="admin"
    )
    pm_token, pm_user = register_and_login(
        client, name="PM One", email="pm1@proj.dev", role="project_manager"
    )
    other_pm_token, _ = register_and_login(
        client, name="PM Two", email="pm2@proj.dev", role="project_manager"
    )
    dev_token, dev_user = register_and_login(
        client, name="Dev One", email="dev1@proj.dev", role="developer"
    )

    create_res = client.post(
        "/api/v1/projects",
        headers=auth_headers(admin_token),
        json={
            "code": "CORE",
            "name": "Core Platform",
            "description": "Core platform deliverables",
            "status": "Active",
            "projectManagerId": pm_user["id"],
            "developerIds": [dev_user["id"]],
            "startDate": "2026-12-01",
            "endDate": "2026-12-30",
        },
    )
    assert create_res.status_code == 201, create_res.text
    project_id = create_res.json()["id"]

    # PM and assigned Dev can view, unrelated PM cannot
    assert client.get(f"/api/v1/projects/{project_id}", headers=auth_headers(pm_token)).status_code == 200
    assert client.get(f"/api/v1/projects/{project_id}", headers=auth_headers(dev_token)).status_code == 200
    assert client.get(f"/api/v1/projects/{project_id}", headers=auth_headers(other_pm_token)).status_code == 403

    # Developer cannot create or delete projects
    assert (
        client.delete(f"/api/v1/projects/{project_id}", headers=auth_headers(dev_token)).status_code
        == 403
    )

    # Admin updates & deletes project
    patch_res = client.patch(
        f"/api/v1/projects/{project_id}",
        headers=auth_headers(admin_token),
        json={"status": "Completed"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "Completed"
    assert client.delete(f"/api/v1/projects/{project_id}", headers=auth_headers(admin_token)).status_code == 204
