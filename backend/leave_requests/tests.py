from datetime import date
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models.deletion import ProtectedError
from django.test import TestCase
from django.utils import timezone
from .models import LeaveRequest, LeaveRequestDate


class LeaveTests(TestCase):
    def setUp(self):
        self.manager = get_user_model().objects.create_user("manager", role="MANAGER")
        self.employee = get_user_model().objects.create_user(
            "employee", role="EMPLOYEE", manager=self.manager
        )
        self.request = LeaveRequest.objects.create(
            employee=self.employee, category="LOCAL"
        )
        self.day = LeaveRequestDate.objects.create(
            request=self.request, date=date(2026, 12, 20), duration="FULL"
        )

    def test_unique_dates(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            LeaveRequestDate.objects.create(
                request=self.request, date=self.day.date, duration="AM"
            )

    def test_protection(self):
        for obj in (self.employee, self.request):
            with self.assertRaises(ProtectedError):
                obj.delete()

    def test_owner_validation(self):
        self.request.employee = self.manager
        with self.assertRaises(ValidationError):
            self.request.full_clean()

    def test_status_totals_and_metadata(self):
        self.assertEqual(self.request.status, "PENDING")
        self.assertEqual(self.request.total_days, Decimal("1"))
        self.assertEqual(self.request.start_date, self.day.date)
        self.assertEqual(self.request.end_date, self.day.date)
        self.day.decision = "APPROVED"
        with self.assertRaises(ValidationError):
            self.day.full_clean()
        self.day.reviewer = self.manager
        self.day.decided_at = timezone.now()
        self.day.full_clean()
        self.day.save()
        self.assertEqual(self.request.status, "APPROVED")
        other = LeaveRequestDate.objects.create(
            request=self.request,
            date=date(2026, 12, 21),
            duration="PM",
            decision="REJECTED",
            reviewer=self.manager,
            decided_at=timezone.now(),
            comment="Synthetic reason",
        )
        self.assertEqual(self.request.status, "PARTIALLY_APPROVED")
        self.assertEqual(self.request.total_days, Decimal("1.5"))
        self.assertEqual(self.request.approved_days, Decimal("1"))
        other.comment = " "
        with self.assertRaises(ValidationError):
            other.full_clean()
        self.day.decision = "REJECTED"
        self.day.comment = "Synthetic reason"
        self.day.save()
        self.assertEqual(self.request.status, "REJECTED")
        self.request.cancelled_at = timezone.now()
        self.assertEqual(self.request.status, "CANCELLED")
        self.assertEqual(self.request.approved_days, 0)

    def test_empty_request_derived_values(self):
        request = LeaveRequest.objects.create(employee=self.employee, category="LOCAL")
        self.assertEqual(request.status, "PENDING")
        self.assertIsNone(request.start_date)
        self.assertIsNone(request.end_date)
        self.assertEqual(request.total_days, Decimal("0"))
        self.assertEqual(request.approved_days, Decimal("0"))

    def test_pending_with_final_decisions(self):
        other = LeaveRequestDate.objects.create(
            request=self.request,
            date=date(2026, 12, 21),
            duration="AM",
            decision="APPROVED",
            reviewer=self.manager,
            decided_at=timezone.now(),
        )
        self.assertEqual(other.days, Decimal("0.5"))
        self.assertEqual(self.request.status, "PENDING")
        self.assertEqual(self.request.total_days, Decimal("1.5"))
        self.assertEqual(self.request.approved_days, Decimal("0.5"))
        other.decision = "REJECTED"
        other.comment = "Synthetic reason"
        other.save()
        self.assertEqual(self.request.status, "PENDING")
        self.assertEqual(self.request.approved_days, Decimal("0"))

    def test_reviewer_reference_protected(self):
        reviewer = get_user_model().objects.create_user("reviewer", role="MANAGER")
        self.day.decision = "APPROVED"
        self.day.reviewer = reviewer
        self.day.decided_at = timezone.now()
        self.day.save()
        with self.assertRaises(ProtectedError):
            reviewer.delete()

    def test_invalid_choices_rejected_by_database(self):
        for obj, field, value in (
            (self.request, "category", "INVALID"),
            (self.day, "duration", "BAD"),
            (self.day, "decision", "INVALID"),
        ):
            with (
                self.subTest(field=field),
                self.assertRaises(IntegrityError),
                transaction.atomic(),
            ):
                type(obj).objects.filter(pk=obj.pk).update(**{field: value})

    def test_required_explanations(self):
        for category in ("ABSENCE", "OTHER"):
            self.request.category = category
            for explanation in ("", "   "):
                self.request.explanation = explanation
                with (
                    self.subTest(category=category, explanation=explanation),
                    self.assertRaises(ValidationError) as error,
                ):
                    self.request.full_clean()
                self.assertIn("explanation", error.exception.message_dict)
            self.request.explanation = "Synthetic explanation"
            self.request.full_clean()

    def test_required_rejection_reason(self):
        self.day.decision = "REJECTED"
        self.day.reviewer = self.manager
        self.day.decided_at = timezone.now()
        for comment in ("", "   "):
            self.day.comment = comment
            with (
                self.subTest(comment=comment),
                self.assertRaises(ValidationError) as error,
            ):
                self.day.full_clean()
            self.assertIn("comment", error.exception.message_dict)
        with self.assertRaises(IntegrityError), transaction.atomic():
            LeaveRequestDate.objects.filter(pk=self.day.pk).update(
                decision="REJECTED",
                reviewer=self.manager,
                decided_at=timezone.now(),
                comment="",
            )

    def test_text_length_boundaries(self):
        self.day.decision = "REJECTED"
        self.day.reviewer = self.manager
        self.day.decided_at = timezone.now()
        for obj, field in (
            (self.request, "explanation"),
            (self.request, "cancellation_reason"),
            (self.day, "comment"),
        ):
            with self.subTest(field=field):
                setattr(obj, field, "x" * 500)
                obj.full_clean()
                obj.save()
                obj.refresh_from_db()
                self.assertEqual(len(getattr(obj, field)), 500)
                setattr(obj, field, "x" * 501)
                with self.assertRaises(ValidationError) as error:
                    obj.full_clean()
                self.assertIn(field, error.exception.message_dict)
                setattr(obj, field, "x" * 500)
