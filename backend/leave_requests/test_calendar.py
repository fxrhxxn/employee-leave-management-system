from datetime import timedelta
from django.test import TestCase
from django.utils import timezone
from rest_framework.exceptions import APIException
from .test_workflows import accounts
from .calendar import submit_batch
from .models import LeaveRequest


class BatchTests(TestCase):
    def setUp(self):
        self.manager, self.employee = accounts()

    def assignment(self, offset=0, duration="FULL", category="LOCAL", explanation=""):
        return {
            "date": str(timezone.localdate() + timedelta(days=offset)),
            "duration": duration,
            "category": category,
            "explanation": explanation,
        }

    def test_consecutive_grouping(self):
        result = submit_batch(
            self.employee, {"assignments": [self.assignment(), self.assignment(1)]}
        )
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].total_days, 2)

    def test_opposite_halves_and_gaps(self):
        result = submit_batch(
            self.employee,
            {
                "assignments": [
                    self.assignment(duration="AM"),
                    self.assignment(duration="PM", category="SICK"),
                    self.assignment(2),
                ]
            },
        )
        self.assertEqual(len(result), 3)

    def test_conflict_rolls_back(self):
        with self.assertRaises(APIException):
            submit_batch(
                self.employee, {"assignments": [self.assignment(), self.assignment()]}
            )
        self.assertEqual(LeaveRequest.objects.count(), 0)

    def test_invalid_reason_rolls_back(self):
        with self.assertRaises(APIException):
            submit_batch(
                self.employee,
                {
                    "assignments": [
                        self.assignment(),
                        self.assignment(1, category="OTHER"),
                    ]
                },
            )
        self.assertEqual(LeaveRequest.objects.count(), 0)

    def test_does_not_split_overlong_period(self):
        with self.assertRaises(APIException):
            submit_batch(
                self.employee, {"assignments": [self.assignment(i) for i in range(91)]}
            )
        self.assertEqual(LeaveRequest.objects.count(), 0)

    def test_calendar_scope_and_window(self):
        from rest_framework.test import APIClient

        submit_batch(self.employee, {"assignments": [self.assignment()]})
        client = APIClient()
        url = "/api/employee/leave-requests/calendar/"
        self.assertEqual(client.get(url).status_code, 401)
        client.force_authenticate(self.employee)
        day = str(timezone.localdate())
        response = client.get(url, {"start": day, "end": day})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["entries"]), 1)
        self.assertEqual(client.get(url, {"start": day, "end": "bad"}).status_code, 400)
        client.force_authenticate(self.manager)
        self.assertEqual(client.get(url, {"start": day, "end": day}).status_code, 403)


class SecurityTests(TestCase):
    setUp = BatchTests.setUp
    assignment = BatchTests.assignment

    def test_batch_roles_csrf_and_strict_fields(self):
        from rest_framework.test import APIClient

        client = APIClient(enforce_csrf_checks=True)
        url = "/api/employee/leave-requests/batch/"
        data = {"assignments": [self.assignment()]}
        self.assertEqual(client.post(url, data, format="json").status_code, 401)
        client.force_login(self.manager)
        self.assertEqual(client.post(url, data, format="json").status_code, 403)
        client.force_login(self.employee)
        self.assertEqual(client.post(url, data, format="json").status_code, 403)
        self.assertEqual(
            client.post(
                url, data, format="json", HTTP_X_CSRFTOKEN="invalid"
            ).status_code,
            403,
        )
        token = client.get("/api/auth/csrf/").json()["csrfToken"]
        for key in ["employee", "decision", "reviewer"]:
            invalid = {"assignments": [{**self.assignment(), key: 1}]}
            self.assertEqual(
                client.post(
                    url, invalid, format="json", HTTP_X_CSRFTOKEN=token
                ).status_code,
                400,
            )
        self.assertEqual(LeaveRequest.objects.count(), 0)

    def test_manager_filters_and_options(self):
        from rest_framework.test import APIClient

        other_manager, other_employee = accounts_other()
        submit_batch(self.employee, {"assignments": [self.assignment(category="SICK")]})
        submit_batch(other_employee, {"assignments": [self.assignment()]})
        client = APIClient()
        client.force_authenticate(self.manager)
        team = client.get("/api/manager/employees/").json()["employees"]
        self.assertEqual([row["id"] for row in team], [self.employee.pk])
        base = "/api/manager/leave-requests/"
        self.assertEqual(
            client.get(base, {"employee": other_employee.pk}).status_code, 400
        )
        self.assertEqual(client.get(base, {"employee": "bad"}).status_code, 400)
        self.assertEqual(client.get(base, {"category": "bad"}).status_code, 400)
        self.assertEqual(
            client.get(base, {"employee": self.employee.pk, "category": "SICK"}).json()[
                "count"
            ],
            1,
        )
        self.assertEqual(client.get(base, {"category": "LOCAL"}).json()["count"], 0)

    def test_clipped_mixed_request_and_cancelled(self):
        from rest_framework.test import APIClient
        from .services import review_request

        request = submit_batch(
            self.employee, {"assignments": [self.assignment(), self.assignment(1)]}
        )[0]
        days = list(request.dates.all())
        review_request(
            self.manager,
            request.pk,
            {
                "decisions": [
                    {"id": days[0].pk, "decision": "APPROVED"},
                    {"id": days[1].pk, "decision": "REJECTED", "comment": "Coverage"},
                ]
            },
        )
        client = APIClient()
        client.force_authenticate(self.employee)
        day = str(timezone.localdate())
        url = "/api/employee/leave-requests/calendar/"
        row = client.get(url, {"start": day, "end": day}).json()["entries"][0]
        self.assertEqual(
            (row["status"], row["decision"]), ("PARTIALLY_APPROVED", "APPROVED")
        )
        request.cancelled_at = timezone.now()
        request.save()
        self.assertEqual(
            client.get(url, {"start": day, "end": day}).json()["entries"][0]["status"],
            "CANCELLED",
        )


def accounts_other():
    from django.contrib.auth import get_user_model

    user = get_user_model()
    manager = user.objects.create_user("other_manager", role="MANAGER")
    employee = user.objects.create_user(
        "other_employee", role="EMPLOYEE", manager=manager
    )
    return manager, employee


from django.test import TransactionTestCase
from .test_workflows import ConcurrencyTests, payload
from .services import submit_request
from django.contrib.auth import get_user_model


class BatchConcurrencyTests(TransactionTestCase):
    setUp = ConcurrencyTests.setUp
    run_race = ConcurrencyTests.run_race

    def batch(self):
        data = payload(2)
        return submit_batch(
            get_user_model().objects.get(pk=self.employee.pk),
            {
                "assignments": [
                    {
                        **d,
                        "category": data["category"],
                        "explanation": data["explanation"],
                    }
                    for d in data["dates"]
                ]
            },
        )

    def test_competing_batches(self):
        self.run_race(self.batch)
        self.assertEqual(LeaveRequest.objects.count(), 1)
        self.assertEqual(LeaveRequest.objects.get().dates.count(), 2)

    def test_batch_and_individual(self):
        from threading import Lock

        guard = Lock()
        calls = []

        def operation():
            with guard:
                first = not calls
                calls.append(True)
            if first:
                return self.batch()
            return submit_request(
                get_user_model().objects.get(pk=self.employee.pk), payload()
            )

        self.run_race(operation)
        self.assertEqual(LeaveRequest.objects.count(), 1)
        self.assertEqual(LeaveRequest.objects.get().dates.count(), 2)
