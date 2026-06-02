const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { verifyToken } = require('../middleware/auth');
const { sendSesTestEmail, getSesFromEmail } = require('../services/emailService');

// Admin authentication middleware
const isAdmin = (req, res, next) => {
    // For demo, accept user ID 1 as admin
    // In production, check user role/permissions
    if (req.userId && parseInt(req.userId) === 1) {
        next();
    } else {
        res.status(403).json({ error: 'Admin access required' });
    }
};

// ========== PRODUCTS ==========

// Get all products (admin view)
router.get('/products', verifyToken, isAdmin, async (req, res) => {
    try {
        res.json(pool.products);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Test AWS SES delivery from the live app
router.post('/email/test-ses', verifyToken, isAdmin, async (req, res) => {
    try {
        const recipientEmail = req.body.recipientEmail || process.env.SES_TEST_RECIPIENT || process.env.ADMIN_EMAIL;

        if (!recipientEmail) {
            return res.status(400).json({
                error: 'recipientEmail or SES_TEST_RECIPIENT is required for SES testing'
            });
        }

        const result = await sendSesTestEmail(recipientEmail);

        if (!result.success) {
            return res.status(500).json({
                error: result.error,
                from: getSesFromEmail(),
                recipientEmail
            });
        }

        res.json({
            success: true,
            message: 'SES test email sent successfully',
            from: getSesFromEmail(),
            recipientEmail,
            messageId: result.messageId
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create product
router.post('/products', verifyToken, isAdmin, async (req, res) => {
    try {
        const { name, description, price, stock, category, image_url } = req.body;
        
        if (!name || !price || !stock) {
            return res.status(400).json({ error: 'Name, price, and stock are required' });
        }
        
        const product = {
            id: pool.products.length + 1,
            name,
            description: description || '',
            price: parseInt(price),
            stock: parseInt(stock),
            category: category || 'Electronics',
            image_url: image_url || 'https://via.placeholder.com/300',
            rating: 0,
            reviews: 0,
            created_at: new Date(),
            updated_at: new Date()
        };
        
        pool.products.push(product);
        res.json({ success: true, product });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update product
router.put('/products/:id', verifyToken, isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const product = pool.products.find(p => p.id === parseInt(id));
        
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        
        Object.assign(product, req.body, { updated_at: new Date() });
        res.json({ success: true, product });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete product
router.delete('/products/:id', verifyToken, isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const index = pool.products.findIndex(p => p.id === parseInt(id));
        
        if (index === -1) {
            return res.status(404).json({ error: 'Product not found' });
        }
        
        const deleted = pool.products.splice(index, 1);
        res.json({ success: true, product: deleted[0] });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ========== ORDERS ==========

// Get all orders (admin view)
router.get('/orders', verifyToken, isAdmin, async (req, res) => {
    try {
        const orders = Object.values(pool.orders).flat();
        res.json(orders);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update order status
router.put('/orders/:id/status', verifyToken, isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        
        const validStatuses = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }
        
        for (let userId in pool.orders) {
            const order = pool.orders[userId].find(o => o.id === parseInt(id));
            if (order) {
                order.status = status;
                return res.json({ success: true, order });
            }
        }
        
        res.status(404).json({ error: 'Order not found' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ========== COUPONS ==========

// Create coupon
router.post('/coupons', verifyToken, isAdmin, async (req, res) => {
    try {
        const { code, description, discountType, discountValue, minAmount, maxUses } = req.body;
        
        if (!code || !discountType || !discountValue) {
            return res.status(400).json({ error: 'Code, discount type, and value are required' });
        }
        
        const coupon = {
            id: pool.nextCouponId++,
            code: code.toUpperCase(),
            description: description || '',
            discountType,
            discountValue: parseInt(discountValue),
            minAmount: parseInt(minAmount) || 0,
            maxUses: parseInt(maxUses) || 100,
            usedCount: 0,
            active: true,
            createdAt: new Date()
        };
        
        pool.coupons.push(coupon);
        res.json({ success: true, coupon });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all coupons
router.get('/coupons', verifyToken, isAdmin, async (req, res) => {
    try {
        res.json(pool.coupons);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Deactivate coupon
router.put('/coupons/:id', verifyToken, isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const coupon = pool.coupons.find(c => c.id === parseInt(id));
        
        if (!coupon) {
            return res.status(404).json({ error: 'Coupon not found' });
        }
        
        Object.assign(coupon, req.body);
        res.json({ success: true, coupon });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ========== ANALYTICS ==========

// Get admin dashboard stats
router.get('/stats', verifyToken, isAdmin, async (req, res) => {
    try {
        const orders = Object.values(pool.orders).flat();
        const totalRevenue = orders.reduce((sum, o) => sum + (o.status !== 'cancelled' ? o.total_price : 0), 0);
        const totalOrders = orders.length;
        const totalCustomers = Object.keys(pool.orders).length;
        const totalProducts = pool.products.length;
        const lowStockProducts = pool.products.filter(p => p.stock < 20);
        
        // Calculate order status breakdown
        const statusBreakdown = {
            pending: orders.filter(o => o.status === 'pending').length,
            confirmed: orders.filter(o => o.status === 'confirmed').length,
            shipped: orders.filter(o => o.status === 'shipped').length,
            delivered: orders.filter(o => o.status === 'delivered').length,
            cancelled: orders.filter(o => o.status === 'cancelled').length
        };
        
        // Top products
        const topProducts = pool.products
            .sort((a, b) => b.rating - a.rating)
            .slice(0, 5);
        
        // Category breakdown
        const categories = {};
        pool.products.forEach(p => {
            categories[p.category] = (categories[p.category] || 0) + 1;
        });
        
        res.json({
            stats: {
                totalRevenue,
                totalOrders,
                totalCustomers,
                totalProducts,
                lowStockCount: lowStockProducts.length,
                activeCoupons: pool.coupons.filter(c => c.active).length
            },
            orders,
            lowStockProducts,
            topProducts,
            categories,
            statusBreakdown,
            coupons: pool.coupons
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
