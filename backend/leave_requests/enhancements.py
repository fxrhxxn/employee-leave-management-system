from decimal import Decimal
from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import F
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from rest_framework import serializers
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView
from accounts.permissions import IsEmployee, IsManager
from .models import LeaveRequest, LeaveRequestDate
from .queries import response_requests
from .serializers import StrictSerializer, RequestOutput
from .services import Conflict


class CancellationInput(StrictSerializer):
    cancellation_reason = serializers.CharField(
        max_length=500,
        allow_blank=True,
        required=False,
        default="",
        trim_whitespace=False,
    )


@transaction.atomic
def cancel_request(actor, request_id, payload):
    if actor.role != "EMPLOYEE" or not actor.is_active:
        raise PermissionDenied()
    employee = get_user_model().objects.select_for_update().get(pk=actor.pk)
    if employee.role != "EMPLOYEE" or not employee.is_active:
        raise PermissionDenied()
    request = (
        LeaveRequest.objects.select_for_update()
        .filter(pk=request_id, employee=employee)
        .first()
    )
    if request is None:
        raise NotFound()
    dates = list(request.dates.select_for_update().all())
    if (
        request.cancelled_at
        or not dates
        or any(day.decision != "PENDING" for day in dates)
    ):
        raise Conflict("Only entirely pending requests can be cancelled.")
    serializer = CancellationInput(data=payload)
    serializer.is_valid(raise_exception=True)
    request.cancelled_at = timezone.now()
    request.cancellation_reason = serializer.validated_data["cancellation_reason"]
    request.save(update_fields=["cancelled_at", "cancellation_reason"])
    return request


@method_decorator(never_cache, name="dispatch")
class EmployeeCancel(APIView):
    permission_classes = [IsEmployee]

    def post(self, request, pk):
        return Response(
            RequestOutput(cancel_request(request.user, pk, request.data)).data
        )


@method_decorator(never_cache, name="dispatch")
class EmployeeDashboard(APIView):
    permission_classes = [IsEmployee]
    manager = False

    def get(self, request):
        queryset = response_requests()
        queryset = (
            queryset.filter(employee__manager=request.user)
            if self.manager
            else queryset.filter(employee=request.user)
        )
        counts = dict.fromkeys(
            ["PENDING", "APPROVED", "PARTIALLY_APPROVED", "REJECTED", "CANCELLED"], 0
        )
        total = Decimal("0.0")
        for row in RequestOutput(queryset, many=True).data:
            counts[row["status"]] += 1
            total += Decimal(row["approved_days"])
        result = {
            "period": "all_time",
            "request_counts": counts,
            "approved_days": format(total, ".1f"),
        }
        if self.manager:
            result["team_members"] = (
                get_user_model()
                .objects.filter(manager=request.user, role="EMPLOYEE")
                .count()
            )
        return Response(result)


class ManagerDashboard(EmployeeDashboard):
    permission_classes = [IsManager]
    manager = True


@method_decorator(never_cache, name="dispatch")
class TeamAvailability(APIView):
    permission_classes = [IsManager]

    def get(self, request, pk):
        # Scope the target and related dates inside the same statement as availability.
        target = LeaveRequest.objects.filter(pk=pk, employee__manager=request.user)
        if not target.exists():
            raise NotFound()
        rows = (
            LeaveRequestDate.objects.filter(
                request__employee__manager=request.user,
                request__cancelled_at__isnull=True,
                decision="APPROVED",
                date__in=LeaveRequestDate.objects.filter(request__in=target).values(
                    "date"
                ),
            )
            .exclude(request__employee_id__in=target.values("employee_id"))
            .order_by("date", "request__employee__username", "pk")
        )
        return Response(
            {
                "entries": list(
                    rows.values(
                        "date", "duration", username=F("request__employee__username")
                    )
                )
            }
        )
