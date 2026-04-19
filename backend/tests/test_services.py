"""Service ad tests: POST /api/services, GET /services (approved only), GET /services/mine, DELETE"""
import pytest
import requests
import os
import uuid

from conftest import BASE_URL

class TestServices:
    """Service advertisement CRUD tests"""

    def test_create_service_ad(self, api_client, resident_token):
        """Test resident can create service ad (status=pending)"""
        response = api_client.post(
            f"{BASE_URL}/api/services",
            json={
                "resident_name": "Test Resident",
                "enterprise_name": f"TEST_Bakery_{uuid.uuid4().hex[:6]}",
                "mobile": "9876543210",
                "description": "Fresh homemade cakes and pastries",
                "society": "Newtown Heights",
                "media_type": "image",
                "media_base64": "data:image/png;base64,iVBORw0KGgo=",
                "products": [
                    {"name": "Chocolate Cake", "price": 500, "size": "1kg", "min_units": "1"}
                ],
                "payment_terms": ["COD", "QR Code"],
                "qr_code_base64": "data:image/png;base64,qrcode="
            },
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["status"] == "pending", "New service should be pending"
        assert data["enterprise_name"].startswith("TEST_Bakery_")
        assert "id" in data
        
        print(f"✓ Service ad created: {data['enterprise_name']} (status: pending)")

    def test_create_service_invalid_society(self, api_client, resident_token):
        """Test creating service with non-existent society fails"""
        response = api_client.post(
            f"{BASE_URL}/api/services",
            json={
                "resident_name": "Test",
                "enterprise_name": "Test Shop",
                "mobile": "1234567890",
                "description": "Test",
                "society": "NonExistentSociety",
                "media_type": "none",
                "products": [],
                "payment_terms": ["COD"]
            },
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        print("✓ Invalid society rejected")

    def test_list_approved_services_only(self, api_client):
        """Test GET /services returns only approved services (public endpoint)"""
        response = api_client.get(f"{BASE_URL}/api/services")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        
        # All returned services should be approved
        for service in data:
            assert service["status"] == "approved", f"Found non-approved service: {service['status']}"
        
        print(f"✓ GET /services returned {len(data)} approved services")

    def test_list_my_services(self, api_client, resident_token):
        """Test GET /services/mine returns user's own services"""
        # Create a service first
        create_response = api_client.post(
            f"{BASE_URL}/api/services",
            json={
                "resident_name": "Test",
                "enterprise_name": f"TEST_MyShop_{uuid.uuid4().hex[:6]}",
                "mobile": "1234567890",
                "description": "Test",
                "society": "Newtown Greens",
                "media_type": "none",
                "products": [],
                "payment_terms": ["Shop Visit"]
            },
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        created_id = create_response.json()["id"]
        
        # Get my services
        response = api_client.get(
            f"{BASE_URL}/api/services/mine",
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list)
        assert any(s["id"] == created_id for s in data), "Created service should appear in my services"
        
        print(f"✓ GET /services/mine returned {len(data)} services")

    def test_get_service_by_id(self, api_client, resident_token):
        """Test GET /services/{id} returns service details"""
        # Create a service
        create_response = api_client.post(
            f"{BASE_URL}/api/services",
            json={
                "resident_name": "Test",
                "enterprise_name": f"TEST_DetailShop_{uuid.uuid4().hex[:6]}",
                "mobile": "1234567890",
                "description": "Test description",
                "society": "Newtown Palms",
                "media_type": "none",
                "products": [],
                "payment_terms": ["COD"]
            },
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        service_id = create_response.json()["id"]
        
        # Get by ID
        response = api_client.get(f"{BASE_URL}/api/services/{service_id}")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["id"] == service_id
        assert data["description"] == "Test description"
        
        print(f"✓ GET /services/{service_id} returned service details")

    def test_delete_own_service(self, api_client, resident_token):
        """Test resident can delete their own service"""
        # Create a service
        create_response = api_client.post(
            f"{BASE_URL}/api/services",
            json={
                "resident_name": "Test",
                "enterprise_name": f"TEST_ToDelete_{uuid.uuid4().hex[:6]}",
                "mobile": "1234567890",
                "description": "Test",
                "society": "Newtown Orchid",
                "media_type": "none",
                "products": [],
                "payment_terms": ["COD"]
            },
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        service_id = create_response.json()["id"]
        
        # Delete it
        delete_response = api_client.delete(
            f"{BASE_URL}/api/services/{service_id}",
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        assert delete_response.status_code == 200, f"Expected 200, got {delete_response.status_code}"
        
        # Verify it's gone
        get_response = api_client.get(f"{BASE_URL}/api/services/{service_id}")
        assert get_response.status_code == 404
        
        print(f"✓ Resident deleted own service: {service_id}")
