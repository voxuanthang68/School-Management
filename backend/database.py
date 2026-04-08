import os
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "school_management")

client = MongoClient(MONGODB_URL)
db = client[MONGO_DB_NAME]

# Collections
users_collection = db["users"]
subjects_collection = db["subjects"]
classes_collection = db["classes"]
grades_collection = db["grades"]
posts_collection = db["posts"]
notifications_collection = db["notifications"]

# Create indexes (e.g., unique email)
users_collection.create_index("email", unique=True)
