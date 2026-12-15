"""Project-level API views that don't belong to a single app."""

from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET

# Lets the frontend tell OUR API apart from any other program that might be
# answering on the same port (for example another Django project on 8000).
SERVICE_NAME = "printnest-api"


def origin_is_allowed(origin):
    """Return True if a page at `origin` may call the rest of the API (CORS)."""
    if not origin:
        return True  # not a cross-site browser call (curl, same site)
    if getattr(settings, "CORS_ALLOW_ALL_ORIGINS", False):
        return True
    return origin in settings.CORS_ALLOWED_ORIGINS


# csrf_exempt: without it, the CSRF middleware answers a POST with 403
# before @require_GET can answer 405. This view never changes data,
# so skipping the CSRF check here is safe.
@csrf_exempt
@require_GET
def health(request):
    """Tell the frontend that the PrintNest API is running.

    Answers {"status": "ok", "service": "printnest-api", "cors_ok": true}.
    `cors_ok` says whether the calling page's address is in
    CORS_ALLOWED_ORIGINS, i.e. whether the rest of the API will work for it.

    Any website may READ this one answer (Access-Control-Allow-Origin: *):
    it holds no private data, and it lets the frontend explain a CORS
    problem instead of just showing "offline". Other endpoints stay limited
    to CORS_ALLOWED_ORIGINS. @require_GET answers other methods with 405.
    """
    origin = request.headers.get("Origin")
    response = JsonResponse(
        {"status": "ok", "service": SERVICE_NAME, "cors_ok": origin_is_allowed(origin)}
    )
    # For allowed origins the CORS middleware replaces "*" with the origin.
    response["Access-Control-Allow-Origin"] = "*"
    return response
