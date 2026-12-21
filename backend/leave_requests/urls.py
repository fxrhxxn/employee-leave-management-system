from .enhancements import (
    EmployeeCancel,
    EmployeeDashboard,
    ManagerDashboard,
    TeamAvailability,
)
from .calendar import EmployeeBatch, EmployeeCalendar, ManagerCalendar, ManagerEmployees
from django.urls import path
from .views import (
    EmployeeList,
    EmployeeDetail,
    ManagerList,
    ManagerDetail,
    ManagerReview,
)

urlpatterns = [
    path("employee/dashboard/", EmployeeDashboard.as_view()),
    path("manager/dashboard/", ManagerDashboard.as_view()),
    path("employee/leave-requests/<int:pk>/cancel/", EmployeeCancel.as_view()),
    path("manager/leave-requests/<int:pk>/availability/", TeamAvailability.as_view()),
    path("manager/employees/", ManagerEmployees.as_view()),
    path("employee/leave-requests/batch/", EmployeeBatch.as_view()),
    path("employee/leave-requests/calendar/", EmployeeCalendar.as_view()),
    path("manager/leave-requests/calendar/", ManagerCalendar.as_view()),
    path("employee/leave-requests/", EmployeeList.as_view()),
    path("employee/leave-requests/<int:pk>/", EmployeeDetail.as_view()),
    path("manager/leave-requests/", ManagerList.as_view()),
    path("manager/leave-requests/<int:pk>/", ManagerDetail.as_view()),
    path("manager/leave-requests/<int:pk>/review/", ManagerReview.as_view()),
]
