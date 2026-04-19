import pytest
import requests
import os
from pathlib import Path

# Read BASE_URL from frontend .env since tests need public URL
frontend_env = Path("/app/frontend/.env")
BASE_URL = "https://colony-marketplace.preview.emergentagent.com"  # Default

if frontend_env.exists():
    with open(frontend_env) as f:
        for line in f:
            if line.startswith("EXPO_PUBLIC_BACKEND_URL="):
                BASE_URL = line.split("=", 1)[1].strip().strip('"')
                break

BASE_URL = BASE_URL.rstrip('/')

@pytest.fixture
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture
def admin_token(api_client):
    """Get admin token for admin-only endpoints"""
    response = api_client.post(f"{BASE_URL}/api/auth/login", json={
        "email": "admin@newtown.com",
        "password": "admin123"
    })
    if response.status_code != 200:
        pytest.skip(f"Admin login failed: {response.text}")
    return response.json()["token"]

@pytest.fixture
def resident_token(api_client):
    """Create and login a test resident"""
    # Try to register
    email = "TEST_resident@newtown.com"
    password = "resident123"
    
    # Try login first (in case already exists)
    response = api_client.post(f"{BASE_URL}/api/auth/login", json={
        "email": email,
        "password": password
    })
    
    if response.status_code == 200:
        return response.json()["token"]
    
    # Register new
    response = api_client.post(f"{BASE_URL}/api/auth/register", json={
        "name": "Test Resident",
        "email": email,
        "password": password
    })
    
    if response.status_code not in [200, 201]:
        pytest.skip(f"Resident registration failed: {response.text}")
    
    return response.json()["token"]
