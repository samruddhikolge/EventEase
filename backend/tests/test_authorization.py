
from fastapi import HTTPException
from app.auth_dependencies import require_admin
from app.models.user import User


def test_admin_user_is_authorized():
    admin = User(
        id=1,
        name="Admin",
        email="admin@example.com",
        hashed_password="test_hash",
        role="admin"
    )

    result = require_admin(admin)

    assert result == admin


def test_normal_user_is_forbidden():
    normal_user = User(
        id=2,
        name="Rahul",
        email="rahul@example.com",
        hashed_password="test_hash",
        role="user"
    )

    try:
        require_admin(normal_user)
        assert False, "Normal user should not be authorized"
    except HTTPException as exc:
        assert exc.status_code == 403
        assert exc.detail == "Admin access required"
