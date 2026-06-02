const AWS = require('aws-sdk');
const fs = require('fs');
const path = require('path');

// Configure AWS
AWS.config.update({
    region: process.env.AWS_REGION || 'us-east-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
});

const s3 = new AWS.S3();
const bucketName = process.env.AWS_S3_BUCKET;
const cloudFrontDomain = process.env.CLOUDFRONT_DOMAIN;

/**
 * Upload file to S3 (FREE Tier: 5GB storage)
 * @param {Buffer} fileBuffer - File content
 * @param {String} fileName - File name with extension
 * @returns {Promise<String>} - URL of uploaded file
 */
async function uploadToS3(fileBuffer, fileName) {
    try {
        if (!bucketName) {
            console.warn('⚠️  AWS_S3_BUCKET not configured, falling back to local storage in frontend/uploads');

            // Ensure frontend/uploads exists and write file there so frontend can serve it
            try {
                const uploadsDir = path.join(__dirname, '..', '..', 'frontend', 'uploads');
                if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
                const localFileName = `${Date.now()}-${fileName}`;
                const localPath = path.join(uploadsDir, localFileName);
                fs.writeFileSync(localPath, fileBuffer);
                // Return a public URL relative to the frontend static root
                return `/uploads/${localFileName}`;
            } catch (err) {
                console.error('❌ Local fallback write error:', err.message);
                return null;
            }
        }

        const key = `products/${Date.now()}-${fileName}`;
        
        const params = {
            Bucket: bucketName,
            Key: key,
            Body: fileBuffer,
            ContentType: getContentType(fileName),
            CacheControl: 'max-age=31536000' // Cache for 1 year
        };

        // Only set ACL if bucket allows it (some AWS accounts have this disabled)
        // Don't set ACL - CloudFront will access it anyway
        
        console.log(`📤 Uploading to S3: ${key}`);
        const result = await s3.upload(params).promise();
        
        // Use CloudFront URL if available, otherwise use S3 URL
        const url = cloudFrontDomain 
            ? `https://${cloudFrontDomain}/${key}`
            : result.Location;
            
        console.log(`✅ Uploaded: ${url}`);
        return url;
    } catch (error) {
        console.error('❌ S3 upload error:', error.message);
        return null;
    }
}

/**
 * Delete file from S3
 * @param {String} fileName - File key to delete
 */
async function deleteFromS3(fileName) {
    try {
        if (!bucketName) return true;

        const params = {
            Bucket: bucketName,
            Key: fileName
        };

        await s3.deleteObject(params).promise();
        console.log(`✅ Deleted from S3: ${fileName}`);
        return true;
    } catch (error) {
        console.error('❌ S3 delete error:', error.message);
        return false;
    }
}

/**
 * Get file content type from extension
 */
function getContentType(fileName) {
    const ext = path.extname(fileName).toLowerCase();
    const types = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.gif': 'image/gif',
        '.webp': 'image/webp',
        '.pdf': 'application/pdf'
    };
    return types[ext] || 'application/octet-stream';
}

/**
 * Check S3 connection
 */
async function testS3Connection() {
    try {
        if (!bucketName) {
            console.warn('⚠️  AWS S3 not configured');
            return false;
        }

        await s3.headBucket({ Bucket: bucketName }).promise();
        console.log(`✅ S3 Connected: ${bucketName}`);
        return true;
    } catch (error) {
        console.error(`❌ S3 Connection Error: ${error.message}`);
        return false;
    }
}

module.exports = {
    uploadToS3,
    deleteFromS3,
    testS3Connection,
    getContentType
};
