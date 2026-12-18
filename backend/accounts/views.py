"""API views for accounts: register, login, refresh, logout, "me" and passwords."""

from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .passwords import send_reset_link, set_new_password
from .serializers import (
    ChangePasswordSerializer,
    LoginSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    RegisterSerializer,
    UserSerializer,
    tokens_for,
)


class RegisterView(generics.CreateAPIView):
    """POST /api/auth/register/ - create a customer account and log it in."""

    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def create(self, request, *args, **kwargs):
        """Save the user and answer with the user and fresh tokens (201)."""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        body = {"user": UserSerializer(user).data, **tokens_for(user)}
        return Response(body, status=status.HTTP_201_CREATED)


class LoginView(TokenObtainPairView):
    """POST /api/auth/login/ - {email, password} gives {access, refresh, user}."""

    serializer_class = LoginSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"


class RefreshView(TokenRefreshView):
    """POST /api/auth/refresh/ - {refresh} gives a new {access, refresh}."""


class LogoutView(APIView):
    """POST /api/auth/logout/ - block the refresh token so it can't be used again."""

    permission_classes = [permissions.AllowAny]
    # No token check here: an expired access token must not stop a logout.
    authentication_classes = []

    def post(self, request):
        """Blacklist the given refresh token; answer 204 when done."""
        token = request.data.get("refresh")
        if not token:
            return Response({"refresh": ["This field is required."]}, status=status.HTTP_400_BAD_REQUEST)
        try:
            RefreshToken(token).blacklist()
        except TokenError:
            return Response({"detail": "Token is invalid or expired."}, status=status.HTTP_400_BAD_REQUEST)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(generics.RetrieveUpdateAPIView):
    """GET / PATCH /api/auth/me/ - the logged-in user's own profile."""

    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "patch", "head", "options"]

    def get_object(self):
        """Always the user who sent the request."""
        return self.request.user


class PasswordResetRequestView(APIView):
    """POST /api/auth/password-reset/ - {email}: email a reset link.

    Always the same answer, so it never tells whether an account exists.
    """

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        """Send the link (if the account exists) and answer 200."""
        body = PasswordResetRequestSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        send_reset_link(body.validated_data["email"])
        return Response({"detail": "If an account uses that email, we sent it a link to reset the password."})


class PasswordResetConfirmView(APIView):
    """POST /api/auth/password-reset/confirm/ - {uid, token, password}: set a new password."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        """Check the link, save the password, log out every device."""
        body = PasswordResetConfirmSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        set_new_password(body.validated_data["user"], body.validated_data["password"])
        return Response({"detail": "Password changed. You can log in with the new password now."})


class ChangePasswordView(APIView):
    """POST /api/auth/change-password/ - {current_password, new_password}.

    Other devices are logged out; this one gets fresh tokens.
    """

    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        """Check the current password, save the new one, answer with new tokens."""
        body = ChangePasswordSerializer(data=request.data, context={"request": request})
        body.is_valid(raise_exception=True)
        set_new_password(request.user, body.validated_data["new_password"])
        return Response({"detail": "Password changed.", **tokens_for(request.user)})
