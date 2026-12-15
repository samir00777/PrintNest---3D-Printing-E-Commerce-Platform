"""Root URL routes for the PrintNest API.

Each app owns its own urls.py; here we only mount them under /api/.
"""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

from . import views
from .choices import ChoicesView
from .dashboard import DashboardSummaryView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health", views.health, name="health"),
    path("api/auth/", include("accounts.urls")),
    path("api/catalog/", include("catalog.urls")),
    path("api/orders/", include("orders.urls")),
    path("api/requests/", include("requests_app.urls")),
    path("api/content/", include("content.urls")),
    path("api/dashboard/", DashboardSummaryView.as_view(), name="dashboard"),
    path("api/choices/", ChoicesView.as_view(), name="choices"),
]

# Product photos in development (python manage.py runserver with DEBUG=True).
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
