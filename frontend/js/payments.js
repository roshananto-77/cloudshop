// ========== PAYMENT INITIALIZATION ==========

let stripe;
let elements;
let cardElement;
let selectedPaymentMethod = null;
let currentOrderId = null;

// Initialize payment gateways
async function initializePaymentGateways() {
    // Initialize Stripe
    const stripePublicKey = 'pk_test_YOUR_STRIPE_PUBLIC_KEY'; // Replace with actual key from .env
    stripe = Stripe(stripePublicKey);
    elements = stripe.elements();
    
    // Create card element
    cardElement = elements.create('card', {
        style: {
            base: {
                fontSize: '16px',
                color: '#32325d',
                fontFamily: 'Arial, sans-serif'
            },
            invalid: {
                color: '#fa755a'
            }
        }
    });

    // Try to mount card element if Stripe is available
    const cardElementDiv = document.getElementById('stripe-card-element');
    if (cardElementDiv && cardElement) {
        try {
            cardElement.mount('#stripe-card-element');
        } catch(e) {
            console.warn('Stripe card element not initialized:', e);
        }
    }

    console.log('✅ Payment gateways initialized');
}

// ========== PAYMENT METHOD SELECTION ==========

function selectPayment(method) {
    selectedPaymentMethod = method;
    const paymentRadio = document.getElementById(`payment-${method}`);
    if (paymentRadio) {
        paymentRadio.checked = true;
    }

    // Hide all payment forms
    document.getElementById('card-details').style.display = 'none';
    document.getElementById('upi-details').style.display = 'none';
    document.getElementById('stripe-payment-form').style.display = 'none';
    document.getElementById('razorpay-payment-form').style.display = 'none';

    // Show selected payment form
    if (method === 'credit' || method === 'debit') {
        document.getElementById('card-details').style.display = 'block';
    } else if (method === 'upi') {
        document.getElementById('upi-details').style.display = 'block';
    } else if (method === 'stripe') {
        document.getElementById('stripe-payment-form').style.display = 'block';
    } else if (method === 'razorpay') {
        document.getElementById('razorpay-payment-form').style.display = 'block';
    }

    // Update payment method display
    const methodDisplay = {
        stripe: 'Credit/Debit Card (Stripe)',
        razorpay: 'Razorpay',
        credit: 'Credit Card',
        debit: 'Debit Card',
        upi: 'UPI',
        wallet: 'Digital Wallet',
        cod: 'Cash on Delivery'
    };

    document.getElementById('payment-method-display').innerText = methodDisplay[method] || method;
}

// ========== STRIPE PAYMENT HANDLER ==========

async function processStripePayment(orderId, amount) {
    try {
        if (!stripe || !cardElement) {
            alert('Payment system not initialized. Please refresh the page.');
            return false;
        }

        // Create payment intent on backend
        const response = await fetch('/api/payments/stripe/create-intent', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
            },
            body: JSON.stringify({
                amount: amount,
                orderId: orderId,
                currency: 'usd'
            })
        });

        if (!response.ok) {
            throw new Error('Failed to create payment intent');
        }

        const paymentData = await response.json();
        const clientSecret = paymentData.clientSecret;

        // Confirm payment with card
        const result = await stripe.confirmCardPayment(clientSecret, {
            payment_method: {
                card: cardElement
            }
        });

        if (result.error) {
            // Show error to user
            document.getElementById('stripe-errors').innerText = result.error.message;
            document.getElementById('stripe-errors').style.display = 'block';
            return false;
        } else if (result.paymentIntent.status === 'succeeded') {
            // Payment successful
            const confirmResponse = await fetch('/api/payments/stripe/confirm', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
                },
                body: JSON.stringify({
                    paymentIntentId: result.paymentIntent.id,
                    orderId: orderId
                })
            });

            if (confirmResponse.ok) {
                alert('✅ Payment successful!');
                showOrders();
                return true;
            }
        }

        return false;
    } catch (error) {
        console.error('Stripe payment error:', error);
        alert('Payment failed: ' + error.message);
        return false;
    }
}

// ========== RAZORPAY PAYMENT HANDLER ==========

async function processRazorpayPayment(orderId, amount) {
    try {
        // Create Razorpay order on backend
        const response = await fetch('/api/payments/razorpay/create-order', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
            },
            body: JSON.stringify({
                amount: amount,
                orderId: orderId,
                currency: 'INR'
            })
        });

        if (!response.ok) {
            throw new Error('Failed to create Razorpay order');
        }

        const razorpayData = await response.json();

        // Get user email for Razorpay
        const userEmail = localStorage.getItem('user_email') || 'customer@cloudshop.com';
        const userName = localStorage.getItem('user_name') || 'Customer';

        // Configure Razorpay options
        const options = {
            key: razorpayData.key,
            amount: razorpayData.amount,
            currency: razorpayData.currency,
            name: 'CloudShop',
            description: `Order #${orderId}`,
            order_id: razorpayData.razorpayOrderId,
            handler: async function(response) {
                // Verify payment on backend
                const verifyResponse = await fetch('/api/payments/razorpay/verify', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
                    },
                    body: JSON.stringify({
                        razorpayOrderId: razorpayData.razorpayOrderId,
                        razorpayPaymentId: response.razorpay_payment_id,
                        razorpaySignature: response.razorpay_signature,
                        orderId: orderId
                    })
                });

                if (verifyResponse.ok) {
                    alert('✅ Payment successful!');
                    showOrders();
                } else {
                    alert('Payment verification failed');
                }
            },
            prefill: {
                name: userName,
                email: userEmail
            },
            theme: {
                color: '#ff8a00'
            }
        };

        // Open Razorpay checkout
        const rzp = new Razorpay(options);
        rzp.on('payment.failed', function(response) {
            alert('Payment failed: ' + response.error.reason);
        });
        rzp.open();

        return true;
    } catch (error) {
        console.error('Razorpay payment error:', error);
        alert('Payment failed: ' + error.message);
        return false;
    }
}

// ========== COMPLETE PAYMENT HANDLER ==========

async function completePayment() {
    const token = localStorage.getItem('auth_token');
    if (!token) {
        alert('Please login first');
        showAuthSection();
        return;
    }

    if (!selectedPaymentMethod) {
        alert('Please select a payment method');
        return;
    }

    const cartTotal = parseFloat(document.getElementById('cart-total').innerText || 0);
    if (cartTotal <= 0) {
        alert('Cart is empty');
        return;
    }

    // Create order first
    try {
        const cartItems = await fetchCart();
        const shippingAddress = document.getElementById('shipping-address').value;

        if (!shippingAddress) {
            alert('Please enter shipping address');
            return;
        }

        // Create order
        const orderResponse = await fetch('/api/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                shippingAddress: shippingAddress
            })
        });

        if (!orderResponse.ok) {
            throw new Error('Failed to create order');
        }

        const orderData = await orderResponse.json();
        currentOrderId = orderData.orderId;

        // Process payment based on method
        switch(selectedPaymentMethod) {
            case 'stripe':
                await processStripePayment(currentOrderId, cartTotal);
                break;
            case 'razorpay':
                await processRazorpayPayment(currentOrderId, cartTotal);
                break;
            case 'cod':
                // Direct order confirmation for COD
                alert('✅ Order placed! Cash on Delivery selected.');
                showOrders();
                break;
            case 'credit':
            case 'debit':
                // Mock payment processing
                alert('Payment processing...');
                setTimeout(() => {
                    alert('✅ Payment successful!');
                    showOrders();
                }, 2000);
                break;
            default:
                alert('Payment method not implemented');
        }
    } catch (error) {
        console.error('Payment error:', error);
        alert('Error: ' + error.message);
    }
}

// ========== INVOICE & DOWNLOAD ==========

async function downloadInvoice(orderId) {
    try {
        const token = localStorage.getItem('auth_token');
        const response = await fetch(`/api/invoices/${orderId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to download invoice');
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice-${orderId}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    } catch (error) {
        console.error('Error downloading invoice:', error);
        alert('Failed to download invoice');
    }
}

// ========== REFUND REQUEST ==========

async function requestRefund(orderId) {
    const reason = prompt('Enter refund reason:');
    if (!reason) return;

    try {
        const token = localStorage.getItem('auth_token');
        const response = await fetch('/api/payments/refund', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                orderId: orderId,
                reason: reason,
                gateway: localStorage.getItem(`order_${orderId}_gateway`) || 'STRIPE'
            })
        });

        if (response.ok) {
            alert('✅ Refund request submitted successfully');
            showOrders();
        } else {
            alert('Failed to process refund request');
        }
    } catch (error) {
        console.error('Refund error:', error);
        alert('Error: ' + error.message);
    }
}

// ========== INITIALIZE ON PAGE LOAD ==========

window.addEventListener('DOMContentLoaded', () => {
    // Load Stripe and Razorpay scripts
    loadStripeScript();
    loadRazorpayScript();
    
    // Initialize payment gateways
    setTimeout(initializePaymentGateways, 1000);
});

// Load Stripe script
function loadStripeScript() {
    const script = document.createElement('script');
    script.src = 'https://js.stripe.com/v3/';
    document.head.appendChild(script);
}

// Load Razorpay script
function loadRazorpayScript() {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    document.head.appendChild(script);
}

// ========== PAYMENT UTILITY FUNCTIONS ==========

async function fetchCart() {
    const token = localStorage.getItem('auth_token');
    const response = await fetch('/api/cart', {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    });
    
    if (!response.ok) return [];
    return await response.json();
}

function showAuthSection() {
    document.getElementById('auth-section').style.display = 'block';
    document.getElementById('products-section').style.display = 'none';
    document.getElementById('cart-section').style.display = 'none';
    document.getElementById('payment-section').style.display = 'none';
}

function showProducts() {
    document.getElementById('auth-section').style.display = 'none';
    document.getElementById('products-section').style.display = 'block';
    document.getElementById('cart-section').style.display = 'none';
    document.getElementById('payment-section').style.display = 'none';
}

function showCart() {
    document.getElementById('auth-section').style.display = 'none';
    document.getElementById('products-section').style.display = 'none';
    document.getElementById('cart-section').style.display = 'block';
    document.getElementById('payment-section').style.display = 'none';
}

function proceedToPayment() {
    document.getElementById('auth-section').style.display = 'none';
    document.getElementById('products-section').style.display = 'none';
    document.getElementById('cart-section').style.display = 'none';
    document.getElementById('payment-section').style.display = 'block';
    window.scrollTo(0, 0);
}

function showOrders() {
    document.getElementById('auth-section').style.display = 'none';
    document.getElementById('products-section').style.display = 'none';
    document.getElementById('cart-section').style.display = 'none';
    document.getElementById('payment-section').style.display = 'none';
    document.getElementById('orders-section').style.display = 'block';
    loadUserOrders();
}
