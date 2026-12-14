"""Admin site setup for user accounts."""

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User

# Reuse Django's ready-made user admin (password hashing, permissions, etc.).
admin.site.register(User, UserAdmin)
