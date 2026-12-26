#!/bin/sh
# Menjalankan versi pamer. Nilainya dikunci di sini, karena Vercel bisa ikut mengisi variabel dari .env.example
# dan membuka akun, checkout, serta halaman error lengkap di situs publik.
export APP_ENV=production APP_DEBUG=false APP_NAME=Sillo APP_LOCALE=id SILLO_SHOWCASE=true INERTIA_SSR_ENABLED=false
export DB_CONNECTION=pgsql SESSION_DRIVER=cookie SESSION_SECURE_COOKIE=true SESSION_DOMAIN=null
export CACHE_STORE=file QUEUE_CONNECTION=sync MAIL_MAILER=log LOG_CHANNEL=stderr LOG_LEVEL=warning
export APP_URL="https://${VERCEL_PROJECT_PRODUCTION_URL:-localhost}"
# Kunci kosong akan menutupi kunci yang dibuat saat image dibangun.
[ -n "$APP_KEY" ] || unset APP_KEY

exec frankenphp run --config /etc/frankenphp/Caddyfile
