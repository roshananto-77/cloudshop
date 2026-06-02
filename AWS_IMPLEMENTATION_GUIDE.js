/**
 * AWS Integration Implementation Guide
 * 
 * This file demonstrates how to use AWS S3 + CloudFront
 * in your CloudShop e-commerce application
 */

// ============================================================
// PART 1: Understanding the Setup
// ============================================================

/*
Free Tier Services Used:
  S3 (5GB storage)      - Stores product images
  CloudFront (1TB/mo)   - Serves images globally with CDN
  EC2 (750 hrs/mo)      - Optional backend hosting

Cost: $0/month ✅
*/

// ============================================================
// PART 2: Backend - How It Works
// ============================================================

// File: backend/services/awsService.js
const awsService = require('./backend/services/awsService');

/*
Available Functions:
  1. uploadToS3(fileBuffer, fileName)
     - Uploads file to S3
     - Returns: CloudFront URL or S3 URL
     - Example: uploadToS3(buffer, "product-123.jpg")
  
  2. deleteFromS3(fileName)
     - Deletes file from S3
     - Example: deleteFromS3("product-123.jpg")
  
  3. testS3Connection()
     - Verifies S3 bucket access
     - Returns: true/false
*/

// Example: Upload Product Image
async function addProductWithImage(productName, imageFile) {
    try {
        // 1. Convert image to buffer
        const buffer = await imageFile.arrayBuffer();
        
        // 2. Upload to S3 (FREE - 5GB)
        const imageUrl = await awsService.uploadToS3(
            buffer, 
            `products/${Date.now()}-${productName}.jpg`
        );
        
        // 3. Store URL in database
        const product = {
            name: productName,
            imageUrl: imageUrl,  // CloudFront URL
            // ... other fields
        };
        
        // 4. Image now served globally via CDN 🌍
        console.log('Product image served from:', imageUrl);
        // Output: https://d123abc.cloudfront.net/products/1234567-product.jpg
        
        return product;
    } catch (error) {
        console.error('Failed to upload:', error);
    }
}

// ============================================================
// PART 3: API Endpoints
// ============================================================

/*
New Endpoint: POST /api/products/upload-image

Request:
  {
    "imageData": "base64-encoded-image-string"
  }

Response:
  {
    "message": "Image uploaded successfully",
    "imageUrl": "https://d123abc.cloudfront.net/products/product-123.jpg"
  }

Cost: FREE (uses S3 + CloudFront)
*/

// ============================================================
// PART 4: Frontend - How to Upload Images
// ============================================================

// Example: In frontend/js/app.js

function uploadProductImage(imageFile) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = async (e) => {
            const base64Data = e.target.result.split(',')[1];
            
            const response = await fetch('/api/products/upload-image', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    imageData: base64Data
                })
            });
            
            const data = await response.json();
            
            if (data.imageUrl) {
                console.log('✅ Image uploaded to S3!');
                console.log('🌍 Served via CloudFront:', data.imageUrl);
                resolve(data.imageUrl);
            } else {
                reject(data.error);
            }
        };
        
        reader.readAsDataURL(imageFile);
    });
}

// ============================================================
// PART 5: Cost Breakdown
// ============================================================

/*
Monthly Costs Analysis:

📦 S3 (Product Images):
   - 5GB/month: FREE
   - PUT requests: 2,000/month: FREE
   - GET requests: 20,000/month: FREE
   - Storage: FREE
   Cost: $0 ✅

📡 CloudFront (CDN):
   - 1TB bandwidth/month: FREE
   - HTTP/HTTPS: FREE
   - Requests: 2,000,000/month (HTTP): FREE
   - Requests: 2,000,000/month (HTTPS): FREE
   Cost: $0 ✅

💻 EC2 (Optional Backend):
   - t2.micro: 750 hours/month: FREE
   - 30GB storage: FREE (first year)
   - Data transfer (to CloudFront): FREE
   Cost: $0 ✅

TOTAL: $0/month for 12 months 🎉
*/

// ============================================================
// PART 6: Configuration
// ============================================================

/*
.env file setup:

AWS_REGION=us-east-1                    ← Only free region!
AWS_ACCESS_KEY_ID=AKIA...               ← From IAM
AWS_SECRET_ACCESS_KEY=...               ← From IAM
AWS_S3_BUCKET=cloudshop-images-123456   ← From setup-aws.js
CLOUDFRONT_DISTRIBUTION_ID=E123...      ← From setup-aws.js
CLOUDFRONT_DOMAIN=d123.cloudfront.net   ← From setup-aws.js

Note: setup-aws.js creates and populates these automatically!
*/

// ============================================================
// PART 7: Expected Performance
// ============================================================

/*
Image Upload Speed:
  • Small image (< 1MB): 100-500ms
  • Medium image (1-5MB): 500ms-2s
  • Large image (> 5MB): 2-10s

Image Delivery Speed (CloudFront):
  • First request to edge: 100-500ms
  • Cached requests: 10-50ms
  • Global coverage: 200+ edge locations

Storage Limits:
  • S3 Max object: 5TB (we'll never hit this!)
  • Free tier limit: 5GB total
  • Expected for e-commerce: 500MB-2GB
*/

// ============================================================
// PART 8: Monitoring Usage
// ============================================================

// Check S3 Storage Used:
const AWS = require('aws-sdk');
const s3 = new AWS.S3();

async function checkS3Usage() {
    const bucket = process.env.AWS_S3_BUCKET;
    
    try {
        const objects = await s3.listObjects({
            Bucket: bucket
        }).promise();
        
        const totalSize = objects.Contents.reduce(
            (sum, obj) => sum + obj.Size, 0
        );
        
        const sizeInGB = totalSize / (1024 * 1024 * 1024);
        console.log(`S3 Usage: ${sizeInGB.toFixed(2)}GB / 5GB`);
        
        if (sizeInGB > 4.5) {
            console.warn('⚠️  WARNING: Close to 5GB limit!');
        }
        
        return sizeInGB;
    } catch (error) {
        console.error('Error checking S3 usage:', error);
    }
}

// ============================================================
// PART 9: Scaling Within Free Tier
// ============================================================

/*
This setup can handle:
  ✅ 100-500 product images
  ✅ 10,000+ monthly visitors
  ✅ 1M+ monthly page views
  ✅ 1TB bandwidth = 1M images × 1MB downloaded

Before scaling beyond free tier:
  ⚠️  S3: Will cost $0.023/GB beyond 5GB
  ⚠️  CloudFront: Will cost $0.085/GB beyond 1TB
  ⚠️  EC2: Will cost $0.0116/hour beyond 750 hrs

Plan ahead - set up billing alerts in AWS Console!
*/

// ============================================================
// PART 10: Troubleshooting
// ============================================================

// If S3 upload fails:
function testS3Upload() {
    const testBuffer = Buffer.from('test data');
    
    return awsService.uploadToS3(testBuffer, 'test.txt')
        .then(url => console.log('✅ S3 working:', url))
        .catch(err => console.error('❌ S3 error:', err.message));
}

// If CloudFront not working:
// 1. Wait 15-30 minutes for deployment
// 2. Check AWS Console → CloudFront → Status = "Deployed"
// 3. Try URL: https://distribution-id.cloudfront.net/test.txt

// If credentials error:
// Run: aws configure
// Enter your Access Key ID and Secret from IAM

module.exports = {
    uploadProductImage,
    checkS3Usage,
    testS3Upload
};
