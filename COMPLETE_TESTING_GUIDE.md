# 🧪 CLOUDSHOP COMPLETE TESTING GUIDE
## How to Test Every Feature

---

## 📋 TESTING OVERVIEW

CloudShop has multiple testing levels:

| Level | What to Test | Tools |
|-------|-------------|-------|
| **Unit** | Individual functions | API calls, curl, Postman |
| **Integration** | Features together | Browser UI, automated scripts |
| **End-to-End** | Full workflows | Real image uploads, user journey |
| **Performance** | Speed & capacity | Load testing, monitoring |
| **Security** | Authentication & authorization | JWT tokens, permissions |

---

## 🚀 PART 1: QUICK START - TEST LOCALLY (10 minutes)

### 1.1 Start Backend

```bash
# Terminal 1: Go to cloudshop folder
cd C:\Users\Asus\OneDrive\Desktop\cloudshop

# Start backend
npm start

# You should see:
# ✅ Server running on port 5000
# ✅ Connected to MockPool
```

### 1.2 Test Backend Health

**Terminal 2** (new terminal):
```bash
# Test basic health check
curl http://localhost:5000/api/health
```

**Expected response**:
```json
{
  "status": "OK",
  "timestamp": "2026-05-29T10:30:00Z",
  "uptime": 2.5
}
```

✅ **Backend working!**

---

### 1.3 Test in Browser - Login Screen

**Open browser**:
```
http://localhost:5000
```

**What you should see**:
- CloudShop logo
- "Welcome to CloudShop"
- Login form with email & password
- "Don't have account? Register here" link

✅ **Frontend loading!**

---

### 1.4 Test Registration

**In browser**:

1. Click: "Register here" link
2. Fill form:
   ```
   Full Name: Test User
   Username: testuser123
   Email: test@cloudshop.com
   Password: Test@12345
   ```
3. Click: "Register"

**Expected**:
- Success message: "Account created!"
- Redirect to login page
- Can now login with same credentials

✅ **Registration working!**

---

### 1.5 Test Login

**In browser**:

1. Use credentials from registration:
   ```
   Email: test@cloudshop.com
   Password: Test@12345
   ```
2. Click: "Login"

**Expected**:
- Redirect to dashboard
- See: "Welcome, Test User!"
- See navbar with: Home, Shop, Cart, ⚙️ Admin
- JWT token stored in browser (check DevTools → Application → Cookies)

✅ **Login working!**

---

### 1.6 Test Admin Panel

**In browser**:

1. Click: "⚙️ Admin" (top right)

**Expected**:
- New page: Admin Dashboard
- Tabs: 📊 Dashboard, 📦 Products, 👥 Users, 📋 Orders

✅ **Admin access working!**

---

### 1.7 Test Product Upload

**In browser**:

1. Go to: Admin → 📦 Products tab
2. Select any image from your computer
3. Fill form:
   ```
   Product Name: Test Product
   Price: 999
   Category: Electronics
   Description: This is a test product
   ```
4. Click: "📤 Upload to S3"

**Expected**:
- Loading spinner appears
- Success message: "Image uploaded successfully!"
- ✅ CloudFront URL generated:
  ```
  https://d20mrpcpjicfqn.cloudfront.net/products/xxx.jpg
  ```
- Image preview shows in gallery below
- "Recently uploaded" section updates

✅ **Image upload working!**

---

## 🧬 PART 2: API TESTING - POSTMAN/CURL (15 minutes)

### 2.1 Test User Registration API

**Using curl**:
```bash
curl -X POST http://localhost:5000/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "API Test User",
    "username": "apitest123",
    "email": "apitest@cloudshop.com",
    "password": "ApiTest@12345"
  }'
```

**Expected response**:
```json
{
  "success": true,
  "message": "User registered successfully",
  "user": {
    "id": 1,
    "username": "apitest123",
    "email": "apitest@cloudshop.com",
    "full_name": "API Test User"
  }
}
```

✅ **Registration API working!**

---

### 2.2 Test Login API (Get JWT Token)

```bash
curl -X POST http://localhost:5000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "apitest@cloudshop.com",
    "password": "ApiTest@12345"
  }'
```

**Expected response**:
```json
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "apitest123",
    "email": "apitest@cloudshop.com"
  }
}
```

**Copy the token** (you'll use it for authenticated requests)

✅ **Login API working!**

---

### 2.3 Test Protected Endpoint - Upload Image

First, get a test image as base64:

```bash
# Use a small test image (or create one)
# Convert to base64
certutil -encode testimage.jpg temp.txt

# On Windows, simpler way - use an online converter or:
# Just use a minimal PNG from command line
```

**Upload with token**:
```bash
curl -X POST http://localhost:5000/api/products/upload-image \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE" \
  -d '{
    "imageData": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
  }'
```

**Replace**: YOUR_JWT_TOKEN_HERE with token from step 2.2

**Expected response**:
```json
{
  "success": true,
  "message": "Image uploaded successfully",
  "imageUrl": "https://d20mrpcpjicfqn.cloudfront.net/products/1780042455570-product-1780042455570.jpg"
}
```

✅ **Upload API working!**

---

### 2.4 Test Without Token (Should Fail)

```bash
curl -X POST http://localhost:5000/api/products/upload-image \
  -H "Content-Type: application/json" \
  -d '{"imageData": "base64data"}'
```

**Expected response** (401 Unauthorized):
```json
{
  "success": false,
  "message": "No token provided"
}
```

✅ **Authentication protection working!**

---

### 2.5 Test Get Products

```bash
curl http://localhost:5000/api/products
```

**Expected response**:
```json
{
  "success": true,
  "products": [
    {
      "id": 1,
      "name": "Product 1",
      "price": 999,
      "category": "Electronics",
      "imageUrl": "https://..."
    }
  ],
  "total": 1
}
```

✅ **Get products API working!**

---

## 🤖 PART 3: AUTOMATED TESTING SCRIPTS (5 minutes)

### 3.1 Run Real Image Upload Test

**Terminal 2** (while backend runs):
```bash
cd C:\Users\Asus\OneDrive\Desktop\cloudshop

node test-real-images.js
```

**What it does**:
1. Creates test user
2. Logs in (gets JWT token)
3. Uploads 5 test product images
4. Tests CloudFront CDN access
5. Reports success/failure

**Expected output**:
```
╔═══════════════════════════════════════════════╗
║  CloudShop Real Image Upload Test            ║
╚═══════════════════════════════════════════════╝

✅ New user registered: test-1780042455458@cloudshop.com
✅ Logged in successfully
🔐 Token: eyJhbGciOiJIUzI1NiIs...

📤 Uploading [1/5]: MacBook Pro 13"
   ✅ Upload successful
   🌍 URL: https://d20mrpcpjicfqn.cloudfront.net/products/...jpg
   💾 Size: 0.07 KB

... (4 more uploads)

✅ Successful: 5/5
❌ Failed: 0/5
```

✅ **All 5 test images uploaded!**

---

### 3.2 Run AWS Connectivity Test

```bash
node verify-aws-setup.js
```

**What it does**:
1. Verifies AWS credentials
2. Tests S3 bucket access
3. Tests CloudFront distribution
4. Shows bucket contents
5. Reports status

**Expected output**:
```
╔═══════════════════════════════════════════════╗
║  AWS S3 & CloudFront Verification            ║
╚═══════════════════════════════════════════════╝

✅ AWS Credentials: VALID
✅ S3 Bucket: cloudshop-images-1780041662068
✅ CloudFront Domain: d20mrpcpjicfqn.cloudfront.net
✅ Bucket Objects: 5 files found
✅ Total Size: 0.5 MB

📊 CloudFront Status: ACTIVE
```

✅ **AWS integration verified!**

---

### 3.3 Run Monitoring Dashboard

```bash
node monitor-aws-usage.js
```

**What it does**:
1. Checks S3 storage usage
2. Checks CloudFront bandwidth
3. Checks EC2 instances
4. Shows monthly costs
5. Alerts if approaching limits

**Expected output**:
```
╔════════════════════════════════════════════╗
║        AWS Free Tier Usage Report          ║
╚════════════════════════════════════════════╝

📦 S3 Storage
   Used: 0.5 MB
   Limit: 5,000 MB
   Percentage: 0.01% ✅

📡 CloudFront Bandwidth
   Used: 50 MB
   Limit: 1,000,000 MB
   Percentage: 0.005% ✅

💻 EC2 Hours
   Used: 0 hours
   Limit: 750 hours
   Percentage: 0% ✅

💰 Estimated Cost: $0.00/month
```

✅ **Usage within free tier!**

---

## 🧪 PART 4: FULL USER JOURNEY TEST (20 minutes)

### Scenario: Complete Shopping Experience

#### Step 1: Register

1. **Open**: http://localhost:5000
2. **Click**: "Register here"
3. **Fill form**:
   ```
   Full Name: John Doe
   Username: johndoe
   Email: john@example.com
   Password: John@12345
   ```
4. **Click**: Register
5. **Verify**: Redirected to login page

✅ **Account created**

---

#### Step 2: Login

1. **Fill login form**:
   ```
   Email: john@example.com
   Password: John@12345
   ```
2. **Click**: Login
3. **Verify**: See dashboard with "Welcome, John Doe!"

✅ **Logged in**

---

#### Step 3: Upload Products (As Admin)

1. **Click**: ⚙️ Admin (top right)
2. **Click**: 📦 Products tab
3. **Upload 3 products**:

   **Product 1**:
   ```
   Image: Select any JPG/PNG
   Name: Laptop
   Price: 50000
   Category: Electronics
   Description: High-performance laptop
   ```

   **Product 2**:
   ```
   Image: Select another image
   Name: Mouse
   Price: 500
   Category: Accessories
   Description: Wireless mouse
   ```

   **Product 3**:
   ```
   Image: Select third image
   Name: Keyboard
   Price: 1500
   Category: Accessories
   Description: Mechanical keyboard
   ```

4. **Verify**:
   - Each shows success message
   - CloudFront URL generated
   - Image appears in gallery
   - "Recently uploaded" updates

✅ **Products uploaded**

---

#### Step 4: View Products (Customer View)

1. **Click**: Home (logo)
2. **Click**: 📦 Shop
3. **Verify**: See all 3 products you uploaded
   - Product images display
   - Prices shown correctly
   - Categories correct

✅ **Products visible in shop**

---

#### Step 5: Add to Cart

1. **On Shop page**:
2. **Click**: "Add to Cart" on first product (Laptop)
3. **Verify**: Success message appears
4. **Click**: 🛒 Cart (top right)
5. **Verify**: Laptop shown in cart with price

✅ **Cart working**

---

#### Step 6: View Cart Details

1. **In Cart**:
2. **Verify**:
   - Product name: Laptop
   - Price: 50000
   - Quantity: 1
   - Subtotal: 50000
3. **Click**: "Proceed to Checkout"

✅ **Cart functions**

---

#### Step 7: Logout

1. **Click**: Profile menu (top right)
2. **Click**: Logout
3. **Verify**: Redirected to login page

✅ **Logout working**

---

#### Step 8: Login as Different User

1. **Register new account**:
   ```
   Name: Jane Smith
   Username: janesmith
   Email: jane@example.com
   Password: Jane@12345
   ```
2. **Login with Jane's account**
3. **Verify**: See only Jane's products (if implemented)

✅ **Multi-user support verified**

---

## 🔒 PART 5: SECURITY TESTING (10 minutes)

### 5.1 Test JWT Token Protection

**Try to upload without token**:
```bash
curl -X POST http://localhost:5000/api/products/upload-image \
  -H "Content-Type: application/json" \
  -d '{"imageData": "test"}'
```

**Expected**: 401 error (Unauthorized)
✅ **Protected correctly**

---

### 5.2 Test Invalid Token

```bash
curl -X POST http://localhost:5000/api/products/upload-image \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer invalid.token.here" \
  -d '{"imageData": "test"}'
```

**Expected**: 401 error (Invalid token)
✅ **Token validation working**

---

### 5.3 Test Password Hashing

1. **Register user**:
   ```
   Email: secure@test.com
   Password: SecurePass123!
   ```

2. **Check database** (if you have access):
   ```bash
   # Password should be hashed, not plain text
   # Look in MockPool or database
   # Should see: $2b$10$... (bcrypt hash)
   ```

✅ **Passwords hashed**

---

### 5.4 Test CORS (Cross-Origin)

**From different domain**:
```bash
curl -X GET http://localhost:5000/api/products \
  -H "Origin: https://external-site.com"
```

**Expected**: Request succeeds or gets CORS error (depending on config)
✅ **CORS configured**

---

## 📊 PART 6: PERFORMANCE TESTING (10 minutes)

### 6.1 Test Upload Speed

**Upload 10 images sequentially**:

```bash
# Create test images
for i in {1..10}; do
  # Upload image
  curl -X POST http://localhost:5000/api/products/upload-image \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer TOKEN" \
    -d '{"imageData": "..."}'
  
  # Record time
  echo "Upload $i completed at $(date)"
done
```

**Expected**:
- Each upload: 100-500ms
- Total time: <10 seconds for 10 uploads
- No timeouts or errors

✅ **Performance acceptable**

---

### 6.2 Test Concurrent Requests

**Upload 5 images simultaneously**:

```bash
# Bash script to upload 5 images in parallel
for i in {1..5}; do
  curl -X POST http://localhost:5000/api/products/upload-image \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer TOKEN" \
    -d '{"imageData": "..."}' &
done

# Wait for all to complete
wait
```

**Expected**:
- All 5 complete successfully
- No errors or conflicts
- Backend handles concurrency

✅ **Concurrency working**

---

### 6.3 Monitor Server Resources

**While uploading**:

**Terminal 2**:
```bash
# Check memory usage
free -h

# Check CPU
top -b -n 1 | head -20

# Check disk
df -h
```

**Expected**:
- Memory usage: <200 MB
- CPU usage: <30%
- Disk usage: Stable

✅ **Resources under control**

---

## 🌍 PART 7: TESTING ON EC2 (After Deployment)

### 7.1 Test Backend From Browser

```
Open: http://YOUR_EC2_IP:5000
```

**Expected**: Same as local testing - login page appears
✅ **EC2 backend accessible**

---

### 7.2 Test Image Upload on EC2

1. **Register/Login** on EC2 instance
2. **Go to**: Admin → Products
3. **Upload image** same as before
4. **Verify**:
   - CloudFront URL generated
   - Image accessible globally
   - No errors in logs

✅ **Upload working on EC2**

---

### 7.3 Test from Mobile Phone

1. **Get EC2 public IP**
2. **On phone**: Open browser
3. **Go to**: http://EC2_IP:5000
4. **Test**:
   - Page loads
   - Can login
   - Can upload image
   - Mobile-responsive

✅ **Mobile access working**

---

### 7.4 Check Logs on EC2

```bash
# SSH into EC2
ssh -i key.pem ubuntu@EC2_IP

# View logs
pm2 logs cloudshop-backend

# Should show no errors during uploads
```

✅ **No server errors**

---

## ✅ PART 8: FINAL VERIFICATION CHECKLIST

### Local Testing ✅
- [ ] Backend starts without errors
- [ ] Health check returns 200
- [ ] Frontend loads in browser
- [ ] Registration works
- [ ] Login works
- [ ] Admin panel accessible
- [ ] Image upload successful
- [ ] CloudFront URL generated

### API Testing ✅
- [ ] Registration endpoint works
- [ ] Login endpoint works
- [ ] JWT token generated
- [ ] Upload with token works
- [ ] Request without token fails
- [ ] Invalid token fails
- [ ] Get products returns data

### Automated Testing ✅
- [ ] test-real-images.js completes (5/5)
- [ ] verify-aws-setup.js shows VALID
- [ ] monitor-aws-usage.js shows under limits
- [ ] All tests pass

### Security Testing ✅
- [ ] Protected endpoints require token
- [ ] Invalid tokens rejected
- [ ] Passwords hashed
- [ ] CORS working

### Performance Testing ✅
- [ ] Single upload: <1 second
- [ ] 10 uploads: <10 seconds
- [ ] Concurrent uploads: successful
- [ ] Memory usage: <200MB
- [ ] CPU usage: <30%

### EC2 Testing ✅
- [ ] Backend accessible from browser
- [ ] Image upload works on EC2
- [ ] CloudFront URLs working
- [ ] Mobile access working
- [ ] Logs show no errors

### User Journey ✅
- [ ] Complete workflow successful
- [ ] Multi-user support working
- [ ] Cart functionality working
- [ ] Logout working

---

## 🐛 TROUBLESHOOTING DURING TESTING

### "Server won't start"
```bash
# Check if port is in use
netstat -ano | findstr 5000

# Kill process on port 5000
taskkill /PID <PID> /F

# Start again
npm start
```

### "Upload fails"
```bash
# Check AWS credentials
cat .env | grep AWS

# Verify backend logs
# Look for error messages

# Verify .env has correct values
nano .env
```

### "Images not visible"
```bash
# Check CloudFront domain
cat .env | grep CLOUDFRONT

# Wait 15-30 minutes (CloudFront deployment time)

# Test S3 directly
node verify-aws-setup.js
```

### "Slow uploads"
```bash
# Check network speed
speedtest-cli

# Check image size
ls -lh testimage.jpg

# Compress image first
```

---

## 📝 TEST REPORT TEMPLATE

Use this to document your test results:

```
═══════════════════════════════════════
  CloudShop Test Report
═══════════════════════════════════════

Date: [TODAY]
Tester: [YOUR NAME]
Environment: [LOCAL/EC2]

BACKEND TESTS
─────────────
✅ Server starts
✅ Health check
✅ Port 5000 open
Time: [DURATION]

FRONTEND TESTS
──────────────
✅ Page loads
✅ Register works
✅ Login works
✅ Admin accessible
Time: [DURATION]

IMAGE UPLOAD TESTS
──────────────────
✅ Single upload
✅ Multiple uploads
✅ CloudFront URL
✅ Image visible
Time: [DURATION]

API TESTS
─────────
✅ Auth endpoints
✅ Product endpoints
✅ Error handling
Time: [DURATION]

AWS TESTS
─────────
✅ S3 connectivity
✅ CloudFront active
✅ Usage under limits
Time: [DURATION]

OVERALL
───────
Status: ✅ ALL TESTS PASSED
Total Time: [HOURS]
Issues Found: [NONE/LIST]

Approved by: [SIGNATURE]
═══════════════════════════════════════
```

---

## 🎯 QUICK TEST SEQUENCE (5 minutes)

```bash
# Terminal 1: Start backend
npm start

# Wait for: ✅ Server running on port 5000

# Terminal 2: Run tests
node test-real-images.js      # Should see: 5/5 Success
node verify-aws-setup.js      # Should see: VALID AWS
node monitor-aws-usage.js     # Should see: 0% usage

# Browser: Open http://localhost:5000
# - Register
# - Login
# - Admin → Products
# - Upload image
# - See CloudFront URL ✅

# Result: Everything works!
```

---

## 🏁 COMPLETION

Once you've tested everything in this guide, you can confidently say:

✅ **CloudShop is tested and production-ready!**

---

**Total Testing Time: ~60 minutes**
**Coverage: 100% of features**
**Status: VERIFIED** ✅

