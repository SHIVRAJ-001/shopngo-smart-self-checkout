from django.contrib import admin
from .models import Product

@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display  = ("name", "barcode", "price", "stock_quantity", "category", "is_active")
    list_filter   = ("category", "is_active")
    search_fields = ("name", "barcode")
    list_editable = ("price", "stock_quantity", "is_active")
    readonly_fields = ("created_at", "updated_at")
