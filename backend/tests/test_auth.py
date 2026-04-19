"""Authentication endpoint tests: /api/auth/register, /api/auth/login, /api/auth/me"""
import pytest
import requests
import os

from conftest import BASE_URL

class TestAuth:
    """Authentication flow tests"""

    def test_admin_login_success(self, api_client):
        """Test admin can login with correct credentials"""
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@newtown.com",
            "password": "admin123"
        })
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "token" in data, "Response should contain token"
        assert "user" in data, "Response should contain user"
        assert data["user"]["email"] == "admin@newtown.com"
        assert data["user"]["role"] == "admin"
        print("✓ Admin login successful")

    def test_login_invalid_credentials(self, api_client):
        """Test login fails with wrong password"""
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@newtown.com",
            "password": "wrongpassword"
        })
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Invalid credentials rejected")

    def test_register_new_resident(self, api_client):
        """Test resident registration"""
        import uuid
        email = f"TEST_newuser_{uuid.uuid4().hex[:8]}@newtown.com"
        
        response = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "name": "Test User",
            "email": email,
            "password": "testpass123"
        })
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "token" in data
        assert "user" in data
        assert data["user"]["email"] == email.lower()  # Backend lowercases emails
        assert data["user"]["role"] == "resident"
        print(f"✓ Resident registered: {email}")

    def test_register_duplicate_email(self, api_client):
        """Test registration fails with duplicate email"""
        response = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "name": "Admin Duplicate",
            "email": "admin@newtown.com",
            "password": "anypass"
        })
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        print("✓ Duplicate email rejected")

    def test_auth_me_with_valid_token(self, api_client, admin_token):
        """Test /auth/me returns user info with valid token"""
        response = api_client.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["email"] == "admin@newtown.com"
        assert data["role"] == "admin"
        print("✓ /auth/me works with valid token")

    def test_auth_me_without_token(self, api_client):
        """Test /auth/me fails without token"""
        response = api_client.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ /auth/me rejects missing token")

    def test_auth_me_with_invalid_token(self, api_client):
        """Test /auth/me fails with invalid token"""
        response = api_client.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": "Bearer invalid_token_xyz"}
        )
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ /auth/me rejects invalid token")
