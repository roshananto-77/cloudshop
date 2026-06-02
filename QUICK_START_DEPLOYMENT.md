# 🚀 CloudShop AWS & Docker Deployment - Quick Start

## Choose Your Deployment Method

### 🐳 Option 1: Docker Locally (Testing)
**Time:** ~5 minutes | **Cost:** Free | **For:** Local testing

```bash
cd cloudshop
docker-compose up -d
# Access: http://localhost:5000
```

**Check Status:**
```bash
docker-compose ps
docker-compose logs backend
```

---

### ☁️ Option 2: Docker on AWS EC2 (Production)
**Time:** ~30 minutes | **Cost:** Free (12 months) | **For:** Production deployment

#### Quick Setup (Copy-Paste Steps)

**1. Launch EC2 Instance**
- Go to AWS Console → EC2 → Launch Instance
- Select: **Ubuntu 22.04 LTS**
- Type: **t2.micro** (Free tier)
- Storage: **20GB** (Free tier)
- Security Group: Add ports **22, 80, 443, 5000**
- Download `.pem` key file

**2. Connect to EC2**
```bash
chmod 400 cloudshop.pem
ssh -i cloudshop.pem ubuntu@your-ec2-public-ip
```

**3. Run Deployment Script (One-Command Deploy)**
```bash
# Download and run the automated deployment script
curl -O https://raw.githubusercontent.com/your-repo/cloudshop/deploy-aws.sh
bash deploy-aws.sh
```

Or **Manual Steps:**

```bash
# Update system
sudo apt-get update && sudo apt-get upgrade -y

# Install Docker
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu
newgrp docker

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Clone/copy project
cd ~
# git clone <your-repo> cloudshop
# OR upload files via scp
scp -i cloudshop.pem -r ./cloudshop ubuntu@your-ip:~/

# Navigate and start
cd cloudshop
docker-compose up -d

# View logs
docker-compose logs -f backend
```

**4. Add Reverse Proxy (Nginx)**
```bash
# Install Nginx
sudo apt-get install -y nginx

# Create config
sudo tee /etc/nginx/sites-available/cloudshop > /dev/null << 'EOF'
server {
    listen 80;
    server_name _;
    location / {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
EOF

# Enable and restart
sudo ln -sf /etc/nginx/sites-available/cloudshop /etc/nginx/sites-enabled/default
sudo systemctl restart nginx
```

**5. Add SSL (Free with Let's Encrypt)**
```bash
# If you have a domain
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

**6. Access Your App**
```
http://your-ec2-ip
or
https://your-domain.com (if SSL configured)
```

---

## Verify Deployment

```bash
# Check containers
docker-compose ps

# Test API
curl http://localhost:5000/api/health

# View logs
docker-compose logs backend

# Check resource usage
docker stats
```

---

## Common Issues & Fixes

### ❌ Port 5000 already in use
```bash
docker-compose down
# Free port and retry
docker-compose up -d
```

### ❌ MySQL not connecting
```bash
docker-compose logs mysql
# Wait 30 seconds for MySQL to initialize
docker-compose exec mysql mysql -u root -p -e "SELECT 1;"
```

### ❌ Can't access from browser
```bash
# Check security group allows ports 80, 443, 5000
# Check firewall: sudo ufw status
# Restart Nginx: sudo systemctl restart nginx
```

### ❌ Out of memory
```bash
docker system prune -a
# Or upgrade EC2 to larger instance
```

---

## File Structure

```
cloudshop/
├── backend/                    # Node.js backend
│   ├── server.js
│   ├── routes/
│   ├── models/
│   └── config/
├── frontend/                   # HTML/CSS/JS frontend
│   ├── index.html
│   ├── js/
│   └── css/
├── docker-compose.yml          # Docker orchestration
├── Dockerfile                  # Backend Docker image
├── .env                       # Environment variables
├── DEPLOYMENT_GUIDE_COMPLETE.md    # Full guide
├── DEPLOYMENT_CHECKLIST.md    # Checklist
├── deploy-aws.sh              # Automated AWS deployment
└── test-docker-locally.sh     # Local Docker test script
```

---

## Deployment Files

### 📄 Read These First
1. **DEPLOYMENT_GUIDE_COMPLETE.md** - Comprehensive guide with all details
2. **DEPLOYMENT_CHECKLIST.md** - Step-by-step checklist for deployment
3. **This file** - Quick reference

### 🔧 Automation Scripts
- **deploy-aws.sh** - Automated EC2 deployment (run on EC2)
- **test-docker-locally.sh** - Local Docker testing script (run locally)

### ⚙️ Configuration Files
- **docker-compose.yml** - Services definition
- **Dockerfile** - Backend image definition
- **.env** - Environment variables
- **.env.example** - Template for .env

---

## AWS Free Tier Usage

| Service | Free Tier | Your App |
|---------|-----------|----------|
| EC2 | 750 hrs/month | ~1-2 hrs/day |
| MySQL (RDS) | Optional | Docker MySQL free |
| S3 | 5GB storage | Image uploads |
| CloudFront | 1TB bandwidth | CDN for images |
| **Status** | **✅ Free for 12 months** | |

---

## Monitoring

```bash
# Watch container health
docker-compose ps

# Follow backend logs
docker-compose logs -f backend

# Monitor resource usage
docker stats

# Test health endpoint
curl http://your-app:5000/api/health

# Check Nginx status
sudo systemctl status nginx
```

---

## Regular Maintenance

```bash
# Update and rebuild
git pull
docker-compose up -d --build

# Database backup
docker-compose exec mysql mysqldump -u cloudshop -p cloudshop > backup_$(date +%Y%m%d).sql

# View database
docker-compose exec mysql mysql -u cloudshop -p -e "SELECT * FROM users;"

# Update dependencies
docker-compose build --no-cache
docker-compose up -d --build

# Clean up
docker system prune -a
```

---

## Troubleshooting Guide

**Issue: App not accessible**
```bash
# 1. Check containers running
docker-compose ps

# 2. Check ports
sudo lsof -i :80
sudo lsof -i :5000

# 3. Check Nginx
sudo systemctl status nginx
sudo nginx -t

# 4. Check logs
docker-compose logs backend
sudo tail -f /var/log/nginx/error.log
```

**Issue: Database connection failed**
```bash
# Check MySQL running
docker-compose ps mysql

# Check logs
docker-compose logs mysql

# Connect manually
docker-compose exec mysql mysql -u root -p
```

**Issue: High CPU/Memory**
```bash
# Check resource usage
docker stats

# View running processes
docker top cloudshop-backend

# Reduce Docker resource limits in docker-compose.yml
```

---

## Success Indicators

✅ You've successfully deployed when:
- App loads in browser: http://your-ip:5000
- Can register and login
- Products display correctly
- Add to cart works
- API health check responds: http://your-ip:5000/api/health
- `docker-compose ps` shows all containers healthy

---

## Next Steps

1. **Domain Setup** (Optional)
   - Purchase domain (GoDaddy, Namecheap, etc.)
   - Point DNS to your EC2 IP
   - Update Nginx config with domain
   - Get SSL certificate

2. **Monitoring** (Recommended)
   - Enable CloudWatch monitoring
   - Set up email alerts
   - Create dashboards

3. **Backup Strategy** (Important)
   - Automated daily backups
   - Test restore procedures
   - Store backups in S3

4. **Scaling** (Future)
   - Auto-scaling groups
   - Multi-region deployment
   - Load balancing

---

## Support & Resources

- **AWS Free Tier:** https://aws.amazon.com/free
- **Docker Docs:** https://docs.docker.com
- **Let's Encrypt:** https://letsencrypt.org
- **Nginx Docs:** https://nginx.org/en/docs

---

## Team Checklist

- [ ] DevOps has SSH access
- [ ] Team trained on deployment
- [ ] Backup procedure documented
- [ ] Alert contacts configured
- [ ] Go-live date confirmed

---

**Status:** ✅ Ready for Deployment  
**Last Updated:** May 29, 2026  
**Estimated Setup Time:** 30 minutes (with automation script)
