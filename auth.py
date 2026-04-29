# ============================================================
# services/auth.py — JWT Auth + In-memory user store
# Real app: replace user_db with a real database
# ============================================================

from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import HTTPException, status
import os

# ── Config ──────────────────────────────────────────────────
SECRET_KEY      = os.getenv("JWT_SECRET", "aegis_dev_secret_change_me")
ALGORITHM       = "HS256"
EXPIRE_MINUTES  = int(os.getenv("JWT_EXPIRE_MINUTES", "60"))

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# ── In-memory user database (replace with DB in production) ─
# Pre-seeded demo users so you can log in immediately
user_db: dict = {
    "admin": {
        "username": "admin",
        "email": "admin@aegis.local",
        "hashed_password": pwd_context.hash("admin123"),
        "role": "admin",
        "created_at": datetime.utcnow().isoformat(),
    },
    "analyst": {
        "username": "analyst",
        "email": "analyst@aegis.local",
        "hashed_password": pwd_context.hash("analyst123"),
        "role": "analyst",
        "created_at": datetime.utcnow().isoformat(),
    },
    "viewer": {
        "username": "viewer",
        "email": "viewer@aegis.local",
        "hashed_password": pwd_context.hash("viewer123"),
        "role": "viewer",
        "created_at": datetime.utcnow().isoformat(),
    },
}


# ── Password utils ───────────────────────────────────────────

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


# ── Token creation ───────────────────────────────────────────

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def decode_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )


# ── User operations ──────────────────────────────────────────

def register_user(username: str, email: str, password: str, role: str) -> dict:
    if username in user_db:
        raise HTTPException(status_code=400, detail=f"Username '{username}' already exists")
    user = {
        "username": username,
        "email": email,
        "hashed_password": hash_password(password),
        "role": role,
        "created_at": datetime.utcnow().isoformat(),
    }
    user_db[username] = user
    return user

def authenticate_user(username: str, password: str) -> dict:
    user = user_db.get(username)
    if not user or not verify_password(password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
        )
    return user

def get_current_user(token: str) -> dict:
    payload = decode_token(token)
    username = payload.get("sub")
    user = user_db.get(username)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user
