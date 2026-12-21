from django.contrib.auth import get_user_model
from django.db.models import Exists, OuterRef, Q
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from rest_framework.exceptions import ValidationError
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.parsers import JSONParser
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsEmployee, IsManager
from .models import LeaveRequestDate
from .queries import response_requests
from .pagination import RelativePageNumberPagination
from .serializers import RequestOutput
from .services import submit_request, review_request


@method_decorator(never_cache, name="dispatch")
class EmployeeList(ListAPIView):
    permission_classes = [IsEmployee]
    serializer_class = RequestOutput
    pagination_class = RelativePageNumberPagination
    parser_classes = [JSONParser]
    renderer_classes = [JSONRenderer]

    def get_queryset(self):
        return (
            response_requests()
            .filter(employee=self.request.user)
            .order_by("-submitted_at", "-pk")
        )

    def post(self, request):
        result = submit_request(request.user, request.data)
        return Response(RequestOutput(result).data, status=201)


@method_decorator(never_cache, name="dispatch")
class EmployeeDetail(RetrieveAPIView):
    permission_classes = [IsEmployee]
    serializer_class = RequestOutput
    renderer_classes = [JSONRenderer]

    def get_queryset(self):
        return response_requests().filter(employee=self.request.user)


class ManagerList(EmployeeList):
    permission_classes = [IsManager]
    http_method_names = ["get", "head", "options"]

    def get_queryset(self):
        queryset = (
            response_requests()
            .filter(employee__manager=self.request.user)
            .order_by("-submitted_at", "-pk")
        )
        category = self.request.query_params.get("category")
        employee = self.request.query_params.get("employee")
        if category is not None:
            if category not in ("LOCAL", "SICK", "ABSENCE", "OTHER"):
                raise ValidationError({"category": "Invalid category."})
            queryset = queryset.filter(category=category)
        if employee is not None:
            if (
                not employee.isdecimal()
                or len(employee) > 18
                or not get_user_model()
                .objects.filter(
                    pk=int(employee), manager=self.request.user, role="EMPLOYEE"
                )
                .exists()
            ):
                raise ValidationError({"employee": "Invalid team employee."})
            queryset = queryset.filter(employee_id=int(employee))
        state = self.request.query_params.get("status", "all")
        if state not in ("all", "pending", "processed"):
            raise ValidationError({"status": "Use all, pending or processed."})
        pending = LeaveRequestDate.objects.filter(
            request=OuterRef("pk"), decision="PENDING"
        )
        dates = LeaveRequestDate.objects.filter(request=OuterRef("pk"))
        queryset = queryset.annotate(
            has_pending=Exists(pending), has_dates=Exists(dates)
        )
        if state == "pending":
            queryset = queryset.filter(
                Q(has_pending=True) | Q(has_dates=False), cancelled_at__isnull=True
            )
        elif state == "processed":
            queryset = queryset.filter(
                cancelled_at__isnull=True, has_pending=False, has_dates=True
            )
        return queryset


class ManagerDetail(EmployeeDetail):
    permission_classes = [IsManager]

    def get_queryset(self):
        return response_requests().filter(employee__manager=self.request.user)


@method_decorator(never_cache, name="dispatch")
class ManagerReview(APIView):
    permission_classes = [IsManager]
    parser_classes = [JSONParser]
    renderer_classes = [JSONRenderer]

    def post(self, request, pk):
        result = review_request(request.user, pk, request.data)
        return Response(RequestOutput(result).data)
