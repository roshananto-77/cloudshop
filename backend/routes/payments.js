const express = require('express');
const router = express.Router();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_fake_key');
const { verifyToken } = require('../middleware/auth');
const Order = require('../models/Order');
const { sendOrderConfirmationEmail } = require('../services/emailService');
const { logPaymentEvent, retryFailedPayment } = require('../services/paymentService');

// Initialize Razorpay - with fallback for test mode
let razorpay = null;
try {
    const Razorpay = require('razorpay');
    razorpay = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_fake_key',
        key_secret: process.env.RAZORPAY_KEY_SECRET || 'test_secret'
    });
} catch (error) {
    console.error('⚠️  Razorpay initialization warning:', error.message);
}

// ========== STRIPE PAYMENT ENDPOINTS ==========

// Create Stripe payment intent
router.post('/stripe/create-intent', verifyToken, async (req, res) => {
    try {
        const { amount, orderId, currency = 'usd' } = req.body;

        if (!amount || !orderId) {
            return res.status(400).json({ error: 'Amount and orderId are required' });
        }

        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(amount * 100), // Convert to cents
            currency: currency,
            metadata: {
                orderId: orderId,
                userId: req.userId
            },
            description: `Order #${orderId} - CloudShop`
        });

        // Log payment attempt
        await logPaymentEvent(orderId, 'STRIPE_INTENT_CREATED', {
            clientSecret: paymentIntent.client_secret,
            amount: amount,
            status: paymentIntent.status
        });

        res.json({
            clientSecret: paymentIntent.client_secret,
            paymentIntentId: paymentIntent.id
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Confirm Stripe payment
router.post('/stripe/confirm', verifyToken, async (req, res) => {
    try {
        const { paymentIntentId, orderId } = req.body;

        const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

        if (paymentIntent.status === 'succeeded') {
            // Update order status
            await Order.updateOrderStatus(orderId, 'PAYMENT_CONFIRMED');
            
            // Log successful payment
            await logPaymentEvent(orderId, 'STRIPE_PAYMENT_SUCCESS', {
                paymentIntentId: paymentIntentId,
                amount: paymentIntent.amount / 100
            });

            // Send confirmation email
            await sendOrderConfirmationEmail(req.userId, orderId);

            res.json({
                success: true,
                message: 'Payment successful',
                orderId: orderId,
                status: paymentIntent.status
            });
        } else if (paymentIntent.status === 'requires_action') {
            res.json({
                success: false,
                message: 'Payment requires additional action',
                status: paymentIntent.status,
                clientSecret: paymentIntent.client_secret
            });
        } else {
            res.status(400).json({
                success: false,
                message: 'Payment failed',
                status: paymentIntent.status
            });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Webhook for Stripe events
router.post('/stripe/webhook', express.raw({type: 'application/json'}), async (req, res) => {
    const sig = req.headers['stripe-signature'];
    let event;

    try {
        event = stripe.webhooks.constructEvent(
            req.body,
            sig,
            process.env.STRIPE_WEBHOOK_SECRET
        );
    } catch (err) {
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle payment event
    switch (event.type) {
        case 'payment_intent.succeeded':
            const paymentIntent = event.data.object;
            await Order.updateOrderStatus(
                paymentIntent.metadata.orderId,
                'PAYMENT_CONFIRMED'
            );
            await logPaymentEvent(
                paymentIntent.metadata.orderId,
                'STRIPE_WEBHOOK_SUCCESS',
                { paymentIntentId: paymentIntent.id }
            );
            break;

        case 'payment_intent.payment_failed':
            const failedPayment = event.data.object;
            await Order.updateOrderStatus(
                failedPayment.metadata.orderId,
                'PAYMENT_FAILED'
            );
            await logPaymentEvent(
                failedPayment.metadata.orderId,
                'STRIPE_WEBHOOK_FAILED',
                { error: failedPayment.last_payment_error?.message }
            );
            // Attempt retry
            await retryFailedPayment(failedPayment.metadata.orderId, 'STRIPE');
            break;

        case 'charge.refunded':
            const refund = event.data.object;
            if (refund.metadata?.orderId) {
                await Order.updateOrderStatus(refund.metadata.orderId, 'REFUNDED');
                await logPaymentEvent(
                    refund.metadata.orderId,
                    'STRIPE_REFUNDED',
                    { refundId: refund.refunds.data[0].id }
                );
            }
            break;
    }

    res.json({received: true});
});

// ========== RAZORPAY PAYMENT ENDPOINTS ==========

// Create Razorpay order
router.post('/razorpay/create-order', verifyToken, async (req, res) => {
    try {
        const { amount, orderId, currency = 'INR' } = req.body;

        if (!amount || !orderId) {
            return res.status(400).json({ error: 'Amount and orderId are required' });
        }

        const razorpayOrder = await razorpay.orders.create({
            amount: Math.round(amount * 100), // Convert to paise
            currency: currency,
            receipt: `order_${orderId}`,
            notes: {
                orderId: orderId,
                userId: req.userId
            }
        });

        // Log payment attempt
        await logPaymentEvent(orderId, 'RAZORPAY_ORDER_CREATED', {
            razorpayOrderId: razorpayOrder.id,
            amount: amount,
            status: razorpayOrder.status
        });

        res.json({
            razorpayOrderId: razorpayOrder.id,
            amount: amount,
            currency: currency,
            key: process.env.RAZORPAY_KEY_ID
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Verify Razorpay payment
router.post('/razorpay/verify', verifyToken, async (req, res) => {
    try {
        const { razorpayOrderId, razorpayPaymentId, razorpaySignature, orderId } = req.body;
        const crypto = require('crypto');

        // Verify signature
        const generatedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(`${razorpayOrderId}|${razorpayPaymentId}`)
            .digest('hex');

        if (generatedSignature === razorpaySignature) {
            // Signature is valid - payment confirmed
            await Order.updateOrderStatus(orderId, 'PAYMENT_CONFIRMED');

            await logPaymentEvent(orderId, 'RAZORPAY_PAYMENT_SUCCESS', {
                razorpayPaymentId: razorpayPaymentId,
                razorpayOrderId: razorpayOrderId
            });

            // Send confirmation email
            await sendOrderConfirmationEmail(req.userId, orderId);

            res.json({
                success: true,
                message: 'Payment verified successfully',
                orderId: orderId
            });
        } else {
            // Signature mismatch
            await Order.updateOrderStatus(orderId, 'PAYMENT_FAILED');
            await logPaymentEvent(orderId, 'RAZORPAY_VERIFICATION_FAILED', {
                error: 'Signature mismatch'
            });

            res.status(400).json({
                success: false,
                message: 'Payment verification failed'
            });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Razorpay webhook
router.post('/razorpay/webhook', async (req, res) => {
    try {
        const crypto = require('crypto');
        const { event, payload } = req.body;

        const signature = req.headers['x-razorpay-signature'];
        const generatedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
            .update(JSON.stringify(req.body))
            .digest('hex');

        if (signature !== generatedSignature) {
            return res.status(400).json({ error: 'Invalid signature' });
        }

        const orderId = payload.payment?.notes?.orderId;

        switch (event) {
            case 'payment.authorized':
                await Order.updateOrderStatus(orderId, 'PAYMENT_AUTHORIZED');
                break;

            case 'payment.failed':
                await Order.updateOrderStatus(orderId, 'PAYMENT_FAILED');
                await logPaymentEvent(orderId, 'RAZORPAY_WEBHOOK_FAILED', payload);
                await retryFailedPayment(orderId, 'RAZORPAY');
                break;

            case 'refund.created':
                await Order.updateOrderStatus(orderId, 'REFUND_INITIATED');
                await logPaymentEvent(orderId, 'RAZORPAY_REFUND_INITIATED', payload);
                break;

            case 'refund.failed':
                await logPaymentEvent(orderId, 'RAZORPAY_REFUND_FAILED', payload);
                break;
        }

        res.json({ ok: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ========== REFUND ENDPOINTS ==========

// Process refund
router.post('/refund', verifyToken, async (req, res) => {
    try {
        const { orderId, reason, gateway } = req.body;

        if (!orderId || !gateway) {
            return res.status(400).json({ error: 'orderId and gateway are required' });
        }

        // Get order details
        const order = await Order.getOrderById(orderId);
        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }

        let refundResult;
        if (gateway === 'STRIPE') {
            refundResult = await stripe.refunds.create({
                payment_intent: order.payment_intent_id,
                reason: reason || 'requested_by_customer',
                metadata: { orderId: orderId }
            });
            await logPaymentEvent(orderId, 'STRIPE_REFUND_INITIATED', refundResult);
        } else if (gateway === 'RAZORPAY') {
            refundResult = await razorpay.payments.refund(order.razorpay_payment_id, {
                notes: {
                    orderId: orderId,
                    reason: reason
                }
            });
            await logPaymentEvent(orderId, 'RAZORPAY_REFUND_INITIATED', refundResult);
        }

        await Order.updateOrderStatus(orderId, 'REFUND_INITIATED');

        res.json({
            success: true,
            message: 'Refund initiated',
            refundId: refundResult.id,
            orderId: orderId
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get refund status
router.get('/refund/:orderId', verifyToken, async (req, res) => {
    try {
        const order = await Order.getOrderById(req.params.orderId);
        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }

        const refundInfo = {
            orderId: req.params.orderId,
            status: order.payment_status,
            amount: order.total_amount,
            gateway: order.payment_gateway
        };

        res.json(refundInfo);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
