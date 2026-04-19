"""
Backend API tests for Famous Quotes app
Tests: Auth, Personalities, Quotes, Admin CRUD, Feedback, Authorization
"""
import pytest
import requests
import os
import io
from openpyxl import Workbook

BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', '').rstrip('/')
if not BASE_URL:
    pytest.skip("EXPO_PUBLIC_BACKEND_URL not set", allow_module_level=True)

ADMIN_TOKEN = "test_admin_token"
USER_TOKEN = "test_user_token"


@pytest.fixture
def admin_headers():
    return {"Authorization": f"Bearer {ADMIN_TOKEN}", "Content-Type": "application/json"}


@pytest.fixture
def user_headers():
    return {"Authorization": f"Bearer {USER_TOKEN}", "Content-Type": "application/json"}


@pytest.fixture
def no_auth_headers():
    return {"Content-Type": "application/json"}


class TestHealth:
    """Health check endpoint"""
    
    def test_api_root(self):
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert data["status"] == "ok"
        print("✓ Health check passed")


class TestAuth:
    """Authentication endpoints"""
    
    def test_auth_me_admin(self, admin_headers):
        response = requests.get(f"{BASE_URL}/api/auth/me", headers=admin_headers)
        assert response.status_code == 200
        user = response.json()
        assert user["email"] == "admin@example.com"
        assert user["is_admin"] is True
        assert user["name"] == "Admin Tester"
        print("✓ Admin auth/me passed")
    
    def test_auth_me_regular_user(self, user_headers):
        response = requests.get(f"{BASE_URL}/api/auth/me", headers=user_headers)
        assert response.status_code == 200
        user = response.json()
        assert user["email"] == "user@test.com"
        assert user["is_admin"] is False
        assert user["name"] == "Regular User"
        print("✓ Regular user auth/me passed")
    
    def test_auth_me_no_token(self, no_auth_headers):
        response = requests.get(f"{BASE_URL}/api/auth/me", headers=no_auth_headers)
        assert response.status_code == 401
        print("✓ Unauthenticated request returns 401")


class TestPersonalities:
    """Personalities endpoints (auth required)"""
    
    def test_list_personalities_authenticated(self, admin_headers):
        response = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 5  # Should have seeded personalities
        # Check structure
        for p in data:
            assert "id" in p
            assert "name" in p
            assert "quote_count" in p
            assert isinstance(p["quote_count"], int)
        print(f"✓ List personalities passed ({len(data)} personalities)")
    
    def test_list_personalities_unauthenticated(self, no_auth_headers):
        response = requests.get(f"{BASE_URL}/api/personalities", headers=no_auth_headers)
        assert response.status_code == 401
        print("✓ Unauthenticated personalities request returns 401")
    
    def test_get_personality_quotes(self, admin_headers):
        # First get list of personalities
        list_response = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        personalities = list_response.json()
        assert len(personalities) > 0
        
        # Get quotes for first personality
        personality_id = personalities[0]["id"]
        response = requests.get(f"{BASE_URL}/api/personalities/{personality_id}/quotes", headers=admin_headers)
        assert response.status_code == 200
        data = response.json()
        assert "personality" in data
        assert "quotes" in data
        assert data["personality"]["id"] == personality_id
        assert isinstance(data["quotes"], list)
        print(f"✓ Get personality quotes passed ({len(data['quotes'])} quotes)")
    
    def test_get_nonexistent_personality(self, admin_headers):
        response = requests.get(f"{BASE_URL}/api/personalities/nonexistent-id/quotes", headers=admin_headers)
        assert response.status_code == 404
        print("✓ Nonexistent personality returns 404")


class TestAdminQuotes:
    """Admin quote management"""
    
    def test_add_single_quote_new_personality(self, admin_headers):
        # Add quote for new personality
        payload = {
            "personality_name": "TEST_Marie Curie",
            "quote_text": "Nothing in life is to be feared, it is only to be understood."
        }
        response = requests.post(f"{BASE_URL}/api/admin/quote", headers=admin_headers, json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data["ok"] is True
        assert "quote" in data
        assert data["quote"]["personality_name"] == "TEST_Marie Curie"
        assert data["quote"]["text"] == payload["quote_text"]
        quote_id = data["quote"]["id"]
        
        # Verify personality was created and quote persisted
        list_response = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        personalities = list_response.json()
        marie = next((p for p in personalities if p["name"] == "TEST_Marie Curie"), None)
        assert marie is not None
        assert marie["quote_count"] == 1
        
        # Verify quote is retrievable
        quotes_response = requests.get(f"{BASE_URL}/api/personalities/{marie['id']}/quotes", headers=admin_headers)
        quotes_data = quotes_response.json()
        assert len(quotes_data["quotes"]) == 1
        assert quotes_data["quotes"][0]["text"] == payload["quote_text"]
        
        print("✓ Add single quote (new personality) passed")
    
    def test_add_single_quote_existing_personality(self, admin_headers):
        # Add another quote to existing personality
        payload = {
            "personality_name": "TEST_Marie Curie",
            "quote_text": "Be less curious about people and more curious about ideas."
        }
        response = requests.post(f"{BASE_URL}/api/admin/quote", headers=admin_headers, json=payload)
        assert response.status_code == 200
        
        # Verify quote count increased
        list_response = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        personalities = list_response.json()
        marie = next((p for p in personalities if p["name"] == "TEST_Marie Curie"), None)
        assert marie["quote_count"] == 2
        print("✓ Add single quote (existing personality) passed")
    
    def test_add_quote_non_admin(self, user_headers):
        payload = {
            "personality_name": "Test Person",
            "quote_text": "Test quote"
        }
        response = requests.post(f"{BASE_URL}/api/admin/quote", headers=user_headers, json=payload)
        assert response.status_code == 403
        print("✓ Non-admin cannot add quote (403)")
    
    def test_delete_single_quote(self, admin_headers):
        # First add a quote
        payload = {
            "personality_name": "TEST_Delete Quote Test",
            "quote_text": "This quote will be deleted"
        }
        add_response = requests.post(f"{BASE_URL}/api/admin/quote", headers=admin_headers, json=payload)
        quote_id = add_response.json()["quote"]["id"]
        
        # Delete the quote
        delete_response = requests.delete(f"{BASE_URL}/api/admin/quote/{quote_id}", headers=admin_headers)
        assert delete_response.status_code == 200
        assert delete_response.json()["ok"] is True
        
        # Verify quote is gone (try to delete again should return 404)
        delete_again = requests.delete(f"{BASE_URL}/api/admin/quote/{quote_id}", headers=admin_headers)
        assert delete_again.status_code == 404
        print("✓ Delete single quote passed")
    
    def test_delete_quote_non_admin(self, user_headers):
        response = requests.delete(f"{BASE_URL}/api/admin/quote/some-id", headers=user_headers)
        assert response.status_code == 403
        print("✓ Non-admin cannot delete quote (403)")


class TestAdminBulkUpload:
    """Admin bulk upload functionality"""
    
    def test_bulk_upload_xlsx(self, admin_headers):
        # Create test Excel file
        wb = Workbook()
        ws = wb.active
        ws.append(["Personality", "Quote"])
        ws.append(["TEST_Bulk Person 1", "Bulk quote 1"])
        ws.append(["TEST_Bulk Person 1", "Bulk quote 2"])
        ws.append(["TEST_Bulk Person 2", "Bulk quote 3"])
        
        # Save to bytes
        excel_bytes = io.BytesIO()
        wb.save(excel_bytes)
        excel_bytes.seek(0)
        
        # Upload
        files = {"file": ("test_bulk.xlsx", excel_bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}
        headers_no_content_type = {"Authorization": f"Bearer {ADMIN_TOKEN}"}
        response = requests.post(f"{BASE_URL}/api/admin/bulk-upload", headers=headers_no_content_type, files=files)
        assert response.status_code == 200
        data = response.json()
        assert data["ok"] is True
        assert data["added"] == 3
        assert data["skipped"] == 0
        
        # Verify personalities were created
        list_response = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        personalities = list_response.json()
        bulk1 = next((p for p in personalities if p["name"] == "TEST_Bulk Person 1"), None)
        bulk2 = next((p for p in personalities if p["name"] == "TEST_Bulk Person 2"), None)
        assert bulk1 is not None
        assert bulk2 is not None
        assert bulk1["quote_count"] == 2
        assert bulk2["quote_count"] == 1
        print("✓ Bulk upload xlsx passed")
    
    def test_bulk_upload_non_admin(self, user_headers):
        wb = Workbook()
        ws = wb.active
        ws.append(["Name", "Quote"])
        excel_bytes = io.BytesIO()
        wb.save(excel_bytes)
        excel_bytes.seek(0)
        
        files = {"file": ("test.xlsx", excel_bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}
        headers_no_content_type = {"Authorization": f"Bearer {USER_TOKEN}"}
        response = requests.post(f"{BASE_URL}/api/admin/bulk-upload", headers=headers_no_content_type, files=files)
        assert response.status_code == 403
        print("✓ Non-admin cannot bulk upload (403)")


class TestAdminPersonalityDelete:
    """Admin personality deletion (cascade)"""
    
    def test_delete_personality_cascade(self, admin_headers):
        # Create personality with quotes
        requests.post(f"{BASE_URL}/api/admin/quote", headers=admin_headers, json={
            "personality_name": "TEST_Delete Person",
            "quote_text": "Quote 1"
        })
        requests.post(f"{BASE_URL}/api/admin/quote", headers=admin_headers, json={
            "personality_name": "TEST_Delete Person",
            "quote_text": "Quote 2"
        })
        
        # Get personality ID
        list_response = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        personalities = list_response.json()
        delete_person = next((p for p in personalities if p["name"] == "TEST_Delete Person"), None)
        assert delete_person is not None
        personality_id = delete_person["id"]
        
        # Delete personality
        delete_response = requests.delete(f"{BASE_URL}/api/admin/personality/{personality_id}", headers=admin_headers)
        assert delete_response.status_code == 200
        assert delete_response.json()["ok"] is True
        
        # Verify personality is gone
        list_after = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        personalities_after = list_after.json()
        deleted = next((p for p in personalities_after if p["name"] == "TEST_Delete Person"), None)
        assert deleted is None
        
        # Verify quotes are gone (should return 404)
        quotes_response = requests.get(f"{BASE_URL}/api/personalities/{personality_id}/quotes", headers=admin_headers)
        assert quotes_response.status_code == 404
        print("✓ Delete personality cascade passed")
    
    def test_delete_personality_non_admin(self, user_headers):
        response = requests.delete(f"{BASE_URL}/api/admin/personality/some-id", headers=user_headers)
        assert response.status_code == 403
        print("✓ Non-admin cannot delete personality (403)")


class TestFeedback:
    """User feedback submission and admin management"""
    
    def test_submit_feedback(self, user_headers):
        payload = {"message": "TEST_Please add quotes by Maya Angelou"}
        response = requests.post(f"{BASE_URL}/api/feedback", headers=user_headers, json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data["ok"] is True
        assert "feedback" in data
        assert data["feedback"]["message"] == payload["message"]
        assert data["feedback"]["user_email"] == "user@test.com"
        feedback_id = data["feedback"]["id"]
        
        # Verify feedback persisted
        admin_headers_dict = {"Authorization": f"Bearer {ADMIN_TOKEN}", "Content-Type": "application/json"}
        list_response = requests.get(f"{BASE_URL}/api/admin/feedback", headers=admin_headers_dict)
        feedbacks = list_response.json()
        submitted = next((f for f in feedbacks if f["id"] == feedback_id), None)
        assert submitted is not None
        assert submitted["message"] == payload["message"]
        print("✓ Submit feedback passed")
    
    def test_submit_empty_feedback(self, user_headers):
        payload = {"message": "   "}
        response = requests.post(f"{BASE_URL}/api/feedback", headers=user_headers, json=payload)
        assert response.status_code == 400
        print("✓ Empty feedback rejected (400)")
    
    def test_list_feedback_admin(self, admin_headers):
        response = requests.get(f"{BASE_URL}/api/admin/feedback", headers=admin_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ List feedback (admin) passed ({len(data)} items)")
    
    def test_list_feedback_non_admin(self, user_headers):
        response = requests.get(f"{BASE_URL}/api/admin/feedback", headers=user_headers)
        assert response.status_code == 403
        print("✓ Non-admin cannot list feedback (403)")
    
    def test_delete_feedback(self, admin_headers):
        # First submit feedback
        user_headers_dict = {"Authorization": f"Bearer {USER_TOKEN}", "Content-Type": "application/json"}
        submit_response = requests.post(f"{BASE_URL}/api/feedback", headers=user_headers_dict, json={
            "message": "TEST_Feedback to delete"
        })
        feedback_id = submit_response.json()["feedback"]["id"]
        
        # Delete feedback
        delete_response = requests.delete(f"{BASE_URL}/api/admin/feedback/{feedback_id}", headers=admin_headers)
        assert delete_response.status_code == 200
        assert delete_response.json()["ok"] is True
        
        # Verify deleted
        list_response = requests.get(f"{BASE_URL}/api/admin/feedback", headers=admin_headers)
        feedbacks = list_response.json()
        deleted = next((f for f in feedbacks if f["id"] == feedback_id), None)
        assert deleted is None
        print("✓ Delete feedback passed")
    
    def test_delete_feedback_non_admin(self, user_headers):
        response = requests.delete(f"{BASE_URL}/api/admin/feedback/some-id", headers=user_headers)
        assert response.status_code == 403
        print("✓ Non-admin cannot delete feedback (403)")


class TestCleanup:
    """Cleanup test data"""
    
    def test_cleanup_test_data(self, admin_headers):
        # Get all personalities
        list_response = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        personalities = list_response.json()
        
        # Delete all TEST_ personalities
        deleted_count = 0
        for p in personalities:
            if p["name"].startswith("TEST_"):
                delete_response = requests.delete(f"{BASE_URL}/api/admin/personality/{p['id']}", headers=admin_headers)
                if delete_response.status_code == 200:
                    deleted_count += 1
        
        print(f"✓ Cleanup: Deleted {deleted_count} test personalities")
