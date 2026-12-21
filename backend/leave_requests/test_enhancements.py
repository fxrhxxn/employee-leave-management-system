from django.test import TestCase, TransactionTestCase
from rest_framework.test import APIClient
from rest_framework.exceptions import APIException
from .test_workflows import accounts, payload, decisions, ConcurrencyTests
from .services import submit_request, review_request
from .enhancements import cancel_request
from .models import LeaveRequest


class EnhancementTests(TestCase):
    def setUp(self):
        self.manager, self.employee = accounts()
        self.client = APIClient(enforce_csrf_checks=True)
        self.request = submit_request(self.employee, payload(2, duration="AM"))

    def test_cancellation_releases_dates_and_retains_records(self):
        cancel_request(
            self.employee, self.request.pk, {"cancellation_reason": "Changed plans"}
        )
        self.request.refresh_from_db()
        self.assertEqual(self.request.status, "CANCELLED")
        self.assertEqual(self.request.dates.count(), 2)
        self.assertEqual(self.request.cancellation_reason, "Changed plans")
        submit_request(self.employee, payload(2, duration="AM"))
        self.assertEqual(LeaveRequest.objects.count(), 2)

    def test_reason_and_invalid_states(self):
        for data in [
            {"cancellation_reason": "x" * 501},
            {"employee": self.employee.pk},
        ]:
            with self.assertRaises(APIException):
                cancel_request(self.employee, self.request.pk, data)
        review_request(self.manager, self.request.pk, decisions(self.request))
        with self.assertRaises(APIException):
            cancel_request(self.employee, self.request.pk, {})

    def test_repeat_cancel(self):
        cancel_request(self.employee, self.request.pk, {})
        with self.assertRaises(APIException):
            cancel_request(self.employee, self.request.pk, {})

    def test_auth_scope_and_csrf(self):
        url = f"/api/employee/leave-requests/{self.request.pk}/cancel/"
        self.assertEqual(self.client.post(url, {}, format="json").status_code, 401)
        self.client.force_login(self.manager)
        self.assertEqual(self.client.post(url, {}, format="json").status_code, 403)
        self.client.force_login(self.employee)
        self.assertEqual(self.client.post(url, {}, format="json").status_code, 403)
        token = self.client.get("/api/auth/csrf/").json()["csrfToken"]
        self.assertEqual(
            self.client.post(
                "/api/employee/leave-requests/999999/cancel/",
                {},
                format="json",
                HTTP_X_CSRFTOKEN=token,
            ).status_code,
            404,
        )
        self.assertEqual(
            self.client.post(
                url, {}, format="json", HTTP_X_CSRFTOKEN=token
            ).status_code,
            200,
        )

    def test_dashboard_partial_and_cancellation(self):
        rows = list(self.request.dates.all())
        review_request(
            self.manager,
            self.request.pk,
            {
                "decisions": [
                    {"id": rows[0].pk, "decision": "APPROVED"},
                    {"id": rows[1].pk, "decision": "REJECTED", "comment": "Coverage"},
                ]
            },
        )
        pending = submit_request(self.employee, payload(offset=3))
        cancel_request(self.employee, pending.pk, {})
        self.client.force_authenticate(self.employee)
        data = self.client.get("/api/employee/dashboard/").json()
        self.assertEqual(data["request_counts"]["PARTIALLY_APPROVED"], 1)
        self.assertEqual(data["request_counts"]["CANCELLED"], 1)
        self.assertEqual(data["approved_days"], "0.5")
        self.client.force_authenticate(self.manager)
        data = self.client.get("/api/manager/dashboard/").json()
        self.assertEqual(data["team_members"], 1)
        self.assertEqual(data["approved_days"], "0.5")

    def test_availability_scope_and_half_days(self):
        from django.contrib.auth import get_user_model

        user = get_user_model()
        colleague = user.objects.create_user(
            "colleague", role="EMPLOYEE", manager=self.manager
        )
        other = submit_request(colleague, payload(2, duration="PM"))
        rows = list(other.dates.all())
        review_request(
            self.manager,
            other.pk,
            {
                "decisions": [
                    {"id": rows[0].pk, "decision": "APPROVED"},
                    {"id": rows[1].pk, "decision": "REJECTED", "comment": "Private"},
                ]
            },
        )
        self.client.force_authenticate(self.manager)
        data = self.client.get(
            f"/api/manager/leave-requests/{self.request.pk}/availability/"
        ).json()
        self.assertEqual(len(data["entries"]), 1)
        self.assertEqual(data["entries"][0]["duration"], "PM")
        self.assertEqual(set(data["entries"][0]), {"date", "duration", "username"})
        outsider = user.objects.create_user("outsider", role="MANAGER")
        self.client.force_authenticate(outsider)
        self.assertEqual(
            self.client.get(
                f"/api/manager/leave-requests/{self.request.pk}/availability/"
            ).status_code,
            404,
        )
        empty = self.client.get("/api/manager/dashboard/").json()
        self.assertEqual(empty["approved_days"], "0.0")
        self.assertTrue(all(n == 0 for n in empty["request_counts"].values()))


class CancellationConcurrencyTests(TransactionTestCase):
    setUp = ConcurrencyTests.setUp
    run_race = ConcurrencyTests.run_race

    def race(self, cancel_first):
        from threading import Lock

        request = submit_request(self.employee, payload(2))
        guard, calls = Lock(), []

        def operation():
            with guard:
                first = not calls
                calls.append(True)
            if first == cancel_first:
                return cancel_request(self.employee, request.pk, {})
            return review_request(self.manager, request.pk, decisions(request))

        self.run_race(operation)
        request.refresh_from_db()
        self.assertEqual(request.status, "CANCELLED" if cancel_first else "APPROVED")
        self.assertEqual(request.dates.count(), 2)

    def test_cancel_wins(self):
        self.race(True)

    def test_review_wins(self):
        self.race(False)


class RemediationTests(TestCase):
    def setUp(self):
        from django.contrib.auth import get_user_model

        self.users = get_user_model()
        self.manager, self.employee = accounts()
        self.other_manager = self.users.objects.create_user(
            "other_manager", role="MANAGER"
        )
        self.other = self.users.objects.create_user(
            "other_employee", role="EMPLOYEE", manager=self.other_manager
        )
        self.client = APIClient(enforce_csrf_checks=True)

    def post_as(self, actor, request):
        self.client.force_login(actor)
        token = self.client.get("/api/auth/csrf/").json()["csrfToken"]
        return self.client.post(
            f"/api/employee/leave-requests/{request.pk}/cancel/",
            {},
            format="json",
            HTTP_X_CSRFTOKEN=token,
        )

    def test_cannot_cancel_other_existing_request(self):
        request = submit_request(self.other, payload())
        self.assertEqual(self.post_as(self.employee, request).status_code, 404)
        request.refresh_from_db()
        self.assertIsNone(request.cancelled_at)

    def test_manager_cannot_cancel_with_valid_csrf(self):
        request = submit_request(self.employee, payload())
        self.assertEqual(self.post_as(self.manager, request).status_code, 403)
        request.refresh_from_db()
        self.assertIsNone(request.cancelled_at)

    def test_populated_dashboard_isolation(self):
        first = submit_request(self.employee, payload(duration="AM"))
        second = submit_request(self.other, payload(2))
        review_request(self.manager, first.pk, decisions(first))
        review_request(self.other_manager, second.pk, decisions(second))
        for actor, role, total in [
            (self.employee, "employee", "0.5"),
            (self.other, "employee", "2.0"),
            (self.manager, "manager", "0.5"),
            (self.other_manager, "manager", "2.0"),
        ]:
            self.client.force_authenticate(actor)
            data = self.client.get(f"/api/{role}/dashboard/").json()
            self.assertEqual(data["approved_days"], total)
            self.assertEqual(data["request_counts"]["APPROVED"], 1)
            self.assertEqual(sum(data["request_counts"].values()), 1)

    def test_empty_employee_dashboard(self):
        self.client.force_authenticate(self.employee)
        data = self.client.get("/api/employee/dashboard/").json()
        self.assertEqual(data["approved_days"], "0.0")
        self.assertTrue(all(value == 0 for value in data["request_counts"].values()))

    def test_availability_exclusions_and_all_durations(self):
        target = submit_request(self.employee, payload(3, duration="AM"))
        own = submit_request(self.employee, payload(duration="PM"))
        review_request(self.manager, own.pk, decisions(own))
        colleague = self.users.objects.create_user(
            "colleague", role="EMPLOYEE", manager=self.manager
        )
        for offset, duration in enumerate(["FULL", "AM", "PM"]):
            approved = submit_request(
                colleague, payload(offset=offset, duration=duration)
            )
            review_request(self.manager, approved.pk, decisions(approved))
        cancelled_employee = self.users.objects.create_user(
            "cancelled_employee", role="EMPLOYEE", manager=self.manager
        )
        cancelled = submit_request(cancelled_employee, payload())
        review_request(self.manager, cancelled.pk, decisions(cancelled))
        # Existing historical cancellation metadata must override an approved decision.
        from django.utils import timezone

        cancelled.cancelled_at = timezone.now()
        cancelled.save(update_fields=["cancelled_at"])
        outsider = submit_request(self.other, payload())
        review_request(self.other_manager, outsider.pk, decisions(outsider))
        self.client.force_authenticate(self.manager)
        rows = self.client.get(
            f"/api/manager/leave-requests/{target.pk}/availability/"
        ).json()["entries"]
        self.assertEqual([row["duration"] for row in rows], ["FULL", "AM", "PM"])
        self.assertEqual({row["username"] for row in rows}, {"colleague"})
