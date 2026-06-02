# CloudShop AWS Deployment - Quick Start Guide

## 🚀 5-Minute Quick Start

### Option 1: Automated Deployment (FASTEST)

```bash
# Windows
deploy-to-aws.bat

# Linux/Mac
chmod +x deploy-to-aws.sh
./deploy-to-aws.sh
```

This automatically:
- ✅ Creates ECR repository
- ✅ Builds and pushes Docker image
- ✅ Stores secrets in Secrets Manager

### Option 2: CloudFormation One-Click Deploy

```bash
# Set your parameters
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
AWS_REGION=us-east-1

# Get your ECR image URI (after running deploy script)
ECR_IMAGE_URI="$AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/cloudshop-api:latest"

# Deploy with CloudFormation
aws cloudformation create-stack \
    --stack-name cloudshop-prod \
    --template-body file://cloudformation-template.yaml \
    --parameters \
        ParameterKey=DBMasterPassword,ParameterValue=YourPassword123! \
        ParameterKey=ContainerImage,ParameterValue=$ECR_IMAGE_URI \
    --capabilities CAPABILITY_NAMED_IAM \
    --region $AWS_REGION

# Monitor deployment
aws cloudformation wait stack-create-complete \
    --stack-name cloudshop-prod \
    --region $AWS_REGION

# Get outputs
aws cloudformation describe-stacks \
    --stack-name cloudshop-prod \
    --query 'Stacks[0].Outputs' \
    --region $AWS_REGION
```

---

## ⚙️ Step-by-Step Manual Deployment

### Step 1: Prerequisites (5 mins)

```bash
# Install AWS CLI (if not already installed)
# Windows: Download from https://awscli.amazonaws.com/AWSCLIV2.msi
# Mac: brew install awscli
# Linux: sudo apt install awscli

# Configure AWS credentials
aws configure
# Enter your AWS Access Key, Secret Key, and default region (us-east-1)

# Verify
aws sts get-caller-identity
```

### Step 2: Build & Push Docker Image (10 mins)

```bash
# Get AWS Account ID
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
AWS_REGION=us-east-1
ECR_REPO_NAME=cloudshop-api
ECR_REPO_URI="$AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$ECR_REPO_NAME"

# Create ECR repository
aws ecr create-repository --repository-name $ECR_REPO_NAME --region $AWS_REGION

# Login to ECR
aws ecr get-login-password --region $AWS_REGION | \
    docker login --username AWS --password-stdin $ECR_REPO_URI

# Build Docker image
docker build -t $ECR_REPO_NAME:latest .

# Tag and push
docker tag $ECR_REPO_NAME:latest $ECR_REPO_URI:latest
docker push $ECR_REPO_URI:latest

# Verify
aws ecr list-images --repository-name $ECR_REPO_NAME --region $AWS_REGION
```

### Step 3: Create RDS Database (10 mins)

```bash
# Create RDS MySQL instance
aws rds create-db-instance \
    --db-instance-identifier cloudshop-db \
    --db-instance-class db.t3.micro \
    --engine mysql \
    --engine-version 8.0.32 \
    --master-username admin \
    --master-user-password 'YourStrongPassword123!' \
    --allocated-storage 20 \
    --storage-type gp2 \
    --publicly-accessible \
    --backup-retention-period 7 \
    --region $AWS_REGION

# Wait for database to be ready (5-10 minutes)
aws rds wait db-instance-available \
    --db-instance-identifier cloudshop-db \
    --region $AWS_REGION

# Get the endpoint
RDS_ENDPOINT=$(aws rds describe-db-instances \
    --db-instance-identifier cloudshop-db \
    --query 'DBInstances[0].Endpoint.Address' \
    --output text)

echo "Database ready at: $RDS_ENDPOINT"
```

### Step 4: Initialize Database (5 mins)

```bash
# Install MySQL client if needed
# Mac: brew install mysql-client
# Linux: sudo apt install mysql-client
# Windows: Download from https://dev.mysql.com/downloads/mysql/

# Initialize schema
mysql -h $RDS_ENDPOINT \
    -u admin \
    -p'YourStrongPassword123!' \
    < backend/config/init.sql

# Verify
mysql -h $RDS_ENDPOINT \
    -u admin \
    -p'YourStrongPassword123!' \
    cloudshop -e "SHOW TABLES;"
```

### Step 5: Store Secrets (3 mins)

```bash
# Store in AWS Secrets Manager
aws secretsmanager create-secret \
    --name cloudshop/db-host \
    --secret-string "$RDS_ENDPOINT" \
    --region $AWS_REGION

aws secretsmanager create-secret \
    --name cloudshop/db-user \
    --secret-string "admin" \
    --region $AWS_REGION

aws secretsmanager create-secret \
    --name cloudshop/db-password \
    --secret-string "YourStrongPassword123!" \
    --region $AWS_REGION

aws secretsmanager create-secret \
    --name cloudshop/db-name \
    --secret-string "cloudshop" \
    --region $AWS_REGION

aws secretsmanager create-secret \
    --name cloudshop/jwt-secret \
    --secret-string "your-super-secret-jwt-key-min-32-chars-required" \
    --region $AWS_REGION
```

### Step 6: Create IAM Roles (5 mins)

```bash
# Create ECS Task Execution Role
aws iam create-role \
    --role-name ecsTaskExecutionRole \
    --assume-role-policy-document file://trust-policy.json

# Attach policies
aws iam attach-role-policy \
    --role-name ecsTaskExecutionRole \
    --policy-arn arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy

aws iam attach-role-policy \
    --role-name ecsTaskExecutionRole \
    --policy-arn arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryReadOnly
```

### Step 7: Create ECS Cluster (3 mins)

```bash
# Create cluster
aws ecs create-cluster \
    --cluster-name cloudshop-cluster \
    --region $AWS_REGION

# Verify
aws ecs list-clusters --region $AWS_REGION
```

### Step 8: Register Task Definition (3 mins)

```bash
# Update task definition with your AWS_ACCOUNT_ID and AWS_REGION
sed -i "s/AWS_ACCOUNT_ID/$AWS_ACCOUNT_ID/g" ecs-task-definition.json
sed -i "s/AWS_REGION/$AWS_REGION/g" ecs-task-definition.json

# Register
aws ecs register-task-definition \
    --cli-input-json file://ecs-task-definition.json \
    --region $AWS_REGION
```

### Step 9: Create Application Load Balancer (10 mins)

**Via AWS Console** (easier than CLI):
1. Go to EC2 > Load Balancers
2. Create Application Load Balancer
3. Name: `cloudshop-alb`
4. Scheme: Internet-facing
5. Listeners: HTTP:80
6. Create target group:
   - Name: `cloudshop-tg`
   - Protocol: HTTP
   - Port: 5000
7. Configure health check: `/health`

### Step 10: Create ECS Service (5 mins)

**Via AWS Console**:
1. Go to ECS > Clusters > cloudshop-cluster
2. Create Service
3. Launch type: FARGATE
4. Task definition: cloudshop-api
5. Service name: cloudshop-service
6. Desired count: 2
7. Networking: Choose VPC and subnets
8. Load balancing: Select ALB
9. Target group: cloudshop-tg
10. Create

---

## 🧪 Testing & Verification

### Test API Endpoint

```bash
# Get ALB DNS name
ALB_URL=$(aws elbv2 describe-load-balancers \
    --region $AWS_REGION \
    --query 'LoadBalancers[?LoadBalancerName==`cloudshop-alb`].DNSName' \
    --output text)

# Wait for service to be healthy (~2-3 minutes)
sleep 120

# Test health endpoint
curl http://$ALB_URL/health

# Test API
curl http://$ALB_URL/api/products

# List first product
curl http://$ALB_URL/api/products | jq '.[0]'
```

### Test Frontend

1. Deploy frontend to S3 + CloudFront (optional):
   ```bash
   # Create S3 bucket
   aws s3 mb s3://cloudshop-frontend-$(date +%s) --region $AWS_REGION
   
   # Upload frontend files
   aws s3 sync . s3://cloudshop-frontend-xxxxx/ \
       --exclude "backend/*" \
       --exclude "database/*" \
       --exclude "docker*" \
       --exclude ".env*"
   ```

2. Or update API URL in index.html:
   ```html
   <script>
     const API_BASE_URL = 'http://cloudshop-alb-xxxxx.us-east-1.elb.amazonaws.com';
   </script>
   ```

### Load Testing

```bash
# Install Apache Bench
# Mac: brew install httpd
# Linux: sudo apt install apache2-utils

# Run load test
ab -n 1000 -c 10 http://$ALB_URL/api/products

# Monitor in CloudWatch
aws cloudwatch get-metric-statistics \
    --namespace AWS/ECS \
    --metric-name CPUUtilization \
    --dimensions Name=ServiceName,Value=cloudshop-service Name=ClusterName,Value=cloudshop-cluster \
    --statistics Average \
    --start-time 2024-01-01T00:00:00Z \
    --end-time 2024-01-01T23:59:59Z \
    --period 300
```

---

## 📊 Monitoring & Logs

```bash
# View ECS service status
aws ecs describe-services \
    --cluster cloudshop-cluster \
    --services cloudshop-service \
    --region $AWS_REGION

# View running tasks
aws ecs list-tasks \
    --cluster cloudshop-cluster \
    --region $AWS_REGION

# View logs
aws logs tail /ecs/cloudshop-api --follow --region $AWS_REGION

# Get log events
aws logs get-log-events \
    --log-group-name /ecs/cloudshop-api \
    --log-stream-name <stream-name>
```

---

## 💰 Cost Optimization

### Current Setup Cost (~$50/month)
- **ECS Fargate**: 2 tasks × 256 CPU × 512 MB ≈ $20/month
- **RDS MySQL**: db.t3.micro ≈ $15/month
- **Application Load Balancer**: ≈ $5/month
- **Data Transfer**: ≈ $10/month

### Cost Reduction Options
1. **Use 1 task instead of 2** (-$10/month, less reliable)
2. **Scale down during off-hours** with auto-scaling
3. **Use Aurora Serverless** for DB (-$10/month with variable usage)
4. **Use NAT gateway** only when needed

---

## 🔒 Security Best Practices

### Implement These After Deployment

1. **Enable HTTPS/SSL**
   ```bash
   # Request certificate in ACM, add to ALB listener
   aws acm request-certificate --domain-name cloudshop.example.com
   ```

2. **Restrict RDS Access**
   - Remove public access
   - Only allow from ECS security group

3. **Enable VPC Endpoints**
   - For S3, Secrets Manager, ECR

4. **Setup WAF (Web Application Firewall)**
   ```bash
   aws wafv2 create-web-acl --region $AWS_REGION \
       --name cloudshop-waf \
       --default-action Block={}
   ```

5. **Enable CloudTrail for audit logs**
   ```bash
   aws cloudtrail create-trail --name cloudshop-trail
   ```

---

## 🧹 Cleanup (Delete Everything)

```bash
# Delete ECS service
aws ecs delete-service \
    --cluster cloudshop-cluster \
    --service cloudshop-service \
    --force \
    --region $AWS_REGION

# Delete ECS cluster
aws ecs delete-cluster \
    --cluster cloudshop-cluster \
    --region $AWS_REGION

# Delete RDS database
aws rds delete-db-instance \
    --db-instance-identifier cloudshop-db \
    --skip-final-snapshot \
    --region $AWS_REGION

# Delete ECR repository
aws ecr delete-repository \
    --repository-name cloudshop-api \
    --force \
    --region $AWS_REGION

# Delete ALB (via console)
# Delete secrets
aws secretsmanager delete-secret \
    --secret-id cloudshop/jwt-secret \
    --force-delete-without-recovery
```

---

## 📝 Troubleshooting

### Tasks failing to start
```bash
# Check task logs
aws logs tail /ecs/cloudshop-api --follow

# Check task details
aws ecs describe-tasks \
    --cluster cloudshop-cluster \
    --tasks <task-arn>
```

### Cannot connect to database
```bash
# Verify RDS is running
aws rds describe-db-instances \
    --db-instance-identifier cloudshop-db

# Test connection
mysql -h $RDS_ENDPOINT -u admin -p'password' cloudshop -e "SELECT 1;"
```

### ALB not routing traffic
```bash
# Check target health
aws elbv2 describe-target-health \
    --target-group-arn <tg-arn>
```

---

## 📚 Additional Resources

- [AWS ECS Documentation](https://docs.aws.amazon.com/ecs/)
- [AWS RDS Documentation](https://docs.aws.amazon.com/rds/)
- [AWS CloudFormation Documentation](https://docs.aws.amazon.com/cloudformation/)
- [AWS CLI Reference](https://docs.aws.amazon.com/cli/)

---

**Need Help?** Check `AWS_DEPLOYMENT_COMPLETE.md` for detailed explanations.

