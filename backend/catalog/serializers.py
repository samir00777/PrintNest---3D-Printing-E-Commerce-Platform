"""Serializers for the catalog API."""

from django.core.files.storage import default_storage
from rest_framework import serializers

from .models import Category, Product, WishlistItem


class CategorySerializer(serializers.ModelSerializer):
    """A shop category, with how many products in it are shown in the shop."""

    product_count = serializers.IntegerField(read_only=True, default=0)
    cover_image = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "icon", "description", "position", "product_count", "cover_image"]
        read_only_fields = ["id"]

    def get_cover_image(self, category):
        """Full address of the category's cover photo (set by the view), or None."""
        name = getattr(category, "cover_image_name", None)
        if not name:
            return None
        url = default_storage.url(name)
        request = self.context.get("request")
        return request.build_absolute_uri(url) if request else url


class ProductSerializer(serializers.ModelSerializer):
    """A product as JSON. Staff send the same fields to create or edit one.

    The photo is uploaded separately (POST /products/<id>/image/).
    """

    material_label = serializers.CharField(source="get_material_display", read_only=True)
    in_stock = serializers.BooleanField(read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True, default=None)
    category_slug = serializers.CharField(source="category.slug", read_only=True, default=None)
    category_icon = serializers.CharField(source="category.icon", read_only=True, default="box-seam")
    in_wishlist = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id", "name", "sku", "category", "category_name", "category_slug", "category_icon",
            "description", "material", "material_label", "price", "stock", "in_stock",
            "image", "is_featured", "is_active", "in_wishlist", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "image", "created_at", "updated_at"]

    def get_in_wishlist(self, product):
        """True if the logged-in user saved this product (worked out in the view)."""
        return bool(getattr(product, "in_wishlist", False))

    def validate_sku(self, value):
        """SKUs are unique whatever their letter case ("pn-1" = "PN-1")."""
        sku = value.strip().upper()
        others = Product.objects.filter(sku__iexact=sku)
        if self.instance:
            others = others.exclude(pk=self.instance.pk)
        if others.exists():
            raise serializers.ValidationError("A product with this SKU already exists.")
        return sku

    def validate_name(self, value):
        """No empty-looking names."""
        name = value.strip()
        if not name:
            raise serializers.ValidationError("Name can't be empty.")
        return name


class ProductImageSerializer(serializers.ModelSerializer):
    """Staff: upload a product photo (multipart form field "image")."""

    # Declared here so the photo is required; the model's checks must be
    # listed again, because a declared field does not copy them.
    image = serializers.FileField(required=True, validators=Product._meta.get_field("image").validators)

    class Meta:
        model = Product
        fields = ["image"]


class WishlistItemSerializer(serializers.ModelSerializer):
    """One saved product, with the full product data."""

    product = ProductSerializer(read_only=True)

    class Meta:
        model = WishlistItem
        fields = ["product", "added_at"]


class WishlistAddSerializer(serializers.Serializer):
    """Body for adding to the wishlist: {"product": <id>}."""

    product = serializers.PrimaryKeyRelatedField(queryset=Product.objects.filter(is_active=True))
