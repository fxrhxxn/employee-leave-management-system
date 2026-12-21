from django.contrib.auth import get_user_model
from django.contrib.sessions.models import Session
from django.test import TestCase, override_settings
from django.urls import include, path
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.test import APIClient
from rest_framework.views import APIView

from .permissions import IsEmployee, IsManager


class EmployeeProbe(APIView):
    permission_classes = [IsEmployee]

    def get(self, request):
        return Response({"allowed": True})


class ManagerProbe(EmployeeProbe):
    permission_classes = [IsManager]


class AuthenticatedProbe(EmployeeProbe):
    permission_classes = [IsAuthenticated]


# Test-only routes exercise permissions through DRF, not just direct calls.
urlpatterns = [
    path("api/auth/", include("accounts.urls")),
    path("employee/", EmployeeProbe.as_view()),
    path("manager/", ManagerProbe.as_view()),
    path("authenticated/", AuthenticatedProbe.as_view()),
]


@override_settings(ROOT_URLCONF=__name__)
class AuthenticationTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        User = get_user_model()
        cls.manager = User.objects.create_user(
            "manager", role="MANAGER", password="synthetic-test"
        )
        cls.employee = User.objects.create_user(
            "employee", role="EMPLOYEE", manager=cls.manager, password="synthetic-test"
        )
        cls.inactive = User.objects.create_user(
            "inactive", role="MANAGER", is_active=False, password="synthetic-test"
        )

    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)

    def token(self):
        response = self.client.get("/api/auth/csrf/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response["Cache-Control"])
        return response.json()["csrfToken"]

    def login(self, username="employee", password="synthetic-test"):
        return self.client.post(
            "/api/auth/login/",
            {"username": username, "password": password},
            format="json",
            HTTP_X_CSRFTOKEN=self.token(),
        )

    def test_employee_login_and_persistence(self):
        response = self.login()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json()["user"],
            {"id": self.employee.pk, "username": "employee", "role": "EMPLOYEE"},
        )
        self.assertTrue(response.cookies["sessionid"]["httponly"])
        self.assertEqual(response.cookies["sessionid"]["samesite"], "Lax")
        for _ in range(2):
            me = self.client.get("/api/auth/me/")
            self.assertEqual(me.json()["user"], response.json()["user"])
            self.assertIn("no-store", me["Cache-Control"])

    def test_manager_login(self):
        response = self.login("manager")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["user"]["role"], "MANAGER")

    def test_invalid_credentials_and_inactive_are_generic(self):
        errors = []
        for username, password in [
            ("missing", "synthetic-test"),
            ("employee", "wrong"),
            ("inactive", "synthetic-test"),
        ]:
            with self.subTest(username=username):
                response = self.login(username, password)
                self.assertEqual(response.status_code, 401)
                errors.append(response.json())
                self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)
        self.assertEqual(errors[0], errors[1])
        self.assertEqual(errors[1], errors[2])

    def test_invalid_input(self):
        for data in (
            {},
            {"username": "employee"},
            {"password": "x"},
            {"username": "", "password": "x"},
            {"username": "x", "password": ""},
            {"username": 1, "password": "x"},
            {"username": "x", "password": None},
            [],
            {"username": "x" * 151, "password": "x"},
        ):
            with self.subTest(data=data):
                response = self.client.post(
                    "/api/auth/login/",
                    data,
                    format="json",
                    HTTP_X_CSRFTOKEN=self.token(),
                )
                self.assertEqual(response.status_code, 400)
                self.assertIn("error", response.json())

    def test_malformed_json(self):
        response = self.client.post(
            "/api/auth/login/",
            "{",
            content_type="application/json",
            HTTP_X_CSRFTOKEN=self.token(),
        )
        self.assertEqual(response.status_code, 400)

    def test_anonymous_me_and_logout(self):
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)
        response = self.client.post(
            "/api/auth/logout/", {}, format="json", HTTP_X_CSRFTOKEN=self.token()
        )
        self.assertEqual(response.status_code, 401)

    def test_login_requires_csrf_even_when_anonymous(self):
        for token in (None, "invalid", "a" * 64):
            with self.subTest(token=token):
                self.client = APIClient(enforce_csrf_checks=True)
                if token:
                    self.token()
                headers = {"HTTP_X_CSRFTOKEN": token} if token else {}
                response = self.client.post(
                    "/api/auth/login/",
                    {"username": "employee", "password": "synthetic-test"},
                    format="json",
                    **headers,
                )
                self.assertEqual(response.status_code, 403)
                self.assertEqual(response.json()["error"]["code"], "csrf_failed")

    def test_csrf_rotation_and_logout_invalidates_session(self):
        old_token = self.token()
        old_secret = self.client.cookies["csrftoken"].value
        response = self.client.post(
            "/api/auth/login/",
            {"username": "employee", "password": "synthetic-test"},
            format="json",
            HTTP_X_CSRFTOKEN=old_token,
        )
        self.assertEqual(response.status_code, 200)
        self.assertNotEqual(self.client.cookies["csrftoken"].value, old_secret)
        session_key = self.client.cookies["sessionid"].value
        for headers in (
            {},
            {"HTTP_X_CSRFTOKEN": old_token},
            {"HTTP_X_CSRFTOKEN": "invalid"},
        ):
            self.assertEqual(
                self.client.post(
                    "/api/auth/logout/", {}, format="json", **headers
                ).status_code,
                403,
            )
        response = self.client.post(
            "/api/auth/logout/",
            {},
            format="json",
            HTTP_X_CSRFTOKEN=response.json()["csrfToken"],
        )
        self.assertEqual(response.status_code, 200)
        self.assertFalse(Session.objects.filter(session_key=session_key).exists())
        self.client.cookies["sessionid"] = session_key
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)

    def test_origin_validation(self):
        for origin, status in [
            ("https://untrusted.example", 403),
            ("http://localhost:3000", 200),
            ("http://127.0.0.1:3000", 200),
        ]:
            with self.subTest(origin=origin):
                response = self.client.post(
                    "/api/auth/login/",
                    {"username": "employee", "password": "synthetic-test"},
                    format="json",
                    HTTP_X_CSRFTOKEN=self.token(),
                    HTTP_ORIGIN=origin,
                )
                self.assertEqual(response.status_code, status)

    def test_methods_and_media_type(self):
        self.assertEqual(self.client.get("/api/auth/login/").status_code, 405)
        response = self.client.post(
            "/api/auth/login/",
            "username=employee",
            content_type="text/plain",
            HTTP_X_CSRFTOKEN=self.token(),
        )
        self.assertEqual(response.status_code, 415)

    def test_role_permissions_and_cross_role_denial(self):
        for endpoint in ("employee", "manager", "authenticated"):
            self.assertEqual(self.client.get(f"/{endpoint}/").status_code, 401)
        for username, allowed, denied in [
            ("employee", "employee", "manager"),
            ("manager", "manager", "employee"),
        ]:
            self.login(username)
            self.assertEqual(self.client.get(f"/{allowed}/").status_code, 200)
            self.assertEqual(self.client.get(f"/{denied}/").status_code, 403)
            self.assertEqual(self.client.get("/authenticated/").status_code, 200)

    def test_superuser_does_not_bypass_application_role(self):
        self.employee.is_staff = True
        self.employee.is_superuser = True
        self.employee.save()
        response = self.client.post(
            "/api/auth/login/",
            {"username": "employee", "password": "synthetic-test", "role": "MANAGER"},
            format="json",
            HTTP_X_CSRFTOKEN=self.token(),
        )
        self.assertEqual(response.json()["user"]["role"], "EMPLOYEE")
        self.assertEqual(self.client.get("/manager/").status_code, 403)

    def test_deactivated_session_rejected(self):
        self.login()
        self.employee.is_active = False
        self.employee.save()
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)
