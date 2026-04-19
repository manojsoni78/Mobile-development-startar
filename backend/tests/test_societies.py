"""Societies endpoint tests: GET /api/societies (public), POST/DELETE (admin only)"""
import pytest
import requests
import os
import uuid

from conftest import BASE_URL

class TestSocieties:
    """Society management tests"""

    def test_list_societies_public(self, api_client):
        """Test GET /societies is public and returns seeded societies"""
        response = api_client.get(f"{BASE_URL}/api/societies")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        
        # Check for seeded societies
        society_names = [s["name"] for s in data]
        expected = ["Newtown Heights", "Newtown Greens", "Newtown Palms", "Newtown Orchid"]
        for name in expected:
            assert name in society_names, f"Expected seeded society '{name}' not found"
        
        print(f"✓ Found {len(data)} societies including all seeded ones")

    def test_add_society_as_admin(self, api_client, admin_token):
        """Test admin can add new society"""
        society_name = f"TEST_Society_{uuid.uuid4().hex[:8]}"
        
        response = api_client.post(
            f"{BASE_URL}/api/societies",
            json={"name": society_name},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["name"] == society_name
        assert "id" in data
        
        # Verify it appears in list
        list_response = api_client.get(f"{BASE_URL}/api/societies")
        societies = list_response.json()
        assert any(s["name"] == society_name for s in societies)
        
        print(f"✓ Admin added society: {society_name}")

    def test_add_society_as_resident_fails(self, api_client, resident_token):
        """Test resident cannot add society (403)"""
        response = api_client.post(
            f"{BASE_URL}/api/societies",
            json={"name": "Unauthorized Society"},
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"
        print("✓ Resident blocked from adding society")

    def test_add_duplicate_society(self, api_client, admin_token):
        """Test adding duplicate society fails"""
        response = api_client.post(
            f"{BASE_URL}/api/societies",
            json={"name": "Newtown Heights"},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        print("✓ Duplicate society rejected")

    def test_delete_society_as_admin(self, api_client, admin_token):
        """Test admin can delete society"""
        # Create a test society first
        society_name = f"TEST_ToDelete_{uuid.uuid4().hex[:8]}"
        create_response = api_client.post(
            f"{BASE_URL}/api/societies",
            json={"name": society_name},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        society_id = create_response.json()["id"]
        
        # Delete it
        delete_response = api_client.delete(
            f"{BASE_URL}/api/societies/{society_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert delete_response.status_code == 200, f"Expected 200, got {delete_response.status_code}"
        
        # Verify it's gone
        list_response = api_client.get(f"{BASE_URL}/api/societies")
        societies = list_response.json()
        assert not any(s["name"] == society_name for s in societies)
        
        print(f"✓ Admin deleted society: {society_name}")

    def test_delete_society_as_resident_fails(self, api_client, resident_token, admin_token):
        """Test resident cannot delete society"""
        # Create a test society as admin
        society_name = f"TEST_Protected_{uuid.uuid4().hex[:8]}"
        create_response = api_client.post(
            f"{BASE_URL}/api/societies",
            json={"name": society_name},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        society_id = create_response.json()["id"]
        
        # Try to delete as resident
        delete_response = api_client.delete(
            f"{BASE_URL}/api/societies/{society_id}",
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        assert delete_response.status_code == 403, f"Expected 403, got {delete_response.status_code}"
        print("✓ Resident blocked from deleting society")
