@echo off
REM CloudShop AWS Deployment Script for Windows
REM Automates the deployment process to AWS

setlocal enabledelayedexpansion

echo.
echo ===============================================================
echo         CloudShop - AWS Deployment Automation
echo ===============================================================
echo.

REM 1. Check Prerequisites
echo [1/6] Checking Prerequisites...
where aws >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: AWS CLI not found. Install from https://awscli.amazonaws.com/AWSCLIV2.msi
    exit /b 1
)
where docker >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Docker not found. Install from https://www.docker.com/products/docker-desktop
    exit /b 1
)
echo [OK] Prerequisites installed
echo.

REM 2. Get AWS Account ID
echo [2/6] Getting AWS Account Information...
for /f %%i in ('aws sts get-caller-identity --query Account --output text') do set AWS_ACCOUNT_ID=%%i
set AWS_REGION=us-east-1
echo [OK] Account ID: %AWS_ACCOUNT_ID%
echo [OK] Region: %AWS_REGION%
echo.

REM 3. Create ECR Repository
echo [3/6] Creating ECR Repository...
set ECR_REPO_NAME=cloudshop-api
set ECR_REPO_URI=%AWS_ACCOUNT_ID%.dkr.ecr.%AWS_REGION%.amazonaws.com/%ECR_REPO_NAME%

aws ecr describe-repositories --repository-names %ECR_REPO_NAME% --region %AWS_REGION% >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Creating repository...
    aws ecr create-repository --repository-name %ECR_REPO_NAME% --region %AWS_REGION%
    echo [OK] ECR Repository created
) else (
    echo [OK] ECR Repository already exists
)
echo.

REM 4. Build Docker Image
echo [4/6] Building Docker Image...
docker build -t %ECR_REPO_NAME%:latest .
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Docker build failed
    exit /b 1
)
echo [OK] Docker image built
echo.

REM 5. Login and Push to ECR
echo [5/6] Logging in to ECR and pushing image...
for /f %%i in ('aws ecr get-login-password --region %AWS_REGION%') do (
    docker login --username AWS --password %%i %ECR_REPO_URI%
)
docker tag %ECR_REPO_NAME%:latest %ECR_REPO_URI%:latest
docker push %ECR_REPO_URI%:latest
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Docker push failed
    exit /b 1
)
echo [OK] Image pushed to ECR
echo [OK] URI: %ECR_REPO_URI%:latest
echo.

REM 6. Store Configuration
echo [6/6] Storing Configuration in AWS Secrets Manager...
aws secretsmanager create-secret --name cloudshop/jwt-secret --secret-string "your-super-secret-jwt-key-change-this" --region %AWS_REGION% >nul 2>nul
aws secretsmanager create-secret --name cloudshop/db-user --secret-string "admin" --region %AWS_REGION% >nul 2>nul
aws secretsmanager create-secret --name cloudshop/db-name --secret-string "cloudshop" --region %AWS_REGION% >nul 2>nul
echo [OK] Secrets stored
echo.

echo ===============================================================
echo                    DEPLOYMENT SUMMARY
echo ===============================================================
echo.
echo Docker Image Ready: %ECR_REPO_URI%:latest
echo AWS Account: %AWS_ACCOUNT_ID%
echo AWS Region: %AWS_REGION%
echo.

echo NEXT STEPS:
echo.
echo 1. Create RDS MySQL Database (AWS Console or CLI)
echo    - Instance ID: cloudshop-db
echo    - Engine: MySQL 8.0
echo    - Instance class: db.t3.micro
echo    - Storage: 20 GB
echo.

echo 2. Initialize Database Schema:
echo    mysql -h cloudshop-db.xxxxx.%AWS_REGION%.rds.amazonaws.com ^
echo           -u admin -p < backend/config/init.sql
echo.

echo 3. Store RDS Credentials:
echo    aws secretsmanager create-secret --name cloudshop/db-host ^
echo        --secret-string "cloudshop-db.xxxxx.%AWS_REGION%.rds.amazonaws.com"
echo    aws secretsmanager create-secret --name cloudshop/db-password ^
echo        --secret-string "YourStrongPassword123!"
echo.

echo 4. Create ECS Cluster:
echo    aws ecs create-cluster --cluster-name cloudshop-cluster --region %AWS_REGION%
echo.

echo 5. Register Task Definition:
echo    (Update ecs-task-definition.json with your AWS_ACCOUNT_ID and AWS_REGION)
echo    aws ecs register-task-definition --cli-input-json file://ecs-task-definition.json
echo.

echo 6. Create Application Load Balancer and ECS Service via AWS Console
echo.

echo ===============================================================
echo For detailed instructions, see: AWS_DEPLOYMENT_COMPLETE.md
echo ===============================================================
echo.

endlocal
