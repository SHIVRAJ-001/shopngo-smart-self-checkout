"""
orders/security_views.py
─────────────────────────
Security Guard QR Verification — handles ALL QR formats:
  • "SHOPSWIFT|ORDER:SSA3DF6909|STATUS:COMPLETED|USER:demo"  ← ShopSwift QR
  • "ORDER_ID:1025"   ← legacy format
  • "SSA3DF6909"      ← plain order_number
  • "2"              ← plain numeric pk
"""
import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.utils import timezone
from orders.models import Order


def security_required(view_func):
    """Restrict to SECURITY and ADMIN roles only."""
    from functools import wraps
    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        if not request.user.is_authenticated:
            from django.shortcuts import redirect
            return redirect(f"/accounts/login/?next={request.path}")
        if getattr(request.user, "role", None) not in ("SECURITY", "ADMIN"):
            return JsonResponse({"status": "ERROR", "message": "Access denied."}, status=403)
        return view_func(request, *args, **kwargs)
    return wrapper


def _parse_qr(raw):
    """
    Parse ANY QR format and return an Order or None.

    Handles:
      "SHOPSWIFT|ORDER:SSA3DF6909|STATUS:COMPLETED|USER:demo"
      "ORDER_ID:1025"
      "SSA3DF6909"
      "2"
    """
    if not raw:
        return None, "Empty QR data"

    raw = raw.strip()

    # ── Format 1: ShopSwift native QR ───────────────────────────────
    # "SHOPSWIFT|ORDER:SSA3DF6909|..."
    if "|" in raw:
        for part in raw.split("|"):
            part = part.strip()
            if part.upper().startswith("ORDER:"):
                identifier = part.split(":", 1)[1].strip()
                return _find_order(identifier)
        return None, f"Could not parse QR: {raw}"

    # ── Format 2: "ORDER_ID:1025" ────────────────────────────────────
    if raw.upper().startswith("ORDER_ID:"):
        identifier = raw.split(":", 1)[1].strip()
        return _find_order(identifier)

    # ── Format 3: plain order_number or numeric pk ───────────────────
    return _find_order(raw)


def _find_order(identifier):
    """Find order by order_number (e.g. SSA3DF6909) or numeric pk."""
    identifier = identifier.strip()

    # Try order_number first (alphanumeric like SS...)
    try:
        order = Order.objects.select_related("user").prefetch_related(
            "items__product"
        ).get(order_number=identifier)
        return order, None
    except Order.DoesNotExist:
        pass

    # Try numeric pk
    if identifier.isdigit():
        try:
            order = Order.objects.select_related("user").prefetch_related(
                "items__product"
            ).get(pk=int(identifier))
            return order, None
        except Order.DoesNotExist:
            pass

    return None, f"Order '{identifier}' not found"


@security_required
@csrf_exempt
@require_http_methods(["GET", "POST"])
def verify_order(request):
    """
    Verify a customer's QR code at the exit gate.

    Accepts:
      GET  /orders/verify/?order_id=SSA3DF6909
      POST /orders/verify/  body: {"order_id": "SHOPSWIFT|ORDER:SSA3DF6909|..."}

    Returns JSON with full bill details + status banner.
    """
    # ── Extract raw QR value from GET or POST ────────────────────────
    if request.method == "POST":
        try:
            body = json.loads(request.body)
            raw = body.get("order_id", "") or body.get("qr_data", "")
        except Exception:
            raw = request.POST.get("order_id", "") or request.POST.get("qr_data", "")
    else:
        raw = request.GET.get("order_id", "") or request.GET.get("qr_data", "")

    raw = (raw or "").strip()

    if not raw:
        return JsonResponse(
            {"status": "ERROR", "message": "order_id parameter is required."},
            status=400
        )

    # ── Parse and find the order ─────────────────────────────────────
    order, err = _parse_qr(raw)

    if order is None:
        return JsonResponse(
            {"status": "NOT_FOUND", "message": err or "Order not found."},
            status=404
        )

    # ── Build response payload ────────────────────────────────────────
    user          = order.user
    customer_name = user.get_full_name() or user.username
    customer_phone = (
        getattr(user, "phone", "")
        or getattr(getattr(user, "profile", None), "phone", "")
        or "N/A"
    )

    items = []
    for item in order.items.all():
        name = item.product.name if item.product else "Deleted Product"
        unit = float(item.price)
        items.append({
            "product_name": name,
            "quantity":     item.quantity,
            "unit_price":   f"{unit:.2f}",
            "subtotal":     f"{unit * item.quantity:.2f}",
        })

    payload = {
        "order_id":       order.pk,
        "order_number":   getattr(order, "order_number", str(order.pk)),
        "customer_name":  customer_name,
        "customer_phone": customer_phone,
        "created_at":     order.created_at.strftime("%d %b %Y, %I:%M %p"),
        "payment_status": order.payment_status,
        "transaction_id": getattr(order, "transaction_id", "N/A") or "N/A",
        "payment_method": getattr(order, "payment_method", "N/A") or "N/A",
        "total_amount":   str(order.total_amount),
        "items":          items,
        "is_verified":    order.is_verified,
        "verified_at":    None,
    }

    # ── Determine status ──────────────────────────────────────────────
    if order.payment_status != "COMPLETED":
        payload.update(status="DENY", message="Payment NOT completed. Do not allow exit.")
    elif order.is_verified:
        payload.update(status="ALREADY_VERIFIED", message="QR already scanned. Verify manually.")
    else:
        order.is_verified = True
        order.save(update_fields=["is_verified"])
        now = timezone.now().strftime("%d %b %Y, %I:%M %p")
        payload.update(status="ALLOW", message="Payment verified. Allow exit ✅",
                       verified_at=now, is_verified=True)

        # Save to guard's session history
        scans = request.session.get("recent_scans", [])
        scans.insert(0, {
            "order_id":  payload["order_number"],
            "customer":  customer_name,
            "status":    "ALLOW",
            "verified":  True,
            "time":      timezone.now().strftime("%H:%M"),
        })
        request.session["recent_scans"] = scans[:20]
        request.session.modified = True

    return JsonResponse(payload, status=200)
