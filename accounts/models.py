"""
Accounts App – Custom User Model with roles.
Roles: ADMIN (mall owner), CUSTOMER, SECURITY (guard)
"""
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    ROLE_CHOICES = [
        ('ADMIN', 'Admin / Mall Owner'),
        ('CUSTOMER', 'Customer'),
        ('SECURITY', 'Security Guard'),
    ]
    role  = models.CharField(max_length=20, choices=ROLE_CHOICES, default='CUSTOMER')
    phone = models.CharField(max_length=15, blank=True, default='')

    def __str__(self):
        return f"{self.username} ({self.role})"

    # ── Role helpers ────────────────────────────────────────────────────────
    @property
    def is_admin_role(self):
        return self.role == 'ADMIN'

    @property
    def is_customer(self):
        return self.role == 'CUSTOMER'

    @property
    def is_security(self):
        return self.role == 'SECURITY'
