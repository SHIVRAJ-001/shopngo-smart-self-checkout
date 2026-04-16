"""
Management command: python manage.py setup_shopswift
Creates all 3 role users + 12 sample products for demo.
"""
import json
from django.core.management.base import BaseCommand
from accounts.models import User
from products.models import Product


SAMPLE_PRODUCTS = [
    {"name":"Amul Full Cream Milk 1L","price":"68","barcode":"8901234100001","category":"Dairy","stock_quantity":50},
    {"name":"Britannia Brown Bread","price":"45","barcode":"8901234100002","category":"Bakery","stock_quantity":30},
    {"name":"Lay's Classic Chips 100g","price":"30","barcode":"8901234100003","category":"Snacks","stock_quantity":100},
    {"name":"Bisleri Mineral Water 1L","price":"20","barcode":"8901234100004","category":"Beverages","stock_quantity":200},
    {"name":"Amul Butter 500g","price":"265","barcode":"8901234100005","category":"Dairy","stock_quantity":40},
    {"name":"India Gate Basmati Rice 5kg","price":"450","barcode":"8901234100006","category":"Grains","stock_quantity":25},
    {"name":"Tata Salt 1kg","price":"25","barcode":"8901234100007","category":"Essentials","stock_quantity":150},
    {"name":"Maggi Noodles 12-pack","price":"180","barcode":"8901234100008","category":"Instant Food","stock_quantity":60},
    {"name":"Dove Soap 100g","price":"55","barcode":"8901234100009","category":"Personal Care","stock_quantity":80},
    {"name":"Colgate Toothpaste 200g","price":"120","barcode":"8901234100010","category":"Personal Care","stock_quantity":70},
    {"name":"Sunflower Oil 1L","price":"130","barcode":"8901234100011","category":"Cooking","stock_quantity":45},
    {"name":"Tropicana Orange Juice 1L","price":"95","barcode":"8901234100012","category":"Beverages","stock_quantity":35},
]


class Command(BaseCommand):
    help = "Set up ShopSwift demo: users (admin/customer/security) + sample products"

    def handle(self, *args, **options):
        # ── Admin user ─────────────────────────────────────────────────────────
        if not User.objects.filter(username="admin").exists():
            User.objects.create_superuser("admin", "admin@shopswift.com", "admin123",
                role="ADMIN", first_name="Mall", last_name="Owner")
            self.stdout.write(self.style.SUCCESS("Admin created: admin / admin123"))

        # ── Customer ───────────────────────────────────────────────────────────
        if not User.objects.filter(username="customer").exists():
            User.objects.create_user("customer", "customer@shopswift.com", "customer123",
                role="CUSTOMER", first_name="Rahul", last_name="Sharma")
            self.stdout.write(self.style.SUCCESS("Customer: customer / customer123"))

        # ── Security Guard ─────────────────────────────────────────────────────
        if not User.objects.filter(username="guard").exists():
            User.objects.create_user("guard", "guard@shopswift.com", "guard123",
                role="SECURITY", first_name="Suresh", last_name="Kumar")
            self.stdout.write(self.style.SUCCESS("Guard: guard / guard123"))

        # ── Products ───────────────────────────────────────────────────────────
        created = 0
        for p in SAMPLE_PRODUCTS:
            _, c = Product.objects.get_or_create(barcode=p["barcode"], defaults={
                "name": p["name"], "price": p["price"],
                "stock_quantity": p["stock_quantity"], "category": p["category"]
            })
            if c: created += 1

        self.stdout.write(self.style.SUCCESS(f"{created} products loaded!"))
        self.stdout.write(self.style.SUCCESS("""
✅ ShopSwift V2 demo setup complete!

  ROLE        USERNAME    PASSWORD
  Admin       admin       admin123
  Customer    customer    customer123
  Security    guard       guard123

  App:    http://127.0.0.1:8000/
  Admin:  http://127.0.0.1:8000/admin/
"""))
