"""Admin service moderation tests: GET /api/admin/services, approve/reject/suspend/unsuspend/delete"""
import pytest
import requests
import os
import uuid

from conftest import BASE_URL

class TestAdminModeration:
    """Admin service moderation tests"""

    def test_admin_list_all_services(self, api_client, admin_token):
        """Test admin can list all services regardless of status"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/services",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Admin listed {len(data)} services (all statuses)")

    def test_admin_list_pending_services(self, api_client, admin_token):
        """Test admin can filter by status=pending"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/services?status=pending",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        for service in data:
            assert service["status"] == "pending"
        
        print(f"✓ Admin listed {len(data)} pending services")

    def test_resident_cannot_access_admin_services(self, api_client, resident_token):
        """Test resident gets 403 on /api/admin/services"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/services",
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"
        print("✓ Resident blocked from /api/admin/services")

    def test_admin_approve_service(self, api_client, admin_token, resident_token):
        """Test admin can approve a pending service"""
        # Create pending service as resident
        create_response = api_client.post(
            f"{BASE_URL}/api/services",
            json={
                "resident_name": "Test",
                "enterprise_name": f"TEST_ToApprove_{uuid.uuid4().hex[:6]}",
                "mobile": "1234567890",
                "description": "Test",
                "society": "Newtown Heights",
                "media_type": "none",
                "products": [],
                "payment_terms": ["COD"]
            },
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        service_id = create_response.json()["id"]
        
        # Approve as admin
        approve_response = api_client.post(
            f"{BASE_URL}/api/admin/services/{service_id}/approve",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert approve_response.status_code == 200, f"Expected 200, got {approve_response.status_code}"
        
        # Verify status changed
        get_response = api_client.get(f"{BASE_URL}/api/services/{service_id}")
        assert get_response.json()["status"] == "approved"
        
        print(f"✓ Admin approved service: {service_id}")

    def test_admin_reject_service(self, api_client, admin_token, resident_token):
        """Test admin can reject a service"""
        # Create pending service
        create_response = api_client.post(
            f"{BASE_URL}/api/services",
            json={
                "resident_name": "Test",
                "enterprise_name": f"TEST_ToReject_{uuid.uuid4().hex[:6]}",
                "mobile": "1234567890",
                "description": "Test",
                "society": "Newtown Greens",
                "media_type": "none",
                "products": [],
                "payment_terms": ["Shop Visit"]
            },
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        service_id = create_response.json()["id"]
        
        # Reject as admin
        reject_response = api_client.post(
            f"{BASE_URL}/api/admin/services/{service_id}/reject",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert reject_response.status_code == 200
        
        # Verify status
        get_response = api_client.get(f"{BASE_URL}/api/services/{service_id}")
        assert get_response.json()["status"] == "rejected"
        
        print(f"✓ Admin rejected service: {service_id}")

    def test_admin_suspend_service(self, api_client, admin_token, resident_token):
        """Test admin can suspend an approved service"""
        # Create and approve service
        create_response = api_client.post(
            f"{BASE_URL}/api/services",
            json={
                "resident_name": "Test",
                "enterprise_name": f"TEST_ToSuspend_{uuid.uuid4().hex[:6]}",
                "mobile": "1234567890",
                "description": "Test",
                "society": "Newtown Palms",
                "media_type": "none",
                "products": [],
                "payment_terms": ["QR Code"]
            },
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        service_id = create_response.json()["id"]
        
        # Approve first
        api_client.post(
            f"{BASE_URL}/api/admin/services/{service_id}/approve",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        # Suspend
        suspend_response = api_client.post(
            f"{BASE_URL}/api/admin/services/{service_id}/suspend",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert suspend_response.status_code == 200
        
        # Verify status
        get_response = api_client.get(f"{BASE_URL}/api/services/{service_id}")
        assert get_response.json()["status"] == "suspended"
        
        print(f"✓ Admin suspended service: {service_id}")

    def test_admin_unsuspend_service(self, api_client, admin_token, resident_token):
        """Test admin can unsuspend a suspended service"""
        # Create, approve, then suspend
        create_response = api_client.post(
            f"{BASE_URL}/api/services",
            json={
                "resident_name": "Test",
                "enterprise_name": f"TEST_ToUnsuspend_{uuid.uuid4().hex[:6]}",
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
        
        # Approve then suspend
        api_client.post(
            f"{BASE_URL}/api/admin/services/{service_id}/approve",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        api_client.post(
            f"{BASE_URL}/api/admin/services/{service_id}/suspend",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        # Unsuspend
        unsuspend_response = api_client.post(
            f"{BASE_URL}/api/admin/services/{service_id}/unsuspend",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert unsuspend_response.status_code == 200
        
        # Verify status back to approved
        get_response = api_client.get(f"{BASE_URL}/api/services/{service_id}")
        assert get_response.json()["status"] == "approved"
        
        print(f"✓ Admin unsuspended service: {service_id}")

    def test_admin_delete_service(self, api_client, admin_token, resident_token):
        """Test admin can delete any service"""
        # Create service
        create_response = api_client.post(
            f"{BASE_URL}/api/services",
            json={
                "resident_name": "Test",
                "enterprise_name": f"TEST_AdminDelete_{uuid.uuid4().hex[:6]}",
                "mobile": "1234567890",
                "description": "Test",
                "society": "Newtown Heights",
                "media_type": "none",
                "products": [],
                "payment_terms": ["Shop Visit"]
            },
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        service_id = create_response.json()["id"]
        
        # Admin delete
        delete_response = api_client.delete(
            f"{BASE_URL}/api/admin/services/{service_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert delete_response.status_code == 200
        
        # Verify deleted
        get_response = api_client.get(f"{BASE_URL}/api/services/{service_id}")
        assert get_response.status_code == 404
        
        print(f"✓ Admin deleted service: {service_id}")
