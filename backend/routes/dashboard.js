const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const pool = require('../config/database');

// Get user dashboard stats
router.get('/user', verifyToken, async (req, res) => {
    try {
        const userId = req.userId;
        const user = pool.users.find(u => u.id == userId);
        const userOrders = Object.values(pool.orders).filter(o => o.user_id == userId);
        const cartItems = pool.carts[userId] || [];
        
        const totalSpent = userOrders.reduce((sum, order) => sum + order.total_price, 0);
        const totalOrders = userOrders.length;
        const cartTotal = cartItems.reduce((sum, item) => {
            const product = pool.products.find(p => p.id == item.product_id);
            return sum + (product?.price || 0) * item.quantity;
        }, 0);

        res.json({
            user: { id: user.id, username: user.username, email: user.email, full_name: user.full_name },
            stats: {
                totalOrders: totalOrders,
                totalSpent: parseFloat(totalSpent.toFixed(2)),
                cartItems: cartItems.length,
                cartTotal: parseFloat(cartTotal.toFixed(2)),
                memberSince: user.created_at
            },
            recentOrders: userOrders.slice(-5).reverse()
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get admin dashboard stats
router.get('/admin', verifyToken, async (req, res) => {
    try {
        const userId = req.userId;
        // Check if user is admin (can be any user for demo)
        
        const allOrders = Object.values(pool.orders);
        const totalRevenue = allOrders.reduce((sum, order) => sum + order.total_price, 0);
        const totalOrders = allOrders.length;
        const totalCustomers = pool.users.length;
        const totalProducts = pool.products.length;
        
        // Calculate category breakdown
        const categoryBreakdown = {};
        pool.products.forEach(product => {
            if (!categoryBreakdown[product.category]) {
                categoryBreakdown[product.category] = 0;
            }
            categoryBreakdown[product.category]++;
        });
        
        // Low stock products
        const lowStockProducts = pool.products.filter(p => p.stock < 50).sort((a, b) => a.stock - b.stock);
        
        // Top products by rating
        const topProducts = pool.products.sort((a, b) => b.rating - a.rating).slice(0, 5);
        
        // Order status breakdown
        const orderStatusBreakdown = {
            pending: allOrders.filter(o => o.status === 'pending').length,
            completed: allOrders.filter(o => o.status === 'completed').length,
            cancelled: allOrders.filter(o => o.status === 'cancelled').length
        };

        res.json({
            stats: {
                totalRevenue: parseFloat(totalRevenue.toFixed(2)),
                totalOrders: totalOrders,
                totalCustomers: totalCustomers,
                totalProducts: totalProducts
            },
            categoryBreakdown,
            lowStockProducts,
            topProducts,
            orderStatusBreakdown,
            recentOrders: allOrders.slice(-10).reverse()
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
