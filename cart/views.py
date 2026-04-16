from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.http import JsonResponse
from django.views.decorators.http import require_POST
from products.models import Product
from .models import Cart, CartItem


def _cart(user):
    cart, _ = Cart.objects.get_or_create(user=user)
    return cart


@login_required
def cart_detail(request):
    cart = _cart(request.user)
    return render(request, "cart/cart.html", {"cart": cart})


@login_required
def add_to_cart(request, product_id):
    product = get_object_or_404(Product, pk=product_id, is_active=True)
    cart    = _cart(request.user)
    item, created = CartItem.objects.get_or_create(cart=cart, product=product)
    if not created:
        item.quantity += 1
        item.save()
    msg = f"'{product.name}' added to cart!"
    if request.headers.get("X-Requested-With") == "XMLHttpRequest":
        return JsonResponse({"success":True,"message":msg,"cart_count":cart.total_items})
    messages.success(request, msg)
    return redirect(request.META.get("HTTP_REFERER","cart:detail"))


@login_required
def remove_from_cart(request, item_id):
    get_object_or_404(CartItem, pk=item_id, cart__user=request.user).delete()
    messages.info(request, "Item removed.")
    return redirect("cart:detail")


@login_required
@require_POST
def update_quantity(request, item_id):
    item = get_object_or_404(CartItem, pk=item_id, cart__user=request.user)
    qty  = int(request.POST.get("quantity", 1))
    if qty <= 0:
        item.delete()
    else:
        item.quantity = qty; item.save()
    if request.headers.get("X-Requested-With") == "XMLHttpRequest":
        cart = _cart(request.user)
        return JsonResponse({"success":True,"subtotal":str(item.subtotal if qty>0 else 0),
            "cart_total":str(cart.total_price),"cart_count":cart.total_items})
    return redirect("cart:detail")


@login_required
def clear_cart(request):
    _cart(request.user).items.all().delete()
    messages.info(request, "Cart cleared.")
    return redirect("cart:detail")
