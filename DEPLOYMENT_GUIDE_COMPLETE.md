# CloudShop - AWS & Docker Deployment Guide

## 🚀 Quick Deploy with Docker Compose (LOCAL)

### Step 1: Build & Run with Docker Compose
```bash
# Navigate to project root
cd cloudshop

# Build and start all services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f backend
```

**Access:**
- Frontend: http://localhost:5000
- Backend API: http://localhost:5000/api
- MySQL: localhost:3306

### Step 2: Stop Services
```bash
docker-compose down

# Remove volumes
docker-compose down -v
```

---

## ☁️ Deploy to AWS (EC2 + Docker)

### Prerequisites
1. **AWS Account** with EC2 access
2. **AWS CLI** installed locally
3. **Docker** & **Docker Compose** installed on EC2 instance
4. **EC2 Key Pair** (.pem file) for SSH access

### Step 1: Launch EC2 Instance

**Using AWS Console:**
1. Go to EC2 → Instances → Launch Instance
2. Select: **Ubuntu 22.04 LTS** (Free tier eligible)
3. Instance type: **t2.micro** (Free tier)
4. Security Group: Allow ports 22 (SSH), 80 (HTTP), 443 (HTTPS), 5000
5. Storage: 20GB (Free tier includes 30GB/month)
6. Download `.pem` key file

**Or Using AWS CLI:**
```bash
aws ec2 run-instances \
  --image-id ami-0c55b159cbfafe1f0 \
  --instance-type t2.micro \
  --key-name cloudshop-key \
  --security-groups cloudshop-sg \
  --region us-east-1
```

### Step 2: Connect to EC2

```bash
# Set permissions on key file
chmod 400 cloudshop.pem

# SSH into instance (replace with your public IP)
ssh -i cloudshop.pem ubuntu@your-ec2-public-ip
```

### Step 3: Install Docker on EC2

```bash
# Update system
sudo apt-get update
sudo apt-get upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Add user to docker group
sudo usermod -aG docker ubuntu

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify installation
docker --version
docker-compose --version
```

### Step 4: Clone Project on EC2

```bash
cd ~

# Clone your repo (or copy files)
git clone <your-repo-url> cloudshop
cd cloudshop

# Or if not in git, copy files via scp:
# scp -i cloudshop.pem -r ./cloudshop ubuntu@your-ip:~/
```

### Step 5: Update Environment Variables

```bash
# Edit .env for production
nano .env

# Change these values:
NODE_ENV=production
DB_HOST=mysql
DB_USER=cloudshop
DB_PASSWORD=your_strong_password_here
JWT_SECRET=your_long_random_secret_key_here
USE_MOCK_DATABASE=false  # Use real MySQL
```

### Step 6: Deploy with Docker Compose

```bash
# Navigate to cloudshop directory
cd ~/cloudshop

# Start services in background
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f backend

# View specific service logs
docker-compose logs backend
docker-compose logs mysql
```

### Step 7: Configure Reverse Proxy (Nginx)

```bash
# Install Nginx
sudo apt-get install -y nginx

# Create config file
sudo nano /etc/nginx/sites-available/cloudshop

# Add this configuration:
```

```nginx
server {
    listen 80;
    server_name your-domain.com;  # Replace with your domain
    
    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Enable the site
sudo ln -s /etc/nginx/sites-available/cloudshop /etc/nginx/sites-enabled/

# Test Nginx config
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

### Step 8: Set Up SSL (Free with Let's Encrypt)

```bash
# Install Certbot
sudo apt-get install -y certbot python3-certbot-nginx

# Generate SSL certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal setup (runs automatically)
sudo systemctl enable certbot.timer
```

### Step 9: Access Your App

```
http://your-ec2-public-ip
or
https://your-domain.com (if domain configured)
```

---

## 📊 AWS Free Tier Limits (12 months)

| Service | Limit | Your Usage |
|---------|-------|-----------|
| **EC2** | 750 hours/month t2.micro | 1 instance = ~30/month |
| **RDS** (MySQL) | 750 hours/month t2.micro | Alternative to Docker |
| **S3** | 5GB storage, 1TB bandwidth | Image uploads |
| **CloudFront** | 1TB bandwidth/month | CDN for images |
| **Data Transfer** | 15GB/month out | Included |

---

## 🔒 Security Best Practices

```bash
# 1. Update security group rules
aws ec2 authorize-security-group-ingress \
  --group-id sg-xxxxxxxx \
  --protocol tcp \
  --port 22 \
  --cidr 0.0.0.0/32  # Replace with your IP only

# 2. Change MySQL password
docker-compose exec mysql mysql -u root -p
mysql> ALTER USER 'cloudshop'@'%' IDENTIFIED BY 'new_password';

# 3. Rotate JWT secret regularly
# Update JWT_SECRET in .env and restart

# 4. Enable automated backups
# Add to docker-compose.yml volumes backup scripts
```

---

## 🚀 Deployment Checklist

- [ ] AWS account created
- [ ] EC2 instance launched (Ubuntu 22.04, t2.micro)
- [ ] Security group configured (ports 22, 80, 443, 5000)
- [ ] SSH key pair downloaded and secured (chmod 400)
- [ ] Connected to EC2 instance via SSH
- [ ] Docker & Docker Compose installed
- [ ] Project cloned/copied to EC2
- [ ] .env file updated for production
- [ ] docker-compose up -d executed
- [ ] Nginx reverse proxy configured
- [ ] SSL certificate installed (Let's Encrypt)
- [ ] Domain DNS pointing to EC2 IP (if using custom domain)
- [ ] Application accessible at http://your-ip or https://your-domain
- [ ] Database initialized and running
- [ ] Monitoring set up (CloudWatch)
- [ ] Backups configured

---

## 📱 Monitoring & Maintenance

```bash
# View running containers
docker ps

# View resource usage
docker stats

# Check container health
docker-compose exec backend npm run health-check

# View database tables
docker-compose exec mysql mysql -u cloudshop -p cloudshop -e "SHOW TABLES;"

# Backup database
docker-compose exec mysql mysqldump -u cloudshop -p cloudshop > backup.sql

# View logs (last 100 lines)
docker-compose logs --tail=100 backend

# Restart services
docker-compose restart backend
docker-compose restart mysql

# Update and rebuild
git pull
docker-compose up -d --build
```

---

## 💰 Estimated Monthly Costs (After 12-month free tier)

| Service | Cost | Notes |
|---------|------|-------|
| EC2 t2.micro | ~$9/month | If not in free tier |
| RDS/MySQL | ~$15/month | Optional (use Docker MySQL) |
| S3 storage | ~$0.50/month | For 5GB storage |
| CloudFront | ~$0.085/GB | Only pay for bandwidth used |
| **Total** | **~$9-25/month** | Very cost-effective |

---

## 🔧 Troubleshooting

**Container won't start:**
```bash
docker-compose logs backend
# Check for port conflicts: sudo lsof -i :5000
```

**Database connection issues:**
```bash
docker-compose exec mysql mysql -u root -p -e "SELECT VERSION();"
```

**Out of disk space:**
```bash
docker system prune -a
```

**High CPU/Memory:**
```bash
docker stats
# Scale down in docker-compose.yml
```

---

## ✅ All Done!

Your CloudShop is now live on AWS! 🎉

**Next Steps:**
- Set up monitoring (CloudWatch, New Relic)
- Configure auto-scaling
- Set up CI/CD with Jenkins (included in project)
- Enable database backups
- Monitor costs
