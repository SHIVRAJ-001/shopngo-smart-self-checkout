"""
security/views.py
─────────────────
Security Guard Portal view — redirects scans to orders/security_views.verify_order
"""
from django.shortcuts import render, redirect
from django.contrib.auth.decorators import login_required


def guard_required(view_func):
    """Allow SECURITY and ADMIN roles only."""
    from functools import wraps
    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return redirect(f"/accounts/login/?next={request.path}")
        if getattr(request.user, "role", None) not in ("SECURITY", "ADMIN"):
            return redirect("accounts:redirect")
        return view_func(request, *args, **kwargs)
    return wrapper


@guard_required
def portal(request):
    """
    Security Guard main portal page.
    Uses qr_verify.js + html5-qrcode to scan and call /orders/verify/
    """
    recent = request.session.get("recent_scans", [])
    return render(request, "security/portal.html", {
        "guard_name":   request.user.get_full_name() or request.user.username,
        "recent_scans": recent[:15],
    })
