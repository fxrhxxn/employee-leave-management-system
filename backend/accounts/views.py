from django.contrib.auth import authenticate, login, logout
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.parsers import JSONParser
from rest_framework.permissions import AllowAny
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response
from rest_framework.views import APIView


class LoginInput(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(trim_whitespace=False, write_only=True)

    def to_internal_value(self, data):
        if not isinstance(data, dict) or any(
            not isinstance(data.get(field), str) for field in ("username", "password")
        ):
            raise serializers.ValidationError(
                {"non_field_errors": ["Username and password must be strings."]}
            )
        return super().to_internal_value(data)


def user_data(user):
    return {"id": user.pk, "username": user.username, "role": user.role}


@method_decorator(never_cache, name="dispatch")
@method_decorator(csrf_protect, name="dispatch")
class AuthView(APIView):
    # Explicit protection is essential: DRF session authentication alone does
    # not enforce CSRF for anonymous login requests.
    parser_classes = [JSONParser]
    renderer_classes = [JSONRenderer]


class CsrfView(AuthView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"csrfToken": get_token(request)})


class LoginView(AuthView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginInput(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = authenticate(request, **serializer.validated_data)
        if user is None:
            raise AuthenticationFailed("Invalid username or password.")
        login(request, user)
        # login() rotates the CSRF secret. Return a token for the new secret.
        return Response({"user": user_data(user), "csrfToken": get_token(request)})


class MeView(AuthView):
    def get(self, request):
        return Response({"user": user_data(request.user)})


class LogoutView(AuthView):
    def post(self, request):
        logout(request)
        return Response({"detail": "Logged out."})
