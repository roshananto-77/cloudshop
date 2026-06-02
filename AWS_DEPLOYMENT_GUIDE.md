# AWS Deployment Guide for CloudShop

## Overview
This guide helps you deploy CloudShop to AWS using Docker and Jenkins CI/CD.

## AWS Architecture

```
┌─────────────────────────────────────────┐
│          AWS Cloud                      │
├─────────────────────────────────────────┤
│  ┌──────────────┐      ┌──────────────┐ │
│  │   CloudFront │      │ Route 53     │ │
│  │    (CDN)     │      │   (DNS)      │ │
│  └────────┬─────┘      └──────┬───────┘ │
│           │                    │         │
│     ┌─────▼────────────────────▼──┐     │
│     │    Elastic Load Balancer    │     │
│     └─────┬──────────────────────┘      │
│           │                             │
│  ┌────────▼──────────────────────────┐  │
│  │  ECS Cluster / EC2 Instance       │  │
│  │  ┌─────────────────────────────┐  │  │
│  │  │  CloudShop Docker Container │  │  │
│  │  └─────────────────────────────┘  │  │
│  └────────┬──────────────────────────┘  │
│           │                             │
│  ┌────────▼──────────────────────────┐  │
│  │      RDS (MySQL Database)         │  │
│  └───────────────────────────────────┘  │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │    S3 (File Storage)              │  │
│  └───────────────────────────────────┘  │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │  CloudWatch (Monitoring)          │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

## Prerequisites

1. **AWS Account** with appropriate permissions
2. **Docker Hub account** for image registry
3. **Jenkins Server** (can be on EC2 or local)
4. **AWS CLI** installed and configured
5. **Git** repository with your code

## Step 1: Set Up AWS Resources

### 1.1 Create RDS MySQL Database

```bash
# Using AWS Console or CLI
aws rds create-db-instance \
  --db-instance-identifier cloudshop-db \
  --db-instance-class db.t3.micro \
  --engine mysql \
  --master-username admin \
  --master-user-password YourSecurePassword123 \
  --allocated-storage 20 \
  --publicly-accessible true

# Get the endpoint
aws rds describe-db-instances --db-instance-identifier cloudshop-db
# Copy the Endpoint (will be used in .env)
```

### 1.2 Create S3 Bucket for Images

```bash
aws s3 mb s3://cloudshop-images-unique-name --region us-east-1

# Enable public access (optional, for image serving)
aws s3api put-bucket-policy --bucket cloudshop-images-unique-name \
  --policy file://bucket-policy.json
```

### 1.3 Create EC2 Instance or ECS Cluster

**Option A: EC2 Instance**

```bash
# Launch EC2 instance (Ubuntu 20.04 LTS)
aws ec2 run-instances \
  --image-id ami-0c55b159cbfafe1f0 \
  --instance-type t2.micro \
  --key-name your-key-pair \
  --security-groups cloudshop-sg

# Install Docker on EC2
ssh -i your-key.pem ec2-user@your-instance-ip
sudo yum update -y
sudo yum install docker -y
sudo systemctl start docker
sudo usermod -a -G docker ec2-user
```

**Option B: ECS Cluster**

```bash
# Create ECS cluster
aws ecs create-cluster --cluster-name cloudshop-cluster

# Register task definition (see task-definition.json)
aws ecs register-task-definition --cli-input-json file://task-definition.json

# Create ECS service
aws ecs create-service \
  --cluster cloudshop-cluster \
  --service-name cloudshop-service \
  --task-definition cloudshop-task \
  --desired-count 2
```

### 1.4 Create IAM Role for EC2/ECS

```bash
# Create role
aws iam create-role \
  --role-name cloudshop-role \
  --assume-role-policy-document file://trust-policy.json

# Attach policies
aws iam attach-role-policy \
  --role-name cloudshop-role \
  --policy-arn arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryPowerUser

aws iam attach-role-policy \
  --role-name cloudshop-role \
  --policy-arn arn:aws:iam::aws:policy/AmazonS3FullAccess
```

## Step 2: Configure Jenkins

### 2.1 Install Jenkins Plugins

- Docker plugin
- Amazon EC2 plugin
- Pipeline plugin
- Git plugin
- CloudWatch plugin

### 2.2 Configure AWS Credentials

1. Go to **Manage Jenkins → Credentials**
2. Add AWS credentials:
   - AWS Access Key ID
   - AWS Secret Access Key
   - Region: us-east-1

### 2.3 Create Jenkins Pipeline Job

1. **New Job → Pipeline**
2. **Pipeline section:**
   - Definition: Pipeline script from SCM
   - SCM: Git
   - Repository URL: your-repo-url
   - Script Path: jenkins/Jenkinsfile

## Step 3: Update Environment Variables

Create `.env.production` on your EC2/ECS instance:

```bash
PORT=5000
DB_HOST=your-rds-endpoint.rds.amazonaws.com
DB_USER=admin
DB_PASSWORD=YourSecurePassword123
DB_NAME=cloudshop
NODE_ENV=production
JWT_SECRET=your-very-secure-secret-key
AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret
AWS_REGION=us-east-1
AWS_S3_BUCKET=cloudshop-images-unique-name
```

## Step 4: Deploy Using Jenkins

### 4.1 Build Pipeline

The Jenkins pipeline will:

1. **Checkout** code from Git
2. **Build** Docker image
3. **Push** image to ECR (Elastic Container Registry)
4. **Deploy** to EC2/ECS
5. **Health Check** to verify deployment

### 4.2 Manual Deployment (if needed)

```bash
# Pull image
docker pull your-registry/cloudshop:latest

# Run container
docker run -d \
  --name cloudshop \
  -p 5000:5000 \
  -e DB_HOST=your-rds-endpoint.rds.amazonaws.com \
  -e DB_USER=admin \
  -e DB_PASSWORD=YourPassword \
  -e DB_NAME=cloudshop \
  -e NODE_ENV=production \
  your-registry/cloudshop:latest
```

## Step 5: Set Up Load Balancer and DNS

### 5.1 Create Application Load Balancer

```bash
aws elbv2 create-load-balancer \
  --name cloudshop-alb \
  --subnets subnet-12345678 subnet-87654321 \
  --security-groups sg-12345678

# Create target group
aws elbv2 create-target-group \
  --name cloudshop-targets \
  --protocol HTTP \
  --port 5000 \
  --vpc-id vpc-12345678

# Register targets (EC2 instances)
aws elbv2 register-targets \
  --target-group-arn arn:aws:elasticloadbalancing:... \
  --targets Id=i-12345678 Id=i-87654321
```

### 5.2 Configure Route 53 DNS

```bash
aws route53 change-resource-record-sets \
  --hosted-zone-id Z12345678 \
  --change-batch file://dns-changes.json
```

## Step 6: Enable HTTPS with CloudFront

```bash
# Create CloudFront distribution
aws cloudfront create-distribution \
  --distribution-config file://distribution-config.json
```

## Step 7: Set Up Monitoring

### 7.1 CloudWatch Logs

```bash
# Create log group
aws logs create-log-group --log-group-name /aws/cloudshop

# Container logs
docker logs cloudshop
```

### 7.2 CloudWatch Metrics

```bash
# Create alarm for high CPU
aws cloudwatch put-metric-alarm \
  --alarm-name cloudshop-cpu-high \
  --alarm-description "Alert when CPU exceeds 80%" \
  --metric-name CPUUtilization \
  --namespace AWS/EC2 \
  --statistic Average \
  --period 300 \
  --threshold 80 \
  --comparison-operator GreaterThanThreshold
```

## Step 8: Database Setup

### 8.1 Initialize Database

```bash
# Connect to RDS
mysql -h your-rds-endpoint.rds.amazonaws.com \
  -u admin -p cloudshop < database/schema.sql

# Or from container
docker exec cloudshop mysql -h your-rds-endpoint \
  -u admin -p cloudshop < database/schema.sql
```

## Step 9: Set Up Auto-Scaling

```bash
# Create launch template
aws ec2 create-launch-template \
  --launch-template-name cloudshop-template \
  --version-description "CloudShop v1" \
  --launch-template-data file://launch-template.json

# Create auto-scaling group
aws autoscaling create-auto-scaling-group \
  --auto-scaling-group-name cloudshop-asg \
  --launch-template LaunchTemplateName=cloudshop-template \
  --min-size 2 \
  --max-size 5 \
  --desired-capacity 2
```

## Step 10: Verify Deployment

```bash
# Test endpoint
curl https://your-cloudshop-domain.com/api/health

# Check CloudWatch logs
aws logs tail /aws/cloudshop --follow

# Verify container is running
aws ecs list-tasks --cluster cloudshop-cluster

# Check RDS connection
mysql -h your-rds-endpoint \
  -u admin -p cloudshop -e "SELECT * FROM products LIMIT 5;"
```

## Troubleshooting

### Container won't start
```bash
# Check logs
docker logs cloudshop

# Check ports
netstat -tlnp | grep 5000

# Verify environment variables
env | grep DB_
```

### Database connection failed
```bash
# Check RDS security group
aws ec2 describe-security-groups --group-ids sg-12345678

# Test connectivity
telnet your-rds-endpoint.rds.amazonaws.com 3306
```

### Jenkins pipeline fails
1. Check Jenkins logs: `/var/log/jenkins/jenkins.log`
2. Verify AWS credentials
3. Check Docker registry access
4. Review CloudWatch logs

## Cost Optimization

1. Use t3.micro for low traffic
2. Enable RDS automated backups
3. Use S3 Intelligent-Tiering
4. Set up CloudWatch alarms
5. Use spot instances for non-critical workloads

## Security Best Practices

1. ✅ Use VPC for network isolation
2. ✅ Enable RDS encryption
3. ✅ Use IAM roles instead of access keys
4. ✅ Enable CloudTrail for audit logs
5. ✅ Use security groups to restrict access
6. ✅ Rotate credentials regularly
7. ✅ Use HTTPS with ACM certificates
8. ✅ Enable WAF on CloudFront

## Backup and Disaster Recovery

```bash
# Create RDS snapshot
aws rds create-db-snapshot \
  --db-instance-identifier cloudshop-db \
  --db-snapshot-identifier cloudshop-backup-$(date +%Y%m%d)

# Backup S3 bucket
aws s3 sync s3://cloudshop-images-unique-name ./backup/

# Enable versioning on S3
aws s3api put-bucket-versioning \
  --bucket cloudshop-images-unique-name \
  --versioning-configuration Status=Enabled
```

## Next Steps

1. Configure custom domain
2. Set up CI/CD email notifications
3. Implement APM monitoring
4. Create disaster recovery plan
5. Set up automated backups
6. Configure auto-scaling policies

---

For more information, refer to:
- [AWS Documentation](https://docs.aws.amazon.com/)
- [Docker Documentation](https://docs.docker.com/)
- [Jenkins Documentation](https://www.jenkins.io/doc/)
