"""Products – Product catalogue model."""
from django.db import models


class Product(models.Model):
    name        = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    price       = models.DecimalField(max_digits=10, decimal_places=2)
    barcode     = models.CharField(max_length=100, unique=True, db_index=True)
    image       = models.ImageField(upload_to="products/", blank=True, null=True)
    stock_quantity = models.PositiveIntegerField(default=100)
    category    = models.CharField(max_length=100, blank=True, default="General")
    is_active   = models.BooleanField(default=True)
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return f"{self.name} (₹{self.price})"

    @property
    def image_url(self):
        if self.image:
            return self.image.url
        return "/static/images/no-product.png"
