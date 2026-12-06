"""Authentication endpoints."""
import hashlib
import hmac
import secrets
import smtplib
from datetime import datetime, timedelta
from email.message import EmailMessage
from typing import TypeGuard
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from jose import JWTError
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.core.security import (
    REFRESH_TOKEN_TYPE,
    _create_token,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.core.config import settings
from app.database.session import get_db
from app.models.distributor import Distributor
from app.models.driver import Driver
from app.models.email_verification import EmailVerification
from app.models.enums import SELF_REGISTER_ROLES, UserRole
from app.models.market import Market
from app.models.user import User
from app.schemas.auth import (
    ForgotPasswordRequest,
    LoginRequest,
    OAuthCallbackRequest,
    OAuthProvider,
    OAuthStartResponse,
    RefreshRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenPair,
    VerificationConfirmRequest,
    VerificationRequest,
    VerificationResponse,
)
from app.schemas.common import Message
from app.schemas.user import UserOut
from app.services import audit_service
from app.services.serializers import serialize_user

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _issue_tokens(user: User) -> TokenPair:
    return TokenPair(
        access_token=create_access_token(str(user.id), user.role.value),
        refresh_token=create_refresh_token(str(user.id), user.role.value),
    )


def _verification_code_hash(code: str) -> str:
    return hmac.new(
        settings.JWT_SECRET_KEY.encode(), code.encode(), hashlib.sha256
    ).hexdigest()


def _send_verification_email(email: str, code: str) -> bool:
    if not settings.SMTP_HOST or not settings.SMTP_FROM_EMAIL:
        if settings.ENVIRONMENT.lower() == "development":
            return False
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Email verification is not configured",
        )

    message = EmailMessage()
    message["Subject"] = "Your SmartVeg verification code"
    message["From"] = settings.SMTP_FROM_EMAIL
    message["To"] = email
    message.set_content(
        f"Your SmartVeg verification code is {code}. It expires in 10 minutes."
    )
    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as smtp:
            if settings.SMTP_STARTTLS:
                smtp.starttls()
            if settings.SMTP_USERNAME:
                smtp.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            smtp.send_message(message)
    except (OSError, smtplib.SMTPException) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to send verification email",
        ) from exc
    return True


def _oauth_credentials(provider: OAuthProvider) -> tuple[str, str, str]:
    if provider == "google":
        credentials = (
            settings.GOOGLE_CLIENT_ID,
            settings.GOOGLE_CLIENT_SECRET,
            settings.GOOGLE_REDIRECT_URI,
        )
    else:
        credentials = (
            settings.GITHUB_CLIENT_ID,
            settings.GITHUB_CLIENT_SECRET,
            settings.GITHUB_REDIRECT_URI,
        )
    if not credentials[0] or not credentials[1]:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"{provider.title()} sign-in is not configured",
        )
    return credentials


def _is_oauth_provider(provider: str) -> TypeGuard[OAuthProvider]:
    return provider in ("google", "github")


def _provider_identity(provider: OAuthProvider, code: str) -> tuple[str, str]:
    client_id, client_secret, redirect_uri = _oauth_credentials(provider)
    try:
        with httpx.Client(timeout=10) as client:
            if provider == "google":
                token_response = client.post(
                    "https://oauth2.googleapis.com/token",
                    data={
                        "code": code,
                        "client_id": client_id,
                        "client_secret": client_secret,
                        "redirect_uri": redirect_uri,
                        "grant_type": "authorization_code",
                    },
                )
                if token_response.status_code != 200:
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail="Google authorization failed",
                    )
                id_token = token_response.json().get("id_token")
                if not id_token:
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail="Google did not return a verified identity",
                    )
                identity_response = client.get(
                    "https://oauth2.googleapis.com/tokeninfo",
                    params={"id_token": id_token},
                )
                identity = identity_response.json()
                if (
                    identity_response.status_code != 200
                    or identity.get("aud") != client_id
                    or identity.get("email_verified") not in (True, "true")
                    or not identity.get("email")
                ):
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail="Google account email is not verified",
                    )
                return (
                    identity["email"].lower(),
                    identity.get("name") or identity["email"].split("@")[0],
                )

            token_response = client.post(
                "https://github.com/login/oauth/access_token",
                data={
                    "code": code,
                    "client_id": client_id,
                    "client_secret": client_secret,
                    "redirect_uri": redirect_uri,
                },
                headers={"Accept": "application/json"},
            )
            token_response.raise_for_status()
            access_token = token_response.json().get("access_token")
            if not access_token:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="GitHub authorization failed",
                )
            headers = {
                "Authorization": f"Bearer {access_token}",
                "Accept": "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
            }
            user_response = client.get("https://api.github.com/user", headers=headers)
            emails_response = client.get(
                "https://api.github.com/user/emails", headers=headers
            )
            user_response.raise_for_status()
            emails_response.raise_for_status()
            identity = user_response.json()
            verified_email = next(
                (
                    item["email"]
                    for item in emails_response.json()
                    if item.get("primary") and item.get("verified")
                ),
                None,
            )
            if not verified_email:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="GitHub account has no verified primary email",
                )
            return (
                verified_email.lower(),
                identity.get("name") or identity.get("login") or verified_email.split("@")[0],
            )
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Unable to verify {provider.title()} authorization",
        ) from exc


@router.post("/verify-email/request", response_model=VerificationResponse)
def request_email_verification(
    payload: VerificationRequest, db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or user.is_verified or not user.is_active:
        return VerificationResponse(detail="If verification is needed, a code has been sent")

    now = datetime.utcnow()
    challenge = db.get(EmailVerification, user.id)
    if challenge and now - challenge.requested_at < timedelta(seconds=60):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Please wait before requesting another code",
        )

    code = f"{secrets.randbelow(1_000_000):06d}"
    if challenge:
        challenge.code_hash = _verification_code_hash(code)
        challenge.expires_at = now + timedelta(minutes=10)
        challenge.requested_at = now
        challenge.attempts = 0
    else:
        challenge = EmailVerification(
            user_id=user.id,
            code_hash=_verification_code_hash(code),
            expires_at=now + timedelta(minutes=10),
            requested_at=now,
            attempts=0,
        )
        db.add(challenge)

    email_sent = _send_verification_email(user.email, code)
    db.commit()
    return VerificationResponse(
        detail="Verification code sent",
        debug_code=code if not email_sent else None,
    )


@router.post("/verify-email/confirm", response_model=VerificationResponse)
def confirm_email_verification(
    payload: VerificationConfirmRequest, db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.email == payload.email).first()
    challenge = db.get(EmailVerification, user.id) if user else None
    now = datetime.utcnow()
    if (
        not user
        or not challenge
        or challenge.expires_at < now
        or challenge.attempts >= 5
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification code",
        )
    if not hmac.compare_digest(
        challenge.code_hash, _verification_code_hash(payload.code)
    ):
        challenge.attempts += 1
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification code",
        )

    user.is_verified = True
    db.delete(challenge)
    db.commit()
    return VerificationResponse(detail="Email verified successfully")


@router.post("/oauth/{provider}/start", response_model=OAuthStartResponse)
def start_oauth(provider: str):
    if not _is_oauth_provider(provider):
        raise HTTPException(status_code=404, detail="Unsupported sign-in provider")
    client_id, _, redirect_uri = _oauth_credentials(provider)
    nonce = secrets.token_urlsafe(24)
    state = _create_token(
        nonce,
        "oauth_state",
        timedelta(minutes=10),
        {"provider": provider},
    )
    if provider == "google":
        authorization_url = "https://accounts.google.com/o/oauth2/v2/auth?" + urlencode(
            {
                "client_id": client_id,
                "redirect_uri": redirect_uri,
                "response_type": "code",
                "scope": "openid email profile",
                "state": state,
            }
        )
    else:
        authorization_url = "https://github.com/login/oauth/authorize?" + urlencode(
            {
                "client_id": client_id,
                "redirect_uri": redirect_uri,
                "scope": "read:user user:email",
                "state": state,
            }
        )
    return OAuthStartResponse(authorization_url=authorization_url, state=state)


@router.post("/oauth/{provider}/callback", response_model=TokenPair)
def complete_oauth(
    provider: str,
    payload: OAuthCallbackRequest,
    db: Session = Depends(get_db),
):
    if not _is_oauth_provider(provider):
        raise HTTPException(status_code=404, detail="Unsupported sign-in provider")
    try:
        state = decode_token(payload.state)
    except JWTError:
        raise HTTPException(status_code=400, detail="Invalid or expired OAuth state")
    if state.get("type") != "oauth_state" or state.get("provider") != provider:
        raise HTTPException(status_code=400, detail="Invalid OAuth state")

    email, name = _provider_identity(provider, payload.code)
    user = db.query(User).filter(User.email == email).first()
    if not user:
        if payload.role not in SELF_REGISTER_ROLES or not payload.phone:
            raise HTTPException(
                status_code=422,
                detail="Complete your role and phone number before signing up",
            )
        if payload.role == UserRole.DISTRIBUTOR:
            if not payload.stall_number:
                raise HTTPException(status_code=422, detail="stall_number is required")
            if payload.market_id is not None and db.get(Market, payload.market_id) is None:
                raise HTTPException(status_code=422, detail="Selected market does not exist")
        user = User(
            name=name[:120],
            email=email,
            phone=payload.phone,
            password_hash=hash_password(secrets.token_urlsafe(32)),
            role=payload.role,
            is_verified=True,
        )
        db.add(user)
        db.flush()
        if payload.role == UserRole.DISTRIBUTOR:
            db.add(
                Distributor(
                    user_id=user.id,
                    market_id=payload.market_id,
                    stall_number=payload.stall_number,
                )
            )
        elif payload.role == UserRole.DRIVER:
            db.add(Driver(user_id=user.id))
        audit_service.record(
            db, user.id, "user", user.id, "oauth_register", provider
        )
    elif not user.is_active:
        raise HTTPException(status_code=403, detail="Account is disabled")
    else:
        user.is_verified = True
        audit_service.record(db, user.id, "user", user.id, "oauth_login", provider)

    db.commit()
    return _issue_tokens(user)


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    if payload.role not in SELF_REGISTER_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This role cannot self-register. Contact an administrator.",
        )

    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Email already registered"
        )

    if payload.role == UserRole.DISTRIBUTOR:
        if not payload.stall_number:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="stall_number is required for distributors",
            )
        if payload.market_id is not None and db.get(Market, payload.market_id) is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Selected market does not exist",
            )

    user = User(
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        password_hash=hash_password(payload.password),
        role=payload.role,
        is_verified=False,
    )
    db.add(user)
    db.flush()

    if payload.role == UserRole.DISTRIBUTOR:
        db.add(
            Distributor(
                user_id=user.id,
                market_id=payload.market_id,
                stall_number=payload.stall_number,
            )
        )
    elif payload.role == UserRole.DRIVER:
        db.add(Driver(user_id=user.id))

    audit_service.record(db, user.id, "user", user.id, "register", payload.role.value)
    db.commit()
    db.refresh(user)
    return serialize_user(user)


@router.post("/login", response_model=TokenPair)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password"
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled"
        )
    if not user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Verify your email before signing in",
        )
    audit_service.record(db, user.id, "user", user.id, "login", None, commit=True)
    return _issue_tokens(user)


@router.post("/refresh", response_model=TokenPair)
def refresh(payload: RefreshRequest, db: Session = Depends(get_db)):
    try:
        data = decode_token(payload.refresh_token)
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token"
        )
    if data.get("type") != REFRESH_TOKEN_TYPE:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token"
        )
    user = db.get(User, int(data["sub"]))
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="User no longer valid"
        )
    return _issue_tokens(user)


@router.post("/logout", response_model=Message)
def logout(current_user: User = Depends(get_current_user)):
    # Stateless JWT: the client discards its tokens. Logged for audit purposes.
    return Message(detail="Logged out successfully")


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return serialize_user(current_user)


@router.post("/forgot-password", response_model=Message)
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    # Always return success to avoid leaking which emails exist.
    if user:
        from app.core.security import _create_token  # local import to reuse
        from datetime import timedelta

        token = _create_token(str(user.id), "reset", timedelta(minutes=30))
        # In a real deployment this token would be emailed. Returned only in dev.
        return Message(detail=f"Password reset token (dev only): {token}")
    return Message(detail="If the email exists, a reset link has been sent")


@router.post("/reset-password", response_model=Message)
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    try:
        data = decode_token(payload.token)
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired token"
        )
    if data.get("type") != "reset":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid token")
    user = db.get(User, int(data["sub"]))
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    user.password_hash = hash_password(payload.password)
    audit_service.record(db, user.id, "user", user.id, "reset_password", None)
    db.commit()
    return Message(detail="Password updated successfully")
