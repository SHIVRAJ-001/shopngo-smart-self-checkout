"""
orders/urls.py
──────────────
Add the verify_order endpoint to your existing urlpatterns list.
"""

from django.urls import path
from orders import views                        # your existing views
from orders.security_views import verify_order  # NEW import

app_name = "orders"

urlpatterns = [
    # ── Existing routes (keep as-is) ─────────────────────────────────
    path("checkout/",               views.checkout,        name="checkout"),
    path("process/",                views.process_payment, name="process"),
    path("<int:order_id>/receipt/", views.receipt,         name="receipt"),
    path("history/",                views.order_history,   name="history"),

    # ── NEW: Security Guard QR Verification ──────────────────────────
    # Usage: GET /orders/verify/?order_id=1025
    path("verify/", verify_order, name="verify_order"),
]
