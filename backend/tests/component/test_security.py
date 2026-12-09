"""Sicherheitsmaßnahmen der API (Anmelde-Bremse, Sicherheits-Header)."""


def test_sec_01_login_is_rate_limited(client, staff_user) -> None:
    body = {"email": staff_user.email, "password": "falsch-falsch"}
    codes = [client.post("/api/auth/login", json=body).status_code for _ in range(11)]
    assert codes[:10] == [401] * 10
    assert codes[10] == 429


def test_sec_02_security_headers_are_set(client) -> None:
    res = client.get("/api/health")
    assert res.headers["X-Content-Type-Options"] == "nosniff"
    assert res.headers["X-Frame-Options"] == "DENY"
    assert res.headers["Referrer-Policy"] == "no-referrer"
