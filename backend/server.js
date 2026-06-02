const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Validate environment variables
const requiredEnvVars = ['JWT_SECRET', 'PORT'];
const missingEnvVars = requiredEnvVars.filter(env => !process.env[env]);

if (missingEnvVars.length > 0) {
    console.error('❌ Missing required environment variables:', missingEnvVars.join(', '));
    console.error('Please check your .env file');
    process.exit(1);
}

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// API Routes
function registerRoute(path, routePath) {
    try {
        app.use(path, require(routePath));
    } catch (error) {
        console.error(`⚠️  Error loading route ${path}:`, error.message);
    }
}

registerRoute('/api/users', './routes/users');
registerRoute('/api/products', './routes/products');
registerRoute('/api/cart', './routes/cart');
registerRoute('/api/orders', './routes/orders');
registerRoute('/api/payments', './routes/payments');
registerRoute('/api/uploads', './routes/uploads');
registerRoute('/api/dashboard', './routes/dashboard');
registerRoute('/api/reviews', './routes/reviews');
registerRoute('/api/coupons', './routes/coupons');
registerRoute('/api/admin', './routes/admin');

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'Server is running', timestamp: new Date() });
});

// Serve frontend
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Error handling
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
    console.log(`✅ CloudShop server running on http://localhost:${PORT}`);
    console.log(`📋 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🗄️  Database: ${process.env.DB_HOST ? 'MySQL (' + process.env.DB_HOST + ')' : 'Mock (in-memory)'}`);
    console.log('📡 API ready at: http://localhost:' + PORT + '/api');
});

// Prevent server from crashing on errors
server.on('error', (error) => {
    console.error('⚠️  Server error:', error.message);
    if (error.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use. Try a different port.`);
    }
});

// Handle uncaught exceptions globally
process.on('uncaughtException', (error) => {
    console.error('⚠️  Uncaught Exception:', error.message);
    console.error(error.stack);
    // Don't exit - try to keep running
});

// Handle unhandled promise rejections  
process.on('unhandledRejection', (reason, promise) => {
    console.error('⚠️  Unhandled Rejection:', reason);
    // Don't exit - try to keep running
});
