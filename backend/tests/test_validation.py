from fastapi.testclient import TestClient
from tests.conftest import auth_headers, register_and_login


def test_invalid_inputs_return_validation_errors(client: TestClient) -> None:
    admin_token, _ = register_and_login(
        client, name="Admin", email="admin@val.dev", role="admin"
    )
    _, pm_user = register_and_login(
        client, name="PM", email="pm@val.dev", role="project_manager"
    )

    # Invalid email on login
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": "not-an-email", "password": "Password123!"},
    )
    assert bad_login.status_code == 422

    # End date earlier than start date on project creation
    bad_proj = client.post(
        "/api/v1/projects",
        headers=auth_headers(admin_token),
        json={
            "code": "BAD",
            "name": "Invalid Dates Project",
            "description": "Should fail date validation",
            "status": "Planned",
            "projectManagerId": pm_user["id"],
            "developerIds": [],
            "startDate": "2026-12-20",
            "endDate": "2026-12-10",
        },
    )
    assert bad_proj.status_code == 422

    # Unauthenticated request rejected
    assert client.get("/api/v1/projects").status_code == 401
