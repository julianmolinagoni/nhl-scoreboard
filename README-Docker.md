# NHL Scoreboard - Docker Deployment

## Raspberry Pi Setup

### Quick Start
```bash
# Download and run setup script
curl -fsSL https://raw.githubusercontent.com/julianmolinagoni/nhl-scoreboard/main/pi-setup.sh | bash
```

### Manual Setup
```bash
# Clone repository
git clone https://github.com/julianmolinagoni/nhl-scoreboard.git
cd nhl-scoreboard

# Build and run
docker-compose up -d

# View at http://your-pi-ip:8000
```

## Docker Commands

```bash
# Build and start
docker-compose up -d

# View logs
docker-compose logs -f

# Stop container
docker-compose down

# Rebuild after changes
docker-compose up -d --build
```

## Pi Configuration

### Auto-start on boot
```bash
# Add to /etc/rc.local (before exit 0)
cd /home/pi/nhl-scoreboard && docker-compose up -d
```

### Kiosk Mode (Fullscreen Browser)
```bash
# Install Chromium
sudo apt install -y chromium-browser

# Add to autostart
mkdir -p ~/.config/autostart
cat > ~/.config/autostart/nhl-scoreboard.desktop << EOF
[Desktop Entry]
Type=Application
Name=NHL Scoreboard
Exec=chromium-browser --kiosk --disable-infobars http://localhost:8000
EOF
```

## Features for Pi Display

- **Carousel Mode**: Perfect for small screens
- **Team Filtering**: Focus on favorite teams  
- **Auto-refresh**: Live updates every 30 seconds
- **Visual Alerts**: Goal/period flash effects
- **Responsive Design**: Works on any screen size

## Troubleshooting

```bash
# Check container status
docker ps

# View container logs
docker logs nhl-scoreboard_nhl-scoreboard_1

# Restart container
docker-compose restart

# Update to latest
git pull && docker-compose up -d --build
```