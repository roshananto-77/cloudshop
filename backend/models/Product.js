const pool = require('../config/database');

class Product {
    static async getAllProducts() {
        try {
            return pool.products || [];
        } catch (error) {
            throw error;
        }
    }

    static async getProductById(id) {
        try {
            return pool.products.find(p => p.id == id);
        } catch (error) {
            throw error;
        }
    }

    static async getProductsByCategory(category) {
        try {
            return pool.products.filter(p => p.category === category);
        } catch (error) {
            throw error;
        }
    }

    static async createProduct(productData) {
        try {
            const { name, description, price, stock, image_url, category } = productData;
            const id = pool.products.length > 0 ? Math.max(...pool.products.map(p => p.id)) + 1 : 1;
            const newProduct = { id, name, description, price, stock, image_url, category, created_at: new Date(), updated_at: new Date() };
            pool.products.push(newProduct);
            return { insertId: id };
        } catch (error) {
            throw error;
        }
    }

    static async updateProduct(id, productData) {
        try {
            const { name, description, price, stock, image_url, category } = productData;
            const index = pool.products.findIndex(p => p.id == id);
            if (index !== -1) {
                pool.products[index] = { ...pool.products[index], name, description, price, stock, image_url, category, updated_at: new Date() };
            }
            return { affectedRows: index !== -1 ? 1 : 0 };
        } catch (error) {
            throw error;
        }
    }

    static async deleteProduct(id) {
        try {
            const index = pool.products.findIndex(p => p.id == id);
            if (index !== -1) {
                pool.products.splice(index, 1);
            }
            return { affectedRows: index !== -1 ? 1 : 0 };
        } catch (error) {
            throw error;
        }
    }

    static async searchProducts(searchTerm) {
        try {
            const term = searchTerm.toLowerCase();
            return pool.products.filter(p => 
                p.name.toLowerCase().includes(term) || 
                p.description.toLowerCase().includes(term)
            );
        } catch (error) {
            throw error;
        }
    }
}

module.exports = Product;
