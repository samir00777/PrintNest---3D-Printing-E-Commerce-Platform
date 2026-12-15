"""Checks for uploaded product photos."""

from django.core.exceptions import ValidationError

MAX_IMAGE_BYTES = 2 * 1024 * 1024  # 2 MB


def validate_product_image(file):
    """Accept only real JPG, PNG or WebP files up to 2 MB.

    The file name can lie (e.g. "virus.exe" renamed to "photo.png"), so the
    first bytes of the file are checked too.
    """
    if file.size > MAX_IMAGE_BYTES:
        raise ValidationError("The photo must be 2 MB or smaller.")
    start = file.read(12)
    file.seek(0)
    is_png = start.startswith(b"\x89PNG\r\n\x1a\n")
    is_jpeg = start.startswith(b"\xff\xd8\xff")
    is_webp = start[:4] == b"RIFF" and start[8:12] == b"WEBP"
    if not (is_png or is_jpeg or is_webp):
        raise ValidationError("Upload a JPG, PNG or WebP photo.")
