from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.core import settings, redis_client, Base, engine
from app.api import auth_router, images_router, feedback_router
from app.core.database import engine, Base
from app.models import models  # import your models

Base.metadata.create_all(bind=engine)

@asynccontextmanager
async def lifespan(app: FastAPI):
    await redis_client.connect()
    Base.metadata.create_all(bind=engine)
    yield
    await redis_client.disconnect()


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    openapi_url=f"{settings.API_PREFIX}/openapi.json",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix=settings.API_PREFIX)
app.include_router(images_router, prefix=settings.API_PREFIX)
app.include_router(feedback_router, prefix=settings.API_PREFIX)


@app.get("/")
async def root():
    return {"message": "Rayzen API", "version": settings.VERSION}


@app.get("/health")
async def health_check():
    return {"status": "healthy"}


@app.get(f"{settings.API_PREFIX}/health")
async def api_health():
    return {"status": "healthy", "redis": "connected"}
