
# Import FastAPI components
from fastapi import APIRouter, Depends, HTTPException, status

# Import SQLAlchemy database session
from sqlalchemy.orm import Session

# Import password hashing functionality
from pwdlib import PasswordHash

# Import database dependency
from app.database import get_db

# Import user database model
from app.models.user import User

# Import request and response schemas
from app.schemas.user import UserCreate, UserResponse

from datetime import datetime, timedelta, timezone
from jose import jwt
from app.schemas.user import UserLogin
from app.config import settings


# Create an authentication router
router = APIRouter(prefix="/api/auth", tags=["Authentication"])

# Configure Argon2 password hashing
password_hash = PasswordHash.recommended()


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register_user(
    user_data: UserCreate,
    db: Session = Depends(get_db)
):
    """
    Register a new user.

    Steps:
    1. Check whether the email already exists.
    2. Hash the user's password.
    3. Create a new user record.
    4. Save the user in the database.
    5. Return safe user information.
    """

    # Check whether the email is already registered
    existing_user = db.query(User).filter(
        User.email == user_data.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered"
        )

    # Hash the password before storing it
    hashed_password = password_hash.hash(user_data.password)

    # Create a new user database object
    new_user = User(
        name=user_data.name,
        email=user_data.email,
        hashed_password=hashed_password,
        role="user"
    )

    try:
        # Add the user to the database session
        db.add(new_user)

        # Save changes to the database
        db.commit()

        # Refresh to obtain the generated user ID
        db.refresh(new_user)

        return new_user

    except Exception:
        # Undo database changes if something goes wrong
        db.rollback()
        raise




def create_access_token(data: dict):
    # Copy the user information
    to_encode = data.copy()

    # Set token expiration time
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    to_encode.update({"exp": expire})

    # Generate JWT token
    encoded_jwt = jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return encoded_jwt


@router.post("/login")
def login_user(
    login_data: UserLogin,
    db: Session = Depends(get_db)
):
    # Find user using email
    user = db.query(User).filter(
        User.email == login_data.email
    ).first()

    # Check email and password
    if not user or not password_hash.verify(
        login_data.password,
        user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    # Generate access token
   # Generate access token
    access_token = create_access_token(
        data={"sub": str(user.id), "role": user.role}
    )

    # Return the token
    return {
        "access_token": access_token,
        "token_type": "bearer"
    }
def create_access_token(data: dict):
    # Copy the user information
    to_encode = data.copy()

    # Calculate token expiration
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )

    to_encode.update({"exp": expire})

    # Generate signed JWT
    encoded_jwt = jwt.encode(
        to_encode,
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM
    )

    return encoded_jwt

from app.auth_dependencies import get_current_user
@router.get("/me", response_model=UserResponse)
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user

