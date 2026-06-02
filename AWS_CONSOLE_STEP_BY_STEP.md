# 🎯 AWS Console Step-by-Step Guide - Create EC2 Instance

## Complete Visual Guide to Deploy CloudShop on EC2

This guide walks you through the AWS Console UI to create an EC2 instance for CloudShop with screenshots references and exact clicks.

---

## 📋 Prerequisites Checklist

- ✅ AWS Free Tier account created
- ✅ AWS credentials available
- ✅ SSH key pair ready (we'll create during setup)
- ✅ CloudShop repository ready to deploy

---

## 🚀 STEP 1: Go to AWS EC2 Console

### 1.1 Open AWS Management Console
```
URL: https://console.aws.amazon.com/console/home
```

**What you'll see:**
- AWS logo in top-left
- Search bar at top
- "Services" dropdown menu

### 1.2 Navigate to EC2
**Click**: Services dropdown (or search bar)
**Search**: "EC2"
**Click**: "EC2 - Virtual Servers in the Cloud"

**Result**: You're on the EC2 Dashboard

---

## 🎬 STEP 2: Launch EC2 Instance

### 2.1 Click "Launch Instance"
**Location**: Right side of dashboard
**Button**: Orange "Launch Instances" button
**Click**: It

**Result**: Instance Launch Wizard opens (6 steps total)

---

## 📝 STEP 3: Configure Instance Details

### Step 1 of 6: Choose an AMI (Operating System)

#### 3.1 Search for Ubuntu
**Location**: Search box at top of AMI list
**Type**: "ubuntu 20.04 lts"
**Look for**: 
```
✅ Ubuntu Server 20.04 LTS (HVM), SSD Volume Type
   - Marked "Free tier eligible"
   - Published by: Canonical
```
**Click**: Select this AMI

**What you see after**: Ubuntu logo + "AMI Details"

---

### Step 2 of 6: Choose Instance Type

#### 3.2 Select t2.micro
**Location**: Instance Type table
**Look for**: 
```
✅ t2.micro
   Memory: 1 GB
   vCPUs: 1
   Storage: EBS only
   (Status: Free tier eligible) ✓
```
**Click**: The checkbox next to "t2.micro"

**Configuration shown**:
```
Instance Type: t2.micro
Eligible for Free Tier: Yes
```

**Click**: "Next: Configure Instance Details" button

---

### Step 3 of 6: Configure Instance Details

#### 3.3 Instance Settings
**Change**:
- Number of instances: 1 (default)
- Network: Default VPC
- Subnet: Default subnet
- Auto-assign Public IP: Enable

**Action**: Click "Enable" next to "Auto-assign Public IP"

**Result**: Shows "Use subnet setting (Enable)"

**Click**: "Next: Add Storage" button

---

### Step 4 of 6: Add Storage

#### 3.4 EBS Volume Configuration
**Current**:
```
Device: /dev/sda1
Volume Type: General Purpose (SSD)
Size: 30 GB
```

**No changes needed** (30GB is free for 12 months)

**Click**: "Next: Add Tags" button

---

### Step 5 of 6: Add Tags

#### 3.5 Name Your Instance
**Purpose**: Makes it easy to identify in AWS Console

**Click**: "Add Tag" button

**Fill in**:
```
Key: Name
Value: cloudshop-backend
```

**Optional tags** (can add more):
```
Key: Environment
Value: production

Key: Project
Value: CloudShop

Key: CostCenter
Value: CloudShop
```

**Click**: "Next: Configure Security Group" button

---

### Step 6 of 6: Configure Security Group

#### 3.6 Create Security Group

**New Security Group**: Select "Create a new security group"

**Security group name**: `cloudshop-backend-sg`

**Description**: `Security group for CloudShop backend server`

#### 3.7 Configure Inbound Rules

**Delete default rule**: Click the X on the "0.0.0.0/0 All All" rule

**Add Rule 1: SSH**
```
Click: "Add rule"
Type: SSH
Protocol: TCP
Port Range: 22
Source: My IP (or Custom - your IP address)
Description: SSH access from my computer
```

**Add Rule 2: HTTP**
```
Click: "Add rule"
Type: HTTP
Protocol: TCP
Port Range: 80
Source: Anywhere (0.0.0.0/0)
Description: HTTP traffic (optional)
```

**Add Rule 3: Custom TCP (Node.js)**
```
Click: "Add rule"
Type: Custom TCP
Protocol: TCP
Port Range: 5000
Source: Anywhere (0.0.0.0/0)
Description: CloudShop backend port
```

**Add Rule 4: HTTPS** (Optional but recommended)
```
Click: "Add rule"
Type: HTTPS
Protocol: TCP
Port Range: 443
Source: Anywhere (0.0.0.0/0)
Description: HTTPS traffic
```

**Result shown**:
```
Security Group Rules:
├── SSH (22) from My IP
├── HTTP (80) from Anywhere
├── Custom TCP (5000) from Anywhere
└── HTTPS (443) from Anywhere
```

**Click**: "Review and Launch" button

---

## ✅ STEP 4: Review and Launch

### 4.1 Review Settings
**Check**:
- ✅ AMI: Ubuntu Server 20.04 LTS
- ✅ Instance Type: t2.micro
- ✅ Storage: 30 GB
- ✅ Security Group: cloudshop-backend-sg
- ✅ Free tier eligible: Yes

**Click**: "Launch" button (blue button, bottom-right)

---

## 🔑 STEP 5: Create Key Pair

### 5.1 Key Pair Dialog Appears
**Dialog**: "Select an existing key pair or create a new key pair"

**Action**: Select "Create a new key pair"

**Key pair name**: `cloudshop-key`

**Key pair type**: RSA (default)

**Private key file format**:
- For Windows PowerShell: `.pem` (default)
- For PuTTY: `.ppk`

**Use**: `.pem` for PowerShell

### 5.2 Download Key
**Click**: "Download Key Pair" button (blue)

**Result**: 
- File downloads: `cloudshop-key.pem`
- Save location: `C:\Users\Asus\` (or your choice)
- **IMPORTANT**: This is your only copy! Keep it safe!

### 5.3 Launch Instance
**Click**: "Launch Instances" button (after downloading key)

**Result**: 
```
✅ Instance successfully launched!
   Instance ID: i-0123456789abcdef0
```

---

## 📍 STEP 6: Get Instance Information

### 6.1 View Instances
**Click**: "View Instances" button (green)

**Alternative**: 
- EC2 Dashboard → Instances → Running Instances

**Result**: Instance listed in table

### 6.2 Find Public IP Address
**Location**: Instances table, column "Public IPv4 address"

**Example**: `3.128.45.67`

**Note**: IP changes if you stop/start instance (allocate Elastic IP to keep same IP)

---

## 🖥️ STEP 7: Connect via SSH (PowerShell on Windows)

### 7.1 Set Key Permissions
**In PowerShell**:
```powershell
# Set correct permissions
icacls "C:\Users\Asus\cloudshop-key.pem" /inheritance:r /grant:r "%username%":(F)

# Verify
ls -l C:\Users\Asus\cloudshop-key.pem
```

### 7.2 Connect to Instance
```powershell
# SSH command
ssh -i "C:\Users\Asus\cloudshop-key.pem" ubuntu@3.128.45.67

# Replace 3.128.45.67 with YOUR instance IP
```

### 7.3 Confirm Connection
**Prompt**:
```
The authenticity of host '3.128.45.67' can't be established.
ECDSA key fingerprint is SHA256:xxxx...
Are you sure you want to continue connecting (yes/no/[fingerprint])?
```

**Type**: `yes`

**Result**:
```
ubuntu@ip-172-31-0-123:~$
```

**You're now inside your EC2 instance!**

---

## 🚀 STEP 8: Deploy CloudShop

### 8.1 Copy Full Deployment Script
**In EC2 (SSH session)**:

```bash
# Create deployment script
cat > ~/deploy.sh << 'SCRIPT'
#!/bin/bash
set -e

echo "🚀 Deploying CloudShop..."

# Update system
sudo apt update -y
sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2
sudo npm install -g pm2

# Clone repository
git clone https://github.com/YOUR_USERNAME/cloudshop.git
cd cloudshop

# Install dependencies
npm install --production

# Copy environment file
cp .env.example .env

# Start with PM2
pm2 start server.js --name cloudshop-backend
pm2 startup
pm2 save

echo "✅ Deployment complete!"
echo "Your server: http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4):5000"
SCRIPT

# Make executable
chmod +x ~/deploy.sh

# Run deployment
~/deploy.sh
```

### 8.2 During Deployment
**You'll see**:
```
✓ System packages updated
✓ Node.js installing...
✓ PM2 installed
✓ Repository cloned
✓ Dependencies installed
✓ PM2 process started
✓ Deployment complete!
```

### 8.3 Edit .env File
**In EC2**:
```bash
# Edit environment file with AWS credentials
nano ~/cloudshop/.env

# Find these lines and update:
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=YOUR_KEY_ID
AWS_SECRET_ACCESS_KEY=YOUR_SECRET_KEY
AWS_S3_BUCKET=cloudshop-images-1780041662068
CLOUDFRONT_DOMAIN=d20mrpcpjicfqn.cloudfront.net

# Save: Ctrl+O, Enter, Ctrl+X
```

### 8.4 Restart Backend
```bash
pm2 restart cloudshop-backend
pm2 status
```

---

## ✅ Verify Deployment

### 9.1 Check Process Status
```bash
pm2 status
```

**Expected output**:
```
┌─────────────────────────────────────────────────┐
│ id │ name                │ status   │ cpu  │ mem │
├──────────────────────────────────────────────────┤
│ 0  │ cloudshop-backend   │ online   │ 0%   │ 45M │
└────────────────────────────────────────────────── ┘
```

### 9.2 View Logs
```bash
pm2 logs cloudshop-backend
```

### 9.3 Test Backend
```bash
# From EC2 (inside SSH session)
curl http://localhost:5000/api/health

# Or from your local machine
curl http://3.128.45.67:5000/api/health
```

**Expected response**:
```json
{"status": "OK", "timestamp": "2026-05-29T10:30:00Z"}
```

---

## 🌐 Access Your CloudShop

### 10.1 In Browser
```
http://3.128.45.67:5000

Replace IP with your public IPv4 address
```

**What you'll see**:
- CloudShop homepage
- Login/Register forms
- Admin panel (after login)
- Image upload UI

### 10.2 Upload Test Image
1. Login as admin
2. Go to: Admin → Products
3. Upload test image
4. See CloudFront URL generated

---

## 💻 Common Commands

### SSH into Instance
```powershell
ssh -i "C:\Users\Asus\cloudshop-key.pem" ubuntu@3.128.45.67
```

### View Logs
```bash
pm2 logs cloudshop-backend
```

### Restart Backend
```bash
pm2 restart cloudshop-backend
```

### Stop Backend
```bash
pm2 stop cloudshop-backend
```

### Check Disk Space
```bash
df -h
```

### Check Memory Usage
```bash
free -h
```

### Exit SSH
```bash
exit
```

---

## 🛑 Stop/Restart Instance (AWS Console)

### To Stop Instance (saves $, doesn't delete data)
1. Go to: EC2 → Instances
2. Right-click instance
3. Instance State → Stop
4. Confirm

**Result**: Instance stops (IP may change later)

### To Start Instance Again
1. Go to: EC2 → Instances
2. Right-click stopped instance
3. Instance State → Start
4. Wait 1-2 minutes
5. Get new public IP

### To Terminate Instance (deletes everything)
1. Go to: EC2 → Instances
2. Right-click instance
3. Instance State → Terminate
4. Confirm

**Warning**: This deletes everything! Only do if deploying elsewhere.

---

## 📊 Monitor Instance

### Check CPU/Memory from Console
1. EC2 Dashboard → Instances
2. Click instance
3. Monitoring tab
4. View CPU, Network, Disk metrics

### Check Costs
1. AWS Console → Billing
2. Check current month
3. Verify it's $0.00

---

## 🚨 Troubleshooting

### "Connection refused"
```
Problem: Backend not running
Solution:
  - SSH into instance
  - pm2 restart cloudshop-backend
  - pm2 logs cloudshop-backend
```

### "Permission denied" for .pem
```powershell
# Fix in PowerShell:
icacls "C:\Users\Asus\cloudshop-key.pem" /inheritance:r /grant:r "%username%":(F)
```

### "Instance unreachable"
```
Check:
1. Instance is running (AWS Console)
2. Security group allows port 5000
3. Public IP address is correct
4. Wait 2-3 minutes for instance to start
```

### "npm install fails"
```bash
# In EC2:
sudo apt install -y build-essential python3
npm install --production
```

---

## ✨ You're Done!

Your CloudShop is now:
- ✅ Running on AWS EC2 (free tier)
- ✅ 24/7 uptime without your machine
- ✅ Accessible worldwide
- ✅ Zero cost ($0/month)

### Next Steps:
1. Share the URL with others
2. Upload more products
3. Monitor usage weekly
4. Scale as needed

---

## 📞 Quick Reference

| Task | Command/Location |
|------|------------------|
| **Connect** | `ssh -i "key.pem" ubuntu@IP` |
| **View Logs** | `pm2 logs cloudshop-backend` |
| **Restart** | `pm2 restart cloudshop-backend` |
| **Stop** | AWS Console → Stop Instance |
| **Check Status** | `pm2 status` |
| **Edit Config** | `nano ~/cloudshop/.env` |
| **Monitor** | AWS Console → CloudWatch |
| **Stop Charges** | AWS Console → Stop Instance |

---

**Estimated Time: 15-20 minutes from start to live backend!** ⏱️

🎉 **Congratulations on your cloud deployment!**

