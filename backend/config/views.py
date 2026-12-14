"""Project-level API views that don't belong to a single app."""

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET


# csrf_exempt: without it, the CSRF middleware answers a POST with 403
# before @require_GET can answer 405. This view never changes data,
# so skipping the CSRF check here is safe.
@csrf_exempt
@require_GET
def health(request):
    """Return {"status": "ok"} so frontends can check the API is running.

    @require_GET makes Django answer any other method with 405.
    """
    return JsonResponse({"status": "ok"})
