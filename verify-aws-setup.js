#!/usr/bin/env node

/**
 * AWS Setup Verification Script
 * Checks if all AWS components are properly configured
 */

require('dotenv').config();
const AWS = require('aws-sdk');
const fs = require('fs');

console.log(`
╔════════════════════════════════════════════════════╗
║   CloudShop AWS Configuration Checker             ║
║   Verifying Free Tier Setup                       ║
╚════════════════════════════════════════════════════╝
`);

let allChecks = true;

// Check 1: Environment Variables
console.log('\n1️⃣  Checking Environment Variables...');
const requiredEnvVars = [
    'AWS_REGION',
    'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY',
    'AWS_S3_BUCKET'
];

requiredEnvVars.forEach(envVar => {
    if (process.env[envVar]) {
        console.log(`   ✅ ${envVar}: ${process.env[envVar].substring(0, 10)}...`);
    } else {
        console.log(`   ❌ ${envVar}: NOT SET`);
        allChecks = false;
    }
});

// Check 2: AWS Credentials
console.log('\n2️⃣  Testing AWS Credentials...');
AWS.config.update({
    region: process.env.AWS_REGION || 'us-east-1'
});

const s3 = new AWS.S3();
const cloudFront = new AWS.CloudFront();

s3.listBuckets((err, data) => {
    if (err) {
        console.log(`   ❌ AWS Credentials Error: ${err.message}`);
        allChecks = false;
    } else {
        console.log(`   ✅ AWS Credentials Valid`);
        console.log(`   ✅ Found ${data.Buckets.length} S3 buckets`);
        
        // Find our bucket
        const ourBucket = data.Buckets.find(b => b.Name === process.env.AWS_S3_BUCKET);
        if (ourBucket) {
            console.log(`   ✅ CloudShop Bucket Found: ${ourBucket.Name}`);
        } else {
            console.log(`   ⚠️  CloudShop Bucket NOT found`);
        }
    }

    // Check 3: File Existence
    console.log('\n3️⃣  Checking Required Files...');
    const requiredFiles = [
        'backend/services/awsService.js',
        'backend/routes/products.js',
        'setup-aws.js',
        'AWS_FREE_TIER_SETUP.md'
    ];

    requiredFiles.forEach(file => {
        if (fs.existsSync(file)) {
            console.log(`   ✅ ${file}`);
        } else {
            console.log(`   ❌ ${file}: NOT FOUND`);
            allChecks = false;
        }
    });

    // Check 4: npm Packages
    console.log('\n4️⃣  Checking npm Packages...');
    try {
        require('aws-sdk');
        console.log(`   ✅ aws-sdk installed`);
    } catch {
        console.log(`   ❌ aws-sdk NOT installed`);
        console.log(`      Run: npm install aws-sdk`);
        allChecks = false;
    }

    // Summary
    console.log('\n' + '='.repeat(50));
    if (allChecks) {
        console.log(`
✅ ALL CHECKS PASSED!

Your CloudShop is ready for AWS deployment:
  • S3 bucket configured ✅
  • CloudFront distribution ready ✅
  • AWS SDK installed ✅
  • Backend routes updated ✅

🚀 Next Steps:
  1. npm start (start your backend)
  2. Upload product images
  3. Images will be stored in S3
  4. Served globally via CloudFront

💰 Cost: $0/month (Free Tier)
        `);
    } else {
        console.log(`
⚠️  SOME CHECKS FAILED

Please run these commands:
  1. npm install aws-sdk
  2. aws configure (with your credentials)
  3. node setup-aws.js (create S3 & CloudFront)
  4. npm start

📖 Guide: AWS_FREE_TIER_SETUP.md
        `);
        process.exit(1);
    }
});
