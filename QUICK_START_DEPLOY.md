# ⚡ QUICK START: DEPLOY IN 5 MINUTES

## 🎯 YOUR NEXT 3 COMMANDS

Copy and paste these in EC2 terminal (in order):

### COMMAND 1️⃣ - Install
```bash
cd ~/cloudshop && npm install multer
```

### COMMAND 2️⃣ - Build
```bash
docker-compose build --no-cache
```

### COMMAND 3️⃣ - Run
```bash
docker-compose down && docker-compose up -d
```

**Done!** ✅ Your app now has:
- ✅ S3 image uploads
- ✅ Email notifications  
- ✅ Admin alerts

---

## 🧪 TEST IT WORKS

### Test 1: Login
```
http://13.49.64.200:5000
Login: admin / admin
```

### Test 2: Upload Image
```
⚙️ Admin → Select image → Add Product
```

### Test 3: Check Email
```
Check your inbox (and spam folder!)
You should get order confirmation
```

---

## 📊 FILES CREATED

```
✅ backend/routes/uploads.js         - S3 upload endpoint
✅ backend/services/emailService.js  - Email templates
✅ DEPLOYMENT_STEPS.md               - Full guide
✅ DEPLOYMENT_COMPLETE_SUMMARY.md    - This summary
✅ FRONTEND_S3_INTEGRATION.md        - Frontend code
✅ deploy-complete.sh                - Auto-deploy script
```

---

## 🐛 IF SOMETHING BREAKS

```bash
# Check logs
docker-compose logs backend -f

# Restart
docker-compose restart backend

# Full reset
docker-compose down
docker-compose up -d
```

---

## 📝 FRONTEND UPDATE (Optional But Recommended)

To make images work in the UI, copy code from:
**`FRONTEND_S3_INTEGRATION.md`**

Takes 15 minutes to integrate.

---

## 🚀 YOU'RE ALL SET!

Run the 3 commands above and you're live! 🎉

Questions? Check `DEPLOYMENT_STEPS.md` for detailed guide.
