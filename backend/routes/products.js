const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { verifyToken } = require('../middleware/auth');
const awsService = require('../services/awsService');

// Get all products
router.get('/', async (req, res) => {
    try {
        const products = await Product.getAllProducts();
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single product
router.get('/:id', async (req, res) => {
    try {
        const product = await Product.getProductById(req.params.id);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json(product);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Search products
router.get('/search/:term', async (req, res) => {
    try {
        const products = await Product.searchProducts(req.params.term);
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get by category
router.get('/category/:category', async (req, res) => {
    try {
        const products = await Product.getProductsByCategory(req.params.category);
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Upload product image to S3 (FREE: 5GB storage)
router.post('/upload-image', verifyToken, async (req, res) => {
    try {
        if (!req.body.imageData) {
            return res.status(400).json({ error: 'No image data provided' });
        }

        // Convert base64 to buffer
        const buffer = Buffer.from(req.body.imageData, 'base64');
        const fileName = `product-${Date.now()}.jpg`;
        
        // Upload to S3
        const imageUrl = await awsService.uploadToS3(buffer, fileName);
        
        if (!imageUrl) {
            return res.status(500).json({ error: 'Failed to upload image to S3' });
        }

        res.json({
            message: 'Image uploaded successfully',
            imageUrl: imageUrl
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
