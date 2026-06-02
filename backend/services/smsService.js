const twilio = require('twilio');

// Initialize Twilio
const twilioClient = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
);

const TWILIO_PHONE = process.env.TWILIO_PHONE_NUMBER;

// Send order confirmation SMS
async function sendOrderConfirmationSMS(phoneNumber, orderId) {
    try {
        const message = await twilioClient.messages.create({
            body: `Your CloudShop order #${orderId} has been confirmed! You'll receive tracking info soon. Thank you!`,
            from: TWILIO_PHONE,
            to: phoneNumber
        });

        console.log(`Order confirmation SMS sent: ${message.sid}`);
        return message.sid;
    } catch (error) {
        console.error('Error sending SMS:', error);
        throw error;
    }
}

// Send shipment SMS with tracking
async function sendShipmentSMS(phoneNumber, orderId, trackingNumber) {
    try {
        const message = await twilioClient.messages.create({
            body: `Your order #${orderId} has shipped! Track it here: [tracking-link] Ref: ${trackingNumber}`,
            from: TWILIO_PHONE,
            to: phoneNumber
        });

        console.log(`Shipment SMS sent: ${message.sid}`);
        return message.sid;
    } catch (error) {
        console.error('Error sending shipment SMS:', error);
        throw error;
    }
}

// Send payment failure SMS
async function sendPaymentFailureSMS(phoneNumber, orderId) {
    try {
        const message = await twilioClient.messages.create({
            body: `Payment failed for order #${orderId}. Please try again or contact support. https://cloudshop.example.com`,
            from: TWILIO_PHONE,
            to: phoneNumber
        });

        console.log(`Payment failure SMS sent: ${message.sid}`);
        return message.sid;
    } catch (error) {
        console.error('Error sending SMS:', error);
        throw error;
    }
}

// Send refund SMS
async function sendRefundSMS(phoneNumber, orderId, refundAmount) {
    try {
        const message = await twilioClient.messages.create({
            body: `Your refund of ₹${refundAmount} for order #${orderId} has been initiated. It will reach your account in 3-5 days.`,
            from: TWILIO_PHONE,
            to: phoneNumber
        });

        console.log(`Refund SMS sent: ${message.sid}`);
        return message.sid;
    } catch (error) {
        console.error('Error sending SMS:', error);
        throw error;
    }
}

module.exports = {
    sendOrderConfirmationSMS,
    sendShipmentSMS,
    sendPaymentFailureSMS,
    sendRefundSMS
};
