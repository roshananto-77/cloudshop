#!/bin/bash

# CloudShop EC2 Deployment Script
# Deploys Node.js backend to AWS EC2 t2.micro (FREE)

set -e

echo "🚀 CloudShop EC2 Deployment"
echo "============================"

# Update system
echo "📦 Updating system packages..."
sudo apt update && sudo apt upgrade -y

# Install Node.js
echo "📥 Installing Node.js..."
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2 (process manager)
echo "🔧 Installing PM2..."
sudo npm install -g pm2

# Install Git
echo "🔧 Installing Git..."
sudo apt install -y git

# Clone repository (replace with your repo)
echo "📁 Cloning CloudShop repository..."
cd /home/ubuntu
git clone https://github.com/YOUR_USERNAME/cloudshop.git
cd cloudshop

# Install dependencies
echo "📚 Installing dependencies..."
npm install

# Create .env file
echo "⚙️  Setting up environment variables..."
cat > .env << EOF
# AWS Free Tier Configuration
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=${AWS_ACCESS_KEY_ID}
AWS_SECRET_ACCESS_KEY=${AWS_SECRET_ACCESS_KEY}
AWS_S3_BUCKET=${AWS_S3_BUCKET}
AWS_S3_REGION=us-east-1
CLOUDFRONT_DISTRIBUTION_ID=${CLOUDFRONT_DISTRIBUTION_ID}
CLOUDFRONT_DOMAIN=${CLOUDFRONT_DOMAIN}

# Server Configuration
NODE_ENV=production
PORT=5000
JWT_SECRET=$(openssl rand -hex 32)
USE_MOCK_DATABASE=true
EOF

echo "⚠️  IMPORTANT: Update .env with your AWS credentials!"
echo "   nano .env"
echo ""

# Start with PM2
echo "🚀 Starting CloudShop with PM2..."
pm2 start backend/server.js --name "cloudshop"
pm2 startup
pm2 save

echo ""
echo "✅ EC2 Setup Complete!"
echo ""
echo "📊 Status:"
pm2 status
echo ""
echo "🌍 Server will be available at: http://${EC2_PUBLIC_IP}:5000"
echo "📝 View logs: pm2 logs cloudshop"
echo "🔄 Restart: pm2 restart cloudshop"
echo "❌ Stop: pm2 stop cloudshop"
