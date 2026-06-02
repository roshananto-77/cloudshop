#!/usr/bin/env powershell
# CloudShop AWS EC2 Deployment Automation
# This script automates EC2 instance creation and CloudShop deployment

param(
    [string]$InstanceName = "cloudshop-backend",
    [string]$KeyName = "cloudshop-key",
    [string]$ImageId = "ami-0c55b159cbfafe1f0",  # Ubuntu 20.04 LTS (us-east-1)
    [string]$InstanceType = "t2.micro",
    [string]$SecurityGroupName = "cloudshop-backend-sg",
    [string]$Region = "us-east-1"
)

# Colors
$ErrorColor = "Red"
$SuccessColor = "Green"
$WarningColor = "Yellow"
$InfoColor = "Cyan"

Write-Host "`n" -ForegroundColor $InfoColor
Write-Host "╔════════════════════════════════════════════╗" -ForegroundColor $InfoColor
Write-Host "║  CloudShop AWS EC2 Automated Deployment   ║" -ForegroundColor $InfoColor
Write-Host "║  PowerShell Automation Script              ║" -ForegroundColor $InfoColor
Write-Host "╚════════════════════════════════════════════╝" -ForegroundColor $InfoColor

# Step 1: Check Prerequisites
Write-Host "`n[STEP 1/5] Checking Prerequisites..." -ForegroundColor $WarningColor
Write-Host "─" * 50

# Check AWS CLI
Write-Host "Checking AWS CLI..." -ForegroundColor $InfoColor
$awsVersion = aws --version 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ AWS CLI found: $awsVersion" -ForegroundColor $SuccessColor
} else {
    Write-Host "❌ AWS CLI not found. Installing..." -ForegroundColor $ErrorColor
    Write-Host "Download from: https://aws.amazon.com/cli/" -ForegroundColor $WarningColor
    Write-Host "Or run: choco install awscli" -ForegroundColor $WarningColor
    exit 1
}

# Check AWS Credentials
Write-Host "Checking AWS Credentials..." -ForegroundColor $InfoColor
$awsId = aws sts get-caller-identity --region $Region 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ AWS Credentials configured" -ForegroundColor $SuccessColor
    Write-Host "Account: $($awsId | ConvertFrom-Json | Select-Object -ExpandProperty Account)" -ForegroundColor $InfoColor
} else {
    Write-Host "❌ AWS Credentials not configured" -ForegroundColor $ErrorColor
    Write-Host "Run: aws configure" -ForegroundColor $WarningColor
    exit 1
}

# Step 2: Create Security Group
Write-Host "`n[STEP 2/5] Creating Security Group..." -ForegroundColor $WarningColor
Write-Host "─" * 50

$sgCheck = aws ec2 describe-security-groups `
    --filters "Name=group-name,Values=$SecurityGroupName" `
    --region $Region 2>&1

if ($LASTEXITCODE -eq 0 -and $sgCheck -notlike "*InvalidGroup.NotFound*") {
    Write-Host "⚠️  Security group already exists" -ForegroundColor $WarningColor
    $sgId = ($sgCheck | ConvertFrom-Json).SecurityGroups[0].GroupId
    Write-Host "✅ Using existing: $sgId" -ForegroundColor $SuccessColor
} else {
    Write-Host "Creating new security group..." -ForegroundColor $InfoColor
    $sg = aws ec2 create-security-group `
        --group-name $SecurityGroupName `
        --description "Security group for CloudShop backend" `
        --region $Region 2>&1 | ConvertFrom-Json
    
    $sgId = $sg.GroupId
    Write-Host "✅ Security group created: $sgId" -ForegroundColor $SuccessColor
    
    # Add Inbound Rules
    Write-Host "Adding inbound rules..." -ForegroundColor $InfoColor
    
    # SSH
    aws ec2 authorize-security-group-ingress `
        --group-id $sgId `
        --protocol tcp `
        --port 22 `
        --cidr 0.0.0.0/0 `
        --region $Region 2>&1 | Out-Null
    Write-Host "  ✅ SSH (22) allowed" -ForegroundColor $SuccessColor
    
    # HTTP
    aws ec2 authorize-security-group-ingress `
        --group-id $sgId `
        --protocol tcp `
        --port 80 `
        --cidr 0.0.0.0/0 `
        --region $Region 2>&1 | Out-Null
    Write-Host "  ✅ HTTP (80) allowed" -ForegroundColor $SuccessColor
    
    # HTTPS
    aws ec2 authorize-security-group-ingress `
        --group-id $sgId `
        --protocol tcp `
        --port 443 `
        --cidr 0.0.0.0/0 `
        --region $Region 2>&1 | Out-Null
    Write-Host "  ✅ HTTPS (443) allowed" -ForegroundColor $SuccessColor
    
    # Node.js Port
    aws ec2 authorize-security-group-ingress `
        --group-id $sgId `
        --protocol tcp `
        --port 5000 `
        --cidr 0.0.0.0/0 `
        --region $Region 2>&1 | Out-Null
    Write-Host "  ✅ Node.js (5000) allowed" -ForegroundColor $SuccessColor
}

# Step 3: Create Key Pair
Write-Host "`n[STEP 3/5] Creating/Checking Key Pair..." -ForegroundColor $WarningColor
Write-Host "─" * 50

$keyPath = "$env:USERPROFILE\$KeyName.pem"

$keyCheck = aws ec2 describe-key-pairs `
    --key-names $KeyName `
    --region $Region 2>&1

if ($LASTEXITCODE -eq 0 -and $keyCheck -notlike "*InvalidKeyPair.NotFound*") {
    Write-Host "⚠️  Key pair already exists in AWS" -ForegroundColor $WarningColor
    if (Test-Path $keyPath) {
        Write-Host "✅ Key file found: $keyPath" -ForegroundColor $SuccessColor
    } else {
        Write-Host "⚠️  Key file missing locally" -ForegroundColor $ErrorColor
        Write-Host "Please download from AWS Console" -ForegroundColor $WarningColor
    }
} else {
    Write-Host "Creating new key pair..." -ForegroundColor $InfoColor
    $keyJson = aws ec2 create-key-pair `
        --key-name $KeyName `
        --region $Region 2>&1 | ConvertFrom-Json
    
    # Save key
    $keyJson.KeyMaterial | Out-File -FilePath $keyPath -Encoding UTF8
    Write-Host "✅ Key pair created: $keyPath" -ForegroundColor $SuccessColor
    
    # Set permissions
    icacls $keyPath /inheritance:r /grant:r "$env:USERNAME`:(F)" | Out-Null
    Write-Host "✅ Key permissions set" -ForegroundColor $SuccessColor
}

# Step 4: Launch EC2 Instance
Write-Host "`n[STEP 4/5] Launching EC2 Instance..." -ForegroundColor $WarningColor
Write-Host "─" * 50

# Check if instance already exists
$instanceCheck = aws ec2 describe-instances `
    --filters "Name=tag:Name,Values=$InstanceName" "Name=instance-state-name,Values=running,stopped" `
    --region $Region 2>&1

if ($LASTEXITCODE -eq 0 -and ($instanceCheck | ConvertFrom-Json).Reservations.Count -gt 0) {
    Write-Host "⚠️  Instance already exists" -ForegroundColor $WarningColor
    $instance = ($instanceCheck | ConvertFrom-Json).Reservations[0].Instances[0]
    $instanceId = $instance.InstanceId
    $state = $instance.State.Name
    Write-Host "✅ Instance ID: $instanceId (State: $state)" -ForegroundColor $SuccessColor
} else {
    Write-Host "Launching new instance..." -ForegroundColor $InfoColor
    
    $instanceJson = aws ec2 run-instances `
        --image-id $ImageId `
        --instance-type $InstanceType `
        --key-name $KeyName `
        --security-group-ids $sgId `
        --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=$InstanceName}]" `
        --monitoring Enabled=false `
        --region $Region 2>&1 | ConvertFrom-Json
    
    $instanceId = $instanceJson.Instances[0].InstanceId
    Write-Host "✅ Instance launched: $instanceId" -ForegroundColor $SuccessColor
    Write-Host "Waiting for instance to start..." -ForegroundColor $InfoColor
    
    # Wait for running state
    for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Seconds 2
        $state = (aws ec2 describe-instances --instance-ids $instanceId --region $Region 2>&1 | ConvertFrom-Json).Reservations[0].Instances[0].State.Name
        if ($state -eq "running") {
            Write-Host "✅ Instance is running" -ForegroundColor $SuccessColor
            break
        }
        Write-Host "⏳ Waiting... ($state)" -ForegroundColor $InfoColor
    }
}

# Get Public IP
Write-Host "Getting Public IP..." -ForegroundColor $InfoColor
$instance = (aws ec2 describe-instances --instance-ids $instanceId --region $Region 2>&1 | ConvertFrom-Json).Reservations[0].Instances[0]
$publicIp = $instance.PublicIpAddress

if ([string]::IsNullOrEmpty($publicIp)) {
    Write-Host "⚠️  Public IP not assigned yet. Waiting..." -ForegroundColor $WarningColor
    Start-Sleep -Seconds 10
    $instance = (aws ec2 describe-instances --instance-ids $instanceId --region $Region 2>&1 | ConvertFrom-Json).Reservations[0].Instances[0]
    $publicIp = $instance.PublicIpAddress
}

Write-Host "✅ Public IP: $publicIp" -ForegroundColor $SuccessColor

# Step 5: Deploy CloudShop
Write-Host "`n[STEP 5/5] Deploying CloudShop..." -ForegroundColor $WarningColor
Write-Host "─" * 50

Write-Host "Waiting for instance to be ready for SSH (this takes ~30-60 seconds)..." -ForegroundColor $InfoColor

# Create SSH command
$sshCommand = "ssh -o StrictHostKeyChecking=no -o ConnectTimeout=5 -i `"$keyPath`" ubuntu@$publicIp"

# Wait for SSH to be available
$sshReady = $false
for ($i = 0; $i -lt 30; $i++) {
    Write-Host "⏳ Attempt $($i + 1)/30..." -ForegroundColor $InfoColor
    $sshTest = & $sshCommand "echo ready" 2>&1
    if ($LASTEXITCODE -eq 0) {
        $sshReady = $true
        Write-Host "✅ SSH is ready!" -ForegroundColor $SuccessColor
        break
    }
    Start-Sleep -Seconds 2
}

if (-not $sshReady) {
    Write-Host "⚠️  SSH timeout. Instance may still be starting." -ForegroundColor $WarningColor
    Write-Host "Try SSH manually in 1-2 minutes:" -ForegroundColor $InfoColor
    Write-Host "ssh -i `"$keyPath`" ubuntu@$publicIp" -ForegroundColor $WarningColor
} else {
    Write-Host "`nCreating deployment script..." -ForegroundColor $InfoColor
    
    # Deployment script
    $deployScript = @'
#!/bin/bash
set -e

echo "🚀 Starting CloudShop Deployment..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Update system
echo "📦 [1/6] Updating system..."
sudo apt update -y > /dev/null 2>&1
sudo apt upgrade -y > /dev/null 2>&1
echo "✅ System updated"

# Install Node.js
echo "📦 [2/6] Installing Node.js 18..."
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash - > /dev/null 2>&1
sudo apt install -y nodejs > /dev/null 2>&1
echo "✅ Node.js $(node --version) installed"

# Install PM2
echo "📦 [3/6] Installing PM2..."
sudo npm install -g pm2 > /dev/null 2>&1
echo "✅ PM2 installed"

# Clone repository
echo "📦 [4/6] Setting up CloudShop..."
if [ ! -d "cloudshop" ]; then
    git clone https://github.com/YOUR_USERNAME/cloudshop.git
else
    cd cloudshop
    git pull origin main || true
    cd ..
fi

cd cloudshop

# Install dependencies
npm install --production > /dev/null 2>&1
echo "✅ Dependencies installed"

# Copy environment
if [ ! -f ".env" ]; then
    cp .env.example .env
    echo "⚠️  .env created - update with AWS credentials"
fi

# Start with PM2
echo "📦 [5/6] Starting CloudShop with PM2..."
pm2 stop cloudshop-backend 2>/dev/null || true
pm2 delete cloudshop-backend 2>/dev/null || true
pm2 start server.js --name cloudshop-backend
pm2 startup > /dev/null 2>&1
pm2 save > /dev/null 2>&1
echo "✅ CloudShop started"

sleep 2

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ DEPLOYMENT COMPLETE!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

PUBLIC_IP=$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4)
echo "🌐 Your CloudShop is running at:"
echo "   http://${PUBLIC_IP}:5000"
echo ""
echo "📝 Next steps:"
echo "   1. Edit .env with AWS credentials (nano .env)"
echo "   2. Restart: pm2 restart cloudshop-backend"
echo "   3. Access: http://${PUBLIC_IP}:5000"
echo ""
echo "✅ Process status:"
pm2 status
'@
    
    # Upload and run deployment script
    Write-Host "Uploading deployment script..." -ForegroundColor $InfoColor
    $deployScript | & $sshCommand "cat > ~/deploy.sh" 2>&1 | Out-Null
    
    Write-Host "Running deployment..." -ForegroundColor $InfoColor
    & $sshCommand "chmod +x ~/deploy.sh && ~/deploy.sh" 2>&1 | Tee-Object -Variable deployOutput | Out-Default
}

# Summary
Write-Host "`n" -ForegroundColor $InfoColor
Write-Host "╔════════════════════════════════════════════╗" -ForegroundColor $SuccessColor
Write-Host "║     ✅ EC2 DEPLOYMENT STARTED!             ║" -ForegroundColor $SuccessColor
Write-Host "╚════════════════════════════════════════════╝" -ForegroundColor $SuccessColor

Write-Host "`n📊 Instance Information:" -ForegroundColor $InfoColor
Write-Host "━" * 50
Write-Host "Instance ID: $instanceId" -ForegroundColor $InfoColor
Write-Host "Instance Name: $InstanceName" -ForegroundColor $InfoColor
Write-Host "Public IP: $publicIp" -ForegroundColor $InfoColor
Write-Host "Key File: $keyPath" -ForegroundColor $InfoColor
Write-Host "Region: $Region" -ForegroundColor $InfoColor

Write-Host "`n🌐 Access Your CloudShop:" -ForegroundColor $InfoColor
Write-Host "━" * 50
Write-Host "Browser: http://$publicIp`:5000" -ForegroundColor $SuccessColor
Write-Host ""

Write-Host "🔧 Useful Commands:" -ForegroundColor $InfoColor
Write-Host "━" * 50

Write-Host "`nSSH into instance:" -ForegroundColor $InfoColor
Write-Host "ssh -i `"$keyPath`" ubuntu@$publicIp" -ForegroundColor $WarningColor

Write-Host "`nEdit .env (update AWS credentials):" -ForegroundColor $InfoColor
Write-Host "nano ~/cloudshop/.env" -ForegroundColor $WarningColor

Write-Host "`nRestart backend:" -ForegroundColor $InfoColor
Write-Host "pm2 restart cloudshop-backend" -ForegroundColor $WarningColor

Write-Host "`nView logs:" -ForegroundColor $InfoColor
Write-Host "pm2 logs cloudshop-backend" -ForegroundColor $WarningColor

Write-Host "`nStop instance (saves money):" -ForegroundColor $InfoColor
Write-Host "aws ec2 stop-instances --instance-ids $instanceId --region $Region" -ForegroundColor $WarningColor

Write-Host "`n⚠️  IMPORTANT:" -ForegroundColor $WarningColor
Write-Host "1. Update .env with your AWS credentials (from your .env file)" -ForegroundColor $WarningColor
Write-Host "2. SSH in and run: nano ~/cloudshop/.env" -ForegroundColor $WarningColor
Write-Host "3. Add AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_S3_BUCKET, CLOUDFRONT_DOMAIN" -ForegroundColor $WarningColor
Write-Host "4. Restart: pm2 restart cloudshop-backend" -ForegroundColor $WarningColor
Write-Host "5. Then your backend will work with S3 and CloudFront" -ForegroundColor $WarningColor

Write-Host "`n💰 Free Tier Reminder:" -ForegroundColor $InfoColor
Write-Host "✅ t2.micro: 750 hrs/month FREE (just stop when not using)" -ForegroundColor $SuccessColor
Write-Host "✅ 30GB storage: FREE for 12 months" -ForegroundColor $SuccessColor
Write-Host "✅ S3 + CloudFront: FREE tier limits" -ForegroundColor $SuccessColor

Write-Host "`n" -ForegroundColor $InfoColor
