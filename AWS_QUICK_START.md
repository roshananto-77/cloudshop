# CloudShop AWS Quick Start Guide

## ⏱️ ~30 Minutes to Go Fully Cloud + CDN

Follow these steps in order. Each step takes 2-5 minutes.

---

## Step 1: Install AWS SDK (2 min)

```powershell
cd C:\Users\Asus\OneDrive\Desktop\cloudshop

npm install aws-sdk
```

Expected output:
```
added 28 packages, and audited 38 packages
```

✅ aws-sdk installed

---

## Step 2: Configure AWS Credentials (3 min)

### Option A: Using AWS CLI (Recommended)

```powershell
# Download AWS CLI from: https://aws.amazon.com/cli/
# Then configure:

aws configure

# When prompted, enter:
# AWS Access Key ID: AKIAXXXXXXXXXXXXXXXX
# AWS Secret Access Key: [your secret key]
# Default region name: us-east-1
# Default output format: json
```

### Option B: Manual .env Setup

Create/Update `.env` file with:
```
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=AKIAXXXXXXXXXXXXXXXX
AWS_SECRET_ACCESS_KEY=your-secret-key-here
```

✅ Credentials configured

---

## Step 3: Create S3 Bucket + CloudFront (3 min)

```powershell
# Run automated setup
node setup-aws.js

# Follow prompts - it will:
# 1. Test connection
# 2. Create S3 bucket (5GB free)
# 3. Create CloudFront distribution (1TB free)
# 4. Update .env automatically
```

Expected output:
```
✅ S3 Bucket created: cloudshop-images-123456
✅ CloudFront Distribution created!
   Distribution ID: E1234ABCD
   Domain: d123abc.cloudfront.net
✅ Updated .env file with AWS configuration
```

✅ S3 + CloudFront ready

**⏳ Note:** CloudFront takes 15-30 minutes to deploy globally, but S3 works immediately.

---

## Step 4: Verify Setup (1 min)

```powershell
node verify-aws-setup.js
```

Expected output:
```
1️⃣  Checking Environment Variables...
   ✅ AWS_REGION: us-east-1
   ✅ AWS_ACCESS_KEY_ID: AKIA...
   ✅ AWS_S3_BUCKET: cloudshop-images-123456

2️⃣  Testing AWS Credentials...
   ✅ AWS Credentials Valid
   ✅ Found 1 S3 buckets
   ✅ CloudShop Bucket Found

3️⃣  Checking Required Files...
   ✅ backend/services/awsService.js
   ✅ backend/routes/products.js
   ✅ setup-aws.js
   ✅ AWS_FREE_TIER_SETUP.md

4️⃣  Checking npm Packages...
   ✅ aws-sdk installed

✅ ALL CHECKS PASSED!
```

✅ AWS Setup verified

---

## Step 5: Start Backend Server (1 min)

```powershell
npm start
```

Expected output:
```
Server running on port 5000
Health check: OK
Database: Mock (in-memory)
AWS S3: Connected
```

✅ Backend ready

---

## Step 6: Test Image Upload (2 min)

### Option A: Using Node.js

```javascript
// Create a test-upload.js file
const awsService = require('./backend/services/awsService');

async function testUpload() {
    const testBuffer = Buffer.from('test image data');
    const url = await awsService.uploadToS3(testBuffer, 'test-image.jpg');
    console.log('✅ Image uploaded to:', url);
}

testUpload();
```

```powershell
node test-upload.js
```

### Option B: Using curl

```powershell
# Get auth token first
$login = curl -X POST http://localhost:5000/api/users/login `
  -H "Content-Type: application/json" `
  -d '{"email":"test@example.com","password":"password"}' | ConvertFrom-Json

$token = $login.token

# Upload image
curl -X POST http://localhost:5000/api/products/upload-image `
  -H "Authorization: Bearer $token" `
  -H "Content-Type: application/json" `
  -d '{
    "imageData": "iVBORw0KGgoAAAANSUhEUgAAAAUA"
  }'
```

Expected response:
```json
{
  "message": "Image uploaded successfully",
  "imageUrl": "https://d123abc.cloudfront.net/products/product-1234567.jpg"
}
```

✅ S3 upload working

---

## Step 7: Verify CloudFront Deployment (Depends on Time)

Wait 15-30 minutes, then test:

```powershell
# Check if CloudFront is deployed
Invoke-WebRequest -Uri "https://d123abc.cloudfront.net/products/product-1234567.jpg" -Headers @{"Authorization"="Bearer $token"}
```

If you see the image with headers like:
```
X-Cache: Hit from cloudfront
Via: 1.1 CloudFront
```

✅ CloudFront working globally!

---

## 🎉 You're Done!

Your CloudShop now has:
- ✅ **S3 Storage**: 5GB FREE for product images
- ✅ **CloudFront CDN**: 1TB FREE bandwidth globally
- ✅ **AWS Backend**: Ready to scale
- ✅ **Cost**: $0/month

---

## 📊 What You Can Do Now

### Store Unlimited Products (up to 5GB)
```javascript
// Upload product image
const imageUrl = await uploadProductImage(imageFile);

// Image stored in S3 ✅
// Served via CloudFront globally ✅
// Cost: $0 ✅
```

### Scale to 1M Monthly Users (up to 1TB)
```
• 1TB bandwidth = 1,000,000 images × 1MB each
• Or 10,000 users × 100 images viewed per month
• CloudFront caches at 200+ edge locations worldwide
```

### Deploy Backend to EC2 (Optional, FREE)
```
1. Launch t2.micro EC2 instance (750 hrs/mo free)
2. SSH into instance
3. Deploy Node.js backend
4. Keep database on free tier
```

---

## ⚠️ Important: Monitor Your Usage

### Check S3 Storage
```powershell
aws s3 ls s3://your-bucket --summarize --human-readable --recursive
```

### Set Billing Alert
1. AWS Console → Billing → Preferences
2. Enable "Receive CloudWatch Alarms"
3. Create alert at $0.01 (if anything exceeds free tier)

### View CloudFront Metrics
1. AWS Console → CloudFront → Distributions
2. Click your distribution
3. View bandwidth, requests, errors

---

## 🆘 Troubleshooting

### "Failed to connect to AWS"
```powershell
aws configure
# Re-enter your credentials from IAM
```

### "Bucket not found"
```powershell
aws s3 ls
# Check if your bucket exists
```

### "CloudFront not serving images"
```
⏳ Wait 15-30 minutes for deployment
📋 Check status: AWS Console → CloudFront → Status = "Deployed"
```

### "File too large (>100MB)"
```
⚠️ S3 has 5GB limit per bucket
📦 Each image should be < 5MB
🔧 Compress before upload
```

---

## 📖 More Information

- **Full Setup Guide**: [AWS_FREE_TIER_SETUP.md](./AWS_FREE_TIER_SETUP.md)
- **Implementation Examples**: [AWS_IMPLEMENTATION_GUIDE.js](./AWS_IMPLEMENTATION_GUIDE.js)
- **AWS Free Tier Details**: https://aws.amazon.com/free
- **CloudFront Docs**: https://docs.aws.amazon.com/cloudfront/
- **S3 Docs**: https://docs.aws.amazon.com/s3/

---

## ✅ Success Checklist

- [ ] AWS account created
- [ ] IAM user with credentials created
- [ ] AWS CLI configured with `aws configure`
- [ ] `npm install aws-sdk` completed
- [ ] `node setup-aws.js` executed successfully
- [ ] `node verify-aws-setup.js` shows all ✅
- [ ] Backend server running on port 5000
- [ ] Image upload test successful
- [ ] S3 bucket visible in AWS Console
- [ ] CloudFront distribution created
- [ ] Billing alerts set to $0.01

🎉 All done! Your CloudShop is now cloud-powered with $0 cost!
