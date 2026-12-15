"""URL routes for the custom requests API (mounted at /api/requests/)."""

from rest_framework.routers import SimpleRouter

from . import views

app_name = "requests_app"

router = SimpleRouter()
router.register("", views.CustomRequestViewSet, basename="custom-request")

urlpatterns = router.urls
