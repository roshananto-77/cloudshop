#!/bin/bash
# CloudShop AWS Deployment Script
# Automates the deployment process to AWS

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}╔════════════════════════════════════════════════════════╗${NC}"
echo -e "${YELLOW}║       CloudShop - AWS Deployment Automation            ║${NC}"
echo -e "${YELLOW}╚════════════════════════════════════════════════════════╝${NC}"
echo ""

# 1. Check Prerequisites
echo -e "${YELLOW}[1/8] Checking Prerequisites...${NC}"
command -v aws &> /dev/null || { echo -e "${RED}✗ AWS CLI not found${NC}"; exit 1; }
command -v docker &> /dev/null || { echo -e "${RED}✗ Docker not found${NC}"; exit 1; }
echo -e "${GREEN}✓ Prerequisites OK${NC}"
echo ""

# 2. Get AWS Account ID
echo -e "${YELLOW}[2/8] Getting AWS Account ID...${NC}"
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
AWS_REGION=${AWS_REGION:-us-east-1}
echo -e "${GREEN}✓ Account ID: $AWS_ACCOUNT_ID${NC}"
echo -e "${GREEN}✓ Region: $AWS_REGION${NC}"
echo ""

# 3. Create ECR Repository
echo -e "${YELLOW}[3/8] Creating ECR Repository...${NC}"
ECR_REPO_NAME="cloudshop-api"
ECR_REPO_URI="$AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$ECR_REPO_NAME"

if aws ecr describe-repositories --repository-names $ECR_REPO_NAME --region $AWS_REGION &>/dev/null; then
    echo -e "${GREEN}✓ ECR Repository already exists${NC}"
else
    aws ecr create-repository --repository-name $ECR_REPO_NAME --region $AWS_REGION
    echo -e "${GREEN}✓ ECR Repository created${NC}"
fi
echo ""

# 4. Build Docker Image
echo -e "${YELLOW}[4/8] Building Docker Image...${NC}"
docker build -t $ECR_REPO_NAME:latest .
echo -e "${GREEN}✓ Docker image built${NC}"
echo ""

# 5. Login to ECR
echo -e "${YELLOW}[5/8] Logging in to ECR...${NC}"
aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $ECR_REPO_URI
echo -e "${GREEN}✓ ECR login successful${NC}"
echo ""

# 6. Tag and Push Image
echo -e "${YELLOW}[6/8] Pushing Image to ECR...${NC}"
docker tag $ECR_REPO_NAME:latest $ECR_REPO_URI:latest
docker push $ECR_REPO_URI:latest
echo -e "${GREEN}✓ Image pushed to ECR${NC}"
echo -e "${GREEN}  URI: $ECR_REPO_URI:latest${NC}"
echo ""

# 7. Store Configuration
echo -e "${YELLOW}[7/8] Storing Configuration in AWS Secrets Manager...${NC}"

# Check if secrets already exist
store_secret() {
    local secret_name=$1
    local secret_value=$2
    
    if aws secretsmanager describe-secret --secret-id $secret_name --region $AWS_REGION &>/dev/null; then
        echo -e "${GREEN}✓ Secret '$secret_name' already exists${NC}"
    else
        aws secretsmanager create-secret --name $secret_name --secret-string "$secret_value" --region $AWS_REGION
        echo -e "${GREEN}✓ Secret '$secret_name' created${NC}"
    fi
}

# Store secrets (modify these values!)
store_secret "cloudshop/jwt-secret" "your-super-secret-jwt-key-change-this-in-production"
store_secret "cloudshop/db-user" "admin"
store_secret "cloudshop/db-name" "cloudshop"
echo ""

# 8. Display Next Steps
echo -e "${YELLOW}[8/8] Deployment Configuration Summary${NC}"
echo -e "${GREEN}✓ All automation tasks completed!${NC}"
echo ""

echo -e "${YELLOW}╔════════════════════════════════════════════════════════╗${NC}"
echo -e "${YELLOW}║                  NEXT STEPS REQUIRED                    ║${NC}"
echo -e "${YELLOW}╚════════════════════════════════════════════════════════╝${NC}"
echo ""

echo "1. CREATE RDS MYSQL DATABASE"
echo "   Endpoint: cloudshop-db.xxxxx.$AWS_REGION.rds.amazonaws.com"
echo "   Command:"
echo "   aws rds create-db-instance --db-instance-identifier cloudshop-db \\"
echo "       --db-instance-class db.t3.micro --engine mysql --engine-version 8.0.32 \\"
echo "       --master-username admin --master-user-password 'YourStrongPassword123!' \\"
echo "       --allocated-storage 20 --storage-type gp2 --publicly-accessible \\"
echo "       --region $AWS_REGION"
echo ""

echo "2. INITIALIZE DATABASE SCHEMA"
echo "   mysql -h cloudshop-db.xxxxx.$AWS_REGION.rds.amazonaws.com \\"
echo "       -u admin -p < backend/config/init.sql"
echo ""

echo "3. STORE DATABASE CREDENTIALS"
echo "   aws secretsmanager create-secret --name cloudshop/db-host \\"
echo "       --secret-string 'cloudshop-db.xxxxx.$AWS_REGION.rds.amazonaws.com' \\"
echo "       --region $AWS_REGION"
echo ""
echo "   aws secretsmanager create-secret --name cloudshop/db-password \\"
echo "       --secret-string 'YourStrongPassword123!' --region $AWS_REGION"
echo ""

echo "4. CREATE ECS CLUSTER"
echo "   aws ecs create-cluster --cluster-name cloudshop-cluster --region $AWS_REGION"
echo ""

echo "5. REGISTER ECS TASK DEFINITION"
echo "   (Update ECR URI in ecs-task-definition.json)"
echo "   aws ecs register-task-definition --cli-input-json file://ecs-task-definition.json"
echo ""

echo "6. CREATE APPLICATION LOAD BALANCER"
echo "   Via AWS Console or use CloudFormation template"
echo ""

echo "7. CREATE ECS SERVICE"
echo "   Via AWS Console with Fargate launch type"
echo ""

echo -e "${YELLOW}═════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}Docker Image Ready: $ECR_REPO_URI:latest${NC}"
echo -e "${YELLOW}═════════════════════════════════════════════════════════${NC}"
echo ""
