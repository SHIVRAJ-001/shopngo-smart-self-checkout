from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as Base
from .models import User

@admin.register(User)
class UserAdmin(Base):
    list_display = ('username', 'email', 'role', 'phone', 'is_active', 'date_joined')
    list_filter  = ('role', 'is_active')
    search_fields = ('username', 'email', 'phone')
    fieldsets = Base.fieldsets + (('Role & Contact', {'fields': ('role', 'phone')}),)
