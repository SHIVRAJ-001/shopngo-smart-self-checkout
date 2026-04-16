#!/bin/bash
set -e
echo "Waiting for DB..."
sleep 2
python manage.py migrate --noinput
python manage.py collectstatic --noinput || true
if [ -n "$DJANGO_SUPERUSER_USERNAME" ]; then
  python manage.py createsuperuser --noinput --username "$DJANGO_SUPERUSER_USERNAME" --email "${DJANGO_SUPERUSER_EMAIL:-admin@shopswift.com}" 2>/dev/null || true
fi
python manage.py setup_shopswift 2>/dev/null || true
echo "Starting ShopSwift V2..."
exec python manage.py runserver 0.0.0.0:8000
