const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { verifyToken } = require('../middleware/auth');

// Get all active coupons
router.get('/', async (req, res) => {
    try {
        const activeCoupons = pool.coupons.filter(c => c.active);
        res.json(activeCoupons);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Validate and apply coupon
router.post('/validate', verifyToken, async (req, res) => {
    try {
        const { code, cartTotal } = req.body;
        
        if (!code) {
            return res.status(400).json({ error: 'Coupon code is required' });
        }
        
        const coupon = pool.coupons.find(c => c.code.toUpperCase() === code.toUpperCase());
        
        if (!coupon) {
            return res.status(404).json({ error: 'Invalid coupon code' });
        }
        
        if (!coupon.active) {
            return res.status(400).json({ error: 'This coupon is no longer active' });
        }
        
        if (coupon.usedCount >= coupon.maxUses) {
            return res.status(400).json({ error: 'This coupon has reached its usage limit' });
        }
        
        if (cartTotal < coupon.minAmount) {
            return res.status(400).json({ 
                error: `Minimum order amount of ₹${coupon.minAmount} required for this coupon` 
            });
        }
        
        // Calculate discount
        let discount = 0;
        if (coupon.discountType === 'percentage') {
            discount = (cartTotal * coupon.discountValue) / 100;
        } else if (coupon.discountType === 'flat') {
            discount = coupon.discountValue;
        }
        
        res.json({
            success: true,
            coupon,
            discount: Math.round(discount),
            finalAmount: Math.round(cartTotal - discount)
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Use coupon (increment usage count)
router.post('/use/:code', verifyToken, async (req, res) => {
    try {
        const { code } = req.params;
        const coupon = pool.coupons.find(c => c.code.toUpperCase() === code.toUpperCase());
        
        if (!coupon) {
            return res.status(404).json({ error: 'Coupon not found' });
        }
        
        coupon.usedCount += 1;
        res.json({ success: true, coupon });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
