#!/bin/bash
# Raspberry Pi setup script for NHL Scoreboard

echo "Setting up NHL Scoreboard on Raspberry Pi..."

# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker if not present
if ! command -v docker &> /dev/null; then
    echo "Installing Docker..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo usermod -aG docker $USER
    rm get-docker.sh
fi

# Install Docker Compose if not present
if ! command -v docker-compose &> /dev/null; then
    echo "Installing Docker Compose..."
    sudo apt install -y docker-compose
fi

# Build and start the scoreboard
echo "Building NHL Scoreboard container..."
docker-compose up -d

echo "NHL Scoreboard is running at http://localhost:8000"
echo "To view logs: docker-compose logs -f"
echo "To stop: docker-compose down"