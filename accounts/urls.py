from django.urls import path
from . import views

app_name = "accounts"

urlpatterns = [
    path("login/",          views.login_view,         name="login"),
    path("logout/",         views.logout_view,         name="logout"),
    path("register/",       views.register_view,       name="register"),
    path("redirect/",       views.redirect_view,       name="redirect"),
    path("dashboard/",      views.customer_dashboard,  name="customer_dashboard"),
    path("admin-panel/",    views.admin_dashboard,     name="admin_dashboard"),
    path("admin-panel/users/", views.admin_users,      name="admin_users"),
]
