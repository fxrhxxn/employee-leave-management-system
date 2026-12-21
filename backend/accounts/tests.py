from io import StringIO
from django.contrib.auth import get_user_model, authenticate
from django.core.exceptions import ValidationError
from django.core.management import call_command
from django.core.management.base import CommandError
from unittest.mock import patch
from django.db.models.deletion import ProtectedError
from django.test import TestCase

User = get_user_model()


class UserTests(TestCase):
    def test_configuration_and_authentication(self):
        self.assertEqual(User._meta.label, "accounts.User")
        user = User.objects.create_user(
            "manager", role="MANAGER", password="synthetic-test"
        )
        self.assertEqual(
            authenticate(username="manager", password="synthetic-test"), user
        )
        self.assertNotEqual(user.password, "synthetic-test")

    def test_relationships(self):
        manager = User.objects.create_user("manager", role="MANAGER")
        employee = User.objects.create_user(
            "employee", role="EMPLOYEE", manager=manager
        )
        with self.assertRaises(ValidationError):
            User.objects.create_user("invalid", role="EMPLOYEE")
        with self.assertRaises(ValidationError):
            User.objects.create_user("invalid", role="EMPLOYEE", manager=employee)
        with self.assertRaises(ProtectedError):
            manager.delete()
        manager.role = "EMPLOYEE"
        manager.manager = employee
        with self.assertRaises(ValidationError):
            manager.save()

    def test_seed_repeatability(self):
        for _ in range(2):
            call_command(
                "seed_assessment", password="synthetic-test", stdout=StringIO()
            )
        self.assertEqual(User.objects.count(), 6)
        self.assertEqual(User.objects.filter(role="MANAGER").count(), 2)
        for manager in User.objects.filter(role="MANAGER"):
            self.assertEqual(manager.employees.count(), 2)
        self.assertTrue(
            User.objects.get(username="employee01").check_password("synthetic-test")
        )

    def test_self_management_prevented(self):
        user = User.objects.create_user("manager", role="MANAGER")
        user.role = "EMPLOYEE"
        user.manager = user
        with self.assertRaises(ValidationError) as error:
            user.save()
        self.assertIn("manager", error.exception.message_dict)

    def test_manager_cannot_have_manager(self):
        manager = User.objects.create_user("manager", role="MANAGER")
        with self.assertRaises(ValidationError):
            User.objects.create_user("invalid", role="MANAGER", manager=manager)

    def test_invalid_roles_rejected(self):
        for role in ("INVALID", "", None):
            with self.subTest(role=role), self.assertRaises(ValidationError):
                User.objects.create_user("invalid", role=role)

    def test_ordinary_creation_requires_role(self):
        with self.assertRaises(ValidationError) as error:
            User.objects.create_user("missing")
        self.assertIn("role", error.exception.message_dict)
        with self.assertRaises(ValidationError):
            User.objects.create(username="direct", password="!")
        self.assertEqual(User.objects.count(), 0)

    def test_manager_with_employees_cannot_change_role(self):
        manager = User.objects.create_user("manager", role="MANAGER")
        other = User.objects.create_user("other", role="MANAGER")
        User.objects.create_user("employee", role="EMPLOYEE", manager=manager)
        manager.role = "EMPLOYEE"
        manager.manager = other
        with self.assertRaises(ValidationError) as error:
            manager.save()
        self.assertIn("role", error.exception.message_dict)
        manager.refresh_from_db()
        self.assertEqual(manager.role, "MANAGER")
        self.assertIsNone(manager.manager_id)

    def test_superuser_creation(self):
        user = User.objects.create_superuser("admin", password="synthetic-test")
        self.assertEqual(user.role, "MANAGER")
        self.assertIsNone(user.manager_id)
        self.assertTrue(user.is_staff)
        self.assertTrue(user.is_superuser)
        self.assertTrue(user.check_password("synthetic-test"))

    def test_createsuperuser_command(self):
        with patch.dict("os.environ", {"DJANGO_SUPERUSER_PASSWORD": "synthetic-test"}):
            call_command(
                "createsuperuser",
                username="admin",
                email="",
                interactive=False,
                stdout=StringIO(),
            )
        self.assertEqual(User.objects.get(username="admin").role, "MANAGER")

    def test_permission_flags_independent_of_role(self):
        manager = User.objects.create_user("manager", role="MANAGER")
        self.assertFalse(manager.is_staff)
        self.assertFalse(manager.is_superuser)
        employee = User.objects.create_superuser(
            "admin", role="EMPLOYEE", manager=manager
        )
        self.assertTrue(employee.is_staff)
        self.assertTrue(employee.is_superuser)
        for flag in ("is_staff", "is_superuser"):
            with self.subTest(flag=flag), self.assertRaises(ValueError):
                User.objects.create_superuser("invalid", **{flag: False})

    def test_seed_exact_mappings_and_password_preservation(self):
        call_command("seed_assessment", password="synthetic-test", stdout=StringIO())
        user = User.objects.get(username="employee01")
        user.set_password("changed-synthetic-password")
        user.save()
        before = dict(User.objects.values_list("username", "password"))
        call_command(
            "seed_assessment", password="different-password", stdout=StringIO()
        )
        self.assertEqual(dict(User.objects.values_list("username", "password")), before)
        self.assertEqual(
            dict(User.objects.values_list("username", "manager__username")),
            {
                "manager01": None,
                "manager02": None,
                "employee01": "manager01",
                "employee02": "manager01",
                "employee03": "manager02",
                "employee04": "manager02",
            },
        )

    def test_seed_conflict_rolls_back_all_new_accounts(self):
        existing = User.objects.create_user(
            "employee04", role="MANAGER", password="preserve-me"
        )
        before = list(User.objects.values())
        with self.assertRaisesMessage(
            CommandError, "employee04 exists with unexpected details"
        ):
            call_command(
                "seed_assessment", password="synthetic-test", stdout=StringIO()
            )
        self.assertEqual(list(User.objects.values()), before)
        existing.refresh_from_db()
        self.assertTrue(existing.check_password("preserve-me"))
