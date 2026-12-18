"""Serializers for the content API."""

from rest_framework import serializers

from .models import Faq, Page, StoreSettings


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


class PageSerializer(serializers.ModelSerializer):
    """A text page (Privacy, Returns, ...). The link name can't be changed."""

    class Meta:
        model = Page
        fields = ["slug", "title", "body", "position", "is_published", "updated_at"]
        read_only_fields = ["slug", "updated_at"]

    def validate_title(self, value):
        """A title can't be empty."""
        title = value.strip()
        if not title:
            raise serializers.ValidationError("Give the page a title.")
        return title


class PageLinkSerializer(serializers.ModelSerializer):
    """Just enough for a footer link."""

    class Meta:
        model = Page
        fields = ["slug", "title"]
