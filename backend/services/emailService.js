const nodemailer = require('nodemailer');
const AWS = require('aws-sdk');

function getSesFromEmail() {
    return process.env.AWS_SES_FROM_EMAIL
        || process.env.SES_FROM_EMAIL
        || process.env.ADMIN_EMAIL
        || process.env.EMAIL_USER
    || 'roshanrog777@gmail.com';
}

// Configure AWS SES
AWS.config.update({
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION || 'us-east-1'
});

// Create transporter using AWS SES
const ses = new AWS.SES({ apiVersion: '2010-12-01', region: process.env.AWS_REGION || 'us-east-1' });
const transporter = nodemailer.createTransport({
    SES: ses
});

// Email theme colors (configurable via environment)
const EMAIL_PRIMARY = process.env.EMAIL_PRIMARY_COLOR || '#ff8a00';
const EMAIL_PRIMARY_2 = process.env.EMAIL_PRIMARY_2 || '#ffbf6b';
// Accent: default to warm amber (can be overridden via env)
const EMAIL_ACCENT = process.env.EMAIL_ACCENT_COLOR || '#ffb020';

/**
 * Send Order Confirmation Email to Customer
 */
async function sendOrderConfirmationEmail(customerEmail, customerName, orderDetails) {
    try {
        const itemsHtml = (orderDetails.items || [])
            .map(item => `
                <tr>
                    <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.name || 'Product'}</td>
                    <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">x${item.quantity}</td>
                    <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">₹${(item.price || 0) * item.quantity}</td>
                </tr>
            `).join('');

        const mailOptions = {
            from: getSesFromEmail(),
            to: customerEmail,
            subject: `✅ Order Confirmed! Order ID: ${orderDetails.orderId}`,
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <style>
                        body { font-family: Arial, sans-serif; color: #333; }
                        .container { max-width: 600px; margin: 0 auto; padding: 20px; background: #f9f9f9; border-radius: 10px; }
                        .header { background: linear-gradient(90deg, ${EMAIL_PRIMARY} 0%, ${EMAIL_PRIMARY_2} 100%); color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
                        .content { background: white; padding: 20px; border-radius: 0 0 10px 10px; }
                        .order-details { background: #f0f0f0; padding: 15px; border-radius: 5px; margin: 20px 0; }
                        .order-details p { margin: 8px 0; }
                        .order-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                        .order-table th { background: #f0f0f0; padding: 12px; text-align: left; font-weight: 600; }
                        .total-row { background: ${EMAIL_PRIMARY}; color: white; font-weight: bold; }
                        .total-row td { padding: 15px; }
                        .footer { text-align: center; color: #666; font-size: 12px; margin-top: 20px; border-top: 1px solid #eee; padding-top: 20px; }
                        .btn { display: inline-block; background: ${EMAIL_PRIMARY}; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin-top: 15px; }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h2>🛒 CloudShop Order Confirmed!</h2>
                        </div>
                        <div class="content">
                            <p>Hi <strong>${customerName}</strong>,</p>
                            <p>Thank you for your order! We're excited to prepare your items.</p>
                            
                            <div class="order-details">
                                <p><strong>Order ID:</strong> ${orderDetails.orderId}</p>
                                <p><strong>Order Date:</strong> ${new Date().toLocaleDateString()}</p>
                                <p><strong>Status:</strong> <span style="color: #28a745;">📦 Pending</span></p>
                            </div>

                            <p><strong>Order Items:</strong></p>
                            <table class="order-table">
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Quantity</th>
                                        <th>Price</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${itemsHtml}
                                    <tr class="total-row">
                                        <td colspan="2">Total:</td>
                                        <td>₹${orderDetails.totalAmount}</td>
                                    </tr>
                                </tbody>
                            </table>

                            <p>You can track your order status in your account dashboard.</p>
                            
                            <a href="http://13.49.64.200:5000/#orders" class="btn">📦 Track Order</a>

                            <div class="footer">
                                <p>If you have any questions, please contact us at support@cloudshop.com</p>
                                <p>© 2026 CloudShop. All rights reserved.</p>
                            </div>
                        </div>
                    </div>
                </body>
                </html>
            `
        };

        const result = await transporter.sendMail(mailOptions);
        console.log(`✅ Order confirmation email sent to ${customerEmail}`);
        return { success: true, messageId: result.messageId };

    } catch (error) {
        console.error(`❌ Error sending order confirmation email:`, error);
        return { success: false, error: error.message };
    }
}

/**
 * LEGACY: Send order confirmation email (for backward compatibility)
 */
async function sendOrderConfirmationEmailLegacy(userId, orderId, userEmail = null) {
    try {
        // If email not provided, fetch from database
        let email = userEmail;
        if (!email) {
            const User = require('../models/User');
            const user = await User.getUserById(userId);
            email = user.email;
        }

        const mailOptions = {
            from: getSesFromEmail(),
            to: email,
            subject: `Order Confirmation - CloudShop Order #${orderId}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="background-color: #f0f0f0; padding: 20px; border-radius: 10px;">
                        <h2 style="color: #333; text-align: center;">Order Confirmed! 🎉</h2>
                        <p>Dear Customer,</p>
                        <p>Thank you for your purchase! Your order has been successfully placed.</p>
                        
                        <div style="background-color: #fff; padding: 15px; border-radius: 5px; margin: 20px 0;">
                            <p><strong>Order ID:</strong> #${orderId}</p>
                            <p><strong>Status:</strong> <span style="color: green;">Payment Confirmed</span></p>
                            <p><strong>Date:</strong> ${new Date().toLocaleDateString('en-US', { 
                                year: 'numeric', 
                                month: 'long', 
                                day: 'numeric' 
                            })}</p>
                        </div>

                        <p>You will receive shipment tracking information via email once your order is dispatched.</p>
                        <p>Thank you for shopping with CloudShop!</p>
                        
                        <div style="margin-top: 20px; border-top: 1px solid #ddd; padding-top: 20px; font-size: 12px; color: #666;">
                            <p>This is an automated email. Please do not reply to this email.</p>
                            <p>For support, visit <a href="https://cloudshop.example.com/support">our support page</a></p>
                        </div>
                    </div>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`Order confirmation email sent to ${email}`);
        return true;
    } catch (error) {
        console.error('Error sending order confirmation email:', error);
        throw error;
    }
}

// Send shipment notification
async function sendShipmentEmail(userId, orderId, trackingNumber, carrier, userEmail = null) {
    try {
        let email = userEmail;
        if (!email) {
            const User = require('../models/User');
            const user = await User.getUserById(userId);
            email = user.email;
        }

        const mailOptions = {
            from: getSesFromEmail(),
            to: email,
            subject: `Your Order #${orderId} is Shipped! 📦`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="background-color: #f0f0f0; padding: 20px; border-radius: 10px;">
                        <h2 style="color: #333; text-align: center;">Your Order is on its Way! 📦</h2>
                        <p>Great news! Your order has been dispatched.</p>
                        
                        <div style="background-color: #fff; padding: 15px; border-radius: 5px; margin: 20px 0;">
                            <p><strong>Order ID:</strong> #${orderId}</p>
                            <p><strong>Carrier:</strong> ${carrier || 'Standard Shipping'}</p>
                            <p><strong>Tracking Number:</strong> <a href="#" style="color: ${EMAIL_PRIMARY_2}; text-decoration: none; font-weight: bold;">${trackingNumber}</a></p>
                            <p><strong>Shipped Date:</strong> ${new Date().toLocaleDateString('en-US')}</p>
                        </div>

                        <p>You can track your package using the tracking number above. Delivery typically takes 3-5 business days.</p>
                        
                        <div style="margin-top: 20px; border-top: 1px solid #ddd; padding-top: 20px; font-size: 12px; color: #666;">
                            <p>This is an automated email. Please do not reply to this email.</p>
                        </div>
                    </div>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`Shipment email sent to ${email}`);
        return true;
    } catch (error) {
        console.error('Error sending shipment email:', error);
        throw error;
    }
}

// Send refund confirmation email
async function sendRefundEmail(userId, orderId, refundAmount, userEmail = null) {
    try {
        let email = userEmail;
        if (!email) {
            const User = require('../models/User');
            const user = await User.getUserById(userId);
            email = user.email;
        }

        const mailOptions = {
            from: getSesFromEmail(),
            to: email,
            subject: `Refund Confirmation - Order #${orderId}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="background-color: #f0f0f0; padding: 20px; border-radius: 10px;">
                        <h2 style="color: #333; text-align: center;">Refund Initiated</h2>
                        <p>Your refund has been processed.</p>
                        
                        <div style="background-color: #fff; padding: 15px; border-radius: 5px; margin: 20px 0;">
                            <p><strong>Order ID:</strong> #${orderId}</p>
                            <p><strong>Refund Amount:</strong> ₹${refundAmount.toFixed(2)}</p>
                            <p><strong>Processing Time:</strong> 3-5 business days</p>
                            <p><strong>Status:</strong> <span style="color: orange;">In Progress</span></p>
                        </div>

                        <p>The refund will be credited to your original payment method within 3-5 business days.</p>
                        
                        <div style="margin-top: 20px; border-top: 1px solid #ddd; padding-top: 20px; font-size: 12px; color: #666;">
                            <p>This is an automated email. Please do not reply to this email.</p>
                        </div>
                    </div>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`Refund confirmation email sent to ${email}`);
        return true;
    } catch (error) {
        console.error('Error sending refund email:', error);
        throw error;
    }
}

/**
 * Send Order Notification Email to Admin
 */
async function sendAdminNotificationEmail(adminEmail, orderDetails) {
    try {
        const itemsHtml = (orderDetails.items || [])
            .map(item => `
                <tr>
                    <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.name || 'Product'}</td>
                    <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">x${item.quantity}</td>
                    <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">₹${(item.price || 0) * item.quantity}</td>
                </tr>
            `).join('');

        const mailOptions = {
            from: getSesFromEmail(),
            to: adminEmail,
            subject: `🔔 New Order Received! Order ID: ${orderDetails.orderId}`,
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <style>
                        body { font-family: Arial, sans-serif; color: #333; }
                        .container { max-width: 600px; margin: 0 auto; padding: 20px; background: #f9f9f9; border-radius: 10px; }
                        .header { background: linear-gradient(90deg, ${EMAIL_PRIMARY} 0%, ${EMAIL_PRIMARY_2} 100%); color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
                        .content { background: white; padding: 20px; border-radius: 0 0 10px 10px; }
                        .order-details { background: #f0f0f0; padding: 15px; border-radius: 5px; margin: 20px 0; }
                        .order-details p { margin: 8px 0; }
                        .order-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                        .order-table th { background: #f0f0f0; padding: 12px; text-align: left; font-weight: 600; }
                        .total-row { background: ${EMAIL_PRIMARY}; color: white; font-weight: bold; }
                        .total-row td { padding: 15px; }
                        .footer { text-align: center; color: #666; font-size: 12px; margin-top: 20px; border-top: 1px solid #eee; padding-top: 20px; }
                        .btn { display: inline-block; background: ${EMAIL_PRIMARY}; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin-top: 15px; }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h2>🔔 New Order Alert!</h2>
                        </div>
                        <div class="content">
                            <p>A new order has been placed on CloudShop!</p>
                            
                            <div class="order-details">
                                <p><strong>Order ID:</strong> ${orderDetails.orderId}</p>
                                <p><strong>Customer Name:</strong> ${orderDetails.customerName}</p>
                                <p><strong>Customer Email:</strong> ${orderDetails.customerEmail}</p>
                                <p><strong>Order Date:</strong> ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</p>
                                <p><strong>Total Amount:</strong> ₹${orderDetails.totalAmount}</p>
                            </div>

                            <p><strong>Order Items:</strong></p>
                            <table class="order-table">
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Quantity</th>
                                        <th>Price</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${itemsHtml}
                                    <tr class="total-row">
                                        <td colspan="2">Total:</td>
                                        <td>₹${orderDetails.totalAmount}</td>
                                    </tr>
                                </tbody>
                            </table>

                            <p><strong>⏳ Action Required:</strong> Please process this order and update the customer about the shipment.</p>
                            
                            <a href="http://13.49.64.200:5000/#admin" class="btn">👨‍💼 Go to Admin Panel</a>

                            <div class="footer">
                                <p>This is an automated notification from CloudShop.</p>
                            </div>
                        </div>
                    </div>
                </body>
                </html>
            `
        };

        const result = await transporter.sendMail(mailOptions);
        console.log(`✅ Admin notification email sent to ${adminEmail}`);
        return { success: true, messageId: result.messageId };

    } catch (error) {
        console.error(`❌ Error sending admin notification email:`, error);
        return { success: false, error: error.message };
    }
}

/**
 * Send a simple SES test email.
 * Useful for confirming that SES identity verification and delivery are working.
 */
async function sendSesTestEmail(toEmail) {
    try {
        const mailOptions = {
            from: getSesFromEmail(),
            to: toEmail,
            subject: 'CloudShop SES Test Email',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="background: #f8f9fa; padding: 24px; border-radius: 12px; border: 1px solid #e9ecef;">
                        <h2 style="margin-top: 0; color: #333;">CloudShop SES test</h2>
                        <p>This message confirms that AWS SES is configured correctly for CloudShop.</p>
                        <p><strong>From:</strong> ${getSesFromEmail()}</p>
                        <p><strong>To:</strong> ${toEmail}</p>
                        <p><strong>Region:</strong> ${process.env.AWS_REGION || 'us-east-1'}</p>
                    </div>
                </div>
            `
        };

        const result = await transporter.sendMail(mailOptions);
        console.log(`✅ SES test email sent to ${toEmail}`);
        return { success: true, messageId: result.messageId };
    } catch (error) {
        console.error('❌ Error sending SES test email:', error);
        return { success: false, error: error.message };
    }
}

module.exports = {
    sendOrderConfirmationEmail,
    sendAdminNotificationEmail,
    sendShipmentEmail,
    sendRefundEmail,
    sendOrderConfirmationEmailLegacy,
    sendSesTestEmail,
    getSesFromEmail
};
