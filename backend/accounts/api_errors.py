from django.http import JsonResponse
from django.utils.cache import add_never_cache_headers
from rest_framework.views import exception_handler as drf_exception_handler


def exception_handler(exc, context):
    response = drf_exception_handler(exc, context)
    if response is not None:
        detail = response.data
        code = getattr(exc, "default_code", "request_error")
        response.data = {"error": {"code": code, "detail": detail}}
        add_never_cache_headers(response)
    return response


def csrf_failure(request, reason=""):
    response = JsonResponse(
        {
            "error": {
                "code": "csrf_failed",
                "detail": "CSRF verification failed. Refresh and try again.",
            }
        },
        status=403,
    )
    add_never_cache_headers(response)
    return response
