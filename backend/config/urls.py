from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from accounts.views import RegisterView, LoginView, MeView, UserListView
from availability.views import AvailabilityViewSet
from meetings.views import MeetingViewSet
from tasks.views import TaskViewSet
from dashboard.views import DashboardStatsView

router = DefaultRouter(trailing_slash=True)
router.register("availability", AvailabilityViewSet, basename="availability")
router.register("meetings", MeetingViewSet, basename="meeting")
router.register("tasks", TaskViewSet, basename="task")
urlpatterns = [path("admin/", admin.site.urls), path("api/auth/register/", RegisterView.as_view()),
    path("api/auth/login/", LoginView.as_view()), path("api/auth/refresh/", TokenRefreshView.as_view()),
    path("api/auth/me/", MeView.as_view()), path("api/users/", UserListView.as_view()),
    path("api/dashboard/stats/", DashboardStatsView.as_view()), path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"), path("api/", include(router.urls))]
