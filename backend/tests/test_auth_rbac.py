from fastapi.testclient import TestClient
from tests.conftest import auth_headers, register_and_login


def test_register_and_login_flow(client: TestClient) -> None:
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Aarav Mehta",
            "email": "admin@test.dev",
            "password": "Password123!",
            "role": "admin",
        },
    )
    assert reg.status_code == 201
    assert reg.json()["user"]["role"] == "admin"

    login = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@test.dev", "password": "Password123!"},
    )
    assert login.status_code == 200
    token = login.json()["token"]

    me = client.get("/api/v1/auth/me", headers=auth_headers(token))
    assert me.status_code == 200
    assert me.json()["email"] == "admin@test.dev"


def test_rbac_blocks_non_admin_user_management(client: TestClient) -> None:
    dev_token, _ = register_and_login(
        client, name="Dev User", email="dev@test.dev", role="developer"
    )
    pm_token, _ = register_and_login(
        client, name="PM User", email="pm@test.dev", role="project_manager"
    )
    admin_token, _ = register_and_login(
        client, name="Admin User", email="admin2@test.dev", role="admin"
    )

    assert client.get("/api/v1/users", headers=auth_headers(dev_token)).status_code == 403
    assert client.get("/api/v1/users", headers=auth_headers(pm_token)).status_code == 403
    assert client.get("/api/v1/users", headers=auth_headers(admin_token)).status_code == 200
