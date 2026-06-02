# CloudShop Payment Integration Guide

## Overview

CloudShop now includes complete payment integration with **Stripe** and **Razorpay**, plus email/SMS notifications, PDF invoices, and refund management.

---

## ✅ Features Implemented

### 1. **Payment Gateways**
- ✅ **Stripe** - Credit/Debit card payments
- ✅ **Razorpay** - Cards, UPI, Wallets, Net Banking
- ✅ Payment intent creation and verification
- ✅ Webhook support for payment events

### 2. **Notifications**
- ✅ **Email Notifications** - Order confirmation, shipment tracking, refunds
- ✅ **SMS Notifications** - Using Twilio for payment updates

### 3. **Invoices**
- ✅ **PDF Invoice Generation** - Using PDFKit
- ✅ **Download feature** - Customers can download invoices

### 4. **Refund Management**
- ✅ Request refunds via API
- ✅ Track refund status
- ✅ Refund history per order

### 5. **Payment Tracking**
- ✅ Payment logs for all events
- ✅ Retry logic for failed payments
- ✅ Saved payment methods
- ✅ Recurring payment support

---

## 🔧 Setup Instructions

### Step 1: Install Dependencies

```bash
npm install
```

All dependencies including Stripe, Razorpay, Nodemailer, Twilio, and PDFKit are already in `package.json`.

---

### Step 2: Configure Environment Variables

Update your `.env` file with the following:

```env
# ========== PAYMENT GATEWAYS ==========

# Stripe Configuration
STRIPE_PUBLIC_KEY=pk_test_your_stripe_public_key
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# Razorpay Configuration
RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_razorpay_secret_key
RAZORPAY_WEBHOOK_SECRET=your_razorpay_webhook_secret

# ========== EMAIL NOTIFICATIONS ==========
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-specific-password

# ========== SMS NOTIFICATIONS (Twilio) ==========
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=+1234567890
```

---

### Step 3: Setup Payment Gateways

#### **Stripe Setup**
1. Create account at https://stripe.com
2. Get API keys from Dashboard → API Keys
3. Set webhook endpoint: `https://your-domain/api/payments/stripe/webhook`

#### **Razorpay Setup**
1. Create account at https://razorpay.com
2. Get API keys from Settings → API Keys
3. Set webhook URL: `https://your-domain/api/payments/razorpay/webhook`

#### **Email Setup (Gmail)**
1. Enable 2-Factor Authentication on Gmail
2. Generate App Password: https://myaccount.google.com/apppasswords
3. Use App Password in `EMAIL_PASSWORD`

#### **SMS Setup (Twilio)**
1. Create account at https://twilio.com
2. Get Account SID and Auth Token from Dashboard
3. Get or create Phone Number from Twilio Numbers

---

### Step 4: Setup Database

Run the payment tables migration:

```bash
mysql -u cloudshop -p cloudshop < database/payment_tables.sql
```

This creates the following tables:
- `payment_logs` - All payment events
- `payment_tokens` - Saved payment methods
- `recurring_payments` - Subscription payments
- `invoices` - Generated invoice records
- `refunds` - Refund requests
- `notifications` - Notification tracking

---

## 📡 API Endpoints

### Stripe Endpoints

#### Create Payment Intent
```
POST /api/payments/stripe/create-intent
Content-Type: application/json
Authorization: Bearer <token>

{
    "amount": 99.99,
    "orderId": 123,
    "currency": "usd"
}

Response:
{
    "clientSecret": "pi_xxx#secret_xxx",
    "paymentIntentId": "pi_xxx"
}
```

#### Confirm Stripe Payment
```
POST /api/payments/stripe/confirm
Content-Type: application/json
Authorization: Bearer <token>

{
    "paymentIntentId": "pi_xxx",
    "orderId": 123
}

Response:
{
    "success": true,
    "message": "Payment successful",
    "orderId": 123,
    "status": "succeeded"
}
```

#### Stripe Webhook
```
POST /api/payments/stripe/webhook
```

Handles events:
- `payment_intent.succeeded` - Payment confirmed
- `payment_intent.payment_failed` - Payment failed
- `charge.refunded` - Refund completed

---

### Razorpay Endpoints

#### Create Razorpay Order
```
POST /api/payments/razorpay/create-order
Content-Type: application/json
Authorization: Bearer <token>

{
    "amount": 99.99,
    "orderId": 123,
    "currency": "INR"
}

Response:
{
    "razorpayOrderId": "order_xxx",
    "amount": 99.99,
    "currency": "INR",
    "key": "rzp_test_xxx"
}
```

#### Verify Razorpay Payment
```
POST /api/payments/razorpay/verify
Content-Type: application/json
Authorization: Bearer <token>

{
    "razorpayOrderId": "order_xxx",
    "razorpayPaymentId": "pay_xxx",
    "razorpaySignature": "xxx",
    "orderId": 123
}

Response:
{
    "success": true,
    "message": "Payment verified successfully",
    "orderId": 123
}
```

---

### Refund Endpoints

#### Request Refund
```
POST /api/payments/refund
Content-Type: application/json
Authorization: Bearer <token>

{
    "orderId": 123,
    "reason": "Product defective",
    "gateway": "STRIPE"
}

Response:
{
    "success": true,
    "message": "Refund initiated",
    "refundId": "xxx",
    "orderId": 123
}
```

#### Get Refund Status
```
GET /api/payments/refund/:orderId
Authorization: Bearer <token>

Response:
{
    "orderId": 123,
    "status": "REFUND_INITIATED",
    "amount": 99.99,
    "gateway": "STRIPE"
}
```

---

## 🎯 Frontend Integration

### Payment Method Selection
```javascript
selectPayment('stripe');  // Select Stripe
selectPayment('razorpay'); // Select Razorpay
selectPayment('cod');      // Cash on Delivery
```

### Complete Payment
```javascript
// Automatically handles Stripe, Razorpay, or COD
completePayment();
```

### Download Invoice
```javascript
downloadInvoice(orderId);
```

### Request Refund
```javascript
requestRefund(orderId);
```

---

## 📧 Notifications

### Email Notifications
- ✅ Order Confirmation
- ✅ Shipment Tracking
- ✅ Refund Confirmation
- ✅ Payment Failed Alert

### SMS Notifications (Twilio)
- ✅ Order Confirmation SMS
- ✅ Shipment Tracking SMS
- ✅ Payment Failure Alert
- ✅ Refund SMS

---

## 💾 Database Schema

### payment_logs Table
```sql
CREATE TABLE payment_logs (
    id VARCHAR(36) PRIMARY KEY,
    order_id INT NOT NULL,
    event_type VARCHAR(100),
    details JSON,
    created_at TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id)
);
```

### payment_tokens Table
```sql
CREATE TABLE payment_tokens (
    id VARCHAR(36) PRIMARY KEY,
    user_id INT NOT NULL,
    token VARCHAR(500),
    gateway ENUM('STRIPE', 'RAZORPAY'),
    is_active BOOLEAN DEFAULT 1,
    created_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### invoices Table
```sql
CREATE TABLE invoices (
    id VARCHAR(36) PRIMARY KEY,
    order_id INT NOT NULL UNIQUE,
    user_id INT NOT NULL,
    file_path VARCHAR(500),
    file_name VARCHAR(255),
    generated_at TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### refunds Table
```sql
CREATE TABLE refunds (
    id VARCHAR(36) PRIMARY KEY,
    order_id INT NOT NULL,
    user_id INT NOT NULL,
    amount DECIMAL(10, 2),
    reason VARCHAR(255),
    status ENUM('REQUESTED', 'APPROVED', 'PROCESSED', 'REJECTED'),
    gateway ENUM('STRIPE', 'RAZORPAY'),
    gateway_refund_id VARCHAR(255),
    requested_at TIMESTAMP,
    processed_at TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

---

## 🧪 Testing

### Test Stripe Payments
- Use test card: `4242 4242 4242 4242`
- Expiry: Any future date
- CVC: Any 3 digits

### Test Razorpay Payments
- Use test card: `4111 1111 1111 1111`
- Expiry: Any future date
- OTP: `000000` (for test mode)

---

## 🚀 Production Deployment

### Before Going Live

1. **Replace Test Keys with Live Keys**
   ```env
   STRIPE_PUBLIC_KEY=pk_live_xxx
   STRIPE_SECRET_KEY=sk_live_xxx
   RAZORPAY_KEY_ID=rzp_live_xxx
   ```

2. **Update Webhook URLs**
   - Stripe: `https://your-domain/api/payments/stripe/webhook`
   - Razorpay: `https://your-domain/api/payments/razorpay/webhook`

3. **Email Configuration**
   - Use production email service
   - Setup proper SMTP settings

4. **SSL/TLS**
   - Enable HTTPS
   - Get SSL certificate from Let's Encrypt

5. **Database Backup**
   - Regular backups of payment logs
   - Backup invoices

---

## 🐛 Troubleshooting

### Payment Intent Creation Fails
- Check Stripe API keys
- Verify webhook secret is correct
- Check network connectivity

### Razorpay Order Creation Fails
- Verify Razorpay credentials
- Check order amount format
- Ensure INR currency

### Email Not Sending
- Check email credentials
- Verify app password (Gmail)
- Check SMTP settings
- Allow "Less Secure Apps" (if needed)

### SMS Not Sending
- Verify Twilio Account SID and Token
- Check phone number format (+1234567890)
- Ensure account has credit

### Invoice Generation Fails
- Check invoices folder permissions
- Verify PDFKit installation
- Check disk space

---

## 📊 Monitoring & Logging

Payment events are logged in the `payment_logs` table:

```sql
SELECT * FROM payment_logs ORDER BY created_at DESC;
```

Monitor these events:
- `STRIPE_INTENT_CREATED`
- `STRIPE_PAYMENT_SUCCESS`
- `STRIPE_PAYMENT_FAILED`
- `RAZORPAY_ORDER_CREATED`
- `RAZORPAY_PAYMENT_SUCCESS`
- `RAZORPAY_PAYMENT_FAILED`

---

## 🔒 Security Best Practices

1. ✅ Never commit API keys to git
2. ✅ Use environment variables for secrets
3. ✅ Enable SSL/TLS on production
4. ✅ Validate all payment data
5. ✅ Use HTTPS for webhooks
6. ✅ Rotate API keys regularly
7. ✅ Monitor for suspicious transactions
8. ✅ Keep dependencies updated

---

## 📞 Support

For issues or questions:
- Stripe Support: https://support.stripe.com
- Razorpay Support: https://razorpay.com/support
- CloudShop Issues: contact support@cloudshop.com

---

## 📝 Files Modified/Created

### Backend
- `backend/routes/payments.js` - Payment endpoints
- `backend/services/emailService.js` - Email notifications
- `backend/services/smsService.js` - SMS notifications
- `backend/services/invoiceService.js` - PDF invoice generation
- `backend/services/paymentService.js` - Payment utilities and logging

### Frontend
- `frontend/index.html` - Updated payment UI
- `frontend/js/payments.js` - Payment JavaScript handler

### Database
- `database/payment_tables.sql` - Payment schema

### Configuration
- `.env.example` - Updated with payment configs
- `package.json` - Updated with new dependencies

---

**Version**: 1.0.0  
**Last Updated**: May 2024  
**Status**: ✅ Production Ready
