from django.contrib.auth.models import AbstractUser
from django.core.exceptions import ValidationError
from django.db import models

from .managers import UserManager


class User(AbstractUser):
    class Role(models.TextChoices):
        EMPLOYEE = "EMPLOYEE", "Employee"
        MANAGER = "MANAGER", "Manager"

    role = models.CharField(max_length=8, choices=Role.choices)
    manager = models.ForeignKey(
        "self",
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="employees",
    )

    objects = UserManager()

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(role="EMPLOYEE", manager__isnull=False)
                | models.Q(role="MANAGER", manager__isnull=True),
                name="user_role_manager_shape",
            ),
            models.CheckConstraint(
                condition=~models.Q(manager=models.F("pk")), name="user_not_own_manager"
            ),
        ]

    def clean(self):
        super().clean()
        if self.role == self.Role.EMPLOYEE:
            if (
                not self.manager_id
                or self.manager_id == self.pk
                or self.manager.role != self.Role.MANAGER
            ):
                raise ValidationError(
                    {
                        "manager": "Employees require a different user with the Manager role."
                    }
                )
        elif self.manager_id:
            raise ValidationError({"manager": "Managers cannot have a manager."})
        if self.pk and self.role != self.Role.MANAGER and self.employees.exists():
            raise ValidationError(
                {"role": "A manager with assigned employees cannot change role."}
            )

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)
