from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta
from jose import JWTError, jwt
import bcrypt
from decimal import Decimal


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT configuration
SECRET_KEY = "beyond_jakarta_2025_secret_key_rental_pos"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Create the main app without a prefix
app = FastAPI(title="Beyond Rental POS API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    email: str
    full_name: str
    role: str  # "admin" or "staff"
    created_at: datetime = Field(default_factory=datetime.utcnow)
    is_active: bool = True

class UserCreate(BaseModel):
    username: str
    email: str
    full_name: str
    password: str
    role: str = "staff"

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class Product(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    sku: str
    name: str
    category: str = "Linen"
    description: str = ""
    rental_price_per_day: float
    stock_available: int
    created_at: datetime = Field(default_factory=datetime.utcnow)
    is_active: bool = True

class ProductCreate(BaseModel):
    sku: str
    name: str
    description: str = ""
    rental_price_per_day: float
    stock_available: int

class Transaction(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    transaction_number: str
    items: List[Dict[str, Any]]  # [{"product_id": str, "quantity": int, "days": int, "price": float}]
    subtotal: float
    delivery_fee: float = 0
    tax_rate: float = 0.11  # 11% VAT
    tax_amount: float
    total_amount: float
    customer_name: str = ""
    customer_phone: str = ""
    customer_address: str = ""
    staff_id: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    status: str = "completed"

class TransactionCreate(BaseModel):
    items: List[Dict[str, Any]]
    delivery_fee: float = 0
    customer_name: str = ""
    customer_phone: str = ""
    customer_address: str = ""

# Utility functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = await db.users.find_one({"username": username})
    if user is None:
        raise credentials_exception
    return User(**user)

async def init_default_data():
    # Create default admin user
    admin_exists = await db.users.find_one({"username": "adminbeyond"})
    if not admin_exists:
        admin_user = {
            "id": str(uuid.uuid4()),
            "username": "adminbeyond",
            "email": "admin@beyond.com",
            "full_name": "Beyond Administrator",
            "password": hash_password("beyondjakarta2025"),
            "role": "admin",
            "created_at": datetime.utcnow(),
            "is_active": True
        }
        await db.users.insert_one(admin_user)
    
    # Create sample linen products
    products_count = await db.products.count_documents({})
    if products_count == 0:
        sample_products = [
            {
                "id": str(uuid.uuid4()),
                "sku": "BT001",
                "name": "Bath Towel",
                "category": "Linen",
                "description": "Size: 70 cm x 140 cm, Gramasi: 550 Gsm",
                "rental_price_per_day": 5000,
                "stock_available": 100,
                "created_at": datetime.utcnow(),
                "is_active": True
            },
            {
                "id": str(uuid.uuid4()),
                "sku": "HT001",
                "name": "Hand Towel",
                "category": "Linen",
                "description": "Size: 50 cm x 80 cm, Gramasi: 550 Gsm",
                "rental_price_per_day": 3000,
                "stock_available": 150,
                "created_at": datetime.utcnow(),
                "is_active": True
            },
            {
                "id": str(uuid.uuid4()),
                "sku": "FT001",
                "name": "Face Towel",
                "category": "Linen",
                "description": "Size: 30 cm x 30 cm, Gramasi: 550 Gsm",
                "rental_price_per_day": 2000,
                "stock_available": 200,
                "created_at": datetime.utcnow(),
                "is_active": True
            },
            {
                "id": str(uuid.uuid4()),
                "sku": "BM001",
                "name": "Bath Matt",
                "category": "Linen",
                "description": "Size: 50 cm x 76 cm, Gramasi: 1000 Gsm",
                "rental_price_per_day": 4000,
                "stock_available": 80,
                "created_at": datetime.utcnow(),
                "is_active": True
            },
            {
                "id": str(uuid.uuid4()),
                "sku": "BSK001",
                "name": "Bed Sheet King",
                "category": "Linen",
                "description": "Size: 295 cm x 295 cm, Thread count: 300",
                "rental_price_per_day": 8000,
                "stock_available": 60,
                "created_at": datetime.utcnow(),
                "is_active": True
            },
            {
                "id": str(uuid.uuid4()),
                "sku": "BST001",
                "name": "Bed Sheet Twin",
                "category": "Linen",
                "description": "Size: 205 cm x 295 cm, Thread count: 300",
                "rental_price_per_day": 6000,
                "stock_available": 80,
                "created_at": datetime.utcnow(),
                "is_active": True
            },
            {
                "id": str(uuid.uuid4()),
                "sku": "DCK001",
                "name": "Duvet Cover King",
                "category": "Linen",
                "description": "Size: 255 cm x 270 cm, Thread count: 300",
                "rental_price_per_day": 10000,
                "stock_available": 50,
                "created_at": datetime.utcnow(),
                "is_active": True
            },
            {
                "id": str(uuid.uuid4()),
                "sku": "DCT001",
                "name": "Duvet Cover Twin",
                "category": "Linen",
                "description": "Size: 195 cm x 255 cm, Thread count: 300",
                "rental_price_per_day": 8000,
                "stock_available": 70,
                "created_at": datetime.utcnow(),
                "is_active": True
            },
            {
                "id": str(uuid.uuid4()),
                "sku": "PC001",
                "name": "Pillow Case",
                "category": "Linen",
                "description": "Size: 52 cm x 72 cm, Thread count: 300",
                "rental_price_per_day": 3000,
                "stock_available": 120,
                "created_at": datetime.utcnow(),
                "is_active": True
            },
            {
                "id": str(uuid.uuid4()),
                "sku": "BR001",
                "name": "Bath Robe",
                "category": "Linen",
                "description": "Size: XL",
                "rental_price_per_day": 12000,
                "stock_available": 40,
                "created_at": datetime.utcnow(),
                "is_active": True
            },
            {
                "id": str(uuid.uuid4()),
                "sku": "TC001",
                "name": "Table Cloth",
                "category": "Linen",
                "description": "Size: 120 cm x 120 cm",
                "rental_price_per_day": 6000,
                "stock_available": 90,
                "created_at": datetime.utcnow(),
                "is_active": True
            }
        ]
        await db.products.insert_many(sample_products)

# Authentication routes
@api_router.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    user = await db.users.find_one({"username": user_data.username})
    if not user or not verify_password(user_data.password, user["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password"
        )
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["username"]}, expires_delta=access_token_expires
    )
    
    user_obj = User(**user)
    return {"access_token": access_token, "token_type": "bearer", "user": user_obj}

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# User routes (Admin only)
@api_router.post("/users", response_model=User)
async def create_user(user_data: UserCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    # Check if username already exists
    existing_user = await db.users.find_one({"username": user_data.username})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    user_dict = user_data.dict()
    user_dict["password"] = hash_password(user_dict["password"])
    user_dict["id"] = str(uuid.uuid4())
    user_dict["created_at"] = datetime.utcnow()
    user_dict["is_active"] = True
    
    await db.users.insert_one(user_dict)
    return User(**user_dict)

@api_router.get("/users", response_model=List[User])
async def get_users(current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    users = await db.users.find({"is_active": True}).to_list(1000)
    return [User(**user) for user in users]

# Product routes
@api_router.get("/products", response_model=List[Product])
async def get_products(current_user: User = Depends(get_current_user)):
    products = await db.products.find({"is_active": True}).to_list(1000)
    return [Product(**product) for product in products]

@api_router.post("/products", response_model=Product)
async def create_product(product_data: ProductCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    # Check if SKU already exists
    existing_product = await db.products.find_one({"sku": product_data.sku})
    if existing_product:
        raise HTTPException(status_code=400, detail="SKU already exists")
    
    product_dict = product_data.dict()
    product_dict["id"] = str(uuid.uuid4())
    product_dict["category"] = "Linen"
    product_dict["created_at"] = datetime.utcnow()
    product_dict["is_active"] = True
    
    await db.products.insert_one(product_dict)
    return Product(**product_dict)

@api_router.put("/products/{product_id}", response_model=Product)
async def update_product(product_id: str, product_data: ProductCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    product = await db.products.find_one({"id": product_id})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    update_data = product_data.dict()
    await db.products.update_one({"id": product_id}, {"$set": update_data})
    
    updated_product = await db.products.find_one({"id": product_id})
    return Product(**updated_product)

@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    await db.products.update_one({"id": product_id}, {"$set": {"is_active": False}})
    return {"message": "Product deleted successfully"}

# Transaction routes
@api_router.post("/transactions", response_model=Transaction)
async def create_transaction(transaction_data: TransactionCreate, current_user: User = Depends(get_current_user)):
    # Calculate totals
    subtotal = 0
    processed_items = []
    
    for item in transaction_data.items:
        product = await db.products.find_one({"id": item["product_id"]})
        if not product:
            raise HTTPException(status_code=404, detail=f"Product not found: {item['product_id']}")
        
        if product["stock_available"] < item["quantity"]:
            raise HTTPException(status_code=400, detail=f"Insufficient stock for {product['name']}")
        
        item_total = product["rental_price_per_day"] * item["quantity"] * item["days"]
        subtotal += item_total
        
        processed_items.append({
            "product_id": item["product_id"],
            "product_name": product["name"],
            "sku": product["sku"],
            "quantity": item["quantity"],
            "days": item["days"],
            "price_per_day": product["rental_price_per_day"],
            "total_price": item_total
        })
        
        # Update stock
        await db.products.update_one(
            {"id": item["product_id"]},
            {"$inc": {"stock_available": -item["quantity"]}}
        )
    
    tax_amount = subtotal * 0.11  # 11% VAT
    total_amount = subtotal + transaction_data.delivery_fee + tax_amount
    
    # Generate transaction number
    transaction_count = await db.transactions.count_documents({})
    transaction_number = f"TXN-{datetime.now().strftime('%Y%m%d')}-{transaction_count + 1:04d}"
    
    transaction_dict = {
        "id": str(uuid.uuid4()),
        "transaction_number": transaction_number,
        "items": processed_items,
        "subtotal": subtotal,
        "delivery_fee": transaction_data.delivery_fee,
        "tax_rate": 0.11,
        "tax_amount": tax_amount,
        "total_amount": total_amount,
        "customer_name": transaction_data.customer_name,
        "customer_phone": transaction_data.customer_phone,
        "customer_address": transaction_data.customer_address,
        "staff_id": current_user.id,
        "created_at": datetime.utcnow(),
        "status": "completed"
    }
    
    await db.transactions.insert_one(transaction_dict)
    return Transaction(**transaction_dict)

@api_router.get("/transactions", response_model=List[Transaction])
async def get_transactions(current_user: User = Depends(get_current_user)):
    transactions = await db.transactions.find().sort("created_at", -1).to_list(1000)
    return [Transaction(**transaction) for transaction in transactions]

@api_router.get("/transactions/{transaction_id}", response_model=Transaction)
async def get_transaction(transaction_id: str, current_user: User = Depends(get_current_user)):
    transaction = await db.transactions.find_one({"id": transaction_id})
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return Transaction(**transaction)

# Dashboard and analytics routes
@api_router.get("/dashboard/summary")
async def get_dashboard_summary(current_user: User = Depends(get_current_user)):
    current_month = datetime.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # Monthly transactions
    monthly_transactions = await db.transactions.count_documents({
        "created_at": {"$gte": current_month}
    })
    
    # Monthly revenue
    pipeline = [
        {"$match": {"created_at": {"$gte": current_month}}},
        {"$group": {"_id": None, "total_revenue": {"$sum": "$total_amount"}}}
    ]
    revenue_result = await db.transactions.aggregate(pipeline).to_list(1)
    monthly_revenue = revenue_result[0]["total_revenue"] if revenue_result else 0
    
    # Total products
    total_products = await db.products.count_documents({"is_active": True})
    
    # Low stock items (less than 10)
    low_stock_items = await db.products.count_documents({
        "is_active": True,
        "stock_available": {"$lt": 10}
    })
    
    return {
        "monthly_transactions": monthly_transactions,
        "monthly_revenue": monthly_revenue,
        "total_products": total_products,
        "low_stock_items": low_stock_items
    }

@api_router.get("/dashboard/sales-by-sku")
async def get_sales_by_sku(current_user: User = Depends(get_current_user)):
    pipeline = [
        {"$unwind": "$items"},
        {"$group": {
            "_id": "$items.sku",
            "product_name": {"$first": "$items.product_name"},
            "total_quantity": {"$sum": "$items.quantity"},
            "total_revenue": {"$sum": "$items.total_price"}
        }},
        {"$sort": {"total_revenue": -1}},
        {"$limit": 10}
    ]
    
    sales_data = await db.transactions.aggregate(pipeline).to_list(10)
    return [{
        "sku": item["_id"],
        "product_name": item["product_name"],
        "total_quantity": item["total_quantity"],
        "total_revenue": item["total_revenue"]
    } for item in sales_data]

# Company info endpoint
@api_router.get("/company/info")
async def get_company_info():
    return {
        "company_name": "PT. Adhikara Bangun Abadi",
        "address": "Jl. Raya Narogong KM 11 Bantar Gebang, Bekasi 17151 Indonesia",
        "phone": "021 82622916",
        "mobile": "0857 9313 6896",
        "brand": "Beyond"
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize data on startup
@app.on_event("startup")
async def startup_event():
    await init_default_data()

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)