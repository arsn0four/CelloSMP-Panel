#!/bin/bash
# CelloSMP Panel — VPS Setup Script
# Run: bash setup.sh

set -e
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}"
echo "╔════════════════════════════════╗"
echo "║   CelloSMP Panel Setup         ║"
echo "╚════════════════════════════════╝"
echo -e "${NC}"

# Node.js 20
echo -e "${GREEN}[1/6] Installing Node.js 20...${NC}"
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# PM2
echo -e "${GREEN}[2/6] Installing PM2...${NC}"
sudo npm install -g pm2

# Backend deps
echo -e "${GREEN}[3/6] Installing backend dependencies...${NC}"
cd backend && npm install && cd ..

# Frontend build
echo -e "${GREEN}[4/6] Building frontend...${NC}"
cd frontend && npm install && npm run build && cd ..

# Copy .env
if [ ! -f backend/.env ]; then
  echo -e "${GREEN}[5/6] Creating .env from example...${NC}"
  cp backend/.env.example backend/.env
  echo -e "${YELLOW}  ⚠️  Edit backend/.env before starting!${NC}"
else
  echo -e "${GREEN}[5/6] .env already exists, skipping...${NC}"
fi

# Start with PM2
echo -e "${GREEN}[6/6] Starting backend with PM2...${NC}"
pm2 start ecosystem.config.js
pm2 save
pm2 startup

echo -e "${YELLOW}"
echo "╔════════════════════════════════════════════════╗"
echo "║  CelloSMP Panel is running!                    ║"
echo "║                                                ║"
echo "║  Backend:  http://localhost:3001               ║"
echo "║  Frontend: serve frontend/build with nginx     ║"
echo "║                                                ║"
echo "║  Default login: admin / changeme123            ║"
echo "║  Change password after first login!            ║"
echo "╚════════════════════════════════════════════════╝"
echo -e "${NC}"
