const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// Log payment events
async function logPaymentEvent(orderId, eventType, details = {}) {
    try {
        const logId = uuidv4();
        const timestamp = new Date();

        const query = `
            INSERT INTO payment_logs (id, order_id, event_type, details, created_at)
            VALUES (?, ?, ?, ?, ?)
        `;

        const [result] = await pool.query(query, [
            logId,
            orderId,
            eventType,
            JSON.stringify(details),
            timestamp
        ]);

        console.log(`Payment event logged: ${eventType} for order ${orderId}`);
        return logId;
    } catch (error) {
        console.error('Error logging payment event:', error);
        // Don't throw - logging failure shouldn't break the flow
        return null;
    }
}

// Get payment history for an order
async function getPaymentHistory(orderId) {
    try {
        const query = `
            SELECT * FROM payment_logs
            WHERE order_id = ?
            ORDER BY created_at DESC
        `;

        const [logs] = await pool.query(query, [orderId]);
        return logs;
    } catch (error) {
        console.error('Error fetching payment history:', error);
        return [];
    }
}

// Retry failed payment
async function retryFailedPayment(orderId, gateway, maxRetries = 3) {
    try {
        // Check current retry count
        const query = `
            SELECT COUNT(*) as retryCount FROM payment_logs
            WHERE order_id = ? AND event_type LIKE '%RETRY%'
        `;

        const [rows] = await pool.query(query, [orderId]);
        const currentRetries = rows[0]?.retryCount || 0;

        if (currentRetries >= maxRetries) {
            await logPaymentEvent(orderId, 'PAYMENT_RETRY_EXHAUSTED', {
                maxRetries: maxRetries,
                gateway: gateway
            });
            return false;
        }

        // Log retry attempt
        await logPaymentEvent(orderId, `${gateway}_PAYMENT_RETRY`, {
            attemptNumber: currentRetries + 1,
            maxRetries: maxRetries
        });

        // Schedule retry after 5 minutes
        setTimeout(() => {
            console.log(`Attempting to retry payment for order ${orderId}`);
            // This can trigger email notification to customer
        }, 5 * 60 * 1000);

        return true;
    } catch (error) {
        console.error('Error in retry logic:', error);
        return false;
    }
}

// Get payment status
async function getPaymentStatus(orderId) {
    try {
        const query = `
            SELECT 
                id,
                order_id,
                payment_gateway,
                payment_status,
                total_amount,
                created_at
            FROM orders
            WHERE id = ?
        `;

        const [orders] = await pool.query(query, [orderId]);
        
        if (orders.length === 0) {
            return null;
        }

        const order = orders[0];

        // Get payment history
        const history = await getPaymentHistory(orderId);

        return {
            orderId: order.id,
            gateway: order.payment_gateway,
            status: order.payment_status,
            amount: order.total_amount,
            createdAt: order.created_at,
            history: history
        };
    } catch (error) {
        console.error('Error getting payment status:', error);
        return null;
    }
}

// Create payment token for recurring charges
async function createPaymentToken(userId, cardToken, gateway) {
    try {
        const tokenId = uuidv4();
        const query = `
            INSERT INTO payment_tokens (id, user_id, token, gateway, created_at)
            VALUES (?, ?, ?, ?, ?)
        `;

        const [result] = await pool.query(query, [
            tokenId,
            userId,
            cardToken,
            gateway,
            new Date()
        ]);

        return tokenId;
    } catch (error) {
        console.error('Error creating payment token:', error);
        throw error;
    }
}

// Get user payment tokens
async function getUserPaymentTokens(userId) {
    try {
        const query = `
            SELECT id, gateway, created_at
            FROM payment_tokens
            WHERE user_id = ? AND is_active = 1
            ORDER BY created_at DESC
        `;

        const [tokens] = await pool.query(query, [userId]);
        return tokens;
    } catch (error) {
        console.error('Error fetching payment tokens:', error);
        return [];
    }
}

// Delete payment token
async function deletePaymentToken(tokenId, userId) {
    try {
        const query = `
            UPDATE payment_tokens
            SET is_active = 0
            WHERE id = ? AND user_id = ?
        `;

        const [result] = await pool.query(query, [tokenId, userId]);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('Error deleting payment token:', error);
        return false;
    }
}

// Process recurring payment
async function processRecurringPayment(userId, tokenId, amount, description) {
    try {
        const paymentId = uuidv4();
        const query = `
            INSERT INTO recurring_payments (id, user_id, token_id, amount, description, status, created_at)
            VALUES (?, ?, ?, ?, ?, 'INITIATED', ?)
        `;

        const [result] = await pool.query(query, [
            paymentId,
            userId,
            tokenId,
            amount,
            description,
            new Date()
        ]);

        await logPaymentEvent(null, 'RECURRING_PAYMENT_INITIATED', {
            paymentId: paymentId,
            userId: userId,
            amount: amount
        });

        return paymentId;
    } catch (error) {
        console.error('Error processing recurring payment:', error);
        throw error;
    }
}

module.exports = {
    logPaymentEvent,
    getPaymentHistory,
    retryFailedPayment,
    getPaymentStatus,
    createPaymentToken,
    getUserPaymentTokens,
    deletePaymentToken,
    processRecurringPayment
};
