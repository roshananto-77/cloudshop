const express = require('express');
const router = express.Router();
const Cart = require('../models/Cart');
const { verifyToken } = require('../middleware/auth');

// Get cart
router.get('/', verifyToken, async (req, res) => {
    try {
        const cart = await Cart.getCart(req.userId);
        res.json(cart);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Add to cart
router.post('/', verifyToken, async (req, res) => {
    try {
        const { productId, quantity } = req.body;
        await Cart.addToCart(req.userId, productId, quantity || 1);
        res.json({ message: 'Item added to cart' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update cart item
router.put('/:productId', verifyToken, async (req, res) => {
    try {
        const { quantity } = req.body;
        await Cart.updateCartItem(req.userId, req.params.productId, quantity);
        res.json({ message: 'Cart updated' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Remove from cart
router.delete('/:productId', verifyToken, async (req, res) => {
    try {
        await Cart.removeFromCart(req.userId, req.params.productId);
        res.json({ message: 'Item removed from cart' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Clear cart
router.delete('/', verifyToken, async (req, res) => {
    try {
        await Cart.clearCart(req.userId);
        res.json({ message: 'Cart cleared' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
