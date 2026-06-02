# CloudShop AWS Free Tier Integration Guide

## ✅ FREE SERVICES ONLY (No Charges!)

This setup uses **only AWS Free Tier services** - completely FREE for 12 months:

| Service | Free Tier Limit | How We Use It |
|---------|-----------------|---------------|
| **S3** | 5GB storage | Store product images |
| **CloudFront** | 1TB/month bandwidth | Serve images globally |
| **EC2** | 750 hrs/month (t2.micro) | Host Node.js backend |
| **Data Transfer** | 15GB/month (first year) | Image downloads |

---

## 🚀 Step 1: AWS Account Setup

### Create Free AWS Account
1. Go to: https://aws.amazon.com/free
2. Click "Create a free account"
3. Sign up with email
4. Add payment method (won't charge for free tier)
5. Verify phone number

### Create IAM User (Best Practice)
1. Go to AWS Console → IAM
2. Create new user: `cloudshop-app`
3. Attach policy: `AmazonS3FullAccess` + `CloudFrontFullAccess`
4. Create access keys
5. Download credentials CSV file

---

## 📥 Step 2: Configure AWS Credentials

### Option A: Windows PowerShell

```powershell
# Install AWS CLI
# Download from: https://aws.amazon.com/cli/
# Or use Chocolatey:
choco install awscli

# Configure credentials
aws configure

# Enter your credentials from IAM:
# AWS Access Key ID: AKIAXXXXXXXXXXXXXXXX
# AWS Secret Access Key: your-secret-key
# Default region: us-east-1 (IMPORTANT - FREE tier region)
# Default output format: json
```

### Option B: Update .env File Directly

```bash
# In your .env file:
AWS_ACCESS_KEY_ID=AKIAXXXXXXXXXXXXXXXX
AWS_SECRET_ACCESS_KEY=your-secret-key-here
AWS_REGION=us-east-1
```

---

## 🔧 Step 3: Install AWS SDK

```powershell
# Go to your project directory
cd C:\Users\Asus\OneDrive\Desktop\cloudshop

# Install AWS SDK
npm install aws-sdk

# Verify installation
npm list aws-sdk
```

---

## 📦 Step 4: Create S3 Bucket and CloudFront

### Automatic Setup (RECOMMENDED)

```powershell
# Run the automated setup script
node setup-aws.js

# This will:
# ✅ Create S3 bucket (5GB free)
# ✅ Enable public access for images
# ✅ Create CloudFront distribution (1TB bandwidth free)
# ✅ Update .env file automatically
# ⏳ Takes 2-3 minutes
```

### Manual Setup (If Script Fails)

**Create S3 Bucket:**
1. Go to AWS Console → S3
2. Click "Create bucket"
3. Name: `cloudshop-images-123456` (must be unique)
4. Region: `us-east-1`
5. Uncheck "Block all public access"
6. Create bucket
7. Copy bucket name to .env file

**Create CloudFront Distribution:**
1. Go to AWS Console → CloudFront
2. Click "Create distribution"
3. Origin domain: Select your S3 bucket
4. Allow HTTP and HTTPS
5. Create distribution
6. Wait 15-30 minutes for deployment
7. Copy distribution domain to .env

---

## 🔐 Step 5: Update Environment Variables

Your `.env` file should look like:

```env
# AWS FREE TIER CONFIGURATION
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=AKIAXXXXXXXXXXXXXXXX
AWS_SECRET_ACCESS_KEY=your-secret-key-here
AWS_S3_BUCKET=cloudshop-images-123456
AWS_S3_REGION=us-east-1
CLOUDFRONT_DISTRIBUTION_ID=E1234ABCD
CLOUDFRONT_DOMAIN=d123abc.cloudfront.net
USE_MOCK_DATABASE=true

# Server Configuration
NODE_ENV=production
PORT=5000
JWT_SECRET=your-secret-key-change-in-production
```

---

## 📤 Step 6: Start Using AWS Storage

### Product Images Now Use S3

The backend automatically:
1. ✅ Accepts image uploads
2. ✅ Uploads to S3 (FREE 5GB)
3. ✅ Serves via CloudFront (FREE 1TB bandwidth)
4. ✅ Returns CDN URL

### Upload Image Example

```javascript
// frontend/js/app.js
async function uploadProductImage(imageFile) {
    const formData = new FormData();
    formData.append('image', imageFile);
    
    const response = await fetch('/api/products/upload-image', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${authToken}` },
        body: formData
    });
    
    const data = await response.json();
    console.log('Image URL:', data.imageUrl); // CloudFront URL
}
```

---

## 💾 Step 7: Deploy Backend to EC2 (FREE)

### Launch EC2 Instance

1. Go to AWS Console → EC2
2. Click "Launch Instances"
3. **Select AMI**: Ubuntu Server 20.04 LTS
4. **Instance Type**: t2.micro (FREE tier eligible)
5. **Storage**: 30GB (free for first year)
6. **Security Group**: 
   - Allow port 22 (SSH)
   - Allow port 80 (HTTP)
   - Allow port 443 (HTTPS)
   - Allow port 5000 (Node.js)
7. **Key Pair**: Create new, download `.pem` file
8. **Launch** (will run FREE for 750 hours/month)

### Connect to EC2

```powershell
# On Windows, change permissions
icacls "C:\path\to\key.pem" /inheritance:r /grant:r "%username%":(F)

# Connect via SSH
ssh -i "C:\path\to\key.pem" ubuntu@your-ec2-public-ip
```

### Deploy Node.js Backend

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_16.x | sudo -E bash -
sudo apt install -y nodejs

# Clone your project
git clone https://github.com/your-username/cloudshop.git
cd cloudshop

# Install dependencies
npm install

# Create .env file
sudo nano .env
# Paste your AWS configuration

# Start server
npm start

# OR use PM2 to keep it running:
sudo npm install -g pm2
pm2 start backend/server.js --name cloudshop
pm2 startup
pm2 save
```

---

## 🎯 Step 8: Verify Everything Works

### Test S3 Upload

```bash
# From your EC2 instance or local machine
curl -X POST http://localhost:5000/api/products/upload-image \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"imageData":"base64-encoded-image"}'
```

### Check CloudFront

```bash
# Should see your images via CDN URL
curl -I https://your-distribution.cloudfront.net/products/product-xxx.jpg
# Should show: HTTP/1.1 200 OK
```

---

## 📊 Monitor Free Tier Usage

### Check AWS Billing

1. Go to AWS Console → Billing Dashboard
2. **Free Tier Usage**: Shows usage vs limits
3. **Set Billing Alerts**: (Important!)
   - Go to Billing → Preferences
   - Enable "Receive CloudWatch Alarms"
   - Set alert at $0.01 (if anything exceeds free tier)

### View S3 Storage Used

```bash
aws s3 ls s3://your-bucket --summarize --human-readable --recursive
```

### View CloudFront Bandwidth

```bash
aws cloudfront get-distribution-statistics \
  --distribution-id E1234ABCD \
  --start-time 2024-01-01T00:00:00Z \
  --end-time 2024-01-31T23:59:59Z
```

---

## ⚠️ Important: Free Tier Limits

### Don't Exceed (Will Charge):

❌ S3: More than 5GB storage
❌ CloudFront: More than 1TB/month bandwidth  
❌ EC2: More than 750 hours/month
❌ Data transfer: More than 15GB/month
❌ Other paid services

### What's Safe:

✅ Small e-commerce (< 100 products)
✅ < 10,000 users
✅ Product images under 5GB total
✅ Less than 1TB bandwidth/month

---

## 🆘 Troubleshooting

### S3 Upload Fails

```javascript
// Check AWS service is initialized
const { testS3Connection } = require('./backend/services/awsService');
await testS3Connection();
```

### CloudFront Not Working

⏳ CloudFront takes 15-30 minutes to deploy. Check:
1. AWS Console → CloudFront → Distributions
2. Look for "Deployed" status
3. Copy the domain name to .env

### Bucket Not Found Error

```bash
# List your buckets
aws s3 ls

# Check bucket exists and permissions
aws s3api head-bucket --bucket your-bucket-name
```

---

## 💡 Tips & Tricks

### Cache Product Images

```javascript
// Set long TTL for product images (1 year)
// Add to upload params:
CacheControl: 'max-age=31536000'
```

### Monitor Costs

```bash
# Set daily email alerts
aws budgets create-budget \
  --account-id $(aws sts get-caller-identity --query Account --output text) \
  --budget file://budget.json
```

### Optimize Image Size

```javascript
// Compress before upload
const sharp = require('sharp');
const compressed = await sharp(imageBuffer)
  .resize(800, 600, { fit: 'inside' })
  .jpeg({ quality: 80 })
  .toBuffer();
```

---

## 📝 Summary

| Step | Action | Cost |
|------|--------|------|
| 1 | Create AWS Account | **FREE** |
| 2 | Setup IAM Credentials | **FREE** |
| 3 | Create S3 Bucket | **FREE** (5GB) |
| 4 | Setup CloudFront CDN | **FREE** (1TB/mo) |
| 5 | Deploy to EC2 | **FREE** (750 hrs/mo) |
| **Total Cost** | **$0/month** | ✅ |

---

## 🚀 Next Steps

1. ✅ Create AWS Account (5 min)
2. ✅ Run setup-aws.js (3 min)
3. ✅ Start backend server (2 min)
4. ✅ Upload test image (1 min)
5. ✅ Verify via CloudFront (2 min)
6. ✅ Deploy to EC2 (15 min)

**Total time: ~30 minutes to go fully cloud! 🎉**

---

## 📞 Support

For issues:
- AWS Free Tier Docs: https://aws.amazon.com/free
- S3 Documentation: https://docs.aws.amazon.com/s3/
- CloudFront Docs: https://docs.aws.amazon.com/cloudfront/
- EC2 Docs: https://docs.aws.amazon.com/ec2/
