"""Serializers for the catalog API."""

from rest_framework import serializers

from .models import Product


class ProductSerializer(serializers.ModelSerializer):
    """A product as JSON. Staff send the same fields to create or edit one."""

    material_label = serializers.CharField(source="get_material_display", read_only=True)
    in_stock = serializers.BooleanField(read_only=True)

    class Meta:
        model = Product
        fields = [
            "id", "name", "sku", "description", "material", "material_label",
            "price", "stock", "in_stock", "is_active", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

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
