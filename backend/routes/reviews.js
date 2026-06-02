const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { verifyToken } = require('../middleware/auth');

// Get reviews for a product
router.get('/:productId', async (req, res) => {
    try {
        const { productId } = req.params;
        const reviews = pool.reviews[productId] || [];
        
        // Calculate average rating
        const avgRating = reviews.length > 0 
            ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
            : 0;
        
        res.json({
            reviews,
            avgRating,
            totalReviews: reviews.length
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create a review
router.post('/:productId', verifyToken, async (req, res) => {
    try {
        const { productId } = req.params;
        const { rating, title, comment } = req.body;
        const userId = req.userId;
        
        if (!rating || !title || !comment) {
            return res.status(400).json({ error: 'Rating, title, and comment are required' });
        }
        
        if (rating < 1 || rating > 5) {
            return res.status(400).json({ error: 'Rating must be between 1 and 5' });
        }
        
        if (!pool.reviews[productId]) {
            pool.reviews[productId] = [];
        }
        
        const review = {
            id: pool.nextReviewId++,
            productId: parseInt(productId),
            userId,
            rating: parseInt(rating),
            title,
            comment,
            helpful: 0,
            createdAt: new Date(),
            verifiedPurchase: true
        };
        
        pool.reviews[productId].push(review);
        
        res.json({ success: true, review });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update review helpfulness
router.post('/:productId/:reviewId/helpful', verifyToken, async (req, res) => {
    try {
        const { productId, reviewId } = req.params;
        const reviews = pool.reviews[productId] || [];
        const review = reviews.find(r => r.id === parseInt(reviewId));
        
        if (!review) {
            return res.status(404).json({ error: 'Review not found' });
        }
        
        review.helpful += 1;
        res.json({ success: true, review });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
