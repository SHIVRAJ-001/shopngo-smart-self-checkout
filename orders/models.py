"""Orders – Order, OrderItem with QR code generation."""
import uuid, qrcode
from io import BytesIO
from django.db import models
from django.core.files import File
from django.conf import settings
from products.models import Product


class Order(models.Model):
    PAYMENT_STATUS = [("PENDING","Pending"),("COMPLETED","Completed"),("FAILED","Failed")]

    user           = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="orders")
    order_number   = models.CharField(max_length=20, unique=True, blank=True)
    total_amount   = models.DecimalField(max_digits=10, decimal_places=2)
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS, default="PENDING")
    is_verified    = models.BooleanField(default=False)
    qr_code        = models.ImageField(upload_to="qrcodes/", blank=True, null=True)
    created_at     = models.DateTimeField(auto_now_add=True)
    updated_at     = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if not self.order_number:
            self.order_number = "SS" + uuid.uuid4().hex[:8].upper()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Order#{self.order_number}"

    def generate_qr(self):
        """Generate QR PNG embedding order verification data."""
        data = f"SHOPSWIFT|ORDER:{self.order_number}|STATUS:{self.payment_status}|USER:{self.user.username}"
        img  = qrcode.make(data)
        buf  = BytesIO(); img.save(buf,"PNG"); buf.seek(0)
        self.qr_code.save(f"qr_{self.order_number}.png", File(buf), save=True)


class OrderItem(models.Model):
    order    = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product  = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True)
    quantity = models.PositiveIntegerField()
    price    = models.DecimalField(max_digits=10, decimal_places=2)

    @property
    def subtotal(self):
        return self.price * self.quantity
