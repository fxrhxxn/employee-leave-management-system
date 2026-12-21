from django.contrib.postgres.expressions import ArraySubquery
from django.db.models import OuterRef
from django.db.models.functions import JSONObject

from .models import LeaveRequest, LeaveRequestDate


def response_requests():
    """Parent, authorization/filter predicates and dates share one SQL snapshot."""
    dates = (
        LeaveRequestDate.objects.filter(request_id=OuterRef("pk"))
        .order_by("date")
        .values(
            item=JSONObject(
                id="pk",
                date="date",
                duration="duration",
                decision="decision",
                reviewer_id="reviewer_id",
                decided_at="decided_at",
                comment="comment",
            )
        )
    )
    return LeaveRequest.objects.select_related("employee").annotate(
        _date_snapshot=ArraySubquery(dates)
    )
