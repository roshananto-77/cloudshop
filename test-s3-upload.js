/**
 * Test S3 Image Upload
 * This script tests uploading an image to S3 via the backend
 */

const http = require('http');

// Test data - simple test image
const testImageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function makeRequest(method, path, data, token = null) {
    return new Promise((resolve, reject) => {
        const postData = data ? JSON.stringify(data) : null;
        
        const options = {
            hostname: 'localhost',
            port: 5000,
            path: path,
            method: method,
            headers: {
                'Content-Type': 'application/json'
            }
        };

        if (token) {
            options.headers['Authorization'] = `Bearer ${token}`;
        }

        if (postData) {
            options.headers['Content-Length'] = Buffer.byteLength(postData);
        }

        const req = http.request(options, (res) => {
            let responseData = '';

            res.on('data', (chunk) => {
                responseData += chunk;
            });

            res.on('end', () => {
                try {
                    const response = JSON.parse(responseData);
                    resolve({ status: res.statusCode, data: response });
                } catch (e) {
                    reject(new Error('Invalid JSON response'));
                }
            });
        });

        req.on('error', reject);

        if (postData) {
            req.write(postData);
        }
        req.end();
    });
}

async function testImageUpload() {
    try {
        console.log('\n🚀 AWS S3 Image Upload Test\n');
        console.log('='.repeat(50));

        // Step 1: Login
        console.log('\n📝 Step 1: Logging in...');
        const loginResponse = await makeRequest('POST', '/api/users/login', {
            email: 'demo@example.com',
            password: 'demo123'
        });

        let token;
        if (loginResponse.status !== 200) {
            console.log('⚠️  Demo user not found, registering...');
            const registerResponse = await makeRequest('POST', '/api/users/register', {
                full_name: 'Test User',
                username: 'testuser',
                email: 'test@example.com',
                password: 'test123'
            });

            if (registerResponse.status !== 201) {
                throw new Error(`Registration failed: ${JSON.stringify(registerResponse.data)}`);
            }
            console.log('✅ User registered');

            // Now login
            const loginResponse2 = await makeRequest('POST', '/api/users/login', {
                email: 'test@example.com',
                password: 'test123'
            });

            if (loginResponse2.status !== 200) {
                throw new Error('Login failed after registration');
            }
            token = loginResponse2.data.token;
            console.log('✅ Logged in successfully');
        } else {
            token = loginResponse.data.token;
            console.log('✅ Logged in with demo user');
        }

        // Step 2: Upload Image
        console.log('\n📤 Step 2: Uploading test image to S3...');
        const uploadResponse = await makeRequest('POST', '/api/products/upload-image', {
            imageData: testImageBase64
        }, token);

        if (uploadResponse.status !== 200) {
            throw new Error(`Upload failed: ${JSON.stringify(uploadResponse.data)}`);
        }

        console.log('✅ Image uploaded successfully!');
        console.log(`\n📊 Upload Response:`);
        console.log(JSON.stringify(uploadResponse.data, null, 2));

        if (uploadResponse.data.imageUrl) {
            console.log(`\n🌍 CloudFront/S3 Image URL:`);
            console.log(`   ${uploadResponse.data.imageUrl}`);
            console.log(`\n✨ Your image is now:`);
            console.log(`   ✅ Stored in S3 (5GB free)`);
            console.log(`   ✅ Served via CloudFront (1TB bandwidth free)`);
            console.log(`   ✅ Available globally at the URL above`);
            console.log(`   ✅ Cached for fast delivery`);
        }

        console.log(`\n${'='.repeat(50)}`);
        console.log(`\n✅ AWS S3 Integration is Working!\n`);
    } catch (error) {
        console.error(`\n❌ Test Failed:`, error.message);
        console.log(`\n💡 Troubleshooting:`);
        console.log(`   1. Make sure backend is running: npm start`);
        console.log(`   2. Check AWS credentials in .env`);
        console.log(`   3. Verify S3 bucket exists`);
        process.exit(1);
    }
}

testImageUpload();

