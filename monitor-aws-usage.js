#!/usr/bin/env node

/**
 * AWS Free Tier Monitoring & Billing Script
 * Tracks usage and warns when approaching free tier limits
 */

require('dotenv').config();
const AWS = require('aws-sdk');

// Configure AWS
AWS.config.update({
    region: process.env.AWS_REGION || 'us-east-1'
});

const s3 = new AWS.S3();
const cloudfront = new AWS.CloudFront();
const cloudwatch = new AWS.CloudWatch();
const ec2 = new AWS.EC2();
const ce = new AWS.CostExplorer();

console.log(`
╔══════════════════════════════════════════════════╗
║  CloudShop AWS Free Tier Monitoring Dashboard   ║
║  Tracks usage & warns about free tier limits    ║
╚══════════════════════════════════════════════════╝
`);

const limits = {
    s3Storage: 5 * 1024 * 1024 * 1024, // 5GB
    cloudfrontBandwidth: 1 * 1024 * 1024 * 1024 * 1024, // 1TB
    ec2Hours: 750 // 750 hours/month
};

async function monitorS3() {
    try {
        console.log('\n📦 S3 STORAGE MONITOR');
        console.log('═══════════════════════');

        const bucket = process.env.AWS_S3_BUCKET;
        if (!bucket) {
            console.log('⚠️  AWS_S3_BUCKET not configured');
            return { used: 0, limit: limits.s3Storage };
        }

        const objects = await s3.listObjects({
            Bucket: bucket
        }).promise();

        let totalSize = 0;
        let objectCount = 0;

        if (objects.Contents) {
            objectCount = objects.Contents.length;
            totalSize = objects.Contents.reduce((sum, obj) => sum + (obj.Size || 0), 0);
        }

        const usedGB = totalSize / (1024 * 1024 * 1024);
        const percentUsed = (usedGB / 5) * 100;

        console.log(`📊 Bucket: ${bucket}`);
        console.log(`📁 Objects: ${objectCount}`);
        console.log(`💾 Used: ${usedGB.toFixed(2)}GB / 5GB (${percentUsed.toFixed(1)}%)`);

        // Warning levels
        if (percentUsed > 90) {
            console.log('🚨 WARNING: Close to 5GB limit!');
        } else if (percentUsed > 70) {
            console.log('⚠️  CAUTION: Using 70% of storage');
        } else {
            console.log('✅ Storage usage normal');
        }

        return { used: usedGB, limit: 5, percent: percentUsed };

    } catch (error) {
        console.error('❌ S3 Error:', error.message);
        return null;
    }
}

async function monitorCloudFront() {
    try {
        console.log('\n📡 CLOUDFRONT CDN MONITOR');
        console.log('══════════════════════════');

        const distributionId = process.env.CLOUDFRONT_DISTRIBUTION_ID;
        if (!distributionId) {
            console.log('⚠️  CLOUDFRONT_DISTRIBUTION_ID not configured');
            return { used: 0, limit: limits.cloudfrontBandwidth };
        }

        console.log(`🌍 Distribution ID: ${distributionId}`);
        console.log(`📍 Domain: ${process.env.CLOUDFRONT_DOMAIN}`);

        // Get CloudFront metrics
        const endTime = new Date();
        const startTime = new Date(endTime.getTime() - 24 * 60 * 60 * 1000); // Last 24 hours

        const metrics = await cloudwatch.getMetricStatistics({
            Namespace: 'AWS/CloudFront',
            MetricName: 'BytesDownloaded',
            Dimensions: [
                {
                    Name: 'DistributionId',
                    Value: distributionId
                }
            ],
            StartTime: startTime,
            EndTime: endTime,
            Period: 86400, // 24 hours
            Statistics: ['Sum']
        }).promise();

        let downloadedBytes = 0;
        if (metrics.Datapoints && metrics.Datapoints.length > 0) {
            downloadedBytes = metrics.Datapoints[0].Sum;
        }

        const downloadedGB = downloadedBytes / (1024 * 1024 * 1024);
        const downloadedTB = downloadedGB / 1024;
        const percentUsed = (downloadedTB / 1) * 100;

        console.log(`📥 Downloaded (last 24h): ${downloadedGB.toFixed(2)}GB`);
        console.log(`📊 Month estimate: ${(downloadedTB * 30).toFixed(2)}TB / 1TB (${(percentUsed * 30).toFixed(1)}%)`);

        if (percentUsed * 30 > 90) {
            console.log('🚨 WARNING: Approaching 1TB monthly limit!');
        } else {
            console.log('✅ Bandwidth usage normal');
        }

        return { used: downloadedTB, limit: 1, percent: percentUsed };

    } catch (error) {
        console.error('❌ CloudFront Error:', error.message);
        return { used: 0, limit: 1, percent: 0 };
    }
}

async function monitorEC2() {
    try {
        console.log('\n💻 EC2 INSTANCE MONITOR');
        console.log('═══════════════════════');

        const instances = await ec2.describeInstances({
            Filters: [
                {
                    Name: 'instance-type',
                    Values: ['t2.micro']
                },
                {
                    Name: 'instance-state-name',
                    Values: ['running', 'stopped']
                }
            ]
        }).promise();

        if (!instances.Reservations || instances.Reservations.length === 0) {
            console.log('ℹ️  No t2.micro instances found');
            return { used: 0, limit: 750, percent: 0 };
        }

        let runningCount = 0;
        instances.Reservations.forEach(reservation => {
            reservation.Instances.forEach(instance => {
                const state = instance.State.Name;
                console.log(`✅ Instance ${instance.InstanceId}: ${state.toUpperCase()}`);
                if (state === 'running') {
                    runningCount++;
                }
            });
        });

        console.log(`\n🏃 Running Instances: ${runningCount}`);
        console.log(`📊 Free tier: 750 hours/month (${(750 / (24 * 30) * 100).toFixed(1)}% daily)`);
        
        if (runningCount > 1) {
            console.log('⚠️  WARNING: Multiple t2.micro instances running may exceed 750 hrs/month!');
        } else {
            console.log('✅ Instance usage within free tier');
        }

        return { running: runningCount, limit: 1, percent: (runningCount / 1) * 100 };

    } catch (error) {
        console.error('❌ EC2 Error:', error.message);
        return { running: 0, limit: 1, percent: 0 };
    }
}

async function getBillingInfo() {
    try {
        console.log('\n💰 BILLING & COSTS');
        console.log('══════════════════');

        const endDate = new Date();
        const startDate = new Date(endDate.getTime() - 30 * 24 * 60 * 60 * 1000); // Last 30 days

        const costs = await ce.getCostAndUsage({
            TimePeriod: {
                Start: startDate.toISOString().split('T')[0],
                End: endDate.toISOString().split('T')[0]
            },
            Granularity: 'MONTHLY',
            Metrics: ['UnblendedCost']
        }).promise();

        let totalCost = 0;
        if (costs.ResultsByTime && costs.ResultsByTime.length > 0) {
            const latest = costs.ResultsByTime[costs.ResultsByTime.length - 1];
            totalCost = parseFloat(latest.Total.UnblendedCost.Amount);
        }

        console.log(`💵 Current Month Cost: $${totalCost.toFixed(2)}`);

        if (totalCost > 0) {
            console.log('⚠️  WARNING: You are being charged!');
            console.log('   Check AWS Console → Billing → Cost Management');
        } else {
            console.log('✅ All costs covered by FREE tier ($0.00)');
        }

        return { cost: totalCost };

    } catch (error) {
        console.error('❌ Billing Error:', error.message);
        console.log('ℹ️  Make sure you have Cost Explorer enabled in AWS Billing');
        return { cost: 0 };
    }
}

async function createBillingAlerts() {
    try {
        console.log('\n🔔 SETTING UP BILLING ALERTS');
        console.log('════════════════════════════');

        // Create SNS topic for alerts (requires manual setup usually)
        console.log('ℹ️  To set up billing alerts:');
        console.log('   1. Go to AWS Console → Billing → Billing Preferences');
        console.log('   2. Enable "Receive CloudWatch Alarms"');
        console.log('   3. Alerts will trigger at specified cost threshold');
        console.log('   4. Recommend setting threshold to $0.01');

    } catch (error) {
        console.error('Error setting up alerts:', error.message);
    }
}

async function generateReport() {
    try {
        console.log(`

╔════════════════════════════════════════════════════╗
║          FREE TIER USAGE SUMMARY                  ║
╚════════════════════════════════════════════════════╝
`);

        const s3Data = await monitorS3();
        const cfData = await monitorCloudFront();
        const ec2Data = await monitorEC2();
        const billingData = await getBillingInfo();
        await createBillingAlerts();

        console.log(`

╔════════════════════════════════════════════════════╗
║  FREE TIER LIMITS & CURRENT USAGE                 ║
╚════════════════════════════════════════════════════╝

📦 S3 Storage:
   • Limit: 5 GB/month
   • Used: ${s3Data?.used?.toFixed(2) || '?'} GB
   • Status: ${(s3Data?.percent || 0) > 70 ? '⚠️' : '✅'}

📡 CloudFront Bandwidth:
   • Limit: 1 TB/month
   • Used (est): ${cfData?.used?.toFixed(3) || '?'} TB
   • Status: ${(cfData?.percent || 0) > 70 ? '⚠️' : '✅'}

💻 EC2 Hours:
   • Limit: 750 hours/month
   • Running: ${ec2Data?.running || 0} instance(s)
   • Status: ${ec2Data?.running > 1 ? '⚠️' : '✅'}

💰 Monthly Cost:
   • Current: $${billingData?.cost?.toFixed(2) || '0.00'}
   • Target: $0.00 (FREE tier)
   • Status: ${(billingData?.cost || 0) > 0 ? '⚠️' : '✅'}

╔════════════════════════════════════════════════════╗
║  💡 OPTIMIZATION TIPS                             ║
╚════════════════════════════════════════════════════╝

1. 📦 S3 Storage:
   • Delete old product images regularly
   • Use CloudFront to serve from cache
   • Set lifecycle policies to delete old files

2. 📡 CloudFront Bandwidth:
   • Cache headers are already set to 1 year
   • Most requests served from edge cache
   • Monitor if traffic exceeds 1TB/month

3. 💻 EC2:
   • Stop instance when not in use
   • Don't forget to STOP (not terminate)
   • Stopped instances don't count toward 750 hrs

4. 💰 Costs:
   • Set billing alerts at $0.01
   • Review monthly charges
   • Be careful with data transfer costs

════════════════════════════════════════════════════
Generated: ${new Date().toLocaleString()}
════════════════════════════════════════════════════
`);

    } catch (error) {
        console.error('Report generation error:', error);
    }
}

// Run the full monitoring report
generateReport();
