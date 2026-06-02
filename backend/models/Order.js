const pool = require('../config/database');

class Order {
    static async createOrder(userId, totalPrice, shippingAddress) {
        try {
            const orderId = pool.nextOrderId++;
            const newOrder = { 
                id: orderId, 
                user_id: userId, 
                total_price: totalPrice, 
                shipping_address: shippingAddress, 
                status: 'pending',
                items: [],
                created_at: new Date(),
                updated_at: new Date()
            };
            pool.orders[orderId] = newOrder;
            return { insertId: orderId };
        } catch (error) {
            throw error;
        }
    }

    static async addOrderItems(orderId, items) {
        try {
            if (pool.orders[orderId]) {
                pool.orders[orderId].items = items;
            }
        } catch (error) {
            throw error;
        }
    }

    static async getUserOrders(userId) {
        try {
            return Object.values(pool.orders).filter(o => o.user_id == userId);
        } catch (error) {
            throw error;
        }
    }

    static async getOrderById(orderId) {
        try {
            return pool.orders[orderId];
        } catch (error) {
            throw error;
        }
    }

    static async getOrderItems(orderId) {
        try {
            const order = pool.orders[orderId];
            if (!order) return [];
            return order.items.map(item => {
                const product = pool.products.find(p => p.id == item.product_id);
                return {
                    ...item,
                    name: product?.name || 'Unknown',
                    image_url: product?.image_url || ''
                };
            });
        } catch (error) {
            throw error;
        }
    }

    static async updateOrderStatus(orderId, status) {
        try {
            if (pool.orders[orderId]) {
                pool.orders[orderId].status = status;
                pool.orders[orderId].updated_at = new Date();
            }
            return { affectedRows: 1 };
        } catch (error) {
            throw error;
        }
    }
}

module.exports = Order;
