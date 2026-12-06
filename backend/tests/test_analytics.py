"""Dashboard analytics tests."""


def test_available_vehicles_are_counted_as_active(client, admin_headers):
    response = client.get("/api/analytics/dashboard", headers=admin_headers)

    assert response.status_code == 200
    assert response.json()["active_vehicles"] == 1
