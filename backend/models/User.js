const pool = require('../config/database');
const bcrypt = require('bcrypt');

class User {
    static async createUser(userData) {
        try {
            const { username, email, password, full_name } = userData;
            const hashedPassword = await bcrypt.hash(password, 10);
            
            const id = pool.users.length > 0 ? Math.max(...pool.users.map(u => u.id)) + 1 : 1;
            const newUser = { id, username, email, password: hashedPassword, full_name, created_at: new Date() };
            pool.users.push(newUser);
            return { insertId: id };
        } catch (error) {
            throw error;
        }
    }

    static async getUserByEmail(email) {
        try {
            return pool.users.find(u => u.email === email);
        } catch (error) {
            throw error;
        }
    }

    static async getUserById(id) {
        try {
            return pool.users.find(u => u.id == id);
        } catch (error) {
            throw error;
        }
    }

    static async verifyPassword(password, hashedPassword) {
        try {
            // If the stored password looks like a bcrypt hash, compare with bcrypt.
            // Otherwise (local mock DB), allow plaintext comparison for quick local testing.
            if (typeof hashedPassword === 'string' && (hashedPassword.startsWith('$2a$') || hashedPassword.startsWith('$2b$') || hashedPassword.startsWith('$2y$'))) {
                return await bcrypt.compare(password, hashedPassword);
            }
            return password === hashedPassword;
        } catch (error) {
            return false;
        }
    }
}

module.exports = User;
