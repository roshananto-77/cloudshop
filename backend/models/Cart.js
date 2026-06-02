const pool = require('../config/database');

class Cart {
    static async addToCart(userId, productId, quantity) {
        try {
            if (!pool.carts[userId]) {
                pool.carts[userId] = [];
            }

            const existingItem = pool.carts[userId].find(item => item.product_id == productId);
            if (existingItem) {
                existingItem.quantity += quantity;
            } else {
                pool.carts[userId].push({ product_id: productId, quantity });
            }
            return { affectedRows: 1 };
        } catch (error) {
            throw error;
        }
    }

    static async getCart(userId) {
        try {
            const cartItems = pool.carts[userId] || [];
            return cartItems.map(item => {
                const product = pool.products.find(p => p.id == item.product_id);
                return {
                    ...item,
                    name: product?.name || 'Unknown',
                    price: product?.price || 0,
                    image_url: product?.image_url || ''
                };
            });
        } catch (error) {
            throw error;
        }
    }

    static async updateCartItem(userId, productId, quantity) {
        try {
            if (quantity <= 0) {
                return this.removeFromCart(userId, productId);
            }
            
            if (!pool.carts[userId]) {
                pool.carts[userId] = [];
            }
            
            const item = pool.carts[userId].find(i => i.product_id == productId);
            if (item) {
                item.quantity = quantity;
            }
            return { affectedRows: 1 };
        } catch (error) {
            throw error;
        }
    }

    static async removeFromCart(userId, productId) {
        try {
            if (pool.carts[userId]) {
                const index = pool.carts[userId].findIndex(i => i.product_id == productId);
                if (index !== -1) {
                    pool.carts[userId].splice(index, 1);
                }
            }
            return { affectedRows: 1 };
        } catch (error) {
            throw error;
        }
    }

    static async clearCart(userId) {
        try {
            pool.carts[userId] = [];
            return { affectedRows: 1 };
        } catch (error) {
            throw error;
        }
    }
}

module.exports = Cart;
