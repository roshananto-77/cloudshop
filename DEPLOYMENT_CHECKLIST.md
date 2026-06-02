# 🚀 CloudShop Deployment Checklist

## Pre-Deployment ✅

### Local Setup
- [ ] App runs locally without Docker (`npm start`)
- [ ] App runs with Docker (`docker-compose up`)
- [ ] All npm tests pass
- [ ] Git repository initialized
- [ ] .env.example file created
- [ ] No secrets committed to git

### AWS Account Setup  
- [ ] AWS Account created
- [ ] Billing alerts set ($50, $100, etc.)
- [ ] AWS CLI installed locally
- [ ] AWS credentials configured (`aws configure`)
- [ ] IAM user with EC2 permissions created

---

## Docker Deployment (Option 1: Test Locally)

### Build & Test
- [ ] Dockerfile builds successfully
- [ ] docker-compose up works
- [ ] MySQL initializes properly
- [ ] Backend API responds to health checks
- [ ] Frontend loads without errors
- [ ] Can register and login

### Optimize
- [ ] Docker images are multi-stage optimized
- [ ] Unnecessary files excluded (.dockerignore)
- [ ] Health checks configured
- [ ] Restart policies set correctly
- [ ] Resource limits appropriate

---

## EC2 Deployment (Option 2: Deploy to AWS)

### Step 1: EC2 Setup
- [ ] EC2 instance launched (Ubuntu 22.04, t2.micro)
- [ ] Security group created with correct ports:
  - [ ] Port 22 (SSH) - restricted to your IP
  - [ ] Port 80 (HTTP) 
  - [ ] Port 443 (HTTPS)
  - [ ] Port 5000 (Node app, internal)
- [ ] Key pair (.pem file) stored securely locally
- [ ] Elastic IP assigned (optional but recommended)
- [ ] Instance tags added for organization

### Step 2: SSH Access
- [ ] SSH key permissions set: `chmod 400 cloudshop.pem`
- [ ] Can SSH into instance: `ssh -i cloudshop.pem ubuntu@your-ip`
- [ ] No connection errors

### Step 3: Docker Installation on EC2
- [ ] System updated: `sudo apt-get update && sudo apt-get upgrade -y`
- [ ] Docker installed and running
- [ ] Docker Compose installed
- [ ] User added to docker group
- [ ] Can run `docker ps` without sudo

### Step 4: Project Setup
- [ ] Project files copied to EC2 (~/cloudshop)
- [ ] .env file created with production values
- [ ] Database credentials secured
- [ ] JWT_SECRET generated (use strong random string)
- [ ] AWS credentials configured (if using S3)

### Step 5: Docker Services
- [ ] `docker-compose build` completes successfully
- [ ] `docker-compose up -d` starts all services
- [ ] MySQL container healthy
- [ ] Backend container healthy
- [ ] All ports accessible: `docker-compose ps`

### Step 6: Verify Services
- [ ] Backend API responds: `curl http://localhost:5000/api/health`
- [ ] Database connected and initialized
- [ ] Frontend loads in browser
- [ ] Can register new account
- [ ] Can login successfully

### Step 7: Reverse Proxy Setup
- [ ] Nginx installed
- [ ] Nginx config created at `/etc/nginx/sites-available/cloudshop`
- [ ] Config tested: `sudo nginx -t`
- [ ] Site enabled: `sudo ln -s sites-available/cloudshop sites-enabled/cloudshop`
- [ ] Nginx restarted: `sudo systemctl restart nginx`
- [ ] App accessible on port 80

### Step 8: SSL/HTTPS Setup
- [ ] Domain name purchased and DNS configured (if using custom domain)
- [ ] Certbot installed: `sudo apt-get install -y certbot python3-certbot-nginx`
- [ ] SSL certificate obtained: `sudo certbot --nginx -d your-domain.com`
- [ ] HTTPS working and HTTP redirects to HTTPS
- [ ] Auto-renewal enabled: `sudo systemctl enable certbot.timer`

### Step 9: Monitoring & Logging
- [ ] Docker logs accessible: `docker-compose logs backend`
- [ ] Nginx logs configured
- [ ] CloudWatch agent installed (optional)
- [ ] Monitoring dashboard set up (optional)
- [ ] Alerts configured for high CPU/memory

---

## Database Setup ✅

- [ ] MySQL running in Docker container
- [ ] Database initialized with schema
- [ ] User credentials secure
- [ ] Root password changed from default
- [ ] Backup mechanism configured
- [ ] Data persistence verified (volumes attached)

### Testing Database
- [ ] Can connect with credentials: `docker-compose exec mysql mysql -u cloudshop -p`
- [ ] Sample data loaded
- [ ] Queries execute successfully

---

## Security Hardening ✅

### Network Security
- [ ] Security group restrictions applied
- [ ] SSH access limited to known IPs (if possible)
- [ ] Database port not exposed to internet (5432 closed)
- [ ] Application runs behind reverse proxy
- [ ] SSL/TLS certificates valid

### Application Security
- [ ] JWT_SECRET is strong and unique
- [ ] DB passwords don't match anywhere else
- [ ] No API keys in code (use .env only)
- [ ] CORS configured appropriately
- [ ] Input validation enabled
- [ ] Rate limiting configured (optional)

### AWS IAM & Permissions
- [ ] EC2 role created with minimal permissions
- [ ] S3 bucket access configured (if using images)
- [ ] No root AWS credentials used
- [ ] Access keys rotated regularly

---

## Backup & Disaster Recovery ✅

- [ ] Daily database backups configured
- [ ] Backup storage location secured (S3)
- [ ] Backup restore procedure tested
- [ ] Application backup strategy defined
- [ ] Recovery time objective (RTO) established
- [ ] Recovery point objective (RPO) established

---

## Performance Optimization ✅

- [ ] Docker images optimized (multi-stage builds)
- [ ] Database indexes created
- [ ] Static files cached in Nginx
- [ ] Gzip compression enabled
- [ ] Connection pooling configured
- [ ] Load tested (optional)

---

## Post-Deployment ✅

### Access & Testing
- [ ] Application accessible from browser
- [ ] All features tested (login, products, checkout)
- [ ] Mobile responsiveness verified
- [ ] API endpoints tested with tools (Postman)
- [ ] Payment gateway integration tested (if applicable)

### Monitoring Setup
- [ ] CloudWatch alarms set for:
  - [ ] High CPU usage (>80%)
  - [ ] High memory usage (>80%)
  - [ ] High disk usage (>90%)
  - [ ] Failed API requests
- [ ] Log aggregation set up
- [ ] Error tracking configured (Sentry, etc.)

### Documentation
- [ ] Deployment steps documented
- [ ] Emergency contacts listed
- [ ] Runbook created for common issues
- [ ] Architecture diagram documented
- [ ] Credentials securely stored (AWS Secrets Manager)

---

## Maintenance Schedule ✅

- [ ] Weekly: Review logs and error rates
- [ ] Weekly: Test backup and restore
- [ ] Monthly: Update OS and Docker images
- [ ] Monthly: Review and optimize costs
- [ ] Quarterly: Security audit
- [ ] Quarterly: Update dependencies

---

## Cost Optimization ✅

- [ ] Using t2.micro for EC2 (Free tier eligible)
- [ ] No unnecessary AWS services active
- [ ] Data transfer minimized
- [ ] S3 lifecycle policies configured (if using S3)
- [ ] CloudFront configured for image distribution
- [ ] Set up billing alerts

---

## Final Sign-Off ✅

- [ ] App deployed successfully
- [ ] All systems monitored
- [ ] Team trained on operations
- [ ] Documentation complete
- [ ] Stakeholders notified
- [ ] Go-live date confirmed

---

## Emergency Contacts

| Role | Name | Contact | Notes |
|------|------|---------|-------|
| DevOps/Admin | | | |
| Database Admin | | | |
| Security Lead | | | |
| CTO/Tech Lead | | | |

---

## Quick Recovery Commands

```bash
# View logs
docker-compose logs backend

# Restart services
docker-compose restart

# Stop all
docker-compose down

# Full deployment from scratch
docker-compose down -v
docker-compose build --no-cache
docker-compose up -d

# Database backup
docker-compose exec mysql mysqldump -u root -p cloudshop > backup.sql

# Database restore
docker-compose exec -T mysql mysql -u root -p cloudshop < backup.sql
```

---

**Last Updated:** May 29, 2026
**Deployment Status:** ⭐ Ready for Production
