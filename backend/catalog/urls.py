"""URL routes for the catalog API (mounted at /api/catalog/)."""

from django.urls import path
from rest_framework.routers import SimpleRouter

from . import views

app_name = "catalog"

router = SimpleRouter()
router.register("products", views.ProductViewSet, basename="product")
router.register("categories", views.CategoryViewSet, basename="category")
router.register("reviews", views.ReviewViewSet, basename="review")

urlpatterns = [
    path("wishlist/", views.WishlistView.as_view(), name="wishlist"),
    path("wishlist/<int:product_id>/", views.WishlistItemView.as_view(), name="wishlist-item"),
    *router.urls,
]
