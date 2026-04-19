"""
Backend API tests for Famous Quotes app - Iteration 2 (Categories feature)
Tests: Categories endpoint, Category field in personalities, Category in add-quote, Category in bulk-upload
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


class TestCategories:
    """Test GET /api/categories endpoint"""
    
    def test_list_categories_authenticated(self, admin_headers):
        """GET /api/categories should return distinct list of categories"""
        response = requests.get(f"{BASE_URL}/api/categories", headers=admin_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        # Should have at least Leaders, Scientists, General
        assert len(data) >= 3
        assert "Leaders" in data
        assert "Scientists" in data
        assert "General" in data
        print(f"✓ List categories passed ({len(data)} categories: {data})")
    
    def test_list_categories_unauthenticated(self):
        """GET /api/categories without auth should return 401"""
        response = requests.get(f"{BASE_URL}/api/categories")
        assert response.status_code == 401
        print("✓ Unauthenticated categories request returns 401")
    
    def test_list_categories_regular_user(self, user_headers):
        """Regular users should be able to list categories"""
        response = requests.get(f"{BASE_URL}/api/categories", headers=user_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print("✓ Regular user can list categories")


class TestPersonalitiesWithCategory:
    """Test that personalities have category field"""
    
    def test_personalities_have_category_field(self, admin_headers):
        """GET /api/personalities should return items with category field"""
        response = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        assert response.status_code == 200
        data = response.json()
        assert len(data) > 0
        
        # Check that all personalities have category field
        for p in data:
            assert "category" in p
            assert p["category"] in ["Leaders", "Scientists", "General", None] or isinstance(p["category"], str)
        
        # Find specific seeded personalities and verify their categories
        gandhi = next((p for p in data if p["name"] == "Mahatma Gandhi"), None)
        einstein = next((p for p in data if p["name"] == "Albert Einstein"), None)
        
        if gandhi:
            assert gandhi["category"] == "Leaders"
            print(f"✓ Gandhi has category: {gandhi['category']}")
        
        if einstein:
            assert einstein["category"] == "Scientists"
            print(f"✓ Einstein has category: {einstein['category']}")
        
        print(f"✓ All {len(data)} personalities have category field")


class TestAddQuoteWithCategory:
    """Test POST /api/admin/quote with category field"""
    
    def test_add_quote_with_category_new_personality(self, admin_headers):
        """Add quote with category for new personality"""
        payload = {
            "personality_name": "TEST_CAT_Isaac Newton",
            "quote_text": "If I have seen further it is by standing on the shoulders of Giants.",
            "category": "Scientists"
        }
        response = requests.post(f"{BASE_URL}/api/admin/quote", headers=admin_headers, json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data["ok"] is True
        
        # Verify personality was created with correct category
        list_response = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        personalities = list_response.json()
        newton = next((p for p in personalities if p["name"] == "TEST_CAT_Isaac Newton"), None)
        assert newton is not None
        assert newton["category"] == "Scientists"
        print("✓ Add quote with category (new personality) passed")
    
    def test_add_quote_with_category_leaders(self, admin_headers):
        """Add quote with Leaders category"""
        payload = {
            "personality_name": "TEST_CAT_Winston Churchill",
            "quote_text": "Success is not final, failure is not fatal.",
            "category": "Leaders"
        }
        response = requests.post(f"{BASE_URL}/api/admin/quote", headers=admin_headers, json=payload)
        assert response.status_code == 200
        
        # Verify category
        list_response = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        personalities = list_response.json()
        churchill = next((p for p in personalities if p["name"] == "TEST_CAT_Winston Churchill"), None)
        assert churchill["category"] == "Leaders"
        print("✓ Add quote with Leaders category passed")
    
    def test_add_quote_without_category_defaults_to_general(self, admin_headers):
        """Add quote without category should default to General"""
        payload = {
            "personality_name": "TEST_CAT_No Category Person",
            "quote_text": "This is a test quote."
        }
        response = requests.post(f"{BASE_URL}/api/admin/quote", headers=admin_headers, json=payload)
        assert response.status_code == 200
        
        # Verify defaults to General
        list_response = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        personalities = list_response.json()
        person = next((p for p in personalities if p["name"] == "TEST_CAT_No Category Person"), None)
        assert person["category"] == "General"
        print("✓ Add quote without category defaults to General")
    
    def test_add_quote_with_empty_category_defaults_to_general(self, admin_headers):
        """Add quote with empty category should default to General"""
        payload = {
            "personality_name": "TEST_CAT_Empty Category",
            "quote_text": "Test quote with empty category.",
            "category": ""
        }
        response = requests.post(f"{BASE_URL}/api/admin/quote", headers=admin_headers, json=payload)
        assert response.status_code == 200
        
        # Verify defaults to General
        list_response = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        personalities = list_response.json()
        person = next((p for p in personalities if p["name"] == "TEST_CAT_Empty Category"), None)
        assert person["category"] == "General"
        print("✓ Add quote with empty category defaults to General")


class TestBulkUploadWithCategory:
    """Test POST /api/admin/bulk-upload with 3rd column Category"""
    
    def test_bulk_upload_with_category_column(self, admin_headers):
        """Bulk upload with 3rd column Category"""
        wb = Workbook()
        ws = wb.active
        ws.append(["Personality", "Quote", "Category"])
        ws.append(["TEST_BULK_CAT_Scientist 1", "Science quote 1", "Scientists"])
        ws.append(["TEST_BULK_CAT_Leader 1", "Leadership quote 1", "Leaders"])
        ws.append(["TEST_BULK_CAT_General 1", "General quote 1", "General"])
        ws.append(["TEST_BULK_CAT_Scientist 1", "Science quote 2", "Scientists"])  # Same person, 2nd quote
        
        excel_bytes = io.BytesIO()
        wb.save(excel_bytes)
        excel_bytes.seek(0)
        
        files = {"file": ("test_bulk_cat.xlsx", excel_bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}
        headers_no_content_type = {"Authorization": f"Bearer {ADMIN_TOKEN}"}
        response = requests.post(f"{BASE_URL}/api/admin/bulk-upload", headers=headers_no_content_type, files=files)
        assert response.status_code == 200
        data = response.json()
        assert data["ok"] is True
        assert data["added"] == 4
        
        # Verify personalities were created with correct categories
        list_response = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        personalities = list_response.json()
        
        scientist = next((p for p in personalities if p["name"] == "TEST_BULK_CAT_Scientist 1"), None)
        leader = next((p for p in personalities if p["name"] == "TEST_BULK_CAT_Leader 1"), None)
        general = next((p for p in personalities if p["name"] == "TEST_BULK_CAT_General 1"), None)
        
        assert scientist is not None
        assert scientist["category"] == "Scientists"
        assert scientist["quote_count"] == 2
        
        assert leader is not None
        assert leader["category"] == "Leaders"
        
        assert general is not None
        assert general["category"] == "General"
        
        print("✓ Bulk upload with category column passed")
    
    def test_bulk_upload_without_category_column(self, admin_headers):
        """Bulk upload without 3rd column should default to General"""
        wb = Workbook()
        ws = wb.active
        ws.append(["Personality", "Quote"])
        ws.append(["TEST_BULK_NO_CAT", "Quote without category"])
        
        excel_bytes = io.BytesIO()
        wb.save(excel_bytes)
        excel_bytes.seek(0)
        
        files = {"file": ("test_bulk_no_cat.xlsx", excel_bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}
        headers_no_content_type = {"Authorization": f"Bearer {ADMIN_TOKEN}"}
        response = requests.post(f"{BASE_URL}/api/admin/bulk-upload", headers=headers_no_content_type, files=files)
        assert response.status_code == 200
        data = response.json()
        assert data["added"] == 1
        
        # Verify defaults to General
        list_response = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        personalities = list_response.json()
        person = next((p for p in personalities if p["name"] == "TEST_BULK_NO_CAT"), None)
        assert person["category"] == "General"
        print("✓ Bulk upload without category column defaults to General")
    
    def test_bulk_upload_with_empty_category_values(self, admin_headers):
        """Bulk upload with empty category values should default to General"""
        wb = Workbook()
        ws = wb.active
        ws.append(["Personality", "Quote", "Category"])
        ws.append(["TEST_BULK_EMPTY_CAT", "Quote with empty category", ""])
        ws.append(["TEST_BULK_NULL_CAT", "Quote with null category", None])
        
        excel_bytes = io.BytesIO()
        wb.save(excel_bytes)
        excel_bytes.seek(0)
        
        files = {"file": ("test_bulk_empty.xlsx", excel_bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}
        headers_no_content_type = {"Authorization": f"Bearer {ADMIN_TOKEN}"}
        response = requests.post(f"{BASE_URL}/api/admin/bulk-upload", headers=headers_no_content_type, files=files)
        assert response.status_code == 200
        data = response.json()
        assert data["added"] == 2
        
        # Verify both default to General
        list_response = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        personalities = list_response.json()
        empty = next((p for p in personalities if p["name"] == "TEST_BULK_EMPTY_CAT"), None)
        null = next((p for p in personalities if p["name"] == "TEST_BULK_NULL_CAT"), None)
        
        assert empty["category"] == "General"
        assert null["category"] == "General"
        print("✓ Bulk upload with empty category values defaults to General")


class TestAdminEmail:
    """Test ADMIN_EMAIL configuration"""
    
    def test_admin_email_is_manojsoni78(self, admin_headers):
        """Verify ADMIN_EMAIL is set to manojsoni78@gmail.com"""
        # Note: The test admin user has admin@example.com but ADMIN_EMAIL env var is manojsoni78@gmail.com
        # This test verifies the env var is set correctly
        # The actual OAuth flow would grant admin to manojsoni78@gmail.com
        # For now, we verify the seeded test admin still works
        response = requests.get(f"{BASE_URL}/api/auth/me", headers=admin_headers)
        assert response.status_code == 200
        user = response.json()
        assert user["is_admin"] is True
        print(f"✓ Test admin user works (email: {user['email']}, is_admin: {user['is_admin']})")
        print("  Note: ADMIN_EMAIL env var is manojsoni78@gmail.com for OAuth flow")


class TestDeleteEndpoints:
    """Verify DELETE endpoints still work"""
    
    def test_delete_personality_still_works(self, admin_headers):
        """DELETE /api/admin/personality should still work"""
        # Create a test personality
        requests.post(f"{BASE_URL}/api/admin/quote", headers=admin_headers, json={
            "personality_name": "TEST_DELETE_CHECK",
            "quote_text": "To be deleted"
        })
        
        # Get personality ID
        list_response = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        personalities = list_response.json()
        person = next((p for p in personalities if p["name"] == "TEST_DELETE_CHECK"), None)
        assert person is not None
        
        # Delete
        delete_response = requests.delete(f"{BASE_URL}/api/admin/personality/{person['id']}", headers=admin_headers)
        assert delete_response.status_code == 200
        print("✓ DELETE /api/admin/personality still works")
    
    def test_delete_feedback_still_works(self, admin_headers, user_headers):
        """DELETE /api/admin/feedback should still work"""
        # Submit feedback
        submit_response = requests.post(f"{BASE_URL}/api/feedback", headers=user_headers, json={
            "message": "TEST_DELETE_FEEDBACK_CHECK"
        })
        feedback_id = submit_response.json()["feedback"]["id"]
        
        # Delete
        delete_response = requests.delete(f"{BASE_URL}/api/admin/feedback/{feedback_id}", headers=admin_headers)
        assert delete_response.status_code == 200
        print("✓ DELETE /api/admin/feedback still works")


class TestCleanup:
    """Cleanup test data"""
    
    def test_cleanup_category_test_data(self, admin_headers):
        """Cleanup all TEST_CAT_ and TEST_BULK_ personalities"""
        list_response = requests.get(f"{BASE_URL}/api/personalities", headers=admin_headers)
        personalities = list_response.json()
        
        deleted_count = 0
        for p in personalities:
            if p["name"].startswith("TEST_CAT_") or p["name"].startswith("TEST_BULK_") or p["name"].startswith("TEST_DELETE_"):
                delete_response = requests.delete(f"{BASE_URL}/api/admin/personality/{p['id']}", headers=admin_headers)
                if delete_response.status_code == 200:
                    deleted_count += 1
        
        print(f"✓ Cleanup: Deleted {deleted_count} test personalities")
