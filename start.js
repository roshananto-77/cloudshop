#!/usr/bin/env node

/**
 * CloudShop Server Starter
 * This script ensures the server stays running even if errors occur
 */

require('dotenv').config();

// Set up global error handlers FIRST before anything else
process.on('uncaughtException', (error) => {
    console.error('❌ UNCAUGHT EXCEPTION:');
    console.error(error.message);
    console.error(error.stack);
    // Keep process alive
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ UNHANDLED REJECTION:');
    console.error(reason);
    // Keep process alive
});

console.log('🚀 Starting CloudShop backend...\n');

// Start the server
try {
    require('./backend/server.js');
} catch (error) {
    console.error('❌ Failed to start server:', error.message);
    console.error(error.stack);
}

// Keep the process alive forever
setInterval(() => {
    // Do nothing - just keep the process running
}, 1000);
