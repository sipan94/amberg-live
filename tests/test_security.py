"""Security regressions: redirects, session lifetime, input types, production settings."""
import pytest

from app import create_app
from app.auth.routes import _safe_next
from app.extensions import db
from app.models import Role, User

from conftest import BROWSER, PASSWORD

NEW_PASSWORD = "neues-passwort-456"


def _user(db_do, email="sec@example.com", role=Role.ORG):
    def make():
        user = User(email=email, role=role, is_verified=True)
        user.set_password(PASSWORD)
        db.session.add(user)
        db.session.commit()
    db_do(make)
    return email


def _login(client, email, password=PASSWORD):
    return client.post("/anmelden", data={"email": email, "password": password}, headers=BROWSER)


@pytest.mark.parametrize("target", [
    "https://evil.example", "//evil.example", "/\\evil.example", "\\/evil.example",
    "/ok\r\nSet-Cookie: x=1", "javascript:alert(1)", "evil.example",
])
def test_next_never_leaves_the_site(target):
    assert _safe_next(target) is None


def test_next_allows_own_pages():
    assert _safe_next("/konto/einstellungen?x=1") == "/konto/einstellungen?x=1"


def test_password_change_logs_out_other_browsers(app, db_do):
    email = _user(db_do)
    here, elsewhere = app.test_client(), app.test_client()
    _login(here, email)
    _login(elsewhere, email)
    assert elsewhere.get("/konto/", headers=BROWSER).status_code == 200

    response = here.post("/konto/einstellungen", headers=BROWSER, data={
        "current_password": PASSWORD, "password": NEW_PASSWORD, "password2": NEW_PASSWORD})
    assert response.status_code == 302
    assert here.get("/konto/", headers=BROWSER).status_code == 200       # this browser stays in
    assert elsewhere.get("/konto/", headers=BROWSER).status_code == 302  # the other one is out


def test_api_survives_wrong_json_types(client):
    response = client.post("/api/v1/auth/login", json={"email": 123, "password": True}, headers=BROWSER)
    assert response.status_code in (401, 422)
    assert client.post("/api/v1/auth/login", json=["a"], headers=BROWSER).status_code == 422


PROD = {"SECRET_KEY": "k" * 64, "TRUSTED_HOSTS": ["amberg-live.de"], "SITE_URL": "https://amberg-live.de",
        "SQLALCHEMY_DATABASE_URI": "sqlite://", "RATELIMIT_ENABLED": False}


@pytest.mark.parametrize("broken", [
    {"SECRET_KEY": "change-me"}, {"TRUSTED_HOSTS": None}, {"SITE_URL": "http://amberg-live.de"},
])
def test_production_refuses_unsafe_settings(tmp_path, broken):
    settings = {**PROD, "LOG_DIR": str(tmp_path), "UPLOAD_FOLDER": str(tmp_path / "up"), **broken}
    with pytest.raises(RuntimeError):
        create_app("production", overrides=settings)


def test_production_cookie_and_debug(tmp_path):
    app = create_app("production", overrides={**PROD, "LOG_DIR": str(tmp_path), "UPLOAD_FOLDER": str(tmp_path / "up")})
    assert app.debug is False
    assert app.config["SESSION_COOKIE_SECURE"] and app.config["SESSION_COOKIE_HTTPONLY"]
    assert app.config["SESSION_COOKIE_NAME"].startswith("__Host-")
