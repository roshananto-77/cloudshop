#!/bin/bash

# ============================================
# CloudShop Local Docker Testing Script
# ============================================
# Usage: bash test-docker-locally.sh

set -e

echo "🐳 Testing CloudShop with Docker Locally..."
echo "============================================"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker is not installed. Please install Docker first.${NC}"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose is not installed. Please install it first.${NC}"
    exit 1
fi

echo -e "${BLUE}✓ Docker and Docker Compose are installed${NC}"

# Step 1: Check if containers are already running
echo ""
echo -e "${YELLOW}1️⃣  Checking for existing containers...${NC}"
if docker-compose ps | grep -q "Up"; then
    echo -e "${YELLOW}⚠️  Containers are already running. Stopping them first...${NC}"
    docker-compose down
    sleep 2
fi

# Step 2: Build images
echo ""
echo -e "${YELLOW}2️⃣  Building Docker images...${NC}"
docker-compose build

# Step 3: Start services
echo ""
echo -e "${YELLOW}3️⃣  Starting services with docker-compose...${NC}"
docker-compose up -d

# Step 4: Wait for services
echo ""
echo -e "${YELLOW}4️⃣  Waiting for services to initialize...${NC}"
echo "Waiting for MySQL... (this may take 30-60 seconds)"

counter=0
while [ $counter -lt 30 ]; do
    if docker-compose exec -T mysql mysqladmin ping -h localhost &> /dev/null; then
        echo -e "${GREEN}✅ MySQL is ready${NC}"
        break
    fi
    echo -n "."
    sleep 2
    ((counter++))
done

if [ $counter -eq 30 ]; then
    echo -e "${RED}❌ MySQL failed to start${NC}"
    docker-compose logs mysql
    exit 1
fi

# Step 5: Check API health
echo ""
echo -e "${YELLOW}5️⃣  Checking API health...${NC}"
counter=0
while [ $counter -lt 15 ]; do
    if curl -s http://localhost:5000/api/health &> /dev/null; then
        echo -e "${GREEN}✅ API is responding${NC}"
        break
    fi
    echo -n "."
    sleep 1
    ((counter++))
done

# Step 6: Test endpoints
echo ""
echo -e "${YELLOW}6️⃣  Testing API endpoints...${NC}"

echo -n "  Testing /api/health... "
if curl -s http://localhost:5000/api/health | grep -q "running"; then
    echo -e "${GREEN}✅${NC}"
else
    echo -e "${RED}❌${NC}"
fi

echo -n "  Testing /api/products... "
if curl -s http://localhost:5000/api/products | grep -q "[]" || grep -q "name"; then
    echo -e "${GREEN}✅${NC}"
else
    echo -e "${RED}❌${NC}"
fi

# Step 7: Display container status
echo ""
echo -e "${YELLOW}7️⃣  Container Status:${NC}"
docker-compose ps

# Step 8: Show resource usage
echo ""
echo -e "${YELLOW}8️⃣  Resource Usage:${NC}"
docker stats --no-stream --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}"

# Final summary
echo ""
echo -e "${GREEN}============================================"
echo "✅ Docker Test Complete!"
echo "============================================${NC}"
echo ""
echo -e "${BLUE}🌐 Access Points:${NC}"
echo "  - Frontend: http://localhost:5000"
echo "  - API: http://localhost:5000/api"
echo "  - Health Check: http://localhost:5000/api/health"
echo ""
echo -e "${BLUE}🗄️  Database:${NC}"
echo "  - Host: localhost:3306"
echo "  - User: cloudshop"
echo "  - Password: cloudshop123"
echo "  - Database: cloudshop"
echo ""
echo -e "${BLUE}📊 Docker Commands:${NC}"
echo "  - View logs: docker-compose logs -f backend"
echo "  - View MySQL logs: docker-compose logs -f mysql"
echo "  - Stop services: docker-compose down"
echo "  - Remove volumes: docker-compose down -v"
echo "  - Rebuild: docker-compose build --no-cache"
echo ""
echo -e "${BLUE}🧪 Test Features:${NC}"
echo "  1. Open http://localhost:5000 in your browser"
echo "  2. Register a new account"
echo "  3. Login with your credentials"
echo "  4. Browse products"
echo "  5. Add items to cart"
echo "  6. Test checkout"
echo ""

# Offer to show logs
read -p "Show backend logs? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    docker-compose logs -f backend
fi
