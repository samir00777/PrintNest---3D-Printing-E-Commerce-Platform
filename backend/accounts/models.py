"""Database models for user accounts."""

from django.contrib.auth.models import AbstractUser


class User(AbstractUser):
    """PrintNest user (customers and staff).

    It starts as a copy of Django's built-in user. We use our own class from
    day one because swapping the user model after the first migration is
    very hard; this way we can add fields (phone, address...) later.
    """

    # TODO(week-2): add customer profile fields (phone, default address).

    def __str__(self):
        """Show the username in the admin and the shell."""
        return self.username
