from django.urls import path
from apps.analytics.views import DashboardMetricsView

urlpatterns = [
    path('admin/dashboard/', DashboardMetricsView.as_view(), name='admin_dashboard'),
]
