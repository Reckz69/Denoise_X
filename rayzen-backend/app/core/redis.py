import redis.asyncio as redis
from typing import Optional
import json
from .config import settings


class RedisClient:
    def __init__(self):
        self.redis: Optional[redis.Redis] = None
    
    async def connect(self):
        self.redis = redis.Redis(
            host=settings.REDIS_HOST,
            port=settings.REDIS_PORT,
            db=settings.REDIS_DB,
            password=settings.REDIS_PASSWORD,
            decode_responses=True
        )
    
    async def disconnect(self):
        if self.redis:
            await self.redis.close()
    
    async def set_cache(self, key: str, value: dict, expire: int = 3600) -> bool:
        if not self.redis:
            return False
        await self.redis.setex(key, expire, json.dumps(value))
        return True
    
    async def get_cache(self, key: str) -> Optional[dict]:
        if not self.redis:
            return None
        data = await self.redis.get(key)
        if data:
            return json.loads(data)
        return None
    
    async def delete_cache(self, key: str) -> bool:
        if not self.redis:
            return False
        await self.redis.delete(key)
        return True
    
    async def set_session(self, user_id: str, session_data: dict, expire: int = 86400) -> bool:
        if not self.redis:
            return False
        key = f"session:{user_id}"
        await self.redis.setex(key, expire, json.dumps(session_data))
        return True
    
    async def get_session(self, user_id: str) -> Optional[dict]:
        if not self.redis:
            return None
        key = f"session:{user_id}"
        data = await self.redis.get(key)
        if data:
            return json.loads(data)
        return None
    
    async def delete_session(self, user_id: str) -> bool:
        if not self.redis:
            return False
        key = f"session:{user_id}"
        await self.redis.delete(key)
        return True
    
    async def store_image_metadata(self, image_id: str, metadata: dict, expire: int = 86400 * 7) -> bool:
        if not self.redis:
            return False
        key = f"image:{image_id}"
        await self.redis.setex(key, expire, json.dumps(metadata))
        return True
    
    async def get_image_metadata(self, image_id: str) -> Optional[dict]:
        if not self.redis:
            return None
        key = f"image:{image_id}"
        data = await self.redis.get(key)
        if data:
            return json.loads(data)
        return None
    
    async def get_user_images(self, user_id: str) -> list:
        if not self.redis:
            return []
        pattern = f"images:{user_id}:*"
        keys = []
        async for key in self.redis.scan_iter(match=pattern):
            keys.append(key)
        if not keys:
            return []
        values = await self.redis.mget(keys)
        return [json.loads(v) for v in values if v]
    
    async def add_user_image(self, user_id: str, image_id: str, image_data: dict) -> bool:
        if not self.redis:
            return False
        key = f"images:{user_id}:{image_id}"
        await self.redis.setex(key, 86400 * 30, json.dumps(image_data))
        return True
    
    async def remove_user_image(self, user_id: str, image_id: str) -> bool:
        if not self.redis:
            return False
        key = f"images:{user_id}:{image_id}"
        await self.redis.delete(key)
        return True


redis_client = RedisClient()
