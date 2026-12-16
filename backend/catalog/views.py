"""API views for the catalog: categories, products and the wishlist."""

from django.db.models import BooleanField, Count, Exists, OuterRef, Q, Subquery, Value
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from config.permissions import IsStaffOrReadOnly, is_staff

from .models import Category, Material, Product, WishlistItem
from .serializers import (
    CategorySerializer,
    ProductImageSerializer,
    ProductSerializer,
    WishlistAddSerializer,
    WishlistItemSerializer,
)

# ?sort= values the shop offers: the database order and the label shown.
SORT_ORDERS = {
    "name": ["name"],
    "price": ["price", "name"],
    "-price": ["-price", "name"],
    "newest": ["-created_at", "name"],
}
SORT_LABELS = {
    "name": "Name (A-Z)",
    "price": "Price: low to high",
    "-price": "Price: high to low",
    "newest": "Newest first",
}


def with_wishlist_flag(products, user):
    """Add `in_wishlist` (True/False) to each product for this user."""
    if not user.is_authenticated:
        return products.annotate(in_wishlist=Value(False, output_field=BooleanField()))
    saved = WishlistItem.objects.filter(user=user, product=OuterRef("pk"))
    return products.annotate(in_wishlist=Exists(saved))


class CategoryViewSet(viewsets.ModelViewSet):
    """/api/catalog/categories/ - everyone reads; staff add, edit, delete."""

    serializer_class = CategorySerializer
    permission_classes = [IsStaffOrReadOnly]

    def get_queryset(self):
        """Categories with the number of products shown in the shop and a cover photo.

        The cover is the photo of one of the category's shop products
        (bestsellers first). order_by is needed: Django skips the model's
        default order in counting (GROUP BY) queries.
        """
        cover = (
            Product.objects.filter(category=OuterRef("pk"), is_active=True)
            .exclude(image="")
            .order_by("-is_featured", "name")
            .values("image")[:1]
        )
        return Category.objects.annotate(
            product_count=Count("products", filter=Q(products__is_active=True)),
            cover_image_name=Subquery(cover),
        ).order_by("position", "name")


class ProductViewSet(viewsets.ModelViewSet):
    """/api/catalog/products/ - everyone can browse; staff can add, edit, delete.

    Customers only see products that are switched on (is_active).
    Filters: ?search=word, ?material=PLA, ?category=<slug>, ?in_stock=1 (or 0 = sold out),
    ?featured=1 and ?sort=name|price|-price|newest.
    """

    serializer_class = ProductSerializer
    permission_classes = [IsStaffOrReadOnly]

    def get_queryset(self):
        """Pick the products this user may see, then apply the filters."""
        products = Product.objects.select_related("category")
        if not is_staff(self.request.user):
            products = products.filter(is_active=True)

        params = self.request.query_params
        search = params.get("search", "").strip()
        if search:
            products = products.filter(
                Q(name__icontains=search)
                | Q(sku__icontains=search)
                | Q(description__icontains=search)
                | Q(category__name__icontains=search)
            )
        material = params.get("material", "").strip().upper()
        if material in Material.values:
            products = products.filter(material=material)
        category = params.get("category", "").strip()
        if category:
            products = products.filter(category__slug=category)
        if params.get("in_stock") == "1":
            products = products.filter(stock__gt=0)
        elif params.get("in_stock") == "0":
            products = products.filter(stock=0)  # only sold-out products
        if params.get("featured") == "1":
            products = products.filter(is_featured=True)

        products = products.order_by(*SORT_ORDERS.get(params.get("sort"), SORT_ORDERS["name"]))
        return with_wishlist_flag(products, self.request.user)

    def perform_destroy(self, product):
        """Delete the photo file too, not only the database row."""
        product.image.delete(save=False)
        product.delete()

    @action(detail=True, methods=["post", "delete"], url_path="image", parser_classes=[MultiPartParser])
    def image(self, request, pk=None):
        """Staff: POST a new photo (form field "image") or DELETE the photo."""
        product = self.get_object()
        if request.method == "DELETE":
            product.image.delete(save=True)
            return Response(status=status.HTTP_204_NO_CONTENT)

        upload = ProductImageSerializer(product, data=request.data)
        upload.is_valid(raise_exception=True)
        old_photo = product.image.name
        upload.save()
        if old_photo and old_photo != product.image.name:
            product.image.storage.delete(old_photo)
        return Response(ProductSerializer(self.get_object(), context={"request": request}).data)


class WishlistView(APIView):
    """GET / POST /api/catalog/wishlist/ - the logged-in user's saved products."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        """Saved products that are still in the shop, newest first."""
        items = WishlistItem.objects.filter(user=request.user, product__is_active=True).select_related(
            "product__category"
        )
        for item in items:
            item.product.in_wishlist = True
        return Response(WishlistItemSerializer(items, many=True, context={"request": request}).data)

    def post(self, request):
        """Save a product: 201 when added, 200 when it was already saved."""
        body = WishlistAddSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        _item, created = WishlistItem.objects.get_or_create(user=request.user, product=body.validated_data["product"])
        count = WishlistItem.objects.filter(user=request.user).count()
        return Response({"count": count}, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class WishlistItemView(APIView):
    """DELETE /api/catalog/wishlist/<product_id>/ - remove a saved product."""

    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, product_id):
        """Remove it (no error if it was not saved)."""
        WishlistItem.objects.filter(user=request.user, product_id=product_id).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
