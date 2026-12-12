
# Import Pydantic validation tools
from pydantic import BaseModel, EmailStr, Field


# Schema for registration requests
class UserCreate(BaseModel):

    name: str = Field(min_length=2, max_length=100)

    email: EmailStr

    password: str = Field(min_length=8, max_length=128)


# Schema for registration responses
class UserResponse(BaseModel):

    id: int
    name: str
    email: EmailStr
    role: str

    # Read data from SQLAlchemy model objects
    model_config = {"from_attributes": True}
#login
class UserLogin(BaseModel):
    email: EmailStr
    password: str
