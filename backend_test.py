import requests
import sys
import json
from datetime import datetime

class BeyondPOSAPITester:
    def __init__(self, base_url="https://484aca76-d8aa-4935-a52d-1e8a48464fe0.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_product_id = None
        self.created_transaction_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, list) and len(response_data) > 0:
                        print(f"   Response: Found {len(response_data)} items")
                    elif isinstance(response_data, dict):
                        if 'access_token' in response_data:
                            print(f"   Response: Login successful for user {response_data.get('user', {}).get('username', 'unknown')}")
                        elif 'id' in response_data:
                            print(f"   Response: Created/Retrieved item with ID: {response_data['id']}")
                        else:
                            print(f"   Response: {list(response_data.keys())}")
                except:
                    print(f"   Response: {response.text[:100]}...")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text}")

            return success, response.json() if response.text else {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_company_info(self):
        """Test company info endpoint (public)"""
        success, response = self.run_test(
            "Company Info",
            "GET",
            "company/info",
            200
        )
        if success:
            expected_fields = ['company_name', 'address', 'phone', 'mobile', 'brand']
            for field in expected_fields:
                if field not in response:
                    print(f"⚠️  Missing field: {field}")
                else:
                    print(f"   {field}: {response[field]}")
        return success

    def test_login(self, username="adminbeyond", password="beyondjakarta2025"):
        """Test login and get token"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"username": username, "password": password}
        )
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user = response['user']
            print(f"   User Role: {self.user.get('role', 'unknown')}")
            print(f"   User ID: {self.user.get('id', 'unknown')}")
            return True
        return False

    def test_auth_me(self):
        """Test getting current user info"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_get_products(self):
        """Test getting all products"""
        success, response = self.run_test(
            "Get Products",
            "GET",
            "products",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} products")
            if len(response) > 0:
                sample_product = response[0]
                print(f"   Sample product: {sample_product.get('name', 'unknown')} (SKU: {sample_product.get('sku', 'unknown')})")
        return success, response

    def test_create_product(self):
        """Test creating a new product (Admin only)"""
        test_product = {
            "sku": f"TEST{datetime.now().strftime('%H%M%S')}",
            "name": "Test Product",
            "description": "Test product for API testing",
            "rental_price_per_day": 5000,
            "stock_available": 50
        }
        
        success, response = self.run_test(
            "Create Product",
            "POST",
            "products",
            200,
            data=test_product
        )
        
        if success and 'id' in response:
            self.created_product_id = response['id']
            print(f"   Created product ID: {self.created_product_id}")
        
        return success

    def test_update_product(self):
        """Test updating a product (Admin only)"""
        if not self.created_product_id:
            print("⚠️  Skipping update test - no product created")
            return False
            
        update_data = {
            "sku": f"UPDATED{datetime.now().strftime('%H%M%S')}",
            "name": "Updated Test Product",
            "description": "Updated test product",
            "rental_price_per_day": 7500,
            "stock_available": 75
        }
        
        success, response = self.run_test(
            "Update Product",
            "PUT",
            f"products/{self.created_product_id}",
            200,
            data=update_data
        )
        return success

    def test_create_transaction(self, products_data):
        """Test creating a transaction"""
        if not products_data or len(products_data) == 0:
            print("⚠️  Skipping transaction test - no products available")
            return False
            
        # Use first available product for transaction
        first_product = products_data[0]
        
        transaction_data = {
            "items": [
                {
                    "product_id": first_product['id'],
                    "quantity": 2,
                    "days": 3
                }
            ],
            "delivery_fee": 50000,
            "customer_name": "Test Customer",
            "customer_phone": "081234567890",
            "customer_address": "Test Address, Jakarta"
        }
        
        success, response = self.run_test(
            "Create Transaction",
            "POST",
            "transactions",
            200,
            data=transaction_data
        )
        
        if success and 'id' in response:
            self.created_transaction_id = response['id']
            print(f"   Transaction Number: {response.get('transaction_number', 'unknown')}")
            print(f"   Total Amount: Rp {response.get('total_amount', 0):,.0f}")
        
        return success

    def test_get_transactions(self):
        """Test getting all transactions"""
        success, response = self.run_test(
            "Get Transactions",
            "GET",
            "transactions",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} transactions")
        return success

    def test_get_transaction_detail(self):
        """Test getting transaction detail"""
        if not self.created_transaction_id:
            print("⚠️  Skipping transaction detail test - no transaction created")
            return False
            
        success, response = self.run_test(
            "Get Transaction Detail",
            "GET",
            f"transactions/{self.created_transaction_id}",
            200
        )
        return success

    def test_dashboard_summary(self):
        """Test dashboard summary"""
        success, response = self.run_test(
            "Dashboard Summary",
            "GET",
            "dashboard/summary",
            200
        )
        if success:
            print(f"   Monthly Transactions: {response.get('monthly_transactions', 0)}")
            print(f"   Monthly Revenue: Rp {response.get('monthly_revenue', 0):,.0f}")
            print(f"   Total Products: {response.get('total_products', 0)}")
            print(f"   Low Stock Items: {response.get('low_stock_items', 0)}")
        return success

    def test_sales_by_sku(self):
        """Test sales by SKU analytics"""
        success, response = self.run_test(
            "Sales by SKU",
            "GET",
            "dashboard/sales-by-sku",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} SKU sales data")
        return success

    def test_get_users(self):
        """Test getting all users (Admin only)"""
        success, response = self.run_test(
            "Get Users",
            "GET",
            "users",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} users")
        return success

    def test_create_user(self):
        """Test creating a new user (Admin only)"""
        test_user = {
            "username": f"teststaff{datetime.now().strftime('%H%M%S')}",
            "email": "teststaff@beyond.com",
            "full_name": "Test Staff Member",
            "password": "testpassword123",
            "role": "staff"
        }
        
        success, response = self.run_test(
            "Create User",
            "POST",
            "users",
            200,
            data=test_user
        )
        return success

    def test_delete_product(self):
        """Test deleting a product (Admin only)"""
        if not self.created_product_id:
            print("⚠️  Skipping delete test - no product created")
            return False
            
        success, response = self.run_test(
            "Delete Product",
            "DELETE",
            f"products/{self.created_product_id}",
            200
        )
        return success

def main():
    print("🚀 Starting Beyond POS API Testing...")
    print("=" * 60)
    
    tester = BeyondPOSAPITester()
    
    # Test 1: Company Info (Public endpoint)
    tester.test_company_info()
    
    # Test 2: Authentication
    if not tester.test_login():
        print("❌ Login failed, stopping tests")
        return 1
    
    # Test 3: Auth verification
    tester.test_auth_me()
    
    # Test 4: Products
    products_success, products_data = tester.test_get_products()
    
    # Test 5: Product management (Admin only)
    tester.test_create_product()
    tester.test_update_product()
    
    # Test 6: Transactions
    if products_success:
        tester.test_create_transaction(products_data)
        tester.test_get_transactions()
        tester.test_get_transaction_detail()
    
    # Test 7: Dashboard and Analytics
    tester.test_dashboard_summary()
    tester.test_sales_by_sku()
    
    # Test 8: User Management (Admin only)
    tester.test_get_users()
    tester.test_create_user()
    
    # Test 9: Cleanup
    tester.test_delete_product()
    
    # Print final results
    print("\n" + "=" * 60)
    print(f"📊 FINAL RESULTS:")
    print(f"   Tests Run: {tester.tests_run}")
    print(f"   Tests Passed: {tester.tests_passed}")
    print(f"   Success Rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())