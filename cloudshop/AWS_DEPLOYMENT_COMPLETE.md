# CloudShop - Complete AWS Deployment Guide

## Overview
Deploy CloudShop to AWS with:
- **Frontend**: S3 + CloudFront (CDN)
- **Backend API**: ECS Fargate + Application Load Balancer
- **Database**: RDS MySQL 8.0 with automated backups
- **Registry**: ECR for Docker images
- **SSL**: Certificate Manager
- **Monitoring**: CloudWatch

---

## Phase 1: Prerequisites Setup (10 mins)

### 1.1 AWS Account Setup
```bash
# Install AWS CLI v2
# Windows: Download from https://awscli.amazonaws.com/AWSCLIV2.msi
# Mac: brew install awscli
# Linux: sudo apt-get install awscli

# Verify installation
aws --version

# Configure AWS credentials
aws configure
# Enter:
# - AWS Access Key ID: [Your Key]
# - AWS Secret Access Key: [Your Secret]
# - Default Region: us-east-1
# - Default Output Format: json
```

### 1.2 Install Required Tools
```bash
# Docker (for building images)
docker --version

# Node.js (for backend)
node --version

# AWS CLI
aws --version
```

### 1.3 Create IAM User for Deployment
```bash
# Via AWS Console:
# 1. Go to IAM > Users > Create User
# 2. User name: cloudshop-deployer
# 3. Select "Access key" as credential type
# 4. Attach policies:
#    - AmazonEC2ContainerRegistryPowerUser (ECR)
#    - AmazonECS_FullAccess (ECS)
#    - AmazonRDSFullAccess (RDS)
#    - AmazonS3FullAccess (S3)
#    - CloudFrontFullAccess
#    - IAMFullAccess
# 5. Create access keys and save safely
```

---

## Phase 2: Prepare Docker Image (10 mins)

### 2.1 Update Dockerfile for Production
**File**: `Dockerfile`
```dockerfile
# Multi-stage build for production
FROM node:18-alpine as builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM node:18-alpine
WORKDIR /app
RUN apk add --no-cache dumb-init
USER node
COPY --from=builder /app/node_modules ./node_modules
COPY . .

EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD node -e "require('http').get('http://localhost:5000/health', (res) => process.exit(res.statusCode !== 200))"

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server.js"]
```

### 2.2 Build and Push to ECR

**Step 1: Create ECR Repository**
```bash
# Create repository
aws ecr create-repository --repository-name cloudshop-api --region us-east-1

# Output will show the URI:
# 123456789012.dkr.ecr.us-east-1.amazonaws.com/cloudshop-api
```

**Step 2: Login to ECR**
```bash
# Get login token
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin 123456789012.dkr.ecr.us-east-1.amazonaws.com

# (Replace 123456789012 with your AWS Account ID)
```

**Step 3: Build and Push Image**
```bash
# Build image
docker build -t cloudshop-api .

# Tag image
docker tag cloudshop-api:latest 123456789012.dkr.ecr.us-east-1.amazonaws.com/cloudshop-api:latest

# Push to ECR
docker push 123456789012.dkr.ecr.us-east-1.amazonaws.com/cloudshop-api:latest

# Verify in ECR console
aws ecr list-images --repository-name cloudshop-api --region us-east-1
```

---

## Phase 3: Setup RDS MySQL (15 mins)

### 3.1 Create RDS MySQL Instance

**Via AWS Console:**
1. Go to **RDS** > **Create database**
2. Select **MySQL** 8.0
3. **DB instance identifier**: `cloudshop-db`
4. **Username**: `admin`
5. **Password**: Generate strong password (save it!)
6. **DB instance class**: `db.t3.micro` (free tier eligible)
7. **Storage**: 20 GB (auto-scaling enabled)
8. **Connectivity**:
   - VPC: Default
   - Publicly accessible: Yes (for now, restrict later)
9. **Backup retention**: 7 days
10. **Encryption**: Enable
11. **Create database**

### 3.2 Get Database Endpoint
```bash
# AWS Console > RDS > Databases > cloudshop-db
# Endpoint: cloudshop-db.xxxxx.us-east-1.rds.amazonaws.com
# Port: 3306
```

### 3.3 Initialize Database Schema

**Download init script and run:**
```bash
# Get your RDS endpoint
RDS_ENDPOINT="cloudshop-db.xxxxx.us-east-1.rds.amazonaws.com"
MYSQL_USER="admin"
MYSQL_PASSWORD="your-strong-password"

# Connect and run init script
mysql -h $RDS_ENDPOINT -u $MYSQL_USER -p$MYSQL_PASSWORD < backend/config/init.sql

# Verify
mysql -h $RDS_ENDPOINT -u $MYSQL_USER -p$MYSQL_PASSWORD -e "USE cloudshop; SHOW TABLES;"
```

### 3.4 Create Security Group for RDS

**AWS Console:**
1. EC2 > Security Groups > Create Security Group
2. Name: `cloudshop-db-sg`
3. Allow inbound on port 3306 from:
   - ECS Security Group
   - Your IP (for admin access)

---

## Phase 4: Setup IAM Roles for ECS (10 mins)

### 4.1 Create ECS Task Execution Role

**Via AWS Console or CLI:**
```bash
# Create role
aws iam create-role --role-name ecsTaskExecutionRole \
    --assume-role-policy-document file://trust-policy.json

# Attach policy
aws iam attach-role-policy --role-name ecsTaskExecutionRole \
    --policy-arn arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy

# Attach ECR policy
aws iam attach-role-policy --role-name ecsTaskExecutionRole \
    --policy-arn arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryReadOnly
```

**File**: `trust-policy.json`
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": "ecs-tasks.amazonaws.com"
      },
      "Action": "sts:AssumeRole"
    }
  ]
}
```

---

## Phase 5: Create ECS Cluster & Service (20 mins)

### 5.1 Create ECS Cluster

**Via AWS Console:**
1. Go to **ECS** > **Clusters** > **Create cluster**
2. Cluster name: `cloudshop-cluster`
3. Infrastructure: **Fargate**
4. Create

### 5.2 Create Task Definition

**File**: `ecs-task-definition.json`
```json
{
  "family": "cloudshop-api",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "256",
  "memory": "512",
  "containerDefinitions": [
    {
      "name": "cloudshop-api",
      "image": "123456789012.dkr.ecr.us-east-1.amazonaws.com/cloudshop-api:latest",
      "portMappings": [
        {
          "containerPort": 5000,
          "hostPort": 5000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "NODE_ENV",
          "value": "production"
        },
        {
          "name": "PORT",
          "value": "5000"
        }
      ],
      "secrets": [
        {
          "name": "DB_HOST",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789012:secret:cloudshop/db-host"
        },
        {
          "name": "DB_USER",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789012:secret:cloudshop/db-user"
        },
        {
          "name": "DB_PASSWORD",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789012:secret:cloudshop/db-password"
        },
        {
          "name": "DB_NAME",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789012:secret:cloudshop/db-name"
        },
        {
          "name": "JWT_SECRET",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789012:secret:cloudshop/jwt-secret"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/cloudshop-api",
          "awslogs-region": "us-east-1",
          "awslogs-stream-prefix": "ecs"
        }
      }
    }
  ],
  "executionRoleArn": "arn:aws:iam::123456789012:role/ecsTaskExecutionRole"
}
```

**Register task definition:**
```bash
aws ecs register-task-definition --cli-input-json file://ecs-task-definition.json
```

### 5.3 Store Secrets in AWS Secrets Manager

```bash
# Store database credentials
aws secretsmanager create-secret --name cloudshop/db-host \
    --secret-string "cloudshop-db.xxxxx.us-east-1.rds.amazonaws.com"

aws secretsmanager create-secret --name cloudshop/db-user \
    --secret-string "admin"

aws secretsmanager create-secret --name cloudshop/db-password \
    --secret-string "your-strong-password"

aws secretsmanager create-secret --name cloudshop/db-name \
    --secret-string "cloudshop"

aws secretsmanager create-secret --name cloudshop/jwt-secret \
    --secret-string "your-super-secret-jwt-key-change-this"
```

### 5.4 Create Load Balancer

**Via AWS Console:**
1. **EC2** > **Load Balancers** > **Create Load Balancer**
2. Type: **Application Load Balancer**
3. Name: `cloudshop-alb`
4. Scheme: Internet-facing
5. IP address type: IPv4
6. **Listeners and routing**: Port 80 → Create target group
7. Target group name: `cloudshop-tg`
8. Protocol: HTTP, Port: 5000
9. Create

### 5.5 Create ECS Service

**Via AWS Console:**
1. **ECS** > **cloudshop-cluster** > **Services** > **Create**
2. Launch type: **FARGATE**
3. Task definition: **cloudshop-api:1**
4. Service name: `cloudshop-service`
5. Desired count: **2** (for high availability)
6. VPC & Subnets: Default
7. Security group: Create new
8. Load balancing: Application Load Balancer
9. Load balancer: `cloudshop-alb`
10. Target group: `cloudshop-tg`
11. **Create service**

---

## Phase 6: Deploy Frontend to S3 + CloudFront (15 mins)

### 6.1 Create S3 Bucket

```bash
# Create bucket (bucket names must be globally unique)
aws s3 mb s3://cloudshop-frontend-prod-$(date +%s)

# Enable versioning
aws s3api put-bucket-versioning --bucket cloudshop-frontend-prod-xxxxx \
    --versioning-configuration Status=Enabled

# Enable static website hosting
aws s3api put-bucket-website --bucket cloudshop-frontend-prod-xxxxx \
    --website-configuration file://s3-website-config.json
```

**File**: `s3-website-config.json`
```json
{
  "IndexDocument": {
    "Suffix": "index.html"
  },
  "ErrorDocument": {
    "Key": "index.html"
  }
}
```

### 6.2 Build & Upload Frontend

```bash
# Build frontend (if using build process)
# For this project, just zip and upload
cd cloudshop

# Upload all frontend files
aws s3 sync . s3://cloudshop-frontend-prod-xxxxx/ \
    --exclude "backend/*" \
    --exclude "database/*" \
    --exclude "docker*" \
    --exclude ".env*" \
    --exclude "node_modules/*"

# Set cache headers
aws s3 cp s3://cloudshop-frontend-prod-xxxxx/ s3://cloudshop-frontend-prod-xxxxx/ \
    --recursive \
    --metadata-directive COPY \
    --cache-control "max-age=86400" \
    --exclude "*" \
    --include "*.html" \
    --cache-control "max-age=0"
```

### 6.3 Create CloudFront Distribution

**Via AWS Console:**
1. **CloudFront** > **Create distribution**
2. Origin domain: Your S3 bucket
3. S3 access: Create OAC (Origin Access Control)
4. Default root object: `index.html`
5. Redirect HTTP to HTTPS
6. Create distribution

**Output**: CloudFront domain (d123abc.cloudfront.net)

### 6.4 Update Backend API URL

**File**: `index.html` (Update API endpoint)
```html
<!-- Change from localhost to ALB URL -->
<script>
  const API_BASE_URL = 'http://cloudshop-alb-xxxxx.us-east-1.elb.amazonaws.com';
</script>
```

Re-upload to S3.

---

## Phase 7: Setup Custom Domain (Optional, 10 mins)

### 7.1 Register Domain (if needed)
- Route 53 > Register domain
- Or use external registrar (GoDaddy, Namecheap, etc.)

### 7.2 Create SSL Certificate

```bash
# Request certificate in ACM
aws acm request-certificate \
    --domain-name cloudshop.example.com \
    --validation-method DNS \
    --region us-east-1

# Verify domain ownership via DNS
```

### 7.3 Update ALB for HTTPS

1. **EC2** > **Load Balancers** > **cloudshop-alb**
2. Add listener: HTTPS (443)
3. Select certificate from ACM
4. Route to target group

### 7.4 Setup DNS

**Route 53:**
1. Create hosted zone for your domain
2. Create A record pointing to ALB
3. Create CNAME for CloudFront if using custom domain

---

## Phase 8: Monitoring & Logging (5 mins)

### 8.1 CloudWatch Logs

```bash
# Create log group
aws logs create-log-group --log-group-name /ecs/cloudshop-api

# View logs
aws logs tail /ecs/cloudshop-api --follow
```

### 8.2 Setup Alarms

**Via AWS Console:**
1. **CloudWatch** > **Alarms** > **Create alarm**
2. Metric: ECS Service CPU Utilization > 80%
3. Action: SNS notification to your email

---

## Phase 9: Testing & Verification (10 mins)

### 9.1 Test API Endpoint

```bash
# Get ALB URL
ALB_URL=$(aws elbv2 describe-load-balancers \
    --names cloudshop-alb \
    --query 'LoadBalancers[0].DNSName' \
    --output text)

# Test health endpoint
curl http://$ALB_URL/health

# Test API
curl http://$ALB_URL/api/products
```

### 9.2 Test Frontend

- Open CloudFront domain (or custom domain)
- Verify all features work
- Check API calls in browser console

### 9.3 Run Load Test

```bash
# Install Apache Bench
# Mac: brew install httpd
# Linux: sudo apt install apache2-utils
# Windows: Download or use WSL

# Load test
ab -n 1000 -c 10 http://$ALB_URL/api/products
```

---

## Phase 10: Production Checklist

- [ ] Database backups configured (7 days retention)
- [ ] CloudWatch alarms setup
- [ ] Custom domain configured
- [ ] HTTPS/SSL enabled
- [ ] API rate limiting configured (nginx)
- [ ] Environment variables secured in Secrets Manager
- [ ] Monitoring dashboard created
- [ ] Disaster recovery plan documented
- [ ] Admin password changed from default
- [ ] JWT secret strong and rotated

---

## Cost Estimation (Monthly)

| Service | Usage | Cost |
|---------|-------|------|
| ECS Fargate | 2 tasks × 0.25 CPU × 512 MB | ~$20 |
| RDS MySQL | db.t3.micro × 24hrs | ~$15 |
| ALB | Data processing | ~$5 |
| S3 | Storage + requests | ~$5 |
| CloudFront | Data transfer | ~$5 |
| **Total** | | **~$50/month** |

---

## Troubleshooting

### Tasks stuck in PROVISIONING
```bash
# Check task logs
aws ecs describe-tasks --cluster cloudshop-cluster \
    --tasks <task-arn> --query 'tasks[0].lastStatus'

# Check task definition
aws ecs describe-task-definition --task-definition cloudshop-api
```

### API not responding
```bash
# Check ALB health
aws elbv2 describe-target-health \
    --target-group-arn arn:aws:elasticloadbalancing:...

# Check security groups
aws ec2 describe-security-groups \
    --filters Name=group-name,Values=cloudshop-sg
```

### Database connection failed
```bash
# Test RDS connection
mysql -h cloudshop-db.xxxxx.us-east-1.rds.amazonaws.com \
    -u admin -p<password> -e "SELECT 1"

# Check security group rules
aws ec2 describe-security-group-rules \
    --filters Name=group-id,Values=sg-xxxxx
```

---

## Cleanup (if needed)

```bash
# Delete ECS service
aws ecs delete-service --cluster cloudshop-cluster \
    --service cloudshop-service --force

# Delete RDS database
aws rds delete-db-instance --db-instance-identifier cloudshop-db \
    --skip-final-snapshot

# Delete S3 bucket
aws s3 rm s3://cloudshop-frontend-prod-xxxxx --recursive
aws s3 rb s3://cloudshop-frontend-prod-xxxxx

# Delete ECR repository
aws ecr delete-repository --repository-name cloudshop-api --force

# Delete ALB
aws elbv2 delete-load-balancer --load-balancer-arn arn:aws:elasticloadbalancing:...
```

---

## Next Steps After Deployment

1. Monitor application in CloudWatch
2. Setup CI/CD pipeline (GitHub Actions → ECR → ECS)
3. Configure auto-scaling for ECS tasks
4. Setup backup and disaster recovery
5. Add WAF (Web Application Firewall)
6. Enable VPC Flow Logs for security
7. Setup VPN for database access (remove public access)
8. Implement database read replicas for scaling

---

**Total Deployment Time**: ~90 minutes (first time)

**Questions or issues?** Check the troubleshooting section or AWS documentation.
