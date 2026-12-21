from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError as ModelValidationError
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import (
    APIException,
    NotFound,
    PermissionDenied,
    ValidationError,
)

from .models import LeaveRequest, LeaveRequestDate
from .serializers import SubmissionInput, ReviewInput


class Conflict(APIException):
    status_code = 409
    default_code = "conflict"
    default_detail = "The request conflicts with existing leave or its current state."


def validate_model(instance):
    try:
        instance.full_clean()
    except ModelValidationError as error:
        raise ValidationError(error.message_dict) from error


@transaction.atomic
def submit_request(actor, payload):
    data = SubmissionInput(data=payload)
    data.is_valid(raise_exception=True)
    values = data.validated_data
    days = sorted(values["dates"], key=lambda item: item["date"])
    dates = [item["date"] for item in days]
    if len(set(dates)) != len(dates) or (dates[-1] - dates[0]).days + 1 != len(dates):
        raise ValidationError({"dates": "Dates must be unique and consecutive."})
    today = timezone.localdate()
    earliest = (
        today - timedelta(days=30)
        if values["category"] in ("SICK", "ABSENCE")
        else today
    )
    if dates[0] < earliest:
        raise ValidationError(
            {"dates": "Dates exceed the permitted retrospective window."}
        )
    # All workflow writers lock the employee first, then any existing request.
    # Locking a stable row also protects the absence of conflicting date rows.
    employee = get_user_model().objects.select_for_update().get(pk=actor.pk)
    if employee.role != "EMPLOYEE" or not employee.is_active:
        raise PermissionDenied()
    request = LeaveRequest(
        employee=employee,
        category=values["category"],
        explanation=values["explanation"],
    )
    validate_model(request)
    blocking = LeaveRequestDate.objects.filter(
        request__employee=employee,
        request__cancelled_at__isnull=True,
        date__in=dates,
        decision__in=["PENDING", "APPROVED"],
    ).values_list("date", "duration")
    requested = {item["date"]: item["duration"] for item in days}
    if any(
        duration == "FULL" or requested[day] == "FULL" or duration == requested[day]
        for day, duration in blocking
    ):
        raise Conflict("Requested dates overlap pending or approved leave.")
    request.save()
    records = [LeaveRequestDate(request=request, **item) for item in days]
    for record in records:
        validate_model(record)
    for record in records:
        record.save()
    return request


@transaction.atomic
def review_request(actor, request_id, payload):
    if actor.role != "MANAGER" or not actor.is_active:
        raise PermissionDenied()
    # Scope before exposing validation/state information, then recheck assignment
    # after acquiring the employee lock (an assignment may have changed).
    employee_id = (
        LeaveRequest.objects.filter(pk=request_id, employee__manager=actor)
        .values_list("employee_id", flat=True)
        .first()
    )
    if employee_id is None:
        raise NotFound()
    employee = get_user_model().objects.select_for_update().get(pk=employee_id)
    if employee.manager_id != actor.pk or employee.role != "EMPLOYEE":
        raise NotFound()
    request = LeaveRequest.objects.select_for_update().get(pk=request_id)
    days = list(request.dates.select_for_update().all())
    if (
        request.cancelled_at
        or not days
        or any(day.decision != "PENDING" for day in days)
    ):
        raise Conflict("Only entirely pending, non-cancelled requests can be reviewed.")
    serializer = ReviewInput(data=payload)
    serializer.is_valid(raise_exception=True)
    decisions = serializer.validated_data["decisions"]
    ids = [item["id"] for item in decisions]
    if len(set(ids)) != len(ids) or set(ids) != {day.pk for day in days}:
        raise ValidationError(
            {"decisions": "Supply exactly one decision for every requested date."}
        )
    by_id = {item["id"]: item for item in decisions}
    now = timezone.now()
    for day in days:
        item = by_id[day.pk]
        day.decision, day.comment = item["decision"], item["comment"]
        day.reviewer, day.decided_at = actor, now
        validate_model(day)
    for day in days:
        day.save(update_fields=["decision", "comment", "reviewer", "decided_at"])
    return request
