from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from datetime import datetime
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests


from ..schemas import UserCreate, UserResponse, Token, UserLogin
from ..services import get_user_by_email, get_user_by_username, create_user, authenticate_user, get_user_by_id, create_oauth_user
from ..core import get_db, get_current_user_required, create_access_token, create_refresh_token, redis_client
from ..core.config import settings

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(user_data: UserCreate, db: Session = Depends(get_db)):
    existing_user = get_user_by_email(db, user_data.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    existing_username = get_user_by_username(db, user_data.username)
    if existing_username:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already taken"
        )
    
    user = create_user(
        db,
        email=user_data.email,
        username=user_data.username,
        password=user_data.password,
        full_name=user_data.full_name
    )
    
    await redis_client.set_session(str(user.id), {
        "email": user.email,
        "username": user.username
    })
    
    return user


@router.post("/login", response_model=Token)
async def login(user_data: UserLogin, db: Session = Depends(get_db)):
    user = authenticate_user(db, user_data.email, user_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inactive user"
        )
    
    access_token = create_access_token(
        data={"sub": str(user.id), "email": user.email, "role": user.role}
    )
    refresh_token = create_refresh_token(
        data={"sub": str(user.id), "email": user.email, "role": user.role}
    )
    
    await redis_client.set_session(str(user.id), {
        "email": user.email,
        "username": user.username,
        "last_login": str(datetime.utcnow())
    })
    
    return {"access_token": access_token, "refresh_token": refresh_token, "token_type": "bearer"}



@router.post("/oauth/google", response_model=Token)
async def oauth_google(request: Request, db: Session = Depends(get_db)):
    try:
        body = await request.json()
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid request body"
        )

    credential = body.get("credential")
    email = body.get("email")
    name = body.get("name")
    google_id = body.get("google_id")

    if credential and settings.GOOGLE_CLIENT_ID:
        try:
            idinfo = id_token.verify_oauth2_token(
                credential,
                google_requests.Request(),
                settings.GOOGLE_CLIENT_ID
            )
            email = idinfo.get("email")
            name = idinfo.get("name")
            google_id = idinfo.get("sub")
        except Exception as e:
            print(f"Google token verification error: {e}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Invalid Google token"
            )
    
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email is required"
        )

    name = name or ""
    google_id = google_id or f"google_{email}" if credential else f"mock_{email}"

    if not email or not google_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not extract user info from Google token"
        )

    # 🔹 Check existing user
    user = get_user_by_email(db, email)

    # 🔹 Create user if not exists
    if not user:
        username = email.split("@")[0]
        base_username = username
        counter = 1

        while get_user_by_username(db, username):
            username = f"{base_username}{counter}"
            counter += 1

        user = create_oauth_user(
            db=db,
            email=email,
            username=username,
            provider="google",
            oauth_id=google_id,
            full_name=name
        )

    # 🔹 Create JWT token
    access_token = create_access_token(
        data={
            "sub": str(user.id),
            "email": user.email,
            "role": user.role
        }
    )
    refresh_token = create_refresh_token(
        data={
            "sub": str(user.id),
            "email": user.email,
            "role": user.role
        }
    )

    # 🔹 Store session in Redis
    await redis_client.set_session(
        str(user.id),
        {
            "email": user.email,
            "username": user.username,
            "provider": "google",
            "last_login": str(datetime.utcnow())
        }
    )

    # 🔹 Return response
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer"
    }



@router.get("/me", response_model=UserResponse)
async def get_current_user_info(
    current_user: dict = Depends(get_current_user_required),
    db: Session = Depends(get_db),  # ✅ FIX
):
    user_id = int(current_user["sub"])
    user = get_user_by_id(db, user_id)

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return user


@router.post("/logout", response_model=dict)
async def logout(current_user: dict = Depends(get_current_user_required)):
    await redis_client.delete_session(current_user["sub"])
    return {"message": "Logged out successfully"}


@router.post("/refresh", response_model=Token)
async def refresh_token(refresh_data: dict, db: Session = Depends(get_db)):
    refresh_token = refresh_data.get("refresh_token")
    if not refresh_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token required"
        )
    
    from ..core.security import decode_token
    payload = decode_token(refresh_token)
    
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token"
        )
    
    user_id = payload.get("sub")
    user = get_user_by_id(db, int(user_id))
    
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive"
        )
    
    new_access_token = create_access_token(
        data={"sub": str(user.id), "email": user.email, "role": user.role}
    )
    new_refresh_token = create_refresh_token(
        data={"sub": str(user.id), "email": user.email, "role": user.role}
    )
    
    return {
        "access_token": new_access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer"
    }
