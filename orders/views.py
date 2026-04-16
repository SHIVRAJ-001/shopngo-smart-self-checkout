"""Orders – checkout, payment, receipt, history, admin orders view, QR verify API."""
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.http import JsonResponse
from cart.models import Cart
from .models import Order, OrderItem


@login_required
def checkout(request):
    try:
        cart = request.user.cart
        if not cart.total_items:
            messages.warning(request,"Cart is empty.")
            return redirect("cart:detail")
    except Cart.DoesNotExist:
        return redirect("cart:detail")
    return render(request,"orders/checkout.html",{"cart":cart})


@login_required
def process_payment(request):
    if request.method != "POST":
        return redirect("orders:checkout")
    try:
        cart = request.user.cart
    except Cart.DoesNotExist:
        return redirect("cart:detail")
    if not cart.total_items:
        return redirect("cart:detail")

    order = Order.objects.create(
        user=request.user,
        total_amount=cart.total_price,
        payment_status="COMPLETED",
    )
    for item in cart.items.select_related("product"):
        OrderItem.objects.create(
            order=order, product=item.product,
            quantity=item.quantity, price=item.product.price
        )
    order.generate_qr()
    cart.items.all().delete()
    messages.success(request,f"Payment successful! Order #{order.order_number}")
    return redirect("orders:receipt", order_id=order.id)


@login_required
def receipt(request, order_id):
    order = get_object_or_404(Order, pk=order_id, user=request.user)
    return render(request,"orders/receipt.html",{"order":order})


@login_required
def order_history(request):
    orders = Order.objects.filter(user=request.user).prefetch_related("items__product")
    return render(request,"orders/history.html",{"orders":orders})


def verify_qr_api(request, order_number):
    """Public JSON endpoint – security can verify without login."""
    try:
        o = Order.objects.get(order_number=order_number)
        return JsonResponse({
            "verified":       o.payment_status=="COMPLETED",
            "order_number":   o.order_number,
            "user":           o.user.get_full_name() or o.user.username,
            "payment_status": o.payment_status,
            "total_amount":   str(o.total_amount),
            "items_count":    o.items.count(),
            "created_at":     o.created_at.strftime("%d %b %Y, %I:%M %p"),
            "message":        "Payment verified – allow exit." if o.payment_status=="COMPLETED" else "Payment not completed!",
            "color":          "success" if o.payment_status=="COMPLETED" else "danger",
        })
    except Order.DoesNotExist:
        return JsonResponse({"verified":False,"message":"Order not found","color":"warning"},status=404)


# ── Admin orders view ─────────────────────────────────────────────────────────
@login_required
def admin_orders(request):
    if not request.user.is_admin_role:
        return redirect("accounts:redirect")
    orders = Order.objects.select_related("user").prefetch_related("items").order_by("-created_at")
    return render(request,"admin_panel/orders.html",{"orders":orders})
