from rest_framework.authentication import SessionAuthentication


class SessionAuthenticationWith401(SessionAuthentication):
    """Keep Django sessions while distinguishing anonymous from forbidden."""

    def authenticate_header(self, request):
        return "Session"
