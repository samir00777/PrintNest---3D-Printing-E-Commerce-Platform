"""Serializers for the accounts API: register, login and the user profile."""

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import User


class UserSerializer(serializers.ModelSerializer):
    """Public view of a user. Only the name can be changed by the user."""

    class Meta:
        model = User
        fields = ["id", "email", "first_name", "last_name", "is_staff", "date_joined"]
        read_only_fields = ["id", "email", "is_staff", "date_joined"]


class RegisterSerializer(serializers.Serializer):
    """Check a sign-up form and create a customer account."""

    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    # 150 because the email is also used as the username (max 150 characters).
    email = serializers.EmailField(max_length=150)
    password = serializers.CharField(write_only=True, style={"input_type": "password"})

    def validate_email(self, value):
        """Emails are unique, whatever their upper/lower case."""
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return email

    def validate(self, attrs):
        """Run Django's password rules (length, too common, too like the email...)."""
        candidate = User(email=attrs["email"], first_name=attrs["first_name"])
        try:
            validate_password(attrs["password"], user=candidate)
        except DjangoValidationError as error:
            raise serializers.ValidationError({"password": list(error.messages)})
        return attrs

    def create(self, validated_data):
        """Create the user with a hashed password. New users are never staff."""
        return User.objects.create_user(
            username=validated_data["email"],
            email=validated_data["email"],
            password=validated_data["password"],
            first_name=validated_data["first_name"],
            last_name=validated_data.get("last_name", ""),
        )


class LoginSerializer(TokenObtainPairSerializer):
    """Check email + password and return JWT tokens plus the user."""

    default_error_messages = {"no_active_account": "Wrong email or password."}

    @classmethod
    def get_token(cls, user):
        """Add the name and staff flag to the token, so the frontend can show them.

        These are only for showing the UI; the API always checks the real
        user in the database.
        """
        token = super().get_token(user)
        token["email"] = user.email
        token["name"] = user.get_full_name() or user.email
        token["is_staff"] = user.is_staff
        return token

    def validate(self, attrs):
        """Accept the email in any letter case and add the user to the answer."""
        attrs[self.username_field] = attrs[self.username_field].strip().lower()
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data


def tokens_for(user):
    """Return {"access", "refresh"} tokens for a user (used after sign-up)."""
    refresh = LoginSerializer.get_token(user)
    return {"access": str(refresh.access_token), "refresh": str(refresh)}


def check_password_rules(password, user):
    """Django's password rules (length, common, numeric, like the name)."""
    try:
        validate_password(password, user)
    except DjangoValidationError as error:
        raise serializers.ValidationError(list(error.messages)) from error
    return password


class PasswordResetRequestSerializer(serializers.Serializer):
    """Forgot password: the account's email."""

    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    """Reset password: the link's uid and token plus the new password."""

    uid = serializers.CharField()
    token = serializers.CharField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        """The link must be valid and the password must follow the rules."""
        from .passwords import user_from_reset_link

        user = user_from_reset_link(attrs["uid"], attrs["token"])
        if user is None:
            raise serializers.ValidationError(
                {"detail": "This reset link is wrong, too old or already used. Ask for a new one."}
            )
        try:
            check_password_rules(attrs["password"], user)
        except serializers.ValidationError as error:
            raise serializers.ValidationError({"password": error.detail}) from error
        attrs["user"] = user
        return attrs


class ChangePasswordSerializer(serializers.Serializer):
    """Logged in: the current password and a new one."""

    current_password = serializers.CharField(write_only=True, trim_whitespace=False)
    new_password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_current_password(self, value):
        """The current password must be right."""
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("Your current password is not right.")
        return value

    def validate_new_password(self, value):
        """Django's password rules apply to the new password."""
        return check_password_rules(value, self.context["request"].user)
