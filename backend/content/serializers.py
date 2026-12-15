"""Serializers for the content API."""

from rest_framework import serializers

from .models import Faq, StoreSettings


class StoreSettingsSerializer(serializers.ModelSerializer):
    """The shop-wide settings."""

    class Meta:
        model = StoreSettings
        fields = ["store_name", "support_email", "about", "updated_at"]
        read_only_fields = ["updated_at"]

    def validate_store_name(self, value):
        """At least 3 real characters."""
        name = value.strip()
        if len(name) < 3:
            raise serializers.ValidationError("Store name must be at least 3 characters.")
        return name


class FaqSerializer(serializers.ModelSerializer):
    """One FAQ entry."""

    class Meta:
        model = Faq
        fields = ["id", "question", "answer", "position", "is_published", "updated_at"]
        read_only_fields = ["id", "updated_at"]
