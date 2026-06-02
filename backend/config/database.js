require('dotenv').config();

// Mock database for testing without MySQL
class MockPool {
    constructor() {
        // In-memory storage
        this.users = [
            { id: 1, username: 'admin', email: 'admin@cloudshop.com', password: 'Admin123', full_name: 'Admin User' },
            { id: 2, username: 'demo', email: 'demo@example.com', password: '$2b$10$Mr0kdlIjUzAI/RTlTf4w9./TrRRGmMtzPwPfTOeonOFqzS0/r0BNy', full_name: 'Demo User' }
        ];
        
        this.products = [
            { id: 1, name: 'Premium Laptop Pro 16"', description: 'High-performance laptop with Intel i9, 32GB RAM, for work and gaming', price: 82999, stock: 50, image_url: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=300&h=300&fit=crop', category: 'Electronics', rating: 4.8, reviews: 245, created_at: new Date(), updated_at: new Date() },
            { id: 2, name: 'Fast Charging USB-C Cable 2m', description: 'High-speed USB-C cable with fast charging support (100W)', price: 1659, stock: 200, image_url: 'https://images.unsplash.com/photo-1625948515291-69613efd103f?w=300&h=300&fit=crop', category: 'Accessories', rating: 4.5, reviews: 120, created_at: new Date(), updated_at: new Date() },
            { id: 3, name: 'Ergonomic Wireless Mouse', description: 'Precision ergonomic wireless mouse with 2400 DPI', price: 2499, stock: 150, image_url: 'https://images.unsplash.com/photo-1527814050087-3793815479db?w=300&h=300&fit=crop', category: 'Accessories', rating: 4.6, reviews: 180, created_at: new Date(), updated_at: new Date() },
            { id: 4, name: '4K Ultra HD Monitor 27"', description: '27 inch 4K UHD display with HDR and 144Hz refresh rate', price: 33199, stock: 30, image_url: 'https://images.unsplash.com/photo-1527864550417-7fd231fc5205?w=300&h=300&fit=crop', category: 'Electronics', rating: 4.7, reviews: 95, created_at: new Date(), updated_at: new Date() },
            { id: 5, name: 'RGB Mechanical Gaming Keyboard', description: 'Premium mechanical keyboard with hot-swap switches and RGB lighting', price: 12449, stock: 75, image_url: 'https://images.unsplash.com/photo-1587829191301-72f86f1468ba?w=300&h=300&fit=crop', category: 'Accessories', rating: 4.9, reviews: 320, created_at: new Date(), updated_at: new Date() },
            { id: 6, name: '7-Port USB 3.0 Hub Pro', description: 'Professional 7-port USB hub with fast charging capability', price: 4149, stock: 120, image_url: 'https://images.unsplash.com/photo-1625948515291-69613efd103f?w=300&h=300&fit=crop', category: 'Accessories', rating: 4.4, reviews: 87, created_at: new Date(), updated_at: new Date() },
            { id: 7, name: 'Noise-Canceling Bluetooth Headphones', description: 'Premium wireless headphones with active noise cancellation and 30hr battery', price: 16599, stock: 45, image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300&h=300&fit=crop', category: 'Electronics', rating: 4.7, reviews: 203, created_at: new Date(), updated_at: new Date() },
            { id: 8, name: 'Adjustable Aluminum Phone Stand', description: 'Premium aluminum phone/tablet stand for desk', price: 1329, stock: 300, image_url: 'https://images.unsplash.com/photo-1586253408387-68679bd5c1e2?w=300&h=300&fit=crop', category: 'Accessories', rating: 4.3, reviews: 156, created_at: new Date(), updated_at: new Date() },
            { id: 9, name: '1080p Full HD Webcam Pro', description: 'Professional 1080p HD webcam with stereo microphone', price: 6649, stock: 85, image_url: 'https://images.unsplash.com/photo-1598140846221-b6837fc29dfa?w=300&h=300&fit=crop', category: 'Electronics', rating: 4.6, reviews: 142, created_at: new Date(), updated_at: new Date() },
            { id: 10, name: 'Smart LED Desk Lamp with USB', description: 'Dimmable LED desk lamp with USB charging port and touch control', price: 4979, stock: 110, image_url: 'https://images.unsplash.com/photo-1565636192335-14f0a7e9e63a?w=300&h=300&fit=crop', category: 'Electronics', rating: 4.5, reviews: 98, created_at: new Date(), updated_at: new Date() },
            { id: 11, name: 'Tempered Glass Screen Protector Set', description: 'Pack of 2 premium tempered glass screen protectors', price: 1079, stock: 250, image_url: 'https://images.unsplash.com/photo-1612198188060-c7c2a3b66eae?w=300&h=300&fit=crop', category: 'Accessories', rating: 4.4, reviews: 174, created_at: new Date(), updated_at: new Date() },
            { id: 12, name: 'External SSD 1TB Ultra-Fast', description: 'Ultra-fast external SSD 1TB with 550MB/s speed', price: 10799, stock: 55, image_url: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=300&h=300&fit=crop', category: 'Electronics', rating: 4.8, reviews: 267, created_at: new Date(), updated_at: new Date() },
            { id: 13, name: 'Large RGB Gaming Mouse Pad', description: 'Extended RGB gaming mouse pad with non-slip base', price: 3319, stock: 140, image_url: 'https://images.unsplash.com/photo-1587829191301-72f86f1468ba?w=300&h=300&fit=crop', category: 'Accessories', rating: 4.5, reviews: 112, created_at: new Date(), updated_at: new Date() },
            { id: 14, name: '20000mAh Portable Power Bank', description: 'High-capacity power bank with fast charging support', price: 2899, stock: 160, image_url: 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=300&h=300&fit=crop', category: 'Accessories', rating: 4.6, reviews: 298, created_at: new Date(), updated_at: new Date() },
            { id: 15, name: 'USB-A to USB-C Adapter Pack', description: 'Pack of 2 universal USB-A to USB-C adapters', price: 829, stock: 400, image_url: 'https://images.unsplash.com/photo-1625948515291-69613efd103f?w=300&h=300&fit=crop', category: 'Accessories', rating: 4.3, reviews: 89, created_at: new Date(), updated_at: new Date() }
        ];
        
        this.carts = {};
        this.orders = {};
        this.reviews = {};
        this.coupons = [
            { id: 1, code: 'SAVE10', description: '10% Off', discountType: 'percentage', discountValue: 10, minAmount: 1000, maxUses: 100, usedCount: 0, active: true, createdAt: new Date() },
            { id: 2, code: 'TECH20', description: '20% Off Tech Items', discountType: 'percentage', discountValue: 20, minAmount: 5000, maxUses: 50, usedCount: 0, active: true, createdAt: new Date() },
            { id: 3, code: 'FLAT500', description: '₹500 Off', discountType: 'flat', discountValue: 500, minAmount: 2000, maxUses: 200, usedCount: 0, active: true, createdAt: new Date() },
            { id: 4, code: 'WELCOME', description: '15% Welcome Bonus', discountType: 'percentage', discountValue: 15, minAmount: 500, maxUses: 1000, usedCount: 0, active: true, createdAt: new Date() }
        ];
        this.nextOrderId = 1;
        this.nextUserId = 2;
        this.nextReviewId = 1;
        this.nextCouponId = 5;
    }

    async query(sql, values = []) {
        // Mock query responses
        return [[], []];
    }
}

const pool = new MockPool();
module.exports = pool;
