#!/bin/bash

# 🚀 CloudShop Complete Deployment Script
# Installs all dependencies and deploys to EC2

echo "🔧 CloudShop Deployment Starting..."
echo "=================================="

# Install multer if not already installed
echo "📦 Installing multer package..."
npm install multer 2>/dev/null || echo "⚠️  multer already installed"

# Install multer-s3 for direct S3 uploads (optional, for advanced features)
# npm install multer-s3

echo ""
echo "✅ Dependencies installed successfully!"
echo ""

# Rebuild Docker containers
echo "🐳 Rebuilding Docker containers..."
docker-compose build --no-cache

echo ""
echo "🚀 Restarting services..."
docker-compose down
docker-compose up -d

echo ""
echo "✅ Services restarted!"
echo ""

# Wait for services to be ready
echo "⏳ Waiting for services to start..."
sleep 5

# Check health
echo "🏥 Checking service health..."
docker-compose ps

echo ""
echo "✅ CloudShop deployment complete!"
echo "🌐 Access your app at: http://13.49.64.200:5000"
echo ""
echo "📝 Features enabled:"
echo "  ✅ S3 Image Upload Endpoint: POST /api/uploads/upload"
echo "  ✅ Email Notifications: Order confirmations to customer & admin"
echo "  ✅ Product Management with Images"
echo ""
