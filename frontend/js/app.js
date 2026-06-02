// API Configuration - uses current host automatically (localhost for dev, EC2 IP for production)
const API_URL = `${window.location.protocol}//${window.location.hostname}:${window.location.port || (window.location.protocol === 'https:' ? 443 : 80)}/api`;
let authToken = localStorage.getItem('authToken');
let currentUserId = localStorage.getItem('userId');
let loyaltyPoints = localStorage.getItem('loyaltyPoints') ? parseInt(localStorage.getItem('loyaltyPoints')) : 0;
let wishlist = JSON.parse(localStorage.getItem('wishlist') || '[]');
let selectedPaymentMethod = null;
let currentSortOption = 'name';
let currentFilters = {
    priceMin: 0,
    priceMax: 100000,
    rating: '',
    inStock: false,
    category: ''
};

function setAdminNavVisibility(isAdmin) {
    const adminLink = document.getElementById('admin-link');

    if (adminLink) {
        if (isAdmin) {
            adminLink.classList.remove('hidden');
            adminLink.style.display = 'inline';
        } else {
            adminLink.classList.add('hidden');
            adminLink.style.display = 'none';
        }
    }
}

// Currency formatting (Indian Rupees)
function formatPrice(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
}

// ====== Section Visibility ======
function hideAllSections() {
    document.getElementById('auth-section').style.display = 'none';
    document.getElementById('products-section').style.display = 'none';
    document.getElementById('wishlist-section').style.display = 'none';
    document.getElementById('cart-section').style.display = 'none';
    document.getElementById('payment-section').style.display = 'none';
    document.getElementById('orders-section').style.display = 'none';
    document.getElementById('dashboard-section').style.display = 'none';
    document.getElementById('admin-section').style.display = 'none';
}

function showAuth() {
    hideAllSections();
    document.getElementById('navbar').style.display = 'none';
    document.getElementById('auth-section').style.display = 'flex';
}

function showProducts() {
    hideAllSections();
    document.getElementById('navbar').style.display = 'block';
    document.getElementById('products-section').style.display = 'block';
    loadProducts();
}

// ✅ FAST Tab Switching with no animations
function switchAuthTab(tab) {
    try {
        const loginForm = document.getElementById('login-form-tab');
        const signupForm = document.getElementById('signup-form-tab');
        const loginBtn = document.getElementById('login-tab-btn');
        const signupBtn = document.getElementById('signup-tab-btn');

        if (!loginForm || !signupForm) return; // Safety check

        if (tab === 'login') {
            // Hide signup, show login
            signupForm.style.display = 'none';
            signupForm.classList.add('hidden');
            loginForm.style.display = 'block';
            loginForm.classList.remove('hidden');
            loginBtn.classList.add('active');
            signupBtn.classList.remove('active');
            // Focus email field
            setTimeout(() => document.getElementById('login-email')?.focus(), 100);
        } else if (tab === 'signup') {
            // Hide login, show signup
            loginForm.style.display = 'none';
            loginForm.classList.add('hidden');
            signupForm.style.display = 'block';
            signupForm.classList.remove('hidden');
            loginBtn.classList.remove('active');
            signupBtn.classList.add('active');
            // Focus username field
            setTimeout(() => document.getElementById('register-username')?.focus(), 100);
        }
    } catch (error) {
        console.error('Tab switch error:', error);
    }
}

function showWishlist() {
    hideAllSections();
    document.getElementById('navbar').style.display = 'block';
    document.getElementById('wishlist-section').style.display = 'block';
    displayWishlist();
}

function showCart() {
    hideAllSections();
    document.getElementById('navbar').style.display = 'block';
    document.getElementById('cart-section').style.display = 'block';
    loadCart();
}

function showOrders() {
    hideAllSections();
    document.getElementById('navbar').style.display = 'block';
    document.getElementById('orders-section').style.display = 'block';
    loadOrders();
}

function showDashboard() {
    hideAllSections();
    document.getElementById('navbar').style.display = 'block';
    document.getElementById('dashboard-section').style.display = 'block';
    loadUserDashboard();
}

function showPaymentSection() {
    hideAllSections();
    document.getElementById('navbar').style.display = 'block';
    document.getElementById('payment-section').style.display = 'block';
}

// Initialize app
// ✅ FAST Initialization - No delays, no animations
document.addEventListener('DOMContentLoaded', () => {
    try {
        // Set up price range listener (optional)
        const priceMin = document.getElementById('price-min');
        if (priceMin) {
            priceMin.addEventListener('input', (e) => {
                const priceDisplay = document.getElementById('price-display');
                if (priceDisplay) {
                    priceDisplay.value = '₹' + e.target.value;
                }
            });
        }
        
        // ✅ Check stored auth IMMEDIATELY
        const stored_token = localStorage.getItem('authToken');
        const stored_userId = localStorage.getItem('userId');
        const stored_email = localStorage.getItem('user_email');
        
        if (stored_token && stored_userId) {
            // ✅ User IS logged in - go straight to products
            authToken = stored_token;
            currentUserId = stored_userId;
            console.log('✅ Restoring login for user:', stored_email);
            showProducts();
            updateUserMenu();
            updateLoyaltyBadge();
            
            // ✅ Show admin link if admin
            if (stored_userId == 1) {
                setAdminNavVisibility(true);
            } else {
                setAdminNavVisibility(false);
            }
        } else {
            // ✅ Not logged in - show auth page
            console.log('⏳ No auth found, showing login page');
            showAuth();
            // Make sure login tab is active
            switchAuthTab('login');
        }
    } catch (error) {
        console.error('Init error:', error);
        showAuth();
    }
});

// ====== Authentication ======

// ✅ FAST Register Function
async function register() {
    const username = document.getElementById('register-username')?.value?.trim() || '';
    const email = document.getElementById('register-email')?.value?.trim() || '';
    const password = document.getElementById('register-password')?.value || '';
    const fullName = document.getElementById('register-fullname')?.value?.trim() || '';

    // Validation
    if (!username || !email || !password || !fullName) {
        alert('⚠️ Please fill in all fields');
        return;
    }
    if (password.length < 6) {
        alert('⚠️ Password must be at least 6 characters');
        return;
    }
    if (!email.includes('@')) {
        alert('⚠️ Please enter a valid email');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/users/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password, full_name: fullName })
        });

        const data = await response.json();

        if (response.ok) {
            console.log('✅ Registration successful');
            alert('✅ Registration successful! Please login with your email and password.');
            // Clear form immediately
            document.getElementById('register-username').value = '';
            document.getElementById('register-email').value = '';
            document.getElementById('register-password').value = '';
            document.getElementById('register-fullname').value = '';
            // Switch to login
            switchAuthTab('login');
        } else {
            alert(`❌ Registration failed: ${data.error || 'Unknown error'}`);
        }
    } catch (error) {
        console.error('Register error:', error);
        alert('❌ Registration error: ' + error.message);
    }
}

// ✅ FAST Login Function with Admin Detection
async function login() {
    const email = document.getElementById('login-email')?.value?.trim() || '';
    const password = document.getElementById('login-password')?.value || '';

    // Validation
    if (!email || !password) {
        alert('⚠️ Please enter email and password');
        return;
    }

    try {
        console.log('🔐 Logging in:', email);
        const response = await fetch(`${API_URL}/users/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();
        
        if (response.ok && data.token) {
            // ✅ Set auth immediately
            authToken = data.token;
            currentUserId = data.userId;
            
            // ✅ Check if ADMIN (ID 1 = admin, others = customer)
            const isAdmin = data.userId == 1; // Admin has ID 1
            localStorage.setItem('userRole', isAdmin ? 'admin' : 'customer');
            localStorage.setItem('isAdmin', isAdmin ? 'true' : 'false');
            
            // ✅ Save to localStorage
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('userId', currentUserId);
            localStorage.setItem('user_email', email);
            
            console.log('✅ Login successful! Role:', isAdmin ? 'ADMIN' : 'CUSTOMER');
            
            // ✅ Clear form fast
            document.getElementById('login-email').value = '';
            document.getElementById('login-password').value = '';
            
            // ✅ Navigate
            showProducts();
            updateUserMenu();
            updateLoyaltyBadge();
            
            // ✅ Show or hide admin panel
            setAdminNavVisibility(isAdmin);
            console.log(isAdmin ? '🔐 Admin access granted' : '👤 Customer access - Admin hidden');
        } else {
            console.error('Login failed:', data);
            const msg = document.getElementById('login-message');
            if (msg) {
                msg.innerHTML = `<div class="message invalid-login">❌ ${data.error || 'Invalid email or password'}</div>`;
                document.getElementById('login-password')?.focus();
            } else {
                alert(`❌ Login failed: ${data.error || 'Invalid credentials'}`);
            }
        }
    } catch (error) {
        console.error('Login error:', error);
        const msg = document.getElementById('login-message');
        if (msg) {
            msg.innerHTML = `<div class="message invalid-login">❌ Login error: ${error.message}</div>`;
            document.getElementById('login-password')?.focus();
        } else {
            alert('❌ Login error: ' + error.message);
        }
    }
}

function logout() {
    authToken = null;
    currentUserId = null;
    localStorage.removeItem('authToken');
    localStorage.removeItem('userId');
    localStorage.removeItem('user_email');
    showAuth();
}

function updateUserMenu() {
    const userMenu = document.getElementById('user-menu');
    if (authToken && currentUserId) {
        userMenu.innerHTML = '<a href="#" onclick="logout()" style="color: #ff6b6b; font-weight: 700;">🚪 Logout</a>';
    }
}

function updateLoyaltyBadge() {
    const badge = document.getElementById('loyalty-badge');
    if (badge) {
        badge.textContent = '💎 Points: ' + loyaltyPoints;
    }
}

let allProducts = [];

async function loadProducts() {
    try {
        const response = await fetch('/api/products');
        const products = await response.json();
        allProducts = products;
        displayProducts(products);
    } catch (error) {
        console.error('Error loading products:', error);
        document.getElementById('products-list').innerHTML = '<p style="text-align: center; color: #ff6b6b; font-weight: 700;">❌ Failed to load products</p>';
    }
}

function applyFiltersToProducts(products) {
    return products.filter(p => {
        if (currentFilters.priceMin && p.price < currentFilters.priceMin) return false;
        if (currentFilters.priceMax && p.price > currentFilters.priceMax) return false;
        if (currentFilters.rating && p.rating < parseFloat(currentFilters.rating)) return false;
        if (currentFilters.inStock && p.stock <= 0) return false;
        if (currentFilters.category && p.category !== currentFilters.category) return false;
        return true;
    });
}

function sortProducts(products, sortOption) {
    const sorted = [...products];
    
    switch (sortOption) {
        case 'price-low':
            sorted.sort((a, b) => a.price - b.price);
            break;
        case 'price-high':
            sorted.sort((a, b) => b.price - a.price);
            break;
        case 'rating':
            sorted.sort((a, b) => b.rating - a.rating);
            break;
        case 'newest':
            sorted.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            break;
        default:
            sorted.sort((a, b) => a.name.localeCompare(b.name));
    }
    
    return sorted;
}

function displayProducts(products) {
    const productsList = document.getElementById('products-list');
    if (!productsList) {
        console.error('products-list element not found');
        return;
    }

    productsList.innerHTML = '';

    if (!products || products.length === 0) {
        productsList.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 2rem; color: #999;">No products available</p>';
        return;
    }

    products.forEach(product => {
        const isInWishlist = wishlist.some(item => item.id === product.id);
        const stockStatus = product.stock > 0 ? `📦 ${product.stock} in stock` : '❌ Out of stock';
        
        const card = document.createElement('div');
        card.className = 'product-card';
        card.setAttribute('data-product-id', product.id);
        
        card.innerHTML = `
            <img src="${product.image_url}" alt="${product.name}" class="product-image" onerror="this.src='https://via.placeholder.com/200?text=${encodeURIComponent(product.name)}'">
            <h3>${product.name}</h3>
            <p style="font-size: 0.85rem; color: #666; min-height: 2em;">${product.description || ''}</p>
            <div class="product-rating">⭐ ${product.rating || 0} (${product.reviews || 0} reviews)</div>
            <div class="product-price">${formatPrice(product.price)}</div>
            <div style="font-size: 0.85rem; color: #666; margin-bottom: 0.5rem;">${stockStatus}</div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;">
                <button onclick="addToCart(${product.id})" class="btn-primary" ${product.stock <= 0 ? 'disabled' : ''}>🛒 Add to Cart</button>
                <button onclick="toggleWishlist(${product.id})" class="wishlist-btn ${isInWishlist ? 'added' : ''}" style="width: 100%;">❤️ ${isInWishlist ? 'Wishlist' : 'Add'}</button>
            </div>
        `;
        
        productsList.appendChild(card);
    });
}

// ====== Filter Functions ======

function applyFilters() {
    let filtered = [...allProducts];
    
    // Apply price filter
    const priceMin = parseInt(document.getElementById('price-min')?.value || 0);
    const priceMax = parseInt(document.getElementById('price-max')?.value || 100000);
    filtered = filtered.filter(p => p.price >= priceMin && p.price <= priceMax);
    
    // Apply rating filter
    const ratingFilter = document.getElementById('rating-filter')?.value;
    if (ratingFilter) {
        filtered = filtered.filter(p => p.rating >= parseFloat(ratingFilter));
    }
    
    // Apply stock filter
    const inStockOnly = document.getElementById('in-stock')?.checked;
    if (inStockOnly) {
        filtered = filtered.filter(p => p.stock > 0);
    }
    
    // Apply category filter
    const categoryFilter = document.getElementById('category-filter')?.value;
    if (categoryFilter) {
        filtered = filtered.filter(p => p.category === categoryFilter);
    }
    
    // Apply sorting
    const sortBy = document.getElementById('sort-by')?.value || 'name';
    filtered = sortProducts(filtered, sortBy);
    
    displayProducts(filtered);
}

function resetFilters() {
    // Reset all filter values
    const priceMin = document.getElementById('price-min');
    const priceDisplay = document.getElementById('price-display');
    const ratingFilter = document.getElementById('rating-filter');
    const inStock = document.getElementById('in-stock');
    const categoryFilter = document.getElementById('category-filter');
    const sortBy = document.getElementById('sort-by');
    
    if (priceMin) priceMin.value = 0;
    if (priceDisplay) priceDisplay.value = '₹0';
    if (ratingFilter) ratingFilter.value = '';
    if (inStock) inStock.checked = false;
    if (categoryFilter) categoryFilter.value = '';
    if (sortBy) sortBy.value = 'name';
    
    displayProducts(allProducts);
}

function searchProducts() {
    const searchTerm = document.getElementById('search-input')?.value.toLowerCase() || '';
    
    if (!searchTerm) {
        displayProducts(allProducts);
        return;
    }
    
    const filtered = allProducts.filter(p => 
        p.name.toLowerCase().includes(searchTerm) || 
        p.description.toLowerCase().includes(searchTerm) ||
        p.category.toLowerCase().includes(searchTerm)
    );
    
    displayProducts(filtered);
}

// ====== Wishlist ======

function toggleWishlist(productId) {
    const index = wishlist.findIndex(item => item.id === productId);
    
    if (index > -1) {
        wishlist.splice(index, 1);
    } else {
        const product = document.querySelector(`[data-product-id="${productId}"]`);
        wishlist.push({ id: productId, addedAt: new Date() });
    }
    
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
    loadProducts(); // Refresh to show updated button states
}

function addToWishlist(productId) {
    const index = wishlist.findIndex(item => item.id === productId);
    
    if (index === -1) {
        wishlist.push({ id: productId, addedAt: new Date() });
        alert('✅ Added to wishlist!');
    } else {
        wishlist.splice(index, 1);
        alert('❌ Removed from wishlist');
    }
    
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
    // Refresh product display to update button states
    if (allProducts && allProducts.length > 0) {
        displayProducts(allProducts);
    }
}

function displayWishlist() {
    if (wishlist.length === 0) {
        document.getElementById('wishlist-items').innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 2rem; color: #999;">Your wishlist is empty</p>';
        return;
    }
    
    // Fetch products and filter by wishlist
    fetch(`${API_URL}/products`)
        .then(r => r.json())
        .then(products => {
            const wishlistProducts = products.filter(p => wishlist.some(w => w.id === p.id));
            const list = document.getElementById('wishlist-items');
            list.innerHTML = '';
            
            wishlistProducts.forEach(product => {
                const card = document.createElement('div');
                card.className = 'product-card';
                card.innerHTML = `
                    <img src="${product.image_url}" alt="${product.name}" class="product-image">
                    <h3>${product.name}</h3>
                    <p>${product.description}</p>
                    <div class="product-rating">⭐ ${product.rating}</div>
                    <div class="product-price">${formatPrice(product.price)}</div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;">
                        <button onclick="addToCart(${product.id})" class="btn-primary">Add to Cart</button>
                        <button onclick="toggleWishlist(${product.id})" class="wishlist-item-btn added" style="width: 100%;">Remove</button>
                    </div>
                `;
                list.appendChild(card);
            });
        });
}

// ====== Cart ======

async function addToCart(productId) {
    if (!authToken) {
        alert('Please login first');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/cart`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ productId, quantity: 1 })
        });

        if (response.ok) {
            alert('Item added to cart!');
            updateCartCount();
        } else {
            const error = await response.json();
            alert(`Error: ${error.error}`);
        }
    } catch (error) {
        alert('Failed to add to cart: ' + error.message);
    }
}

async function loadCart() {
    if (!authToken) return;

    try {
        const response = await fetch(`${API_URL}/cart`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const cartItems = await response.json();
        displayCart(cartItems);
    } catch (error) {
        alert('Failed to load cart: ' + error.message);
    }
}

function displayCart(cartItems) {
    const cartDiv = document.getElementById('cart-items');

    cartDiv.innerHTML = '';
    let subtotal = 0;

    if (cartItems.length === 0) {
        cartDiv.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 2rem;">Your cart is empty</p>';
        document.getElementById('subtotal-amount').textContent = '0';
        document.getElementById('loyalty-discount').textContent = '0';
        document.getElementById('cart-total').textContent = '0';
        return;
    }

    cartItems.forEach(item => {
        const itemTotal = item.price * item.quantity;
        subtotal += itemTotal;

        const itemDiv = document.createElement('div');
        itemDiv.className = 'cart-item';
        itemDiv.innerHTML = `
            <div class="cart-item-info">
                <h4>${item.name}</h4>
                <div class="cart-item-price">${formatPrice(item.price)}</div>
            </div>
            <div class="cart-item-quantity">
                <button onclick="updateCartQuantity(${item.product_id}, ${item.quantity - 1})">-</button>
                <span>${item.quantity}</span>
                <button onclick="updateCartQuantity(${item.product_id}, ${item.quantity + 1})">+</button>
            </div>
            <div>${formatPrice(itemTotal)}</div>
            <button class="cart-item-remove" onclick="removeFromCart(${item.product_id})">Remove</button>
        `;
        cartDiv.appendChild(itemDiv);
    });

    // Calculate loyalty discount (10% off per 500 points)
    const loyaltyDiscount = Math.floor(loyaltyPoints / 500) * (subtotal * 0.1);
    const finalTotal = subtotal - loyaltyDiscount;
    
    document.getElementById('subtotal-amount').textContent = subtotal;
    document.getElementById('loyalty-discount').textContent = Math.round(loyaltyDiscount);
    document.getElementById('cart-total').textContent = Math.round(finalTotal);
}

async function updateCartQuantity(productId, quantity) {
    if (quantity < 1) {
        removeFromCart(productId);
        return;
    }

    try {
        const response = await fetch(`${API_URL}/cart/${productId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ quantity })
        });

        if (response.ok) {
            loadCart();
            updateCartCount();
        }
    } catch (error) {
        alert('Failed to update cart: ' + error.message);
    }
}

async function removeFromCart(productId) {
    try {
        const response = await fetch(`${API_URL}/cart/${productId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (response.ok) {
            loadCart();
            updateCartCount();
        }
    } catch (error) {
        alert('Failed to remove from cart: ' + error.message);
    }
}

async function updateCartCount() {
    if (!authToken) return;

    try {
        const response = await fetch(`${API_URL}/cart`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const cartItems = await response.json();
        document.getElementById('cart-count').textContent = cartItems.length;
    } catch (error) {
        console.error('Failed to update cart count:', error);
    }
}

async function checkout() {
    alert('Checkout function is now in Proceed to Payment step');
}

function proceedToPayment() {
    const shippingAddress = document.getElementById('shipping-address').value;
    
    if (!shippingAddress) {
        alert('Please enter shipping address');
        return;
    }
    
    showPaymentSection();
}

// ====== Payment Methods ======

function selectPayment(method) {
    selectedPaymentMethod = method;
    document.getElementById(`payment-${method}`).checked = true;
    
    // Hide all detail sections
    document.getElementById('card-details').style.display = 'none';
    document.getElementById('upi-details').style.display = 'none';
    
    // Show relevant details section
    if (method === 'credit' || method === 'debit') {
        document.getElementById('card-details').style.display = 'block';
    } else if (method === 'upi') {
        document.getElementById('upi-details').style.display = 'block';
    }
    
    updatePaymentSummary();
}

function updatePaymentSummary() {
    const cartTotal = document.getElementById('cart-total');
    if (cartTotal) {
        document.getElementById('payment-amount').textContent = cartTotal.textContent;
    }
    
    const paymentMethods = {
        credit: '💳 Credit Card',
        debit: '🏦 Debit Card',
        upi: '📱 UPI',
        wallet: '💰 Digital Wallet',
        cod: '🚚 Cash on Delivery'
    };
    
    if (selectedPaymentMethod) {
        document.getElementById('payment-method-display').textContent = paymentMethods[selectedPaymentMethod];
    }
}

async function completePayment() {
    if (!selectedPaymentMethod) {
        alert('Please select a payment method');
        return;
    }
    
    // Validate payment details based on method
    if (selectedPaymentMethod === 'credit' || selectedPaymentMethod === 'debit') {
        const cardNumber = document.getElementById('card-number').value;
        const cardExpiry = document.getElementById('card-expiry').value;
        const cardCVV = document.getElementById('card-cvv').value;
        
        if (!cardNumber || !cardExpiry || !cardCVV) {
            alert('Please enter valid card details');
            return;
        }
        
        if (cardNumber.length !== 16) {
            alert('Card number must be 16 digits');
            return;
        }
        
        if (cardCVV.length !== 3) {
            alert('CVV must be 3 digits');
            return;
        }
    } else if (selectedPaymentMethod === 'upi') {
        const upiId = document.getElementById('upi-id').value;
        if (!upiId || !upiId.includes('@')) {
            alert('Please enter a valid UPI ID (e.g., username@bank)');
            return;
        }
    }
    
    // Process payment
    const shippingAddress = document.getElementById('shipping-address').value;
    
    try {
        const response = await fetch(`${API_URL}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ 
                shippingAddress,
                paymentMethod: selectedPaymentMethod,
                loyaltyPointsUsed: 0,
                couponCode: appliedCoupon ? appliedCoupon.code : null
            })
        });

        const data = await response.json();

        if (response.ok) {
            // Award loyalty points (2 points per 100 rupees)
            const pointsEarned = Math.floor(data.totalPrice / 100) * 2;
            loyaltyPoints += pointsEarned;
            localStorage.setItem('loyaltyPoints', loyaltyPoints);
            updateLoyaltyBadge();
            
            alert(`✅ Order Confirmed!\n\nOrder ID: ${data.orderId}\nAmount: ${formatPrice(data.totalPrice)}\nPayment Method: ${selectedPaymentMethod.toUpperCase()}\nPoints Earned: ${pointsEarned}💎`);
            
            // Reset form and go back to products
            document.getElementById('shipping-address').value = '';
            selectedPaymentMethod = null;
            showOrders();
        } else {
            alert(`Error: ${data.error}`);
        }
    } catch (error) {
        alert('Payment failed: ' + error.message);
    }
}

// ====== Orders ======

async function loadOrders() {
    if (!authToken) return;

    try {
        const response = await fetch(`${API_URL}/orders`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const orders = await response.json();
        displayOrders(orders);
    } catch (error) {
        alert('Failed to load orders: ' + error.message);
    }
}

function displayOrders(orders) {
    const ordersList = document.getElementById('orders-list');
    ordersList.innerHTML = '';

    if (orders.length === 0) {
        ordersList.innerHTML = '<p>No orders yet</p>';
        return;
    }

    orders.forEach(order => {
        const orderDiv = document.createElement('div');
        orderDiv.className = 'order-item';
        const date = new Date(order.created_at).toLocaleDateString();
        orderDiv.innerHTML = `
            <h4>Order #${order.id}</h4>
            <p>Date: ${date}</p>
            <p>Total: $${order.total_price}</p>
            <span class="order-status ${order.status}">${order.status}</span>
        `;
        ordersList.appendChild(orderDiv);
    });
}

// Update cart count on page load
window.addEventListener('load', updateCartCount);

// ====== Dashboard ======

async function showDashboard() {
    if (!authToken) {
        alert('Please login first');
        return;
    }
    hideAllSections();
    document.getElementById('dashboard-section').style.display = 'block';
    loadUserDashboard();
}

async function loadUserDashboard() {
    if (!authToken) return;

    try {
        const response = await fetch(`${API_URL}/dashboard/user`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const data = await response.json();

        // Update stats
        document.getElementById('stat-orders').textContent = data.stats.totalOrders;
        document.getElementById('stat-spent').textContent = formatPrice(data.stats.totalSpent);
        document.getElementById('stat-cart').textContent = data.stats.cartItems;
        document.getElementById('stat-loyalty').textContent = loyaltyPoints + '💎';
        document.getElementById('current-points').textContent = loyaltyPoints;

        // Update loyalty progress bar
        const progressPercent = Math.min((loyaltyPoints / 1000) * 100, 100);
        const progressBar = document.getElementById('loyalty-progress');
        if (progressBar) {
            progressBar.style.setProperty('--progress', progressPercent + '%');
        }

        // Display recent orders
        const ordersDiv = document.getElementById('dashboard-orders');
        if (data.recentOrders.length === 0) {
            ordersDiv.innerHTML = '<p>No orders yet. Start shopping!</p>';
        } else {
            ordersDiv.innerHTML = data.recentOrders.map(order => `
                <div class="order-item" style="margin-bottom: 0.75rem;">
                    <strong>Order #${order.id}</strong> - 
                    <span class="order-status ${order.status}">${order.status}</span>
                    <br>
                    <small>${formatPrice(order.total_price)}</small>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Failed to load dashboard:', error);
    }
}

async function loadAdminStats() {
    if (!authToken) {
        alert('Please login first');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/dashboard/admin`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const data = await response.json();
        const adminStatsDiv = document.getElementById('admin-stats');
        
        // Build admin dashboard HTML
        let html = '';
        
        // Main stats
        html += `
            <div class="admin-stats-grid">
                <div class="admin-stat">
                    <div class="admin-stat-label">💰 Total Revenue</div>
                    <div class="admin-stat-value">${formatPrice(data.stats.totalRevenue)}</div>
                </div>
                <div class="admin-stat">
                    <div class="admin-stat-label">📦 Total Orders</div>
                    <div class="admin-stat-value">${data.stats.totalOrders}</div>
                </div>
                <div class="admin-stat">
                    <div class="admin-stat-label">👥 Customers</div>
                    <div class="admin-stat-value">${data.stats.totalCustomers}</div>
                </div>
                <div class="admin-stat">
                    <div class="admin-stat-label">🏷️ Products</div>
                    <div class="admin-stat-value">${data.stats.totalProducts}</div>
                </div>
            </div>
        `;
        
        // Category Breakdown
        html += '<h4 style="margin-top: 1.5rem; margin-bottom: 0.5rem;">📂 Category Breakdown</h4>';
        html += '<div class="category-breakdown">';
        Object.entries(data.categoryBreakdown).forEach(([category, count]) => {
            html += `
                <div class="category-item">
                    <span class="category-name">${category}</span>
                    <span class="category-count">${count} products</span>
                </div>
            `;
        });
        html += '</div>';
        
        // Order Status Breakdown
        html += '<h4 style="margin-top: 1.5rem; margin-bottom: 0.5rem;">📊 Order Status</h4>';
        html += '<div class="order-status-breakdown">';
        html += `<div class="status-badge status-pending">⏳ Pending<br>${data.orderStatusBreakdown.pending}</div>`;
        html += `<div class="status-badge status-completed">✅ Completed<br>${data.orderStatusBreakdown.completed}</div>`;
        html += `<div class="status-badge status-cancelled">❌ Cancelled<br>${data.orderStatusBreakdown.cancelled}</div>`;
        html += '</div>';
        
        // Low Stock Products
        if (data.lowStockProducts.length > 0) {
            html += '<h4 style="margin-top: 1.5rem; margin-bottom: 0.5rem;">⚠️ Low Stock Products</h4>';
            html += '<div class="low-stock-list">';
            data.lowStockProducts.forEach(product => {
                html += `
                    <div class="low-stock-item">
                        <span class="low-stock-name">${product.name}</span>
                        <span class="low-stock-count">${product.stock} left</span>
                    </div>
                `;
            });
            html += '</div>';
        }
        
        // Top Products
        if (data.topProducts.length > 0) {
            html += '<h4 style="margin-top: 1.5rem; margin-bottom: 0.5rem;">⭐ Top Rated Products</h4>';
            html += '<div class="top-products-grid">';
            data.topProducts.forEach(product => {
                html += `
                    <div class="top-product-card">
                        <strong>${product.name.substring(0, 12)}...</strong>
                        <div class="top-product-rating">★ ${product.rating}</div>
                        <small>${product.reviews} reviews</small>
                    </div>
                `;
            });
            html += '</div>';
        }
        
        adminStatsDiv.innerHTML = html;
        adminStatsDiv.style.display = 'block';
    } catch (error) {
        console.error('Failed to load admin stats:', error);
        alert('Failed to load admin dashboard');
    }
}

// ====== COUPON SYSTEM ======
let appliedCoupon = null;

async function applyCoupon() {
    const couponCode = document.getElementById('coupon-code-input').value.trim();
    if (!couponCode) {
        alert('Please enter a coupon code');
        return;
    }

    try {
        const cartTotal = calculateCartTotal();
        const response = await fetch(`${API_URL}/coupons/validate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ code: couponCode, cartTotal })
        });

        const data = await response.json();

        if (!response.ok) {
            alert('❌ ' + data.error);
            return;
        }

        appliedCoupon = data.coupon;
        document.getElementById('coupon-discount').textContent = data.discount;
        document.getElementById('cart-total').textContent = data.finalAmount;
        document.getElementById('coupon-code-input').value = '';
        
        // Mark coupon as used
        await fetch(`${API_URL}/coupons/use/${couponCode}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            }
        });

        alert('✅ Coupon applied successfully! Discount: ₹' + data.discount);
    } catch (error) {
        console.error('Coupon error:', error);
        alert('Failed to apply coupon');
    }
}

// ====== ADMIN PANEL ======
function showAdminPanel() {
    // Refresh currentUserId from localStorage
    currentUserId = localStorage.getItem('userId');
    const isAdminFlag = localStorage.getItem('isAdmin') === 'true';
    
    if (String(currentUserId) !== '1' && !isAdminFlag) {
        alert('Admin access required. Current user: ' + currentUserId);
        return;
    }
    hideAllSections();
    document.getElementById('admin-section').style.display = 'block';
    setAdminNavVisibility(true);
    loadAdminDashboard();
}

// Open admin products tab and reveal add-product form (useful for quick access)
function openAdminProducts() {
    currentUserId = localStorage.getItem('userId');
    const isAdminFlag = localStorage.getItem('isAdmin') === 'true';
    if (String(currentUserId) !== '1' && !isAdminFlag) {
        alert('Admin access required. Current user: ' + currentUserId);
        return;
    }
    hideAllSections();
    document.getElementById('admin-section').style.display = 'block';
    setAdminNavVisibility(true);
    // Show products tab and ensure form is visible
    try {
        showAdminTab('products');
        const productForm = document.getElementById('product-form');
        if (productForm) productForm.style.display = 'block';
    } catch (e) {
        console.error('openAdminProducts error:', e);
    }
}

function showAdminTab(tabName, clickedBtn = null) {
    // Hide all tabs
    document.querySelectorAll('.admin-tab-content').forEach(tab => {
        tab.style.display = 'none';
    });
    
    // Deactivate all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab and activate button
    const targetTab = document.getElementById('admin-' + tabName + '-tab');
    if (targetTab) {
        targetTab.style.display = 'block';
    }
    if (clickedBtn && clickedBtn.classList) {
        clickedBtn.classList.add('active');
    } else {
        const matchingBtn = document.querySelector(`.admin-tabs .tab-btn[onclick*=\"${tabName}\"]`);
        if (matchingBtn) matchingBtn.classList.add('active');
    }
    
    // Load tab data
    if (tabName === 'products') {
        // Ensure the add-product form is visible for quick access
        const productForm = document.getElementById('product-form');
        if (productForm) productForm.style.display = 'block';
        loadAdminProducts();
        displayUploadedImages();
    } else if (tabName === 'orders') {
        loadAdminOrders();
    } else if (tabName === 'coupons') {
        loadAdminCoupons();
    }
}

async function loadAdminDashboard() {
    try {
        const response = await fetch(`${API_URL}/admin/stats`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (!response.ok) throw new Error('Failed to load dashboard');

        const data = await response.json();
        const overview = document.getElementById('admin-overview');

        let html = '<div class="admin-stats-overview">';
        html += `<div class="admin-stat-card"><div class="admin-stat-card-label">Total Revenue</div><div class="admin-stat-card-value">₹${data.stats.totalRevenue.toLocaleString()}</div></div>`;
        html += `<div class="admin-stat-card"><div class="admin-stat-card-label">Total Orders</div><div class="admin-stat-card-value">${data.stats.totalOrders}</div></div>`;
        html += `<div class="admin-stat-card"><div class="admin-stat-card-label">Total Customers</div><div class="admin-stat-card-value">${data.stats.totalCustomers}</div></div>`;
        html += `<div class="admin-stat-card"><div class="admin-stat-card-label">Products</div><div class="admin-stat-card-value">${data.stats.totalProducts}</div></div>`;
        html += '</div>';
        
        overview.innerHTML = html;
    } catch (error) {
        console.error('Dashboard error:', error);
    }
}

async function loadAdminProducts() {
    try {
        const response = await fetch(`${API_URL}/admin/products`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (!response.ok) throw new Error('Failed to load products');

        const products = await response.json();
        const container = document.getElementById('products-list-admin');

        let html = '<div class="admin-table"><div class="admin-table-header"><div>Name</div><div>Price</div><div>Stock</div><div>Category</div><div>Actions</div></div>';
        
        products.forEach(p => {
            html += `<div class="admin-table-row">
                <div>${p.name}</div>
                <div>₹${p.price}</div>
                <div>${p.stock}</div>
                <div>${p.category}</div>
                <div>
                    <button onclick="deleteProduct(${p.id})" class="btn-admin" style="background: #ff6b6b; padding: 0.5rem 1rem; font-size: 0.9rem; width: auto;">Delete</button>
                </div>
            </div>`;
        });
        
        html += '</div>';
        container.innerHTML = html;
    } catch (error) {
        console.error('Products error:', error);
    }
}

async function loadAdminOrders() {
    try {
        const response = await fetch(`${API_URL}/admin/orders`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (!response.ok) throw new Error('Failed to load orders');

        const orders = await response.json();
        const container = document.getElementById('orders-list-admin');

        let html = '<div class="admin-table"><div class="admin-table-header"><div>Order ID</div><div>Amount</div><div>Status</div><div>Customer</div><div>Actions</div></div>';
        
        orders.forEach(o => {
            html += `<div class="admin-table-row">
                <div>#${o.id}</div>
                <div>₹${o.total_price}</div>
                <div><span class="order-status ${o.status}">${o.status.toUpperCase()}</span></div>
                <div>User ${o.user_id}</div>
                <div>
                    <select onchange="updateOrderStatus(${o.id}, this.value)" style="padding: 0.5rem; border-radius: 6px;">
                        <option value="${o.status}">${o.status}</option>
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                </div>
            </div>`;
        });
        
        html += '</div>';
        container.innerHTML = html;
    } catch (error) {
        console.error('Orders error:', error);
    }
}

async function loadAdminCoupons() {
    try {
        const response = await fetch(`${API_URL}/admin/coupons`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (!response.ok) throw new Error('Failed to load coupons');

        const coupons = await response.json();
        const container = document.getElementById('coupons-list-admin');

        let html = '<div class="admin-table"><div class="admin-table-header"><div>Code</div><div>Discount</div><div>Min Amount</div><div>Used</div><div>Status</div></div>';
        
        coupons.forEach(c => {
            html += `<div class="admin-table-row">
                <div><strong>${c.code}</strong></div>
                <div>${c.discountType === 'percentage' ? c.discountValue + '%' : '₹' + c.discountValue}</div>
                <div>₹${c.minAmount}</div>
                <div>${c.usedCount}/${c.maxUses}</div>
                <div><span class="order-status ${c.active ? 'completed' : 'cancelled'}">${c.active ? 'Active' : 'Inactive'}</span></div>
            </div>`;
        });
        
        html += '</div>';
        container.innerHTML = html;
    } catch (error) {
        console.error('Coupons error:', error);
    }
}

// ====== AWS S3 IMAGE UPLOAD ======

let uploadedImages = JSON.parse(localStorage.getItem('uploadedImages') || '[]');

function previewImage(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const preview = document.getElementById('image-preview');
        const img = document.getElementById('preview-img');
        const fileInfo = document.getElementById('file-info');
        
        img.src = e.target.result;
        
        // Show file info
        const fileSize = (file.size / 1024 / 1024).toFixed(2); // Convert to MB
        fileInfo.textContent = `📁 ${file.name} (${fileSize} MB)`;
        
        preview.style.display = 'block';
    };
    reader.readAsDataURL(file);
}

async function uploadProductImage() {
    try {
        const imageInput = document.getElementById('product-image');
        const productName = document.getElementById('product-name').value;
        const price = document.getElementById('product-price').value;
        const category = document.getElementById('product-category').value;
        const description = document.getElementById('product-description').value;
        
        // Validation
        if (!imageInput.files[0]) {
            showUploadStatus('❌ Please select an image', 'error');
            return;
        }
        if (!productName) {
            showUploadStatus('❌ Please enter product name', 'error');
            return;
        }
        if (!price) {
            showUploadStatus('❌ Please enter product price', 'error');
            return;
        }
        if (!category) {
            showUploadStatus('❌ Please select a category', 'error');
            return;
        }
        
        // Show loading state
        document.getElementById('upload-btn-text').style.display = 'none';
        document.getElementById('upload-spinner').style.display = 'inline';
        
        const file = imageInput.files[0];
        const reader = new FileReader();
        
        reader.onload = async function(e) {
            try {
                const base64Data = e.target.result.split(',')[1];
                
                const response = await fetch(`${API_URL}/products/upload-image`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${authToken}`
                    },
                    body: JSON.stringify({
                        imageData: base64Data
                    })
                });
                
                if (!response.ok) {
                    throw new Error('Upload failed');
                }
                
                const data = await response.json();
                const imageUrl = data.imageUrl;

                const productResponse = await fetch(`${API_URL}/admin/products`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${authToken}`
                    },
                    body: JSON.stringify({
                        name: productName,
                        description,
                        price,
                        stock: 1,
                        category,
                        image_url: imageUrl
                    })
                });

                if (!productResponse.ok) {
                    throw new Error('Image uploaded, but product creation failed');
                }
                
                // Store image info
                const imageInfo = {
                    id: Date.now(),
                    name: productName,
                    url: imageUrl,
                    price: price,
                    category: category,
                    description: description,
                    uploadedAt: new Date().toLocaleString()
                };
                
                uploadedImages.unshift(imageInfo);
                localStorage.setItem('uploadedImages', JSON.stringify(uploadedImages));
                
                // Show success
                // Show success with clickable link
                const statusDiv = document.getElementById('upload-status');
                if (statusDiv) {
                    statusDiv.style.display = 'block';
                    statusDiv.className = 'upload-status upload-success';
                    statusDiv.innerHTML = `✅ Image uploaded successfully!<br>🌍 URL: <a href="${imageUrl}" target="_blank" rel="noopener">${imageUrl}</a>`;
                }
                
                // Clear form
                document.getElementById('product-name').value = '';
                document.getElementById('product-price').value = '';
                document.getElementById('product-category').value = '';
                document.getElementById('product-description').value = '';
                document.getElementById('product-image').value = '';
                document.getElementById('image-preview').style.display = 'none';
                
                // Refresh image list
                displayUploadedImages();

                // Refresh public catalog so the uploaded product is visible to customers
                if (typeof loadProducts === 'function') {
                    loadProducts();
                }
                
            } catch (error) {
                showUploadStatus(`❌ Upload failed: ${error.message}`, 'error');
            } finally {
                document.getElementById('upload-btn-text').style.display = 'inline';
                document.getElementById('upload-spinner').style.display = 'none';
            }
        };
        
        reader.readAsDataURL(file);
        
    } catch (error) {
        showUploadStatus(`❌ Error: ${error.message}`, 'error');
    }
}

function showUploadStatus(message, type) {
    const statusDiv = document.getElementById('upload-status');
    statusDiv.innerHTML = message;
    statusDiv.style.display = 'block';
    statusDiv.className = `upload-status upload-${type}`;
    
    // Auto-hide after 5 seconds for success
    if (type === 'success') {
        setTimeout(() => {
            statusDiv.style.display = 'none';
        }, 5000);
    }
}

function displayUploadedImages() {
    const container = document.getElementById('uploaded-images-list');
    
    if (uploadedImages.length === 0) {
        container.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: #999;">No images uploaded yet</p>';
        return;
    }
    
    let html = '';
    uploadedImages.slice(0, 12).forEach(img => {
        html += `
            <div class="uploaded-image-card">
                <img src="${img.url}" alt="${img.name}" onerror="this.src='https://via.placeholder.com/250?text=Image+Failed'">
                <div class="image-card-info">
                    <h5>${img.name}</h5>
                    <p class="price">₹${img.price}</p>
                    <p class="category">${img.category}</p>
                    <p class="uploaded-time">${img.uploadedAt}</p>
                    <div class="image-actions">
                        <a href="${img.url}" target="_blank" rel="noopener" style="flex:1; margin-right:0.5rem; text-align:center; padding:0.5rem; border-radius:6px; background:#fff; border:1px solid rgba(3,10,24,0.04);">🔗 View</a>
                        <button onclick="copyImageUrl('${img.url}')" style="flex: 1; margin-right: 0.5rem;" class="btn-small">📋 Copy URL</button>
                        <button onclick="deleteUploadedImage(${img.id})" style="flex: 1;" class="btn-small btn-danger">🗑️ Delete</button>
                    </div>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

function copyImageUrl(url) {
    navigator.clipboard.writeText(url).then(() => {
        alert('✅ Image URL copied to clipboard!');
    });
}

function deleteUploadedImage(id) {
    if (confirm('Are you sure you want to delete this image?')) {
        uploadedImages = uploadedImages.filter(img => img.id !== id);
        localStorage.setItem('uploadedImages', JSON.stringify(uploadedImages));
        displayUploadedImages();
    }
}

// showAdminTab is defined earlier with full admin data loading support.

// ✅ Initialize uploaded images on lazy load (faster)
window.addEventListener('load', function() {
    try {
        setTimeout(() => displayUploadedImages(), 500); // Lazy load after 500ms
    } catch (error) {
        console.error('Uploaded images error:', error);
    }
});

function showProductForm() {
    document.getElementById('product-form').style.display = document.getElementById('product-form').style.display === 'none' ? 'block' : 'none';
}

function showCouponForm() {
    document.getElementById('coupon-form').style.display = document.getElementById('coupon-form').style.display === 'none' ? 'block' : 'none';
}

async function addProduct() {
    const name = document.getElementById('add-product-name').value;
    const description = document.getElementById('add-product-description').value;
    const price = document.getElementById('add-product-price').value;
    const stock = document.getElementById('add-product-stock').value;
    const category = document.getElementById('add-product-category').value;
    const image_url = document.getElementById('add-product-image').value;

    if (!name || !price || !stock) {
        alert('Please fill all required fields');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/admin/products`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ name, description, price, stock, category, image_url })
        });

        if (!response.ok) throw new Error('Failed to add product');

        alert('✅ Product added successfully');
        document.getElementById('add-product-name').value = '';
        document.getElementById('add-product-description').value = '';
        document.getElementById('add-product-price').value = '';
        document.getElementById('add-product-stock').value = '';
        document.getElementById('add-product-category').value = '';
        document.getElementById('add-product-image').value = '';
        document.getElementById('product-form').style.display = 'none';
        loadAdminProducts();
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to add product');
    }
}

async function addCoupon() {
    const code = document.getElementById('coupon-code').value;
    const description = document.getElementById('coupon-description').value;
    const discountType = document.getElementById('coupon-type').value;
    const discountValue = document.getElementById('coupon-value').value;
    const minAmount = document.getElementById('coupon-min').value;
    const maxUses = document.getElementById('coupon-max').value;

    if (!code || !discountValue) {
        alert('Please fill all required fields');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/admin/coupons`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ code, description, discountType, discountValue, minAmount: minAmount || 0, maxUses: maxUses || 100 })
        });

        if (!response.ok) throw new Error('Failed to create coupon');

        alert('✅ Coupon created successfully');
        document.getElementById('coupon-form').reset();
        document.getElementById('coupon-form').style.display = 'none';
        loadAdminCoupons();
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to create coupon');
    }
}

async function deleteProduct(productId) {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
        const response = await fetch(`${API_URL}/admin/products/${productId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (!response.ok) throw new Error('Failed to delete product');

        alert('✅ Product deleted successfully');
        loadAdminProducts();
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to delete product');
    }
}

async function updateOrderStatus(orderId, status) {
    try {
        const response = await fetch(`${API_URL}/admin/orders/${orderId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ status })
        });

        if (!response.ok) throw new Error('Failed to update order');

        alert('✅ Order status updated');
        loadAdminOrders();
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to update order status');
    }
}

// Initialize on page load
// ✅ FAST Window Load - minimal work
window.addEventListener('load', () => {
    try {
        if (authToken && currentUserId) {
            updateUserMenu();
            // ✅ Show/hide admin link based on user role
            const isAdmin = currentUserId == 1 || localStorage.getItem('isAdmin') === 'true';
            setAdminNavVisibility(isAdmin);
            console.log(isAdmin ? '🔐 Admin link visible on load' : '👤 Admin link hidden for customer on load');
        }
    } catch (error) {
        console.error('Window load error:', error);
    }
});
