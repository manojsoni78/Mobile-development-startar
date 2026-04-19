"""Reports and Messages tests: POST /api/reports, GET /api/admin/reports, POST /api/messages, GET /api/admin/messages"""
import pytest
import requests
import os
import uuid

from conftest import BASE_URL

class TestReports:
    """Service reporting tests"""

    def test_resident_report_service(self, api_client, resident_token, admin_token):
        """Test resident can report a service"""
        # Create and approve a service first
        create_response = api_client.post(
            f"{BASE_URL}/api/services",
            json={
                "resident_name": "Test",
                "enterprise_name": f"TEST_ToReport_{uuid.uuid4().hex[:6]}",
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
        
        # Approve it
        api_client.post(
            f"{BASE_URL}/api/admin/services/{service_id}/approve",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        # Report it
        report_response = api_client.post(
            f"{BASE_URL}/api/reports",
            json={
                "service_id": service_id,
                "reason": "Misleading information about products"
            },
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        assert report_response.status_code == 200, f"Expected 200, got {report_response.status_code}: {report_response.text}"
        
        data = report_response.json()
        assert data["service_id"] == service_id
        assert data["reason"] == "Misleading information about products"
        assert "id" in data
        
        print(f"✓ Resident reported service: {service_id}")

    def test_report_nonexistent_service(self, api_client, resident_token):
        """Test reporting non-existent service fails"""
        response = api_client.post(
            f"{BASE_URL}/api/reports",
            json={
                "service_id": "nonexistent-id-12345",
                "reason": "Test reason"
            },
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✓ Report on non-existent service rejected")

    def test_admin_list_reports(self, api_client, admin_token):
        """Test admin can list all reports"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/reports",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Admin listed {len(data)} reports")

    def test_resident_cannot_access_admin_reports(self, api_client, resident_token):
        """Test resident gets 403 on /api/admin/reports"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/reports",
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"
        print("✓ Resident blocked from /api/admin/reports")


class TestMessages:
    """Contact admin messages tests"""

    def test_submit_contact_message_public(self, api_client):
        """Test anyone can submit contact message (no auth required)"""
        response = api_client.post(
            f"{BASE_URL}/api/messages",
            json={
                "name": "Test User",
                "email": "test@example.com",
                "subject": "Test Subject",
                "message": "This is a test message to admin"
            }
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["name"] == "Test User"
        assert data["subject"] == "Test Subject"
        assert data["read"] == False
        assert "id" in data
        
        print(f"✓ Contact message submitted: {data['id']}")

    def test_admin_list_messages(self, api_client, admin_token):
        """Test admin can list all messages"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/messages",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Admin listed {len(data)} messages")

    def test_resident_cannot_access_admin_messages(self, api_client, resident_token):
        """Test resident gets 403 on /api/admin/messages"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/messages",
            headers={"Authorization": f"Bearer {resident_token}"}
        )
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"
        print("✓ Resident blocked from /api/admin/messages")

    def test_admin_mark_message_read(self, api_client, admin_token):
        """Test admin can mark message as read"""
        # Create a message first
        create_response = api_client.post(
            f"{BASE_URL}/api/messages",
            json={
                "name": "Test User",
                "email": "test@example.com",
                "subject": "Mark as Read Test",
                "message": "Test message"
            }
        )
        message_id = create_response.json()["id"]
        
        # Mark as read
        read_response = api_client.post(
            f"{BASE_URL}/api/admin/messages/{message_id}/read",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert read_response.status_code == 200, f"Expected 200, got {read_response.status_code}"
        
        # Verify in list
        list_response = api_client.get(
            f"{BASE_URL}/api/admin/messages",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        messages = list_response.json()
        marked_msg = next((m for m in messages if m["id"] == message_id), None)
        assert marked_msg is not None
        assert marked_msg["read"] == True
        
        print(f"✓ Admin marked message as read: {message_id}")

    def test_mark_nonexistent_message_read(self, api_client, admin_token):
        """Test marking non-existent message fails"""
        response = api_client.post(
            f"{BASE_URL}/api/admin/messages/nonexistent-id/read",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✓ Mark read on non-existent message rejected")
