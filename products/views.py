"""Products – views with auto barcode lookup from Open Food Facts."""
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.http import JsonResponse
from django.views.decorators.http import require_GET
from .models import Product
from .forms import ProductForm


def require_admin(view):
    from functools import wraps
    @wraps(view)
    def wrapper(request, *args, **kwargs):
        if not request.user.is_authenticated or not request.user.is_admin_role:
            return redirect("accounts:login")
        return view(request, *args, **kwargs)
    return wrapper


@login_required
def product_list(request):
    q   = request.GET.get("q", "")
    cat = request.GET.get("cat", "")
    prods = Product.objects.filter(is_active=True)
    if q:   prods = prods.filter(name__icontains=q)
    if cat: prods = prods.filter(category__icontains=cat)
    cats = Product.objects.filter(is_active=True).values_list("category", flat=True).distinct()
    return render(request, "products/list.html",
                  {"products": prods, "categories": cats, "query": q, "selected_cat": cat})


def scan_page(request):
    return render(request, "products/scanner.html")


# ══════════════════════════════════════════════════════════════════════════════
# BARCODE API — local DB first, then Open Food Facts fallback
# ══════════════════════════════════════════════════════════════════════════════
@require_GET
def barcode_api(request, barcode):
    """
    1. Look in local DB first.
    2. If not found and product.is_active → fetch from Open Food Facts API.
    3. Return JSON with found=True/False + product info.
    """
    barcode = barcode.strip()

    # ── Step 1: Local database lookup ─────────────────────────────────
    try:
        p = Product.objects.get(barcode=barcode, is_active=True)
        return JsonResponse({
            "found":       True,
            "source":      "local",
            "id":          p.id,
            "name":        p.name,
            "price":       str(p.price),
            "barcode":     p.barcode,
            "image_url":   p.image_url,
            "stock":       p.stock_quantity,
            "description": p.description,
            "category":    p.category,
            "can_add":     False,
        })
    except Product.DoesNotExist:
        pass

    # ── Step 2: Open Food Facts API (works for ANY real product) ──────
    info = _fetch_open_food_facts(barcode)
    if info:
        return JsonResponse({
            "found":       True,
            "source":      "openfoodfacts",
            "id":          None,          # not in local DB yet
            "name":        info["name"],
            "price":       "0.00",        # price unknown — guard shows it
            "barcode":     barcode,
            "image_url":   info["image_url"],
            "stock":       999,
            "description": info["description"],
            "category":    info["category"],
            "brand":       info["brand"],
            "can_add":     request.user.is_admin_role,  # admin can save it
            "not_in_db":   True,
        })

    # ── Step 3: Not found anywhere ─────────────────────────────────────
    return JsonResponse({
        "found":   False,
        "barcode": barcode,
        "message": "Product not found. Admin can add it manually.",
        "can_add": request.user.is_admin_role,
    }, status=404)


def _fetch_open_food_facts(barcode):
    """
    Query Open Food Facts — the world's largest open food product database.
    Returns dict with name/brand/image/category or None.
    Works for ANY real product barcode found in shops worldwide.
    """
    import urllib.request
    import json as _json

    url = f"https://world.openfoodfacts.org/api/v2/product/{barcode}.json?fields=product_name,brands,image_url,categories_tags,quantity,generic_name"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "ShopSwift/1.0"})
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = _json.loads(resp.read().decode())

        if data.get("status") != 1:
            return None

        prod = data.get("product", {})
        name = (
            prod.get("product_name", "")
            or prod.get("generic_name", "")
            or ""
        ).strip()

        if not name:
            return None

        brand = prod.get("brands", "").split(",")[0].strip()
        if brand and brand.lower() not in name.lower():
            name = f"{brand} {name}"

        # Category: pick first readable tag
        cats = prod.get("categories_tags", [])
        category = "General"
        for c in cats:
            if c.startswith("en:"):
                category = c[3:].replace("-", " ").title()
                break

        return {
            "name":        name[:200],
            "brand":       brand,
            "image_url":   prod.get("image_url", "") or "",
            "description": prod.get("quantity", ""),
            "category":    category,
        }
    except Exception:
        return None


@login_required
def barcode_guide(request):
    """Show all products with barcodes for reference."""
    products     = Product.objects.filter(is_active=True).order_by("category", "name")
    test_barcodes = ["0000000000001", "0000000000002", "0000000000003"]
    return render(request, "products/barcode_guide.html",
                  {"products": products, "test_barcodes": test_barcodes})


# ══════════════════════════════════════════════════════════════════════════════
# ADMIN: Auto-save a product scanned from Open Food Facts
# ══════════════════════════════════════════════════════════════════════════════
@require_admin
def admin_save_scanned(request):
    """
    Admin: save a product that was found via Open Food Facts scan.
    POST body: barcode, name, category, price (optional), image_url
    """
    if request.method != "POST":
        return redirect("products:admin_list")

    import json as _json
    try:
        body = _json.loads(request.body)
    except Exception:
        body = request.POST

    barcode  = body.get("barcode", "").strip()
    name     = body.get("name", "").strip()
    category = body.get("category", "General")
    price    = body.get("price", "0.00") or "0.00"
    image_url = body.get("image_url", "")

    if not barcode or not name:
        return JsonResponse({"success": False, "message": "barcode and name required"}, status=400)

    # Don't duplicate
    if Product.objects.filter(barcode=barcode).exists():
        p = Product.objects.get(barcode=barcode)
        return JsonResponse({"success": True, "id": p.id, "message": "Already exists", "already_existed": True})

    p = Product.objects.create(
        barcode=barcode, name=name, category=category,
        price=price, stock_quantity=100, is_active=True,
        description=f"Auto-added via scan. Category: {category}"
    )
    return JsonResponse({"success": True, "id": p.id, "message": f"Product '{name}' saved!"})


# ══════════════════════════════════════════════════════════════════════════════
# Admin CRUD
# ══════════════════════════════════════════════════════════════════════════════
@require_admin
def admin_product_list(request):
    prods = Product.objects.all().order_by("-created_at")
    return render(request, "admin_panel/products.html", {"products": prods})


@require_admin
def admin_product_add(request):
    form = ProductForm(request.POST or None, request.FILES or None)
    if request.method == "POST" and form.is_valid():
        form.save()
        messages.success(request, "Product added successfully!")
        return redirect("products:admin_list")
    return render(request, "admin_panel/product_form.html", {"form": form, "action": "Add"})


@require_admin
def admin_product_quick_add(request, barcode=None):
    form = ProductForm(request.POST or None, request.FILES or None,
                       initial={"barcode": barcode} if barcode else {})
    if request.method == "POST" and form.is_valid():
        p = form.save()
        messages.success(request, f"Product '{p.name}' added! Barcode: {p.barcode}")
        return redirect("products:admin_list")
    return render(request, "admin_panel/product_form.html",
                  {"form": form, "action": "Quick Add", "barcode": barcode})


@require_admin
def admin_product_edit(request, pk):
    p    = get_object_or_404(Product, pk=pk)
    form = ProductForm(request.POST or None, request.FILES or None, instance=p)
    if request.method == "POST" and form.is_valid():
        form.save()
        messages.success(request, "Product updated!")
        return redirect("products:admin_list")
    return render(request, "admin_panel/product_form.html", {"form": form, "action": "Edit"})


@require_admin
def admin_product_delete(request, pk):
    p = get_object_or_404(Product, pk=pk)
    if request.method == "POST":
        p.delete()
        messages.success(request, "Product deleted.")
        return redirect("products:admin_list")
    return render(request, "admin_panel/product_confirm_delete.html", {"product": p})
