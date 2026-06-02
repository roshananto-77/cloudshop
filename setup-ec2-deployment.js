#!/usr/bin/env node

/**
 * EC2 Deployment Guide Generator
 * Creates setup scripts for deploying CloudShop to AWS EC2 (FREE tier)
 */

const fs = require('fs');
const path = require('path');

console.log(`
╔═══════════════════════════════════════════════════════╗
║   CloudShop EC2 Deployment Setup (FREE Tier)         ║
║   t2.micro: 750 hours/month = FREE                  ║
╚═══════════════════════════════════════════════════════╝
`);

// Create EC2 setup script
const ec2SetupScript = `#!/bin/bash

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
AWS_ACCESS_KEY_ID=\${AWS_ACCESS_KEY_ID}
AWS_SECRET_ACCESS_KEY=\${AWS_SECRET_ACCESS_KEY}
AWS_S3_BUCKET=\${AWS_S3_BUCKET}
AWS_S3_REGION=us-east-1
CLOUDFRONT_DISTRIBUTION_ID=\${CLOUDFRONT_DISTRIBUTION_ID}
CLOUDFRONT_DOMAIN=\${CLOUDFRONT_DOMAIN}

# Server Configuration
NODE_ENV=production
PORT=5000
JWT_SECRET=\$(openssl rand -hex 32)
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
echo "🌍 Server will be available at: http://\${EC2_PUBLIC_IP}:5000"
echo "📝 View logs: pm2 logs cloudshop"
echo "🔄 Restart: pm2 restart cloudshop"
echo "❌ Stop: pm2 stop cloudshop"
`;

fs.writeFileSync('deploy-ec2.sh', ec2SetupScript);
console.log('✅ Created: deploy-ec2.sh');

// Create EC2 deployment guide
const ec2Guide = `# EC2 Deployment Guide (FREE Tier)

## 🎯 What You'll Get

- **Instance**: t2.micro (1 GB RAM, 1 vCPU)
- **OS**: Ubuntu 20.04 LTS
- **Storage**: 30GB EBS (FREE for first year)
- **Cost**: $0/month (750 hours free)
- **Uptime**: Run backend 24/7 without your local machine

---

## 📋 Prerequisites

1. AWS Free Tier account (already created)
2. Your AWS Access Keys (you have them)
3. SSH client (built into Windows 10+ PowerShell)

---

## 🚀 Step 1: Create EC2 Instance

### Via AWS Console

1. Go to **AWS Console → EC2 → Instances**
2. Click **"Launch Instances"**
3. **Name**: cloudshop-backend
4. **AMI**: Ubuntu Server 20.04 LTS (Free tier eligible)
5. **Instance Type**: t2.micro (Free tier)
6. **Key Pair**: 
   - Click "Create new key pair"
   - Name: cloudshop-key
   - Format: .pem (for Mac/Linux) or .ppk (for PuTTY on Windows)
   - **Download and save safely** (can't download again!)
7. **Security Group**:
   - Allow SSH (22) from your IP
   - Allow HTTP (80) from anywhere
   - Allow HTTPS (443) from anywhere
   - Allow TCP 5000 from anywhere (backend)
8. **Storage**: 30 GB (default, FREE)
9. Click **"Launch Instance"**

Wait 2-3 minutes for instance to start.

---

## 🔑 Step 2: Connect to EC2

### On Windows 10+ PowerShell

\`\`\`powershell
# Set correct permissions for key file
icacls "C:\\path\\to\\cloudshop-key.pem" /inheritance:r /grant:r "%username%":(F)

# Connect via SSH
ssh -i "C:\\path\\to\\cloudshop-key.pem" ubuntu@YOUR_EC2_PUBLIC_IP

# Example:
ssh -i "C:\\Users\\Asus\\cloudshop-key.pem" ubuntu@3.128.45.67
\`\`\`

You'll see:
\`\`\`
The authenticity of host '3.128.45.67' can't be established.
Are you sure you want to continue connecting (yes/no/[fingerprint])? 
\`\`\`

Type: **yes**

---

## 📦 Step 3: Deploy CloudShop

### Option A: Automated (Recommended)

\`\`\`bash
# Download and run setup script
curl -O https://raw.githubusercontent.com/YOUR_USERNAME/cloudshop/main/deploy-ec2.sh
chmod +x deploy-ec2.sh
./deploy-ec2.sh
\`\`\`

### Option B: Manual Setup

\`\`\`bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2
sudo npm install -g pm2

# Clone your repository
git clone https://github.com/YOUR_USERNAME/cloudshop.git
cd cloudshop

# Install dependencies
npm install

# Create .env file
nano .env

# Paste your AWS configuration:
# AWS_REGION=us-east-1
# AWS_ACCESS_KEY_ID=AKIA...
# AWS_SECRET_ACCESS_KEY=...
# AWS_S3_BUCKET=cloudshop-images-...
# CLOUDFRONT_DOMAIN=d...cloudfront.net
# JWT_SECRET=any-random-string
# PORT=5000
# NODE_ENV=production

# Start backend
pm2 start backend/server.js --name cloudshop
pm2 startup
pm2 save

# Check status
pm2 status
\`\`\`

---

## ✅ Step 4: Verify Deployment

\`\`\`bash
# Check if server is running
pm2 status

# View logs
pm2 logs cloudshop

# Test API (from EC2)
curl http://localhost:5000/api/health
\`\`\`

Should return: \`{"status":"OK"}\`

---

## 🌍 Step 5: Access Backend from Internet

### Get Your EC2 Public IP

1. Go to **AWS Console → EC2 → Instances**
2. Select your instance
3. Copy **Public IPv4 address** (e.g., 3.128.45.67)

### Test from Local Machine

\`\`\`powershell
# From your local machine
curl http://YOUR_EC2_PUBLIC_IP:5000/api/health

# Example:
curl http://3.128.45.67:5000/api/health
\`\`\`

Should return: \`{"status":"OK"}\`

### Test Product Upload

\`\`\`powershell
# Test image upload
curl -X POST http://YOUR_EC2_PUBLIC_IP:5000/api/products/upload-image \\
  -H "Authorization: Bearer YOUR_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{\"imageData\":\"iVBORw0KGgoAAAA...\"}'
\`\`\`

---

## 💾 Step 6: Setup Data Persistence (Optional)

### EBS Snapshot

\`\`\`bash
# On EC2 instance
# Backup your data
tar -czf cloudshop-backup.tar.gz /home/ubuntu/cloudshop

# Download to local machine
\`\`\`

---

## 📊 Step 7: Monitor Your Instance

### Check Resource Usage

\`\`\`bash
# SSH into EC2, then:

# CPU & Memory usage
top

# Disk usage
df -h

# S3 bucket size
aws s3 ls s3://your-bucket --summarize --human-readable --recursive
\`\`\`

### View CloudWatch Metrics

1. **AWS Console → CloudWatch → EC2**
2. Monitor CPU, Network, Disk I/O
3. Set alarms for high CPU (if exceeds free tier)

---

## 🔄 Management Commands

\`\`\`bash
# View logs
pm2 logs cloudshop

# Restart backend
pm2 restart cloudshop

# Stop backend
pm2 stop cloudshop

# Start backend
pm2 start cloudshop

# Delete from PM2
pm2 delete cloudshop

# View all processes
pm2 status
\`\`\`

---

## ⚠️ Important: FREE TIER LIMITS

### EC2 Free Tier Rules

✅ **Included (FREE)**:
- 750 hours/month of t2.micro
- 30GB EBS storage
- Data transfer OUT to internet (15GB/month)

❌ **Will Charge**:
- Instance types other than t2.micro
- More than 750 hours/month
- More than 30GB storage
- Elastic IPs left unused

### Avoid Charges

1. **Stop instance** when not in use (doesn't count hours)
2. **Don't forget to stop** at end of day
3. Set **billing alert** at $0.01
4. Monitor **AWS Billing Dashboard**

---

## 🚨 Cost Breakdown

| Service | Free Tier | Monthly Cost |
|---------|-----------|--------------|
| EC2 t2.micro | 750 hrs | $0 |
| EBS Storage | 30GB | $0 |
| Data OUT | 15GB | $0 |
| S3 | 5GB | $0 |
| CloudFront | 1TB | $0 |
| **TOTAL** | | **$0** ✅ |

---

## 🆘 Troubleshooting

### Can't Connect via SSH

\`\`\`
Error: Permission denied (publickey)
\`\`\`

**Fix:**
- Check key file permissions: \`icacls C:\\path\\to\\key.pem\`
- Verify IP in Security Group (AWS Console → EC2 → Security Groups)
- Try connecting from different location

### Server Not Responding

\`\`\`bash
# SSH into EC2
pm2 status  # Check if running
pm2 restart cloudshop  # Restart
pm2 logs cloudshop  # View errors
\`\`\`

### Out of Storage

\`\`\`bash
# Check disk usage
df -h

# Clean old logs
pm2 flush

# Delete old PM2 logs
rm -rf ~/.pm2/logs/*
\`\`\`

---

## 📝 Checklist

- [ ] EC2 instance created (t2.micro)
- [ ] Key pair downloaded and saved
- [ ] Security group allows SSH, HTTP, HTTPS, 5000
- [ ] Connected via SSH successfully
- [ ] Node.js installed
- [ ] CloudShop cloned
- [ ] Dependencies installed
- [ ] .env configured with AWS credentials
- [ ] Backend started with PM2
- [ ] API responds to \`/api/health\`
- [ ] Image upload works
- [ ] Public IP verified
- [ ] Billing alerts set to \$0.01

---

## 🎉 Success!

Your CloudShop is now:
- ✅ Running 24/7 on EC2 (FREE)
- ✅ Serving product images via S3 + CloudFront (FREE)
- ✅ Accessible from internet
- ✅ Completely scalable
- ✅ Costing \$0/month

🚀 Next steps:
1. Set up custom domain (Freenom = FREE)
2. Add frontend deployment (CloudFront for static files)
3. Scale with more products and users
4. Monitor growth on AWS Dashboard
`;

fs.writeFileSync('EC2_DEPLOYMENT.md', ec2Guide);
console.log('✅ Created: EC2_DEPLOYMENT.md');

console.log(`
✅ Deployment files created:
   📄 deploy-ec2.sh - Automated deployment script
   📘 EC2_DEPLOYMENT.md - Complete deployment guide

🚀 Next Steps:
   1. Review EC2_DEPLOYMENT.md
   2. Create EC2 instance via AWS Console
   3. Run deploy-ec2.sh on your instance
   4. Backend will be live 24/7!

💰 Cost: $0/month (FREE tier: 750 hrs/mo)
`);
