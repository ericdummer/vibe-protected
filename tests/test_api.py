"""
Test API endpoints.
"""


def test_health_check(client):
    """
    Test the health check endpoint returns 200 and correct response.
    """
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "message" in data


def test_root_endpoint(client):
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["message"] == "Welcome"


def test_info_endpoint(client):
    response = client.get("/info")
    assert response.status_code == 200
    data = response.json()
    assert "app" in data
    assert "version" in data
    assert "environment" in data
    assert "python" in data


def test_docs_available(client):
    """
    Test that API documentation is available.
    """
    response = client.get("/docs")
    assert response.status_code == 200
