import secrets

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from ...db.session import get_db
from ...models.models import User, UserPreference
from ...schemas.schemas import (
    RegisterIn,
    LoginIn,
    TokenOut,
    UserOut,
    ProfileUpdate,
    ChangePasswordIn,
    GuestIn,
)
from ...core.security import hash_password, verify_password, create_access_token
from ...dependencies.auth import get_current_user

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _get_or_create_guest(db: Session, email: str) -> User:
    # Concurrent bootstraps for the same guest id can both miss the lookup
    # and insert; the unique constraint rejects the loser, so retry.
    for _ in range(3):
        user = db.query(User).filter(User.email == email).first()
        if user is not None:
            return user
        user = User(email=email, full_name="Guest", hashed_password=hash_password(secrets.token_urlsafe(32)))
        db.add(user)
        try:
            db.flush()
            db.add(UserPreference(user_id=user.id))
            db.commit()
            db.refresh(user)
            return user
        except IntegrityError:
            db.rollback()
    raise HTTPException(status_code=500, detail="Could not create guest session")


@router.post("/register", response_model=TokenOut, status_code=201)
def register(payload: RegisterIn, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(400, "Email already registered")
    user = User(email=payload.email, full_name=payload.full_name, hashed_password=hash_password(payload.password))
    db.add(user)
    db.flush()
    db.add(UserPreference(user_id=user.id))
    db.commit()
    db.refresh(user)
    return {"access_token": create_access_token(user.email)}


@router.post("/login", response_model=TokenOut)
def login(payload: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(401, "Invalid email or password")
    return {"access_token": create_access_token(user.email)}


@router.post("/guest", response_model=TokenOut)
def guest(payload: GuestIn | None = None, db: Session = Depends(get_db)):
    guest_id = payload.guest_id if payload else secrets.token_hex(8)
    email = f"guest+{guest_id}@guest.local"
    user = _get_or_create_guest(db, email)
    return {"access_token": create_access_token(user.email)}


@router.post("/logout")
def logout():
    return {"detail": "Logged out (client should discard token)"}


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.put("/profile", response_model=UserOut)
def update_profile(payload: ProfileUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if payload.full_name is not None:
        user.full_name = payload.full_name
    db.commit(); db.refresh(user)
    return user


@router.put("/change-password")
def change_password(payload: ChangePasswordIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not verify_password(payload.current_password, user.hashed_password):
        raise HTTPException(400, "Current password is incorrect")
    user.hashed_password = hash_password(payload.new_password)
    db.commit()
    return {"detail": "Password updated"}
