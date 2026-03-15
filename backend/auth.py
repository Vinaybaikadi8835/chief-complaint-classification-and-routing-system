# backend/auth.py

from datetime import datetime, timedelta
from typing import Optional

from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

from database import get_connection
import os
from dotenv import load_dotenv
load_dotenv()

# ─── Config ───────────────────────────────────────────────────
SECRET_KEY = os.getenv("SECRET_KEY", "fallback_key")
ALGORITHM       = "HS256"
TOKEN_EXPIRE_MIN = 60 * 8   # 8 hours

pwd_context     = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme   = OAuth2PasswordBearer(tokenUrl="/admin/login")


# ─── Password helpers ─────────────────────────────────────────
def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def hash_password(plain: str) -> str:
    return pwd_context.hash(plain)


# ─── Token helpers ────────────────────────────────────────────
def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire    = datetime.utcnow() + (expires_delta or timedelta(minutes=TOKEN_EXPIRE_MIN))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        raise HTTPException(
            status_code = status.HTTP_401_UNAUTHORIZED,
            detail      = "Invalid or expired token",
            headers     = {"WWW-Authenticate": "Bearer"},
        )


# ─── DB: get admin by username ────────────────────────────────
def get_admin_by_username(username: str) -> Optional[dict]:
    conn   = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT admin_id, username, password, full_name FROM admins WHERE username = %s",
        (username,)
    )
    row = cursor.fetchone()
    conn.close()
    if row is None:
        return None
    return {
        "admin_id"  : row[0],
        "username"  : row[1],
        "password"  : row[2],
        "full_name" : row[3],
    }


# ─── Dependency: require valid admin JWT ──────────────────────
def require_admin(token: str = Depends(oauth2_scheme)) -> dict:
    payload  = decode_token(token)
    username = payload.get("sub")
    if not username:
        raise HTTPException(
            status_code = status.HTTP_401_UNAUTHORIZED,
            detail      = "Invalid token payload",
        )
    admin = get_admin_by_username(username)
    if not admin:
        raise HTTPException(
            status_code = status.HTTP_401_UNAUTHORIZED,
            detail      = "Admin not found",
        )
    return admin