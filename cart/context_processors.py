def cart_count(request):
    count = 0
    if request.user.is_authenticated and hasattr(request.user,"cart"):
        try: count = request.user.cart.total_items
        except: pass
    return {"cart_item_count": count}
