from datetime import timedelta
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from rest_framework import serializers
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView
from accounts.permissions import IsEmployee, IsManager
from .serializers import StrictSerializer, DateInput, RequestOutput
from .models import LeaveRequest
from .services import submit_request
from .views import ManagerList
from .queries import response_requests


class AssignmentInput(DateInput):
    category = serializers.ChoiceField(choices=LeaveRequest.Category.choices)
    explanation = serializers.CharField(
        max_length=500,
        required=False,
        default="",
        allow_blank=True,
        trim_whitespace=False,
    )


class BatchInput(StrictSerializer):
    assignments = AssignmentInput(many=True, allow_empty=False, max_length=180)


def group_assignments(assignments):
    groups = []
    for item in sorted(
        assignments,
        key=lambda x: (x["category"], x["explanation"], x["date"], x["duration"]),
    ):
        match = next(
            (
                g
                for g in groups
                if g["category"] == item["category"]
                and g["explanation"] == item["explanation"]
                and g["dates"][-1]["date"] + timedelta(days=1) == item["date"]
            ),
            None,
        )
        if match is None:
            match = {
                "category": item["category"],
                "explanation": item["explanation"],
                "dates": [],
            }
            groups.append(match)
        match["dates"].append({"date": item["date"], "duration": item["duration"]})
    return groups


@transaction.atomic
def submit_batch(actor, payload):
    serializer = BatchInput(data=payload)
    serializer.is_valid(raise_exception=True)
    get_user_model().objects.select_for_update().get(pk=actor.pk)
    return [
        submit_request(actor, group)
        for group in group_assignments(serializer.validated_data["assignments"])
    ]


@method_decorator(never_cache, name="dispatch")
class EmployeeBatch(APIView):
    permission_classes = [IsEmployee]

    def post(self, request):
        return Response(
            {
                "results": RequestOutput(
                    submit_batch(request.user, request.data), many=True
                ).data
            },
            status=201,
        )


class WindowInput(StrictSerializer):
    start = serializers.DateField()
    end = serializers.DateField()
    status = serializers.ChoiceField(
        choices=["all", "pending", "processed"], default="all"
    )
    category = serializers.ChoiceField(
        choices=LeaveRequest.Category.choices, required=False
    )
    employee = serializers.IntegerField(min_value=1, required=False)

    def validate(self, data):
        if not 0 <= (data["end"] - data["start"]).days <= 41:
            raise ValidationError("Calendar windows must contain 1–42 dates.")
        return data


@method_decorator(never_cache, name="dispatch")
class EmployeeCalendar(APIView):
    permission_classes = [IsEmployee]
    manager = False

    def get(self, request):
        params = WindowInput(data=request.query_params.dict())
        params.is_valid(raise_exception=True)
        values = params.validated_data
        if self.manager:
            view = ManagerList()
            view.request = request
            queryset = view.get_queryset()
        else:
            if "employee" in values or values["status"] != "all":
                raise ValidationError("Employee calendars only support own entries.")
            queryset = response_requests().filter(employee=request.user)
        if "employee" in values:
            queryset = queryset.filter(employee_id=values["employee"])
        if "category" in values:
            queryset = queryset.filter(category=values["category"])
        queryset = queryset.filter(
            dates__date__range=(values["start"], values["end"])
        ).distinct()
        entries = []
        for record in RequestOutput(queryset, many=True).data:
            for day in record["dates"]:
                if str(values["start"]) <= day["date"] <= str(values["end"]):
                    entries.append(
                        {
                            **{
                                key: record[key]
                                for key in [
                                    "id",
                                    "employee",
                                    "employee_username",
                                    "category",
                                    "status",
                                    "cancelled_at",
                                ]
                            },
                            "date": day["date"],
                            "duration": day["duration"],
                            "decision": day["decision"],
                        }
                    )
        return Response({"entries": entries})


class ManagerCalendar(EmployeeCalendar):
    permission_classes = [IsManager]
    manager = True


@method_decorator(never_cache, name="dispatch")
class ManagerEmployees(APIView):
    permission_classes = [IsManager]

    def get(self, request):
        return Response(
            {
                "employees": list(
                    get_user_model()
                    .objects.filter(manager=request.user, role="EMPLOYEE")
                    .order_by("username")
                    .values("id", "username")
                )
            }
        )
