from copy import copy
from datetime import date
from django.utils.dateparse import parse_datetime
from rest_framework import serializers
from .models import LeaveRequest, LeaveRequestDate


class StrictSerializer(serializers.Serializer):
    def to_internal_value(self, data):
        if isinstance(data, dict) and set(data) - set(self.fields):
            raise serializers.ValidationError(
                {"non_field_errors": ["Unknown or read-only fields supplied."]}
            )
        return super().to_internal_value(data)


class DateInput(StrictSerializer):
    date = serializers.DateField()
    duration = serializers.ChoiceField(choices=LeaveRequestDate.Duration.choices)


class SubmissionInput(StrictSerializer):
    category = serializers.ChoiceField(choices=LeaveRequest.Category.choices)
    explanation = serializers.CharField(
        max_length=500,
        required=False,
        default="",
        allow_blank=True,
        trim_whitespace=False,
    )
    dates = DateInput(many=True, allow_empty=False, max_length=90)


class DecisionInput(StrictSerializer):
    id = serializers.IntegerField(min_value=1)
    decision = serializers.ChoiceField(choices=["APPROVED", "REJECTED"])
    comment = serializers.CharField(
        max_length=500,
        required=False,
        default="",
        allow_blank=True,
        trim_whitespace=False,
    )


class ReviewInput(StrictSerializer):
    decisions = DecisionInput(many=True, allow_empty=False, max_length=90)


class DateOutput(serializers.ModelSerializer):
    class Meta:
        model = LeaveRequestDate
        fields = [
            "id",
            "date",
            "duration",
            "decision",
            "reviewer",
            "decided_at",
            "comment",
        ]
        read_only_fields = fields


class RequestOutput(serializers.ModelSerializer):
    def to_representation(self, instance):
        from .queries import response_requests

        # Service results are reloaded in one statement too, including parent metadata.
        if not hasattr(instance, "_date_snapshot"):
            instance = response_requests().get(pk=instance.pk)
        snapshot = copy(instance)
        snapshot._response_dates = []
        for item in instance._date_snapshot:
            values = dict(item)
            values["date"] = date.fromisoformat(values["date"])
            if values["decided_at"] is not None:
                values["decided_at"] = parse_datetime(values["decided_at"])
            snapshot._response_dates.append(
                LeaveRequestDate(request_id=instance.pk, **values)
            )
        return super().to_representation(snapshot)

    dates = DateOutput(source="date_records", many=True, read_only=True)
    status = serializers.CharField(read_only=True)
    start_date = serializers.DateField(read_only=True)
    end_date = serializers.DateField(read_only=True)
    total_days = serializers.DecimalField(
        max_digits=4, decimal_places=1, read_only=True
    )
    approved_days = serializers.DecimalField(
        max_digits=4, decimal_places=1, read_only=True
    )
    employee_username = serializers.CharField(
        source="employee.username", read_only=True
    )

    class Meta:
        model = LeaveRequest
        fields = [
            "id",
            "employee",
            "employee_username",
            "category",
            "explanation",
            "submitted_at",
            "cancelled_at",
            "cancellation_reason",
            "status",
            "start_date",
            "end_date",
            "total_days",
            "approved_days",
            "dates",
        ]
        read_only_fields = fields
