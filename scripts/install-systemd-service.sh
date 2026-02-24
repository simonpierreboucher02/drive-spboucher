#!/bin/bash
# Install Drive Personnel as a systemd service
# Usage: sudo bash install-systemd-service.sh

set -e

APP_DIR=${APP_DIR:-"/opt/drive-personnel"}
APP_USER=${APP_USER:-"drive"}
STORAGE_DIR=${STORAGE_DIR:-"/var/lib/drive"}
NODE_BIN=${NODE_BIN:-$(which node)}

echo "=== Drive Personnel - Installation systemd ==="
echo "App directory: $APP_DIR"
echo "Storage directory: $STORAGE_DIR"
echo "App user: $APP_USER"

# Create user if not exists
if ! id "$APP_USER" &>/dev/null; then
  echo "Creating user $APP_USER..."
  useradd -r -s /bin/false "$APP_USER"
fi

# Create directories
echo "Creating directories..."
mkdir -p "$STORAGE_DIR/storage"
mkdir -p "$APP_DIR"
chown -R "$APP_USER:$APP_USER" "$STORAGE_DIR"

# Create environment file
echo "Creating environment file..."
cat > "$APP_DIR/.env.production" << EOF
APP_ADMIN_USER=admin
APP_ADMIN_PASSWORD_DEFAULT=admin123
APP_JWT_SECRET=$(openssl rand -base64 32)
STORAGE_ROOT=$STORAGE_DIR/storage
DATABASE_URL=file:$STORAGE_DIR/app.sqlite
BASE_URL=https://your-domain.com
WEBDAV_PATH=/dav
NODE_ENV=production
EOF

# Create systemd service
echo "Creating systemd service..."
cat > /etc/systemd/system/drive-personnel.service << EOF
[Unit]
Description=Drive Personnel
After=network.target

[Service]
Type=simple
User=$APP_USER
WorkingDirectory=$APP_DIR
Environment=NODE_ENV=production
EnvironmentFile=$APP_DIR/.env.production
ExecStart=$NODE_BIN $APP_DIR/.next/standalone/server.js
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal

# Security
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=$STORAGE_DIR

[Install]
WantedBy=multi-user.target
EOF

echo "Reloading systemd..."
systemctl daemon-reload

echo ""
echo "=== Installation terminée ==="
echo ""
echo "Étapes suivantes :"
echo "1. Copiez les fichiers de build dans $APP_DIR"
echo "2. Modifiez $APP_DIR/.env.production (BASE_URL, JWT_SECRET)"
echo "3. Initialisez la DB: cd $APP_DIR && npx prisma db push"
echo "4. Démarrez: sudo systemctl start drive-personnel"
echo "5. Activez au démarrage: sudo systemctl enable drive-personnel"
echo "6. Vérifiez: sudo systemctl status drive-personnel"
