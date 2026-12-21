from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction


class Command(BaseCommand):
    help = "Create six synthetic assessment accounts; existing accounts are never overwritten."

    def add_arguments(self, parser):
        parser.add_argument(
            "--password",
            required=True,
            help="Initial password for new synthetic accounts.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        User = get_user_model()
        created = 0
        managers = []
        for number in range(1, 7):
            is_manager = number <= 2
            username = f"manager{number:02}" if is_manager else f"employee{number-2:02}"
            role = "MANAGER" if is_manager else "EMPLOYEE"
            manager = None if is_manager else managers[(number - 3) // 2]
            user, new = User.objects.get_or_create(
                username=username,
                defaults={
                    "password": "!",
                    "role": role,
                    "manager": manager,
                    "first_name": "Synthetic",
                    "last_name": "Assessment",
                },
            )
            if not new and (
                user.role != role
                or user.manager_id != (manager.pk if manager else None)
                or user.first_name != "Synthetic"
                or user.last_name != "Assessment"
            ):
                raise CommandError(
                    f"{username} exists with unexpected details; refusing to overwrite."
                )
            if new:
                user.set_password(options["password"])
                user.save()
                created += 1
            if is_manager:
                managers.append(user)
        self.stdout.write(
            self.style.SUCCESS(
                f"Created {created} synthetic accounts; {6-created} unchanged."
            )
        )
