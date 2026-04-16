# ⚡ ShopSwift V2 – Smart Self Checkout System

A full-stack Django web application eliminating billing queues in shopping malls.
Three role-based dashboards: **Admin**, **Customer**, and **Security Guard**.

---

## 🎯 Features by Role

### 👑 Admin (Mall Owner)
- Analytics dashboard: revenue, orders, top products, customer count
- Full product CRUD (add/edit/delete with images)
- View all orders with payment & verification status
- Manage all users across all roles

### 🛒 Customer
- Register / Login
- Browse product catalogue with search & filter
- Barcode scanner (QuaggaJS camera) or manual entry
- AJAX cart – add, remove, update quantity
- Checkout with payment method selection (UPI/Card/Wallet/Cash)
- Auto QR code generation after successful payment
- Printable receipt with QR exit code
- Full order history

### 🛡️ Security Guard
- Role-based login (Django auth, role=SECURITY)
- Dedicated orange-themed portal
- Live camera QR scanner (QuaggaJS)
- Manual order number entry fallback
- Instant result: 🟢 ALLOW EXIT / 🔴 DO NOT ALLOW / ⚠️ VERIFY MANUALLY
- Sound alerts (beep) + vibration on mobile
- Scan history tab

---

## 🧰 Tech Stack

| Layer | Tech |
|-------|------|
| Backend | Python 3.11 + Django 4.2 |
| Frontend | Bootstrap 5.3, Rajdhani/Exo 2 fonts, JS |
| Database | SQLite (dev) / MySQL 8 (prod/Docker) |
| Barcode | QuaggaJS (browser camera) |
| QR Code | qrcode[pil] Python library |
| Container | Docker + Docker Compose |

---

## 📁 Project Structure

```
shopswift_v2/
├── core/               # Django project config (settings, urls)
├── accounts/           # Custom User model (3 roles) + auth views
├── products/           # Product model, admin CRUD, barcode API
├── cart/               # Cart + CartItem, AJAX endpoints
├── orders/             # Order + OrderItem, checkout, QR, verify API
├── security/           # Guard portal + verify view
├── templates/
│   ├── base.html                    # Shared dark navbar + flash messages
│   ├── home.html                    # Landing page
│   ├── accounts/                    # login, register, dashboards
│   ├── products/                    # list, scanner
│   ├── cart/                        # cart.html
│   ├── orders/                      # checkout, receipt, history
│   ├── security/                    # portal.html (orange theme)
│   └── admin_panel/                 # dashboard, products, orders, users
├── static/
│   ├── css/shopswift.css            # Complete dark design system
│   └── js/shopswift.js              # Particle bg + flash dismiss
├── media/                           # Uploaded images + QR codes
├── requirements.txt
├── Dockerfile
└── docker-compose.yml
```

---

## 🚀 Quick Start (Local – SQLite)

```bash
# 1. Clone & enter
git clone <repo-url> && cd shopswift_v2

# 2. Create virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Apply migrations
python manage.py migrate

# 5. Create all users + sample products
python manage.py setup_shopswift

# 6. Run
python manage.py runserver
```

Open **http://127.0.0.1:8000**

### Demo Credentials

| Role | Username | Password | URL after login |
|------|----------|----------|-----------------|
| Admin | `admin` | `admin123` | `/accounts/admin-panel/` |
| Customer | `customer` | `customer123` | `/accounts/dashboard/` |
| Security Guard | `guard` | `guard123` | `/security/portal/` |

Django Admin: http://127.0.0.1:8000/admin/ → `admin` / `admin123`

---

## 🐳 Docker (Django + MySQL)

```bash
docker-compose up --build
# App: http://localhost:8000  |  Admin: admin/admin123
```

---

## 🔗 Key URLs

| URL | Description |
|-----|-------------|
| `/` | Home / landing |
| `/accounts/login/` | Login |
| `/accounts/register/` | Customer registration |
| `/accounts/dashboard/` | Customer dashboard |
| `/accounts/admin-panel/` | Admin analytics |
| `/products/` | Product catalogue |
| `/products/scan/` | Camera barcode scanner |
| `/products/api/barcode/<code>/` | JSON barcode lookup API |
| `/cart/` | Shopping cart |
| `/orders/checkout/` | Payment checkout |
| `/orders/<id>/receipt/` | QR receipt |
| `/orders/history/` | Order history |
| `/orders/api/verify/<order_number>/` | Public QR verify JSON |
| `/security/portal/` | Guard scan portal |
| `/security/verify/` | Guard AJAX verify endpoint |
| `/admin/` | Django admin panel |

---

## 🗄️ Database Models

```
User (custom)        role: ADMIN / CUSTOMER / SECURITY
Product              name, price, barcode (unique), image, stock_quantity, category
Cart                 user (1:1), created_at
CartItem             cart, product, quantity
Order                user, order_number, total_amount, payment_status, is_verified, qr_code
OrderItem            order, product, quantity, price (snapshot)
```

---

## ☁️ AWS Deployment

```
EC2 (t2.micro) → Nginx → Gunicorn → Django
RDS MySQL 8    → set DB_ENGINE=mysql in .env
S3 Bucket      → uncomment django-storages in settings.py
```

See `aws_deploy.md` for full step-by-step guide.
