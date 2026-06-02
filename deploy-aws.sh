#!/bin/bash

# ============================================
# CloudShop AWS EC2 Deployment Script
# ============================================
# Usage: bash deploy-aws.sh

set -e

echo "🚀 Starting CloudShop AWS Deployment..."
echo "========================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if running on EC2
if [ ! -f ~/.ssh/id_rsa ]; then
    echo -e "${YELLOW}⚠️  No SSH key found. Generate one if needed.${NC}"
fi

# Step 1: Update system
echo -e "${YELLOW}1️⃣  Updating system packages...${NC}"
sudo apt-get update -qq
sudo apt-get upgrade -y -qq

# Step 2: Install Docker
echo -e "${YELLOW}2️⃣  Installing Docker...${NC}"
if ! command -v docker &> /dev/null; then
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo usermod -aG docker ubuntu
    rm get-docker.sh
    echo -e "${GREEN}✅ Docker installed${NC}"
else
    echo -e "${GREEN}✅ Docker already installed${NC}"
fi

# Step 3: Install Docker Compose
echo -e "${YELLOW}3️⃣  Installing Docker Compose...${NC}"
if ! command -v docker-compose &> /dev/null; then
    sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose
    echo -e "${GREEN}✅ Docker Compose installed${NC}"
else
    echo -e "${GREEN}✅ Docker Compose already installed${NC}"
fi

# Step 4: Clone repository
echo -e "${YELLOW}4️⃣  Setting up project directory...${NC}"
if [ ! -d ~/cloudshop ]; then
    # If you have git repo, uncomment:
    # git clone <your-repo> ~/cloudshop
    
    # For now, copy files manually
    echo "Please upload your cloudshop folder to ~/cloudshop"
    echo "Then run this script again."
    exit 1
else
    echo -e "${GREEN}✅ CloudShop directory exists${NC}"
fi

cd ~/cloudshop

# Step 5: Create .env if it doesn't exist
echo -e "${YELLOW}5️⃣  Setting up environment variables...${NC}"
if [ ! -f .env ]; then
    cp .env.example .env 2>/dev/null || cat > .env << 'EOF'
NODE_ENV=production
PORT=5000
DB_HOST=mysql
DB_PORT=3306
DB_USER=cloudshop
DB_PASSWORD=cloudshop123
DB_NAME=cloudshop
DB_ROOT_PASSWORD=root123
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production_$(date +%s)
USE_MOCK_DATABASE=false
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-bucket-name
CLOUDFRONT_DOMAIN=your-cloudfront-domain
EOF
    echo -e "${YELLOW}⚠️  .env created. Please update with your values:${NC}"
    echo "nano ~/.env"
else
    echo -e "${GREEN}✅ .env exists${NC}"
fi

# Step 6: Build Docker images
echo -e "${YELLOW}6️⃣  Building Docker images...${NC}"
docker-compose build

# Step 7: Start services
echo -e "${YELLOW}7️⃣  Starting Docker services...${NC}"
docker-compose up -d

# Step 8: Wait for services to be ready
echo -e "${YELLOW}8️⃣  Waiting for services to be ready...${NC}"
sleep 10

# Step 9: Check service health
echo -e "${YELLOW}9️⃣  Checking service health...${NC}"
if docker-compose ps | grep -q "healthy"; then
    echo -e "${GREEN}✅ Services are healthy${NC}"
else
    echo -e "${YELLOW}⚠️  Some services may still be starting. Check with: docker-compose logs${NC}"
fi

# Step 10: Install Nginx
echo -e "${YELLOW}🔟 Installing Nginx...${NC}"
if ! command -v nginx &> /dev/null; then
    sudo apt-get install -y -qq nginx
    echo -e "${GREEN}✅ Nginx installed${NC}"
else
    echo -e "${GREEN}✅ Nginx already installed${NC}"
fi

# Step 11: Configure Nginx
echo -e "${YELLOW}1️⃣1️⃣  Configuring Nginx reverse proxy...${NC}"
sudo tee /etc/nginx/sites-available/cloudshop > /dev/null << 'EOF'
server {
    listen 80;
    server_name _;
    
    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF

# Enable site
sudo ln -sf /etc/nginx/sites-available/cloudshop /etc/nginx/sites-enabled/default

# Test Nginx
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
sudo systemctl enable nginx

echo -e "${GREEN}✅ Nginx configured${NC}"

# Step 12: Install SSL (optional)
echo -e "${YELLOW}1️⃣2️⃣  SSL Setup${NC}"
read -p "Do you have a domain name? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    read -p "Enter your domain name: " domain
    
    sudo apt-get install -y -qq certbot python3-certbot-nginx
    sudo certbot --nginx -d "$domain" --non-interactive --agree-tos -m admin@$domain
    
    echo -e "${GREEN}✅ SSL certificate installed${NC}"
fi

# Step 13: Display status
echo ""
echo -e "${GREEN}========================================"
echo "✅ CloudShop Deployment Complete!"
echo "========================================${NC}"
echo ""
echo "📊 Service Status:"
docker-compose ps
echo ""
echo "🌐 Access your app:"
echo "  - http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4):5000"
echo "  - Through Nginx: http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4)"
echo ""
echo "📋 Useful Commands:"
echo "  - View logs: docker-compose logs -f backend"
echo "  - Restart services: docker-compose restart"
echo "  - Stop all: docker-compose down"
echo "  - Update app: git pull && docker-compose up -d --build"
echo ""
echo "🔐 Security Note:"
echo "  - Update .env with strong passwords and secrets"
echo "  - Configure Security Groups in AWS Console"
echo "  - Enable automated backups"
echo ""
