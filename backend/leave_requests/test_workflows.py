from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from threading import Event
from queue import Queue
from time import monotonic
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.db import close_old_connections, connection, transaction
from django.test import TestCase, TransactionTestCase
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from rest_framework.test import APIClient

from .models import LeaveRequest, LeaveRequestDate
from .services import Conflict, submit_request, review_request

User = get_user_model()


def accounts():
    manager = User.objects.create_user("manager", role="MANAGER")
    employee = User.objects.create_user("employee", role="EMPLOYEE", manager=manager)
    return manager, employee


def payload(count=1, offset=0, duration="FULL", category="LOCAL", explanation=""):
    return {
        "category": category,
        "explanation": explanation,
        "dates": [
            {
                "date": (timezone.localdate() + timedelta(days=offset + i)).isoformat(),
                "duration": duration,
            }
            for i in range(count)
        ],
    }


def decisions(request, decision="APPROVED", comment=""):
    return {
        "decisions": [
            {"id": day.pk, "decision": decision, "comment": comment}
            for day in request.dates.all()
        ]
    }


class SubmissionTests(TestCase):
    def setUp(self):
        self.manager, self.employee = accounts()

    def test_single_day_and_pending_defaults(self):
        request = submit_request(self.employee, payload())
        self.assertEqual(request.status, "PENDING")
        self.assertEqual(request.total_days, 1)
        day = request.dates.get()
        self.assertIsNone(day.reviewer_id)
        self.assertIsNone(day.decided_at)

    def test_consecutive_unsorted_half_days(self):
        data = payload(2, duration="AM")
        data["dates"].reverse()
        request = submit_request(self.employee, data)
        self.assertEqual(request.total_days, 1)
        self.assertEqual((request.end_date - request.start_date).days, 1)

    def test_invalid_date_sets_and_rollback(self):
        cases = [payload(0), payload(91)]
        duplicate = payload(2)
        duplicate["dates"][1] = duplicate["dates"][0].copy()
        gap = payload(2)
        gap["dates"][1]["date"] = (timezone.localdate() + timedelta(days=2)).isoformat()
        invalid = payload(2)
        invalid["dates"][1]["duration"] = "BAD"
        cases += [duplicate, gap, invalid]
        for data in cases:
            with self.subTest(data=data), self.assertRaises(ValidationError):
                submit_request(self.employee, data)
            self.assertEqual(LeaveRequest.objects.count(), 0)
            self.assertEqual(LeaveRequestDate.objects.count(), 0)

    def test_ninety_day_boundary(self):
        self.assertEqual(submit_request(self.employee, payload(90)).total_days, 90)

    def test_categories_today_and_retrospective_boundaries(self):
        for category in ("LOCAL", "OTHER", "SICK", "ABSENCE"):
            for offset in (0, -1, -30, -31):
                with self.subTest(category=category, offset=offset):
                    data = payload(
                        offset=offset, category=category, explanation="Reason"
                    )
                    valid = offset == 0 or (
                        category in ("SICK", "ABSENCE") and offset >= -30
                    )
                    if valid:
                        request = submit_request(self.employee, data)
                        request.cancelled_at = timezone.now()
                        request.save()
                    else:
                        with self.assertRaises(ValidationError):
                            submit_request(self.employee, data)

    def test_mixed_past_and_future(self):
        self.assertEqual(
            submit_request(self.employee, payload(4, -2, category="SICK")).total_days, 4
        )

    def test_local_date_is_used(self):
        today = timezone.localdate()
        data = payload()
        with patch(
            "leave_requests.services.timezone.localdate",
            return_value=today + timedelta(days=1),
        ):
            with self.assertRaises(ValidationError):
                submit_request(self.employee, data)

    def test_explanation_boundaries_and_choices(self):
        for category in ("OTHER", "ABSENCE"):
            for text in ("", "   ", "x" * 501):
                with (
                    self.subTest(category=category, text=text),
                    self.assertRaises(ValidationError),
                ):
                    submit_request(
                        self.employee, payload(category=category, explanation=text)
                    )
        request = submit_request(
            self.employee, payload(category="OTHER", explanation="x" * 500)
        )
        self.assertEqual(len(request.explanation), 500)
        with self.assertRaises(ValidationError):
            submit_request(self.employee, payload(category="INVALID"))

    def test_all_overlap_combinations(self):
        for existing in ("FULL", "AM", "PM"):
            for new in ("FULL", "AM", "PM"):
                for decision in ("PENDING", "APPROVED"):
                    with self.subTest(existing=existing, new=new, decision=decision):
                        request = submit_request(
                            self.employee, payload(duration=existing)
                        )
                        if decision == "APPROVED":
                            review_request(self.manager, request.pk, decisions(request))
                        if {existing, new} == {"AM", "PM"}:
                            opposite = submit_request(
                                self.employee, payload(duration=new)
                            )
                            opposite.cancelled_at = timezone.now()
                            opposite.save()
                        else:
                            with self.assertRaises(Conflict):
                                submit_request(self.employee, payload(duration=new))
                        request.cancelled_at = timezone.now()
                        request.save()

    def test_rejected_and_cancelled_do_not_block(self):
        request = submit_request(self.employee, payload())
        review_request(
            self.manager, request.pk, decisions(request, "REJECTED", "Reason")
        )
        second = submit_request(self.employee, payload())
        second.cancelled_at = timezone.now()
        second.save()
        submit_request(self.employee, payload())

    def test_database_failure_rolls_back_header_and_dates(self):
        original = LeaveRequestDate.save
        calls = 0

        def fail_second(obj, *args, **kwargs):
            nonlocal calls
            calls += 1
            if calls == 2:
                raise RuntimeError("simulated failure")
            return original(obj, *args, **kwargs)

        with (
            patch.object(LeaveRequestDate, "save", fail_second),
            self.assertRaises(RuntimeError),
        ):
            submit_request(self.employee, payload(2))
        self.assertEqual(LeaveRequest.objects.count(), 0)
        self.assertEqual(LeaveRequestDate.objects.count(), 0)


class ReviewTests(TestCase):
    def setUp(self):
        self.manager, self.employee = accounts()
        self.request = submit_request(self.employee, payload(2, duration="AM"))

    def test_full_approval(self):
        result = review_request(self.manager, self.request.pk, decisions(self.request))
        self.assertEqual(result.status, "APPROVED")
        self.assertEqual(result.approved_days, 1)
        for day in result.dates.all():
            self.assertEqual(day.reviewer_id, self.manager.pk)
            self.assertIsNotNone(day.decided_at)

    def test_full_rejection(self):
        result = review_request(
            self.manager, self.request.pk, decisions(self.request, "REJECTED", "Reason")
        )
        self.assertEqual(result.status, "REJECTED")
        self.assertEqual(result.approved_days, 0)

    def test_partial_approval(self):
        data = decisions(self.request)
        data["decisions"][1].update(decision="REJECTED", comment="Reason")
        result = review_request(self.manager, self.request.pk, data)
        self.assertEqual(result.status, "PARTIALLY_APPROVED")
        self.assertEqual(str(result.approved_days), "0.5")

    def test_missing_duplicate_unrelated_decisions(self):
        valid = decisions(self.request)["decisions"]
        for entries in (
            [],
            valid[:1],
            [valid[0], valid[0]],
            [valid[0], dict(valid[1], id=999999)],
        ):
            with self.subTest(entries=entries), self.assertRaises(ValidationError):
                review_request(self.manager, self.request.pk, {"decisions": entries})
            self.assertEqual(self.request.dates.filter(decision="PENDING").count(), 2)

    def test_invalid_comments_and_atomic_validation(self):
        for comment in ("", "   ", "x" * 501):
            data = decisions(self.request)
            data["decisions"][1].update(decision="REJECTED", comment=comment)
            with self.subTest(comment=comment), self.assertRaises(ValidationError):
                review_request(self.manager, self.request.pk, data)
            self.assertEqual(
                self.request.dates.filter(
                    decision="PENDING", reviewer__isnull=True
                ).count(),
                2,
            )
        review_request(
            self.manager,
            self.request.pk,
            decisions(self.request, "REJECTED", "x" * 500),
        )

    def test_approval_comment_length_and_invalid_choice(self):
        for change in ({"comment": "x" * 501}, {"decision": "PENDING"}):
            data = decisions(self.request)
            data["decisions"][0].update(change)
            with self.assertRaises(ValidationError):
                review_request(self.manager, self.request.pk, data)
        review_request(
            self.manager, self.request.pk, decisions(self.request, comment="x" * 500)
        )

    def test_repeated_and_cancelled_review(self):
        review_request(self.manager, self.request.pk, decisions(self.request))
        with self.assertRaises(Conflict):
            review_request(
                self.manager,
                self.request.pk,
                decisions(self.request, "REJECTED", "Changed"),
            )
        self.assertEqual(self.request.status, "APPROVED")
        other = submit_request(self.employee, payload(offset=5))
        other.cancelled_at = timezone.now()
        other.save()
        with self.assertRaises(Conflict):
            review_request(self.manager, other.pk, decisions(other))

    def test_partial_existing_decisions_not_overwritten(self):
        day = self.request.dates.first()
        day.decision = "APPROVED"
        day.reviewer = self.manager
        day.decided_at = timezone.now()
        day.save()
        with self.assertRaises(Conflict):
            review_request(self.manager, self.request.pk, decisions(self.request))


class ApiTests(TestCase):
    def setUp(self):
        self.manager, self.employee = accounts()
        self.other_manager = User.objects.create_user(
            "other-manager", role="MANAGER", is_staff=True, is_superuser=True
        )
        self.other_employee = User.objects.create_user(
            "other", role="EMPLOYEE", manager=self.other_manager
        )
        self.request = submit_request(self.employee, payload())
        self.client = APIClient(enforce_csrf_checks=True)

    def post(self, path, data):
        token = self.client.get("/api/auth/csrf/").json()["csrfToken"]
        return self.client.post(path, data, format="json", HTTP_X_CSRFTOKEN=token)

    def test_anonymous_and_cross_role_access(self):
        for path in ("/api/employee/leave-requests/", "/api/manager/leave-requests/"):
            self.assertEqual(self.client.get(path).status_code, 401)
        self.client.force_login(self.employee)
        self.assertEqual(
            self.client.get("/api/manager/leave-requests/").status_code, 403
        )
        self.client.force_login(self.manager)
        self.assertEqual(
            self.client.get("/api/employee/leave-requests/").status_code, 403
        )

    def test_scoped_details_lists_and_review(self):
        for user, role in (
            (self.other_employee, "employee"),
            (self.other_manager, "manager"),
        ):
            self.client.force_login(user)
            base = f"/api/{role}/leave-requests/"
            self.assertEqual(self.client.get(base).json()["count"], 0)
            for pk in (self.request.pk, 999999):
                self.assertEqual(self.client.get(f"{base}{pk}/").status_code, 404)
        response = self.post(
            f"/api/manager/leave-requests/{self.request.pk}/review/",
            decisions(self.request),
        )
        self.assertEqual(response.status_code, 404)

    def test_submission_contract_and_history(self):
        self.client.force_login(self.employee)
        response = self.post(
            "/api/employee/leave-requests/", payload(offset=2, duration="PM")
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["total_days"], "0.5")
        self.assertIn("no-store", response["Cache-Control"])
        history = self.client.get("/api/employee/leave-requests/").json()
        self.assertEqual(history["results"][0]["id"], response.json()["id"])
        self.assertEqual(
            self.client.get(
                f"/api/employee/leave-requests/{response.json()['id']}/"
            ).json(),
            response.json(),
        )

    def test_read_only_and_unknown_fields_rejected(self):
        self.client.force_login(self.employee)
        for field in ("employee", "status", "reviewer", "submitted_at"):
            data = payload(offset=2)
            data[field] = 1
            self.assertEqual(
                self.post("/api/employee/leave-requests/", data).status_code, 400
            )
        data = payload(offset=2)
        data["dates"][0]["decision"] = "APPROVED"
        self.assertEqual(
            self.post("/api/employee/leave-requests/", data).status_code, 400
        )
        self.client.force_login(self.manager)
        for field in ("reviewer", "decided_at", "date", "duration"):
            data = decisions(self.request)
            data["decisions"][0][field] = 1
            self.assertEqual(
                self.post(
                    f"/api/manager/leave-requests/{self.request.pk}/review/", data
                ).status_code,
                400,
            )

    def test_csrf_submission_and_review(self):
        for user, path, data in (
            (self.employee, "/api/employee/leave-requests/", payload(offset=2)),
            (
                self.manager,
                f"/api/manager/leave-requests/{self.request.pk}/review/",
                decisions(self.request),
            ),
        ):
            self.client.force_login(user)
            self.assertEqual(
                self.client.post(path, data, format="json").status_code, 403
            )
            self.assertEqual(
                self.client.post(
                    path, data, format="json", HTTP_X_CSRFTOKEN="invalid"
                ).status_code,
                403,
            )
            self.assertIn(self.post(path, data).status_code, (200, 201))

    def test_manager_filter_and_saved_decisions(self):
        self.client.force_login(self.manager)
        base = "/api/manager/leave-requests/"
        self.assertEqual(self.client.get(base + "?status=pending").json()["count"], 1)
        response = self.post(
            f"{base}{self.request.pk}/review/",
            decisions(self.request, "REJECTED", "Reason"),
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get(base + "?status=processed").json()["count"], 1)
        self.assertEqual(self.client.get(base + "?status=pending").json()["count"], 0)
        self.assertEqual(self.client.get(base + "?status=invalid").status_code, 400)
        self.assertEqual(
            self.post(
                f"{base}{self.request.pk}/review/", decisions(self.request)
            ).status_code,
            409,
        )
        self.client.force_login(self.employee)
        detail = self.client.get(
            f"/api/employee/leave-requests/{self.request.pk}/"
        ).json()
        self.assertEqual(detail["dates"][0]["comment"], "Reason")


class ConcurrencyTests(TransactionTestCase):
    def setUp(self):
        if connection.vendor != "postgresql":
            self.skipTest("Requires PostgreSQL row locks")
        self.manager, self.employee = accounts()

    def run_race(self, operation):
        locked, release = Event(), Event()
        first_pid, second_pid = Queue(), Queue()

        def worker(first):
            close_old_connections()
            try:
                with connection.cursor() as cursor:
                    cursor.execute("SET lock_timeout = '8s'")
                    cursor.execute("SELECT pg_backend_pid()")
                    (first_pid if first else second_pid).put(cursor.fetchone()[0])
                if first:
                    with transaction.atomic():
                        User.objects.select_for_update().get(pk=self.employee.pk)
                        operation()
                        locked.set()
                        if not release.wait(10):
                            raise AssertionError("Timed out waiting to release holder")
                else:
                    operation()
                return "saved"
            except Conflict:
                return "conflict"
            finally:
                connection.close()

        with ThreadPoolExecutor(max_workers=2) as pool:
            holder = pool.submit(worker, True)
            try:
                self.assertTrue(
                    locked.wait(10), "First transaction did not acquire lock"
                )
                waiter = pool.submit(worker, False)
                holder_pid, waiter_pid = first_pid.get(timeout=10), second_pid.get(
                    timeout=10
                )
                self.assertNotEqual(holder_pid, waiter_pid)
                deadline = monotonic() + 5
                blocked = False
                while monotonic() < deadline:
                    with connection.cursor() as cursor:
                        cursor.execute(
                            "SELECT %s = ANY(pg_blocking_pids(%s))",
                            [holder_pid, waiter_pid],
                        )
                        blocked = cursor.fetchone()[0]
                    if blocked:
                        break
                    release.wait(0.02)
                self.assertTrue(
                    blocked, "PostgreSQL did not report actual lock contention"
                )
            finally:
                release.set()
            self.assertCountEqual(
                [holder.result(timeout=12), waiter.result(timeout=12)],
                ["saved", "conflict"],
            )

    def test_concurrent_overlapping_submissions(self):
        self.run_race(
            lambda: submit_request(User.objects.get(pk=self.employee.pk), payload())
        )
        self.assertEqual(LeaveRequest.objects.count(), 1)
        self.assertEqual(LeaveRequestDate.objects.count(), 1)

    def test_concurrent_reviews(self):
        request = submit_request(self.employee, payload(2))
        data = decisions(request)
        self.run_race(
            lambda: review_request(
                User.objects.get(pk=self.manager.pk), request.pk, data
            )
        )
        self.assertEqual(request.status, "APPROVED")
        self.assertEqual(request.dates.filter(decision="APPROVED").count(), 2)
