#!/usr/bin/env node

/**
 * AWS Free Tier Setup Script
 * This script helps you set up S3 bucket and CloudFront CDN
 * All services used are COMPLETELY FREE for 12 months
 */

require('dotenv').config();
const AWS = require('aws-sdk');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

// Configure AWS
AWS.config.update({
    region: 'us-east-1'
});

const s3 = new AWS.S3();
const cloudFront = new AWS.CloudFront();

console.log(`
╔═══════════════════════════════════════════════════════╗
║     CloudShop AWS Free Tier Setup                     ║
║     S3 (5GB FREE) + CloudFront (1TB FREE)           ║
╚═══════════════════════════════════════════════════════╝
`);

// Helper function for user input
function question(prompt) {
    return new Promise(resolve => {
        rl.question(prompt, resolve);
    });
}

async function createS3Bucket() {
    try {
        const bucketName = `cloudshop-images-${Date.now()}`.toLowerCase();
        
        console.log(`\n📦 Creating S3 Bucket: ${bucketName}`);
        console.log('   (This bucket will store all product images - 5GB FREE)');
        
        // For us-east-1, don't specify LocationConstraint
        const bucketParams = {
            Bucket: bucketName
        };
        
        if (process.env.AWS_REGION !== 'us-east-1') {
            bucketParams.CreateBucketConfiguration = {
                LocationConstraint: process.env.AWS_REGION
            };
        }
        
        await s3.createBucket(bucketParams).promise();
        
        // Try to enable public read access (may be restricted by account settings)
        try {
            await s3.putBucketPolicy({
                Bucket: bucketName,
                Policy: JSON.stringify({
                    Version: '2012-10-17',
                    Statement: [{
                        Effect: 'Allow',
                        Principal: '*',
                        Action: 's3:GetObject',
                        Resource: `arn:aws:s3:::${bucketName}/*`
                    }]
                })
            }).promise();
            console.log(`✅ Public access policy enabled`);
        } catch (policyError) {
            console.log(`⚠️  Could not set public policy (may be blocked by account settings)`);
            console.log(`   Note: CloudFront can still access the bucket`);
        }

        console.log(`✅ S3 Bucket created: ${bucketName}`);
        return bucketName;
    } catch (error) {
        console.error(`❌ Error creating S3 bucket:`, error.message);
        return null;
    }
}

async function createCloudFrontDistribution(bucketName) {
    try {
        console.log(`\n📡 Creating CloudFront Distribution`);
        console.log('   (This distributes your images globally - 1TB bandwidth FREE)');
        
        const s3DomainName = `${bucketName}.s3.amazonaws.com`;
        
        const params = {
            DistributionConfig: {
                CallerReference: Date.now().toString(),
                Comment: 'CloudShop E-Commerce CDN',
                Enabled: true,
                DefaultRootObject: 'index.html',
                Origins: {
                    Quantity: 1,
                    Items: [
                        {
                            Id: 'myS3Origin',
                            DomainName: s3DomainName,
                            S3OriginConfig: {
                                OriginAccessIdentity: ''
                            }
                        }
                    ]
                },
                DefaultCacheBehavior: {
                    AllowedMethods: {
                        Quantity: 2,
                        Items: ['GET', 'HEAD'],
                        CachedMethods: {
                            Quantity: 2,
                            Items: ['GET', 'HEAD']
                        }
                    },
                    TargetOriginId: 'myS3Origin',
                    ViewerProtocolPolicy: 'allow-all',
                    TrustedSigners: {
                        Enabled: false,
                        Quantity: 0
                    },
                    ForwardedValues: {
                        QueryString: false,
                        Cookies: { Forward: 'none' },
                        Headers: {
                            Quantity: 0
                        }
                    },
                    MinTTL: 0,
                    DefaultTTL: 86400,
                    MaxTTL: 31536000
                }
            }
        };

        const result = await cloudFront.createDistribution(params).promise();
        const distributionId = result.Distribution.Id;
        const domainName = result.Distribution.DomainName;
        
        console.log(`✅ CloudFront Distribution created!`);
        console.log(`   Distribution ID: ${distributionId}`);
        console.log(`   Domain: ${domainName}`);
        console.log(`   ⏳ It may take 15-30 minutes to deploy globally`);
        
        return { distributionId, domainName };
    } catch (error) {
        console.error(`❌ Error creating CloudFront:`, error.message);
        return null;
    }
}

async function testConnection() {
    try {
        console.log(`\n🔧 Testing AWS Connection...`);
        
        // Test S3 access
        const buckets = await s3.listBuckets().promise();
        console.log(`✅ S3 Connected - Found ${buckets.Buckets.length} buckets`);
        
        return true;
    } catch (error) {
        console.error(`❌ AWS Connection Error: ${error.message}`);
        console.log(`\n⚠️  Make sure your AWS credentials are configured:`);
        console.log(`   aws configure`);
        return false;
    }
}

async function updateEnvFile(bucketName, distributionId, domainName) {
    const fs = require('fs');
    
    const envContent = `# ===== AWS FREE TIER CONFIGURATION =====
# S3: 5GB FREE storage
# CloudFront: 1TB FREE bandwidth per month

AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=${process.env.AWS_ACCESS_KEY_ID || 'YOUR_KEY'}
AWS_SECRET_ACCESS_KEY=${process.env.AWS_SECRET_ACCESS_KEY || 'YOUR_SECRET'}
AWS_S3_BUCKET=${bucketName}
AWS_S3_REGION=us-east-1
CLOUDFRONT_DISTRIBUTION_ID=${distributionId}
CLOUDFRONT_DOMAIN=${domainName}
USE_MOCK_DATABASE=true
NODE_ENV=production
PORT=5000
JWT_SECRET=${process.env.JWT_SECRET || 'your-secret-key-change-in-production'}
`;

    fs.writeFileSync('.env', envContent);
    console.log(`✅ Updated .env file with AWS configuration`);
}

async function main() {
    try {
        // Test connection first
        const connected = await testConnection();
        if (!connected) {
            console.log(`\n❌ Setup failed. Please configure AWS credentials first:`);
            console.log(`   aws configure`);
            rl.close();
            process.exit(1);
        }

        // Create S3 bucket
        const bucketName = await createS3Bucket();
        if (!bucketName) {
            rl.close();
            process.exit(1);
        }

        // Create CloudFront distribution
        const cfResult = await createCloudFrontDistribution(bucketName);
        if (!cfResult) {
            rl.close();
            process.exit(1);
        }

        // Update .env file
        await updateEnvFile(bucketName, cfResult.distributionId, cfResult.domainName);

        console.log(`
╔═══════════════════════════════════════════════════════╗
║           ✅ AWS Setup Complete!                     ║
╚═══════════════════════════════════════════════════════╝

Your S3 bucket and CloudFront CDN are now configured!

📊 FREE TIER BENEFITS:
   ✅ S3 Storage: 5GB/month (images)
   ✅ CloudFront Bandwidth: 1TB/month (serve images globally)
   ✅ Requests: Limited but COMPLETELY FREE
   ✅ No credit card charges for 12 months!

🚀 Next Steps:
   1. Install AWS SDK: npm install aws-sdk
   2. Start your server: npm start
   3. Products will now store images in S3
   4. Images served via CloudFront globally

📍 Configuration saved in: .env

⏳ Note: CloudFront takes 15-30 minutes to deploy fully.
   You can still upload files immediately to S3.

`);
        rl.close();
    } catch (error) {
        console.error('❌ Setup error:', error);
        rl.close();
        process.exit(1);
    }
}

main();
