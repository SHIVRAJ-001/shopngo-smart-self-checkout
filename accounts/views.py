"""Accounts – Views for login, register, role-based redirect."""
from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from .forms import RegisterForm
from .models import User


def register_view(request):
    if request.user.is_authenticated:
        return redirect('accounts:redirect')
    if request.method == 'POST':
        form = RegisterForm(request.POST)
        if form.is_valid():
            user = form.save()
            login(request, user)
            messages.success(request, f"Welcome, {user.first_name}! 🎉")
            return redirect('accounts:redirect')
        messages.error(request, "Please fix the errors below.")
    else:
        form = RegisterForm()
    return render(request, 'accounts/register.html', {'form': form})


def login_view(request):
    if request.user.is_authenticated:
        return redirect('accounts:redirect')
    if request.method == 'POST':
        user = authenticate(request, username=request.POST.get('username'),
                            password=request.POST.get('password'))
        if user:
            login(request, user)
            return redirect(request.GET.get('next', 'accounts:redirect'))
        messages.error(request, "Invalid credentials.")
    return render(request, 'accounts/login.html')


@login_required
def logout_view(request):
    logout(request)
    return redirect('accounts:login')


@login_required
def redirect_view(request):
    """Send each role to their own dashboard."""
    r = request.user.role
    if r == 'ADMIN':
        return redirect('accounts:admin_dashboard')
    elif r == 'SECURITY':
        return redirect('security:portal')
    return redirect('accounts:customer_dashboard')


@login_required
def customer_dashboard(request):
    if not request.user.is_customer:
        return redirect('accounts:redirect')
    from orders.models import Order
    recent = Order.objects.filter(user=request.user).order_by('-created_at')[:5]
    total_orders = Order.objects.filter(user=request.user).count()
    total_spent  = sum(o.total_amount for o in Order.objects.filter(user=request.user, payment_status='COMPLETED'))
    return render(request, 'accounts/customer_dashboard.html', {
        'recent_orders': recent,
        'total_orders': total_orders,
        'total_spent': total_spent,
    })


@login_required
def admin_dashboard(request):
    if not request.user.is_admin_role:
        return redirect('accounts:redirect')
    from orders.models import Order
    from products.models import Product
    from django.db.models import Sum, Count
    total_orders   = Order.objects.count()
    total_revenue  = Order.objects.filter(payment_status='COMPLETED').aggregate(t=Sum('total_amount'))['t'] or 0
    pending_orders = Order.objects.filter(payment_status='PENDING').count()
    total_products = Product.objects.count()
    total_customers = User.objects.filter(role='CUSTOMER').count()
    recent_orders  = Order.objects.select_related('user').order_by('-created_at')[:10]
    top_products   = Product.objects.annotate(sold=Count('orderitem')).order_by('-sold')[:5]
    return render(request, 'admin_panel/dashboard.html', {
        'total_orders':    total_orders,
        'total_revenue':   total_revenue,
        'pending_orders':  pending_orders,
        'total_products':  total_products,
        'total_customers': total_customers,
        'recent_orders':   recent_orders,
        'top_products':    top_products,
    })


@login_required
def admin_users(request):
    if not request.user.is_admin_role:
        return redirect('accounts:redirect')
    users = User.objects.all().order_by('-date_joined')
    return render(request, 'admin_panel/users.html', {'users': users})
