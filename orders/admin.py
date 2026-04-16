from django.contrib import admin
from .models import Order, OrderItem

class OIInline(admin.TabularInline):
    model=OrderItem; extra=0; readonly_fields=("subtotal",)

@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display  = ("order_number","user","total_amount","payment_status","is_verified","created_at")
    list_filter   = ("payment_status","is_verified")
    search_fields = ("order_number","user__username")
    readonly_fields = ("order_number","qr_code","created_at","updated_at")
    inlines       = [OIInline]
