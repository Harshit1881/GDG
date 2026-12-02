from pymongo import AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase
from app.core.config import settings


class MongoManager:
    client: AsyncMongoClient | None = None
    db: AsyncDatabase | None = None
    last_error: str | None = None


mongo = MongoManager()


async def ensure_indexes() -> None:
    db = mongo.db

    if db is None:
        raise RuntimeError("MongoDB is not connected")

    await db["users"].create_index("email", unique=True)
    await db["preferences"].create_index("owner_id", unique=True)
    await db["tasks"].create_index("owner_id")
    await db["notes"].create_index("owner_id")
    await db["events"].create_index("owner_id")
    await db["documents"].create_index("owner_id")


async def connect_to_mongo() -> None:
    try:
        mongo.client = AsyncMongoClient(settings.MONGODB_URI)
        mongo.db = mongo.client[settings.MONGODB_DB_NAME]
        await mongo.client.admin.command("ping")
        await ensure_indexes()
        mongo.last_error = None
    except Exception as exc:
        mongo.last_error = str(exc)
        if mongo.client is not None:
            await mongo.client.close()
            print("[OK] Connected to MongoDB Atlas!")
        mongo.client = None
        mongo.db = None


async def close_mongo_connection() -> None:
    if mongo.client is not None:
        await mongo.client.close()
        mongo.client = None
        mongo.db = None


def get_db() -> AsyncDatabase:
    if mongo.db is None:
        raise RuntimeError("Database connection is not initialized.")
    return mongo.db