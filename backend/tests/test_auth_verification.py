"""Tests for email OTP verification during registration."""


def test_registration_requires_email_verification(client):
    email = "otp-user@test.dev"
    response = client.post(
        "/api/auth/register",
        json={
            "name": "OTP User",
            "email": email,
            "phone": "9000000011",
            "password": "TestPass123!",
            "confirm_password": "TestPass123!",
            "role": "distributor",
            "stall_number": "OTP-1",
        },
    )
    assert response.status_code == 201

    login_response = client.post(
        "/api/auth/login", json={"email": email, "password": "TestPass123!"}
    )
    assert login_response.status_code == 403

    request_response = client.post(
        "/api/auth/verify-email/request", json={"email": email}
    )
    assert request_response.status_code == 200
    code = request_response.json()["debug_code"]
    assert len(code) == 6

    verify_response = client.post(
        "/api/auth/verify-email/confirm", json={"email": email, "code": code}
    )
    assert verify_response.status_code == 200

    login_response = client.post(
        "/api/auth/login", json={"email": email, "password": "TestPass123!"}
    )
    assert login_response.status_code == 200
    assert login_response.json()["access_token"]
