"""Permission rules shared by every PrintNest API app."""

from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsStaffOrReadOnly(BasePermission):
    """Anyone may read (GET); only staff may create, change or delete."""

    def has_permission(self, request, view):
        """Allow safe methods for everyone and the rest for staff users."""
        if request.method in SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_staff)


def is_staff(user):
    """Return True if this user is logged in and a staff member."""
    return bool(user and user.is_authenticated and user.is_staff)
