from decimal import Decimal
from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models


class LeaveRequest(models.Model):
    class Category(models.TextChoices):
        LOCAL = "LOCAL", "Local"
        SICK = "SICK", "Sick"
        ABSENCE = "ABSENCE", "Absence"
        OTHER = "OTHER", "Other"

    employee = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="leave_requests",
    )
    category = models.CharField(max_length=7, choices=Category.choices)
    explanation = models.CharField(max_length=500, blank=True)
    submitted_at = models.DateTimeField(auto_now_add=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)
    cancellation_reason = models.CharField(max_length=500, blank=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(category__in=["LOCAL", "SICK", "ABSENCE", "OTHER"]),
                name="request_valid_category",
            )
        ]
        indexes = [models.Index(fields=["employee", "-submitted_at"])]

    def clean(self):
        super().clean()
        if self.employee_id and self.employee.role != "EMPLOYEE":
            raise ValidationError({"employee": "Only employees can request leave."})
        if self.category in ("OTHER", "ABSENCE") and not self.explanation.strip():
            raise ValidationError({"explanation": "An explanation is required."})

    @property
    def date_records(self):
        """Use the response snapshot when present; ordinary instances stay live."""
        if hasattr(self, "_response_dates"):
            return self._response_dates
        return list(self.dates.all())

    @property
    def status(self):
        if self.cancelled_at:
            return "CANCELLED"
        decisions = {day.decision for day in self.date_records}
        if not decisions or "PENDING" in decisions:
            return "PENDING"
        return next(iter(decisions)) if len(decisions) == 1 else "PARTIALLY_APPROVED"

    @property
    def start_date(self):
        return min((day.date for day in self.date_records), default=None)

    @property
    def end_date(self):
        return max((day.date for day in self.date_records), default=None)

    @property
    def total_days(self):
        return sum((day.days for day in self.date_records), Decimal("0"))

    @property
    def approved_days(self):
        if self.cancelled_at:
            return Decimal("0")
        return sum(
            (day.days for day in self.date_records if day.decision == "APPROVED"),
            Decimal("0"),
        )


class LeaveRequestDate(models.Model):
    class Duration(models.TextChoices):
        FULL = "FULL", "Full day"
        AM = "AM", "Morning"
        PM = "PM", "Afternoon"

    class Decision(models.TextChoices):
        PENDING = "PENDING", "Pending"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"

    request = models.ForeignKey(
        LeaveRequest, on_delete=models.PROTECT, related_name="dates"
    )
    date = models.DateField()
    duration = models.CharField(max_length=4, choices=Duration.choices)
    decision = models.CharField(
        max_length=8, choices=Decision.choices, default=Decision.PENDING
    )
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="reviewed_leave_dates",
    )
    decided_at = models.DateTimeField(null=True, blank=True)
    comment = models.CharField(max_length=500, blank=True)

    class Meta:
        ordering = ["date"]
        constraints = [
            models.UniqueConstraint(
                fields=["request", "date"], name="unique_request_date"
            ),
            models.CheckConstraint(
                condition=models.Q(duration__in=["FULL", "AM", "PM"]),
                name="date_valid_duration",
            ),
            models.CheckConstraint(
                condition=models.Q(
                    decision="PENDING",
                    reviewer__isnull=True,
                    decided_at__isnull=True,
                    comment="",
                )
                | models.Q(
                    decision__in=["APPROVED", "REJECTED"],
                    reviewer__isnull=False,
                    decided_at__isnull=False,
                ),
                name="date_decision_metadata",
            ),
            models.CheckConstraint(
                condition=~models.Q(decision="REJECTED") | ~models.Q(comment=""),
                name="date_rejection_comment",
            ),
        ]
        indexes = [models.Index(fields=["date", "decision"])]

    def clean(self):
        super().clean()
        if self.reviewer_id and self.reviewer.role != "MANAGER":
            raise ValidationError({"reviewer": "Reviewer must be a manager."})
        if self.decision == self.Decision.REJECTED and not self.comment.strip():
            raise ValidationError({"comment": "A rejection reason is required."})

    @property
    def days(self):
        return Decimal("1") if self.duration == self.Duration.FULL else Decimal("0.5")
