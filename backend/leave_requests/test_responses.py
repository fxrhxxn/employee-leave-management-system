from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit, parse_qs

from django.db import connection, close_old_connections
from django.test import TestCase, TransactionTestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from .models import LeaveRequest
from .queries import response_requests
from .serializers import RequestOutput
from .services import submit_request, review_request
from .test_workflows import accounts, payload, decisions, User


@override_settings(ALLOWED_HOSTS=["backend", "testserver"])
class PaginationTests(TestCase):
    def setUp(self):
        self.manager, self.employee = accounts()
        for i in range(21):
            submit_request(self.employee, payload(offset=i))
        self.client = APIClient()

    def pages(self, user, path):
        self.client.force_login(user)
        first = self.client.get(path, HTTP_HOST="backend:8000").json()
        self.assertEqual(first["count"], 21)
        self.assertEqual(len(first["results"]), 20)
        self.assertIsNone(first["previous"])
        self.assertTrue(first["next"].startswith("/api/"))
        self.assertEqual(urlsplit(first["next"]).netloc, "")
        last = self.client.get(first["next"], HTTP_HOST="backend:8000").json()
        self.assertEqual(len(last["results"]), 1)
        self.assertIsNone(last["next"])
        self.assertTrue(last["previous"].startswith("/api/"))
        again = self.client.get(last["previous"], HTTP_HOST="backend:8000").json()
        self.assertEqual(again, first)
        self.assertNotEqual(first["results"][-1]["id"], last["results"][0]["id"])
        return first, last

    def test_employee_relative_links(self):
        self.pages(self.employee, "/api/employee/leave-requests/")

    def test_manager_filter_in_both_directions(self):
        first, last = self.pages(
            self.manager, "/api/manager/leave-requests/?status=pending"
        )
        for link in (first["next"], last["previous"]):
            self.assertEqual(parse_qs(urlsplit(link).query)["status"], ["pending"])


class SnapshotTests(TestCase):
    def setUp(self):
        self.manager, self.employee = accounts()

    def test_all_states_and_totals(self):
        for offset, state in enumerate(
            ("PENDING", "APPROVED", "REJECTED", "PARTIALLY_APPROVED", "CANCELLED")
        ):
            data = payload(2, offset=offset * 3)
            data["dates"][1]["duration"] = "AM"
            request = submit_request(self.employee, data)
            if state in ("APPROVED", "REJECTED", "PARTIALLY_APPROVED"):
                review = decisions(
                    request, "REJECTED" if state == "REJECTED" else "APPROVED", "Reason"
                )
                if state == "PARTIALLY_APPROVED":
                    review["decisions"][1]["decision"] = "REJECTED"
                review_request(self.manager, request.pk, review)
            if state == "CANCELLED":
                request.cancelled_at = timezone.now()
                request.save()
            with self.assertNumQueries(1):
                result = RequestOutput(request).data
            self.assertEqual(result["status"], state)
            self.assertEqual(result["total_days"], "1.5")
            self.assertEqual(
                result["approved_days"],
                {"APPROVED": "1.5", "PARTIALLY_APPROVED": "1.0"}.get(state, "0.0"),
            )
            self.assertEqual(result["start_date"], result["dates"][0]["date"])
            self.assertEqual(result["end_date"], result["dates"][-1]["date"])
            expected = (
                ["PENDING", "PENDING"]
                if state in ("PENDING", "CANCELLED")
                else (
                    ["APPROVED", "REJECTED"]
                    if state == "PARTIALLY_APPROVED"
                    else [state, state]
                )
            )
            self.assertEqual([day["decision"] for day in result["dates"]], expected)

    def test_list_uses_one_query_not_one_per_request(self):
        for i in range(3):
            submit_request(self.employee, payload(offset=i))
        with self.assertNumQueries(1):
            results = RequestOutput(response_requests().order_by("pk"), many=True).data
        self.assertEqual(len(results), 3)

    def test_live_model_properties_stay_live(self):
        request = submit_request(self.employee, payload())
        self.assertEqual(request.status, "PENDING")
        review_request(self.manager, request.pk, decisions(request))
        self.assertEqual(request.status, "APPROVED")


class InterleavingTests(TransactionTestCase):
    def setUp(self):
        if connection.vendor != "postgresql":
            self.skipTest("PostgreSQL snapshot test")
        self.manager, self.employee = accounts()
        self.request = submit_request(self.employee, payload(2, duration="AM"))

    def interleave(self, user, path, list_response=False):
        client = APIClient()
        client.force_login(user)
        review = decisions(self.request)
        triggered = False
        with connection.cursor() as cursor:
            cursor.execute("SELECT pg_backend_pid()")
            reader_pid = cursor.fetchone()[0]

        def write():
            close_old_connections()
            try:
                with connection.cursor() as cursor:
                    cursor.execute("SET lock_timeout = '5s'")
                    cursor.execute("SELECT pg_backend_pid()")
                    writer_pid = cursor.fetchone()[0]
                review_request(
                    User.objects.get(pk=self.manager.pk), self.request.pk, review
                )
                return writer_pid
            finally:
                connection.close()

        def execute(execute, sql, params, many, context):
            nonlocal triggered
            result = execute(sql, params, many, context)
            # The SELECT snapshot exists, but Django has not fetched/serialized it.
            if not triggered and "_date_snapshot" in sql:
                triggered = True
                with ThreadPoolExecutor(max_workers=1) as pool:
                    self.assertNotEqual(
                        pool.submit(write).result(timeout=10), reader_pid
                    )
            return result

        with connection.execute_wrapper(execute):
            response = client.get(path)
        self.assertEqual(response.status_code, 200)
        self.assertTrue(triggered)
        data = response.json()["results"][0] if list_response else response.json()
        self.assertEqual(data["status"], "PENDING")
        self.assertEqual(data["approved_days"], "0.0")
        self.assertEqual(
            [day["decision"] for day in data["dates"]], ["PENDING", "PENDING"]
        )
        self.assertEqual(self.request.status, "APPROVED")
        fresh = client.get(
            f'/api/{"manager" if user.role == "MANAGER" else "employee"}/leave-requests/{self.request.pk}/'
        ).json()
        self.assertEqual(fresh["status"], "APPROVED")
        self.assertEqual(fresh["approved_days"], "1.0")

    def test_employee_detail_interleaving(self):
        self.interleave(
            self.employee, f"/api/employee/leave-requests/{self.request.pk}/"
        )

    def test_manager_detail_interleaving(self):
        self.interleave(self.manager, f"/api/manager/leave-requests/{self.request.pk}/")

    def test_employee_list_interleaving(self):
        self.interleave(self.employee, "/api/employee/leave-requests/", True)

    def test_manager_pending_filter_interleaving(self):
        self.interleave(
            self.manager, "/api/manager/leave-requests/?status=pending", True
        )


class RoleRegressionTests(TestCase):
    def test_wrong_role_mutations_and_details(self):
        manager, employee = accounts()
        request = submit_request(employee, payload())
        client = APIClient(enforce_csrf_checks=True)
        for user, detail, mutation, data in (
            (
                manager,
                f"/api/employee/leave-requests/{request.pk}/",
                "/api/employee/leave-requests/",
                payload(offset=2),
            ),
            (
                employee,
                f"/api/manager/leave-requests/{request.pk}/",
                f"/api/manager/leave-requests/{request.pk}/review/",
                decisions(request),
            ),
        ):
            client.force_login(user)
            token = client.get("/api/auth/csrf/").json()["csrfToken"]
            self.assertEqual(client.get(detail).status_code, 403)
            self.assertEqual(
                client.post(
                    mutation, data, format="json", HTTP_X_CSRFTOKEN=token
                ).status_code,
                403,
            )
        self.assertEqual(LeaveRequest.objects.count(), 1)
        self.assertEqual(request.status, "PENDING")
