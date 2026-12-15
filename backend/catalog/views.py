"""API views for the catalog."""

from django.db.models import Q
from rest_framework import viewsets

from config.permissions import IsStaffOrReadOnly, is_staff

from .models import Material, Product
from .serializers import ProductSerializer


class ProductViewSet(viewsets.ModelViewSet):
    """/api/catalog/products/ - everyone can browse; staff can add, edit, delete.

    Customers only see products that are switched on (is_active).
    Filters: ?search=word (name, SKU, description) and ?material=PLA.
    """

    serializer_class = ProductSerializer
    permission_classes = [IsStaffOrReadOnly]

    def get_queryset(self):
        """Pick the products this user may see, then apply the filters."""
        products = Product.objects.all()
        if not is_staff(self.request.user):
            products = products.filter(is_active=True)

        search = self.request.query_params.get("search", "").strip()
        if search:
            products = products.filter(
                Q(name__icontains=search) | Q(sku__icontains=search) | Q(description__icontains=search)
            )

        material = self.request.query_params.get("material", "").strip().upper()
        if material in Material.values:
            products = products.filter(material=material)
        return products
