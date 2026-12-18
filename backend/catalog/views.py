"""API views for the catalog: categories, products, the wishlist and reviews."""

from django.db.models import Avg, BooleanField, Count, Exists, OuterRef, Q, Subquery, Value
from rest_framework import permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from config.permissions import IsStaffOrReadOnly, is_staff

from .models import Category, Material, Product, Review, WishlistItem
from .services import can_review, products_to_review
from .serializers import (
    CategorySerializer,
    ProductImageSerializer,
    ProductSerializer,
    ReviewSerializer,
    ReviewUpdateSerializer,
    ReviewVisibilitySerializer,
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
        # Star rating from the reviews the shop shows.
        visible = Q(reviews__is_visible=True)
        products = products.annotate(
            rating_average=Avg("reviews__rating", filter=visible),
            review_count=Count("reviews", filter=visible),
        )
        return with_wishlist_flag(products, self.request.user)

    def perform_destroy(self, product):
        """Delete the photo file too, not only the database row."""
        product.image.delete(save=False)
        product.delete()

    @action(detail=True, methods=["get"], url_path="reviews", permission_classes=[permissions.AllowAny])
    def reviews(self, request, pk=None):
        """Everyone: the product's visible reviews, and whether this user may write one."""
        product = self.get_object()
        reviews = product.reviews.filter(is_visible=True).select_related("user", "product")
        summary = reviews.aggregate(average=Avg("rating"), count=Count("id"))
        return Response(
            {
                "rating_average": round(float(summary["average"]), 1) if summary["average"] is not None else None,
                "review_count": summary["count"],
                "reviews": ReviewSerializer(reviews, many=True, context={"request": request}).data,
                "can_review": can_review(request.user, product),
            }
        )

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


class ReviewViewSet(viewsets.ModelViewSet):
    """/api/catalog/reviews/ - customers: their own reviews; staff: all of them.

    Customers write a review after the product was delivered to them and may
    edit or delete it. Staff can hide or show any review (?visible=0 lists the
    hidden ones) but can't change the words.
    """

    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "post", "patch", "delete"]

    def get_queryset(self):
        """Staff see every review, customers only their own."""
        reviews = Review.objects.select_related("user", "product")
        if not is_staff(self.request.user):
            return reviews.filter(user=self.request.user)
        visible = self.request.query_params.get("visible")
        if visible in ("0", "1"):
            reviews = reviews.filter(is_visible=visible == "1")
        return reviews

    def get_serializer_class(self):
        """Staff editing someone else's review may only hide or show it."""
        if self.action == "partial_update":
            if self.get_object().user_id != self.request.user.id:
                return ReviewVisibilitySerializer
            return ReviewUpdateSerializer
        return ReviewSerializer

    def perform_create(self, serializer):
        """Only for a product the customer received and has not reviewed yet."""
        product = serializer.validated_data["product"]
        if not can_review(self.request.user, product):
            raise serializers.ValidationError(
                {"product": "You can review a product once it has been delivered to you, and only once."}
            )
        serializer.save(user=self.request.user)

    def update(self, request, *args, **kwargs):
        """Answer with the full review after a change."""
        super().update(request, *args, **kwargs)
        return Response(ReviewSerializer(self.get_object(), context={"request": request}).data)

    @action(detail=False, methods=["get"], url_path="to-write")
    def to_write(self, request):
        """Products the customer received but has not reviewed yet."""
        products = with_wishlist_flag(
            Product.objects.filter(pk__in=products_to_review(request.user)).select_related("category"),
            request.user,
        )
        return Response(ProductSerializer(products, many=True, context={"request": request}).data)
