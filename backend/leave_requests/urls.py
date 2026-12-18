from django.urls import path
from .views import EmployeeList, EmployeeDetail, ManagerList, ManagerDetail, ManagerReview

urlpatterns = [
    path('employee/leave-requests/', EmployeeList.as_view()),
    path('employee/leave-requests/<int:pk>/', EmployeeDetail.as_view()),
    path('manager/leave-requests/', ManagerList.as_view()),
    path('manager/leave-requests/<int:pk>/', ManagerDetail.as_view()),
    path('manager/leave-requests/<int:pk>/review/', ManagerReview.as_view()),
]
