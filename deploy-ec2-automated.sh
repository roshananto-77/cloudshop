#!/bin/bash

###############################################################################
# CloudShop Automated EC2 Deployment Script
# Purpose: Deploy CloudShop backend to AWS EC2 t2.micro (FREE tier)
# Usage: bash deploy-ec2.sh
###############################################################################

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║  CloudShop EC2 Automated Deployment       ║${NC}"
echo -e "${BLUE}║  AWS Free Tier - t2.micro Instance        ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════╝${NC}"

###############################################################################
# Step 1: Update System
###############################################################################

echo -e "\n${YELLOW}[STEP 1/6]${NC} Updating system packages..."
sudo apt update -y
sudo apt upgrade -y
echo -e "${GREEN}✅ System packages updated${NC}"

###############################################################################
# Step 2: Install Node.js 18
###############################################################################

echo -e "\n${YELLOW}[STEP 2/6]${NC} Installing Node.js 18..."

if command -v node &> /dev/null; then
    CURRENT_VERSION=$(node --version)
    echo -e "${YELLOW}⚠️  Node.js already installed: ${CURRENT_VERSION}${NC}"
else
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt install -y nodejs
    echo -e "${GREEN}✅ Node.js installed: $(node --version)${NC}"
fi

# Verify npm
echo -e "${BLUE}   npm version: $(npm --version)${NC}"

###############################################################################
# Step 3: Install PM2 (Process Manager)
###############################################################################

echo -e "\n${YELLOW}[STEP 3/6]${NC} Installing PM2 (process manager for 24/7 uptime)..."
sudo npm install -g pm2
pm2 --version
echo -e "${GREEN}✅ PM2 installed${NC}"

###############################################################################
# Step 4: Clone and Setup CloudShop
###############################################################################

echo -e "\n${YELLOW}[STEP 4/6]${NC} Setting up CloudShop application..."

# Check if already cloned
if [ -d "cloudshop" ]; then
    echo -e "${YELLOW}⚠️  cloudshop directory exists, pulling latest...${NC}"
    cd cloudshop
    git pull origin main 2>/dev/null || echo "⚠️  Git pull failed, using existing code"
else
    echo "Cloning from GitHub..."
    git clone https://github.com/YOUR_USERNAME/cloudshop.git
    cd cloudshop
fi

# Install dependencies
echo "Installing npm dependencies..."
npm install --production

# Create .env if not exists
if [ ! -f ".env" ]; then
    echo "Creating .env from template..."
    cp .env.example .env
    echo -e "${YELLOW}⚠️  IMPORTANT: Edit .env with your AWS credentials:${NC}"
    echo "   nano .env"
    echo "   Then re-run this script"
    exit 1
fi

echo -e "${GREEN}✅ CloudShop setup complete${NC}"

###############################################################################
# Step 5: Setup PM2 Process
###############################################################################

echo -e "\n${YELLOW}[STEP 5/6]${NC} Setting up PM2 process management..."

# Stop any existing process
pm2 stop cloudshop-backend 2>/dev/null || true
pm2 delete cloudshop-backend 2>/dev/null || true

# Start with PM2
pm2 start server.js --name cloudshop-backend --env production

# Configure startup
echo "Configuring auto-restart on reboot..."
pm2 startup
pm2 save

echo -e "${GREEN}✅ PM2 configured${NC}"

###############################################################################
# Step 6: Verify Deployment
###############################################################################

echo -e "\n${YELLOW}[STEP 6/6]${NC} Verifying deployment..."

# Wait for server to start
sleep 2

# Check process status
echo -e "${BLUE}Process Status:${NC}"
pm2 status

# Check logs
echo -e "${BLUE}Recent Logs:${NC}"
pm2 logs cloudshop-backend --lines 5 --nostream

# Get instance metadata
echo -e "\n${BLUE}Instance Information:${NC}"
PUBLIC_IP=$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4)
INSTANCE_ID=$(curl -s http://169.254.169.254/latest/meta-data/instance-id)

echo "   Public IP: http://${PUBLIC_IP}:5000"
echo "   Instance ID: ${INSTANCE_ID}"

###############################################################################
# Deployment Summary
###############################################################################

echo -e "\n${GREEN}╔════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║     ✅ DEPLOYMENT SUCCESSFUL!              ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════════╝${NC}"

cat << 'EOF'

🎉 Your CloudShop is now running 24/7 on AWS EC2!

📊 Access Your Application:
   Frontend: http://PUBLIC_IP:5000
   (Replace PUBLIC_IP with your EC2 instance IP)

🔧 Useful PM2 Commands:
   pm2 status           # Check process status
   pm2 logs             # View logs
   pm2 restart cloudshop-backend  # Restart
   pm2 stop cloudshop-backend     # Stop
   pm2 delete cloudshop-backend   # Remove

💰 Free Tier Status:
   ✅ EC2 t2.micro: 750 hrs/month (FREE)
   ✅ EBS Storage: 30GB (FREE)
   ✅ Data Transfer: 1GB/month (FREE)
   ✅ S3 Storage: 5GB (FREE)
   ✅ CloudFront: 1TB bandwidth (FREE)
   
   Total Cost: $0/month 🎉

⚠️  Important Reminders:
   1. Edit .env with correct AWS credentials
   2. Stop instance when not in use (AWS Console)
   3. Monitor usage: node monitor-aws-usage.js
   4. Logs available: pm2 logs

📈 Monitor Usage:
   1. SSH into instance
   2. cd cloudshop
   3. node monitor-aws-usage.js

🚀 Next Steps:
   1. Test: curl http://PUBLIC_IP:5000/api/health
   2. Access UI: http://PUBLIC_IP:5000 in browser
   3. Upload images: Admin → Products
   4. Monitor: node monitor-aws-usage.js

📞 Need Help?
   - Check logs: pm2 logs cloudshop-backend
   - Restart: pm2 restart cloudshop-backend
   - SSH Guide: See EC2_DEPLOYMENT.md

EOF

echo -e "\n${GREEN}Deployment completed at $(date)${NC}"
