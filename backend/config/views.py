from rest_framework.decorators import(
    api_view,
    authentication_classes,
    permission_classes,
)
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"]) # Defines the HTTP method
@authentication_classes([]) # Disables authication for this endpoint

@permission_classes([AllowAny])
def health_check(request):
    """
    Verify that Django REST API is running
    """
    return Response({"status": "ok"})