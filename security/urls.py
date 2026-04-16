from django.urls import path
from . import views

app_name = "security"

urlpatterns = [
    path("portal/", views.portal, name="portal"),
]
