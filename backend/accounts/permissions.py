from rest_framework.permissions import IsAuthenticated

from .models import User


class IsEmployee(IsAuthenticated):
    def has_permission(self, request, view):
        return (
            super().has_permission(request, view)
            and request.user.role == User.Role.EMPLOYEE
        )


class IsManager(IsAuthenticated):
    def has_permission(self, request, view):
        return (
            super().has_permission(request, view)
            and request.user.role == User.Role.MANAGER
        )
