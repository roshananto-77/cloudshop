<!-- 
  FRONTEND S3 INTEGRATION GUIDE
  This shows how to update your frontend to use S3 uploads
  
  Save this info for updating frontend/index.html
-->

<!-- STEP 1: Add File Input to Admin Section -->

<!-- Replace the current add product form with this: -->

<div id="add-product-form" style="background: white; padding: 20px; border-radius: 12px; margin-bottom: 2rem;">
    <h3 style="color: #333; margin-bottom: 1.5rem;">➕ Add New Product</h3>
    
    <div class="form-group">
        <label>Product Name</label>
        <input type="text" id="product-name" placeholder="e.g., Wireless Headphones">
    </div>
    
    <div class="form-group">
        <label>Price (₹)</label>
        <input type="number" id="product-price" placeholder="999" min="1">
    </div>
    
    <div class="form-group">
        <label>Stock</label>
        <input type="number" id="product-stock" placeholder="10" min="1">
    </div>
    
    <!-- NEW: Image Upload with Preview -->
    <div class="form-group">
        <label>Product Image</label>
        <input type="file" id="product-image" accept="image/jpeg,image/png,image/gif">
        <div id="image-preview" class="image-preview" style="margin-top: 1rem;"></div>
        <small style="color: #999;">Supported: JPG, PNG, GIF (Max 5MB)</small>
    </div>
    
    <button class="btn" onclick="addProductWithS3Upload()">📸 Add Product with Image</button>
</div>

<!-- STEP 2: Add JavaScript Functions -->

<script>
// ===== S3 IMAGE UPLOAD FUNCTIONS =====

/**
 * Preview image before upload
 */
document.getElementById('product-image')?.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            const preview = document.getElementById('image-preview');
            preview.innerHTML = `<img src="${event.target.result}" alt="preview" style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px;">`;
        };
        reader.readAsDataURL(file);
    }
});

/**
 * Upload product with S3 image
 */
async function addProductWithS3Upload() {
    const name = document.getElementById('product-name').value;
    const price = parseInt(document.getElementById('product-price').value);
    const stock = parseInt(document.getElementById('product-stock').value);
    const imageFile = document.getElementById('product-image').files[0];

    // Validation
    if (!name || !price || !stock) {
        alert('❌ Please fill in all required fields');
        return;
    }

    if (!imageFile) {
        alert('❌ Please select an image file');
        return;
    }

    try {
        // Show loading state
        const btn = event.target;
        const originalText = btn.innerHTML;
        btn.innerHTML = '⏳ Uploading...';
        btn.disabled = true;

        // STEP 1: Upload image to S3
        console.log('📸 Uploading image to S3...');
        const formData = new FormData();
        formData.append('image', imageFile);

        const uploadResponse = await fetch('http://13.49.64.200:5000/api/uploads/upload', {
            method: 'POST',
            body: formData
        });

        if (!uploadResponse.ok) {
            throw new Error('Image upload failed');
        }

        const uploadData = await uploadResponse.json();
        
        if (!uploadData.success) {
            throw new Error(uploadData.error || 'Upload failed');
        }

        const imageUrl = uploadData.cloudFrontUrl; // Use CloudFront for faster delivery
        console.log('✅ Image uploaded to S3:', imageUrl);

        // STEP 2: Save product with S3 image URL
        const newProduct = {
            id: Math.max(...(products || []).map(p => p.id || 0), 0) + 1,
            name,
            price,
            stock,
            image: imageUrl, // S3 URL
            emoji: '📦' // Default emoji
        };

        products.push(newProduct);
        
        // Save to localStorage
        localStorage.setItem('cloudshop_products', JSON.stringify(products));
        
        console.log('✅ Product saved with S3 image');

        // Reset form
        document.getElementById('product-name').value = '';
        document.getElementById('product-price').value = '';
        document.getElementById('product-stock').value = '';
        document.getElementById('product-image').value = '';
        document.getElementById('image-preview').innerHTML = '';

        // Update display
        displayProducts();
        displayAdminStats();

        // Show success
        alert('✅ Product added successfully with S3 image!');

    } catch (error) {
        console.error('❌ Error:', error);
        alert('❌ Failed to add product: ' + error.message);
    } finally {
        // Reset button
        const btn = event.target;
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

/**
 * Display products with images
 */
function displayProducts() {
    const container = document.getElementById('products-container') || document.querySelector('.products-grid');
    if (!container) return;

    container.innerHTML = (products || []).map(product => `
        <div class="product-card">
            <div class="product-image" style="background: ${product.image ? 'white' : 'linear-gradient(90deg, #0f4c81 0%, #0b76a8 100%)'}">
                ${product.image ? 
                    `<img src="${product.image}" alt="${product.name}" onerror="this.src='https://via.placeholder.com/300?text=${product.name}'">` :
                    `<span style="font-size: 50px;">${product.emoji || '📦'}</span>`
                }
            </div>
            <div class="product-info">
                <div class="product-name">${product.name || 'Product'}</div>
                <div class="product-price">₹${product.price || 0}</div>
                <div class="product-stock">Stock: ${product.stock || 0}</div>
                <div class="product-actions">
                    <button onclick="addToCart(${product.id})">🛒 Add</button>
                    <button onclick="deleteProduct(${product.id})">🗑️ Delete</button>
                </div>
            </div>
        </div>
    `).join('');
}

/**
 * Add product with fallback for image errors
 */
function addProductWithFallback(product) {
    try {
        // Try to load image to verify it works
        const img = new Image();
        img.onerror = () => {
            console.warn('⚠️  Image failed to load, using placeholder');
            product.imageFailed = true;
        };
        img.src = product.image;
    } catch (e) {
        console.warn('⚠️  Error checking image:', e);
    }
}

// ===== END S3 FUNCTIONS =====
</script>

<!-- STEP 3: Update CSS for Image Display -->

<style>
    .product-image {
        width: 100%;
        height: 200px;
        background: linear-gradient(90deg, #0f4c81 0%, #0b76a8 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 50px;
        background-size: cover;
        background-position: center;
        overflow: hidden;
    }

    .product-image img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }

    .image-preview {
        width: 150px;
        height: 150px;
        border-radius: 8px;
        background: #f8f9fa;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 2px dashed #0f4c81;
    }

    .image-preview img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 6px;
    }
</style>

<!-- ========================================
    INTEGRATION INSTRUCTIONS
    ======================================== -->

/*
TO INTEGRATE INTO YOUR FRONTEND:

1. FIND THE ADD PRODUCT FORM
   Location: Look for id="product-name" input in your admin section

2. REPLACE THE FORM
   - Add the file input field for images
   - Copy the CSS styles above
   - Copy the JavaScript functions

3. UPDATE THE displayProducts() FUNCTION
   - Add image display logic (see above)
   - Handle image load errors

4. TEST
   - Refresh the page
   - Go to Admin > Add Product
   - Select an image file
   - See preview
   - Click "Add Product with Image"
   - Should upload to S3 and save!

5. VERIFY S3
   - Check AWS S3 console
   - Should see images in "cloudshop-images-1780041662068/products/" folder
   - Image URLs should work in browser
   - CloudFront should cache and serve faster

FEATURES ENABLED:
✅ Image preview before upload
✅ Upload to S3 automatically
✅ Save CloudFront URL in product
✅ Display images in product cards
✅ Fallback to emoji if image fails
✅ Proper error handling
✅ Loading state feedback
*/
