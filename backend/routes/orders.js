const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const User = require('../models/User');
const { verifyToken } = require('../middleware/auth');
const { sendOrderConfirmationEmail, sendAdminNotificationEmail } = require('../services/emailService');

// Create order (from cart)
router.post('/', verifyToken, async (req, res) => {
    try {
        const { shippingAddress } = req.body;
        
        // Get cart items
        const cartItems = await Cart.getCart(req.userId);
        if (cartItems.length === 0) {
            return res.status(400).json({ error: 'Cart is empty' });
        }

        // Calculate total
        const totalPrice = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

        // Create order
        const orderResult = await Order.createOrder(req.userId, totalPrice, shippingAddress);
        const orderId = orderResult.insertId || 'ORDER-' + Date.now();

        // Add order items
        const items = cartItems.map(item => ({
            product_id: item.product_id,
            quantity: item.quantity,
            price: item.price,
            name: item.name
        }));
        await Order.addOrderItems(orderId, items);

        // Clear cart
        await Cart.clearCart(req.userId);

        // Get customer details for email
        try {
            const user = await User.getUserById(req.userId);
            const customerEmail = user?.email || 'customer@example.com';
            const customerName = user?.name || 'Valued Customer';

            // Send confirmation email to customer
            const orderDetails = {
                orderId: orderId,
                totalAmount: totalPrice,
                items: items
            };
            
            sendOrderConfirmationEmail(customerEmail, customerName, orderDetails).catch(err => {
                console.error('⚠️  Failed to send customer confirmation email:', err.message);
            });

            // Send notification email to admin
            const adminEmail = process.env.ADMIN_EMAIL || 'admin@cloudshop.com';
            const adminOrderDetails = {
                orderId: orderId,
                customerName: customerName,
                customerEmail: customerEmail,
                totalAmount: totalPrice,
                items: items
            };
            
            sendAdminNotificationEmail(adminEmail, adminOrderDetails).catch(err => {
                console.error('⚠️  Failed to send admin notification email:', err.message);
            });

        } catch (emailError) {
            console.warn('⚠️  Email service unavailable:', emailError.message);
            // Don't fail the order creation if email fails
        }

        res.status(201).json({ 
            message: '✅ Order created successfully',
            orderId: orderId,
            totalPrice: totalPrice
        });
    } catch (error) {
        console.error('❌ Error creating order:', error);
        res.status(500).json({ error: error.message });
    }
});

// Get user orders
router.get('/', verifyToken, async (req, res) => {
    try {
        const orders = await Order.getUserOrders(req.userId);
        res.json(orders);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get order details
router.get('/:id', verifyToken, async (req, res) => {
    try {
        const order = await Order.getOrderById(req.params.id);
        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }

        const items = await Order.getOrderItems(req.params.id);
        res.json({ ...order, items });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
