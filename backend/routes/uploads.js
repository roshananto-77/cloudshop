const express = require('express');
const router = express.Router();
const AWS = require('aws-sdk');
const multer = require('multer');
const path = require('path');
const { v4: uuid } = require('uuid');

// Configure AWS S3
const s3 = new AWS.S3({
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION || 'us-east-1'
});

// Configure multer for memory storage
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        const allowedExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
        const fileExt = path.extname(file.originalname).toLowerCase();
        
        if (allowedTypes.includes(file.mimetype) && allowedExts.includes(fileExt)) {
            cb(null, true);
        } else {
            cb(new Error('❌ Invalid file type. Only JPEG, PNG, GIF, WebP allowed'), false);
        }
    }
});

/**
 * POST /api/uploads/upload
 * Upload image to S3
 * Returns: { success: true, imageUrl, cloudFrontUrl }
 */
router.post('/upload', upload.single('image'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ 
                success: false, 
                error: '❌ No file provided' 
            });
        }

        // Generate unique filename
        const fileExtension = path.extname(req.file.originalname);
        const fileName = `products/${uuid()}-${Date.now()}${fileExtension}`;
        
        // Prepare S3 upload params
        const params = {
            Bucket: process.env.S3_BUCKET_NAME || 'cloudshop-images-1780041662068',
            Key: fileName,
            Body: req.file.buffer,
            ContentType: req.file.mimetype,
            ACL: 'public-read',
            CacheControl: 'max-age=31536000' // Cache for 1 year
        };

        console.log(`📸 Uploading image to S3: ${fileName}`);

        // Upload to S3
        const result = await s3.upload(params).promise();

        // Get S3 URL
        const imageUrl = result.Location;
        
        // Convert to CloudFront URL for faster delivery
        const cloudFrontUrl = imageUrl.replace(
            `https://s3.amazonaws.com/${process.env.S3_BUCKET_NAME || 'cloudshop-images-1780041662068'}`,
            `https://${process.env.CLOUDFRONT_DOMAIN || 'd20mrpcpjicfqn.cloudfront.net'}`
        );

        console.log(`✅ Image uploaded successfully: ${cloudFrontUrl}`);

        res.json({
            success: true,
            message: '✅ Image uploaded successfully',
            imageUrl: imageUrl,
            cloudFrontUrl: cloudFrontUrl,
            fileName: fileName
        });

    } catch (error) {
        console.error('❌ S3 Upload Error:', error);
        
        if (error.message.includes('Invalid file type')) {
            return res.status(400).json({ 
                success: false, 
                error: error.message 
            });
        }
        
        res.status(500).json({ 
            success: false, 
            error: `❌ Upload failed: ${error.message}` 
        });
    }
});

/**
 * DELETE /api/uploads/:key
 * Delete image from S3
 */
router.delete('/:key', async (req, res) => {
    try {
        const key = decodeURIComponent(req.params.key);
        
        const params = {
            Bucket: process.env.S3_BUCKET_NAME || 'cloudshop-images-1780041662068',
            Key: key
        };

        await s3.deleteObject(params).promise();
        
        console.log(`🗑️  Image deleted from S3: ${key}`);
        
        res.json({ 
            success: true, 
            message: '✅ Image deleted successfully' 
        });

    } catch (error) {
        console.error('❌ S3 Delete Error:', error);
        res.status(500).json({ 
            success: false, 
            error: `❌ Delete failed: ${error.message}` 
        });
    }
});

module.exports = router;
