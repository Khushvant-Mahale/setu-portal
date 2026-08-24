# Setu Portal AWS EC2 + Docker Compose Deployment Script
# Run this script using Powershell: .\aws\deploy-ec2.ps1

$ErrorActionPreference = "Continue"

Write-Host "=============================================" -ForegroundColor Cyan
Write-Host "       SETU PORTAL AWS EC2 DEPLOYMENT        " -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan

$Region = "ap-south-1"
$KeyName = "setu-key"
$SgName = "setu-ec2-sg"
$RepoName = "setu-portal"

# 1. Load Local .env file
$envPath = Join-Path $PSScriptRoot "..\.env"
if (-not (Test-Path $envPath)) {
    Write-Error "Could not find .env file at $envPath. Please create it first."
}

Write-Host "[+] Parsing local .env configurations..." -ForegroundColor Green
$envVars = @{}
Get-Content $envPath | Where-Object { $_ -match '=' -and -not $_.StartsWith('#') } | ForEach-Object {
    $parts = $_ -split '=', 2
    $key = $parts[0].Trim()
    $val = $parts[1].Trim().Trim('"').Trim("'")
    $envVars[$key] = $val
}

# Ensure required env variables are present
$SessionSecret = $envVars["SESSION_SECRET"]
$TwoFactorApiKey = $envVars["TWOFACTOR_API_KEY"]
$RazorpayKeyId = $envVars["RAZORPAY_KEY_ID"]
$RazorpayKeySecret = $envVars["RAZORPAY_KEY_SECRET"]
$RazorpayWebhookSecret = $envVars["RAZORPAY_WEBHOOK_SECRET"]

if (-not $SessionSecret) {
    Write-Host "[-] SESSION_SECRET is missing. Generating one..." -ForegroundColor Yellow
    $SessionSecret = [Guid]::NewGuid().ToString("N") + [Guid]::NewGuid().ToString("N")
}

# 2. Database Password generation/recovery
$prodEnvPath = Join-Path $PSScriptRoot "..\.env.production"
$DbPassword = ""
if (Test-Path $prodEnvPath) {
    Write-Host "[+] Loading existing database password from .env.production..." -ForegroundColor Green
    $prodVars = @{}
    Get-Content $prodEnvPath | Where-Object { $_ -match '=' } | ForEach-Object {
        $parts = $_ -split '=', 2
        $prodVars[$parts[0].Trim()] = $parts[1].Trim().Trim('"').Trim("'")
    }
    $DbPassword = $prodVars["DATABASE_PASSWORD"]
}

if (-not $DbPassword) {
    Write-Host "[+] Generating a secure database password..." -ForegroundColor Green
    $chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
    $random = New-Object System.Random
    $DbPassword = -join (1..16 | ForEach-Object { $chars[$random.Next(0, $chars.Length)] })
    
    # Save database credentials to .env.production
    "DATABASE_PASSWORD=$DbPassword" | Out-File -FilePath $prodEnvPath -Encoding utf8
    Write-Host "[!] Saved generated database password to .env.production." -ForegroundColor Yellow
}

# 3. Create SSH Key Pair
$pemPath = Join-Path $PSScriptRoot "$KeyName.pem"
if (-not (Test-Path $pemPath)) {
    Write-Host "[+] Checking if Key Pair '$KeyName' exists in AWS..." -ForegroundColor Green
    $keyExists = $false
    try {
        aws ec2 describe-key-pairs --key-names $KeyName --region $Region --output text 2>$null | Out-Null
        $keyExists = $true
    } catch {}

    if ($keyExists) {
        Write-Error "The Key Pair '$KeyName' exists in AWS, but the local '$pemPath' file is missing. Please download/recover the PEM file and save it to '$pemPath' to continue."
    }

    Write-Host "[+] Creating AWS SSH Key Pair '$KeyName'..." -ForegroundColor Green
    try {
        $pemMaterial = aws ec2 create-key-pair --key-name $KeyName --query "KeyMaterial" --output text --region $Region
        $pemMaterial | Out-File -FilePath $pemPath -Encoding ascii
    } catch {
        Write-Host ""
        Write-Host "==========================================================================" -ForegroundColor Red
        Write-Host "ERROR: Your AWS user does not have permission to create SSH Key Pairs." -ForegroundColor Red
        Write-Host "Please do the following manually:" -ForegroundColor Yellow
        Write-Host "1. Open the AWS Console: https://ap-south-1.console.aws.amazon.com/ec2/home?region=ap-south-1#KeyPairs:" -ForegroundColor Yellow
        Write-Host "2. Click 'Create key pair'. Name it '$KeyName', choose RSA, and select .pem format." -ForegroundColor Yellow
        Write-Host "3. Save the downloaded file exactly to: $pemPath" -ForegroundColor Yellow
        Write-Host "4. Re-run this deployment script." -ForegroundColor Yellow
        Write-Host "==========================================================================" -ForegroundColor Red
        Write-Error "Key pair creation failed due to AWS IAM restrictions."
    }
} else {
    Write-Host "[+] Using existing key pair at $pemPath" -ForegroundColor Green
}

# Always restrict permissions for Windows SSH client compatibility
Write-Host "[+] Securing key pair permissions for SSH..." -ForegroundColor Green
icacls $pemPath /inheritance:r | Out-Null
icacls $pemPath /grant:r "$($env:USERNAME):F" | Out-Null

# 4. Create Security Group
Write-Host "[+] Checking for Security Group '$SgName'..." -ForegroundColor Green
$sgId = ""
try {
    $sgId = (aws ec2 describe-security-groups --group-names $SgName --query "SecurityGroups[0].GroupId" --output text --region $Region).Trim()
    Write-Host "    Found existing Security Group: $sgId" -ForegroundColor Cyan
} catch {
    Write-Host "[+] Creating Security Group '$SgName'..." -ForegroundColor Green
    $sgId = (aws ec2 create-security-group --group-name $SgName --description "Security Group for Setu Portal EC2" --query "GroupId" --output text --region $Region).Trim()
    
    # Authorize SSH, HTTP, and HTTPS
    aws ec2 authorize-security-group-ingress --group-id $sgId --protocol tcp --port 22 --cidr 0.0.0.0/0 --region $Region | Out-Null
    aws ec2 authorize-security-group-ingress --group-id $sgId --protocol tcp --port 80 --cidr 0.0.0.0/0 --region $Region | Out-Null
    aws ec2 authorize-security-group-ingress --group-id $sgId --protocol tcp --port 443 --cidr 0.0.0.0/0 --region $Region | Out-Null
    Write-Host "    Created Security Group: $sgId with Ports 22, 80, 443 authorized." -ForegroundColor Cyan
}

# 5. ECR Repository Setup
Write-Host "[+] Checking for ECR Repository '$RepoName'..." -ForegroundColor Green
$ecrUri = ""
try {
    $ecrUri = (aws ecr describe-repositories --repository-names $RepoName --query "repositories[0].repositoryUri" --output text --region $Region).Trim()
} catch {
    Write-Host "[+] Creating ECR Repository '$RepoName'..." -ForegroundColor Green
    $ecrUri = (aws ecr create-repository --repository-name $RepoName --query "repository.repositoryUri" --output text --region $Region).Trim()
}
Write-Host "    ECR URI: $ecrUri" -ForegroundColor Cyan

# 6. EC2 Instance Launch or Find
Write-Host "[+] Searching for active EC2 instances in security group '$SgName'..." -ForegroundColor Green
$instanceId = ""
$ipAddress = ""

# Load instance ID from .env.production if it exists
if (Test-Path $prodEnvPath) {
    $prodVars = @{}
    Get-Content $prodEnvPath | Where-Object { $_ -match '=' } | ForEach-Object {
        $parts = $_ -split '=', 2
        $prodVars[$parts[0].Trim()] = $parts[1].Trim().Trim('"').Trim("'")
    }
    if ($prodVars.ContainsKey("INSTANCE_ID")) {
        $savedInstanceId = $prodVars["INSTANCE_ID"]
        # Check if it is running
        try {
            $ipAddress = (aws ec2 describe-instances --instance-ids $savedInstanceId --query "Reservations[0].Instances[0].PublicIpAddress" --output text --region $Region).Trim()
            $instanceId = $savedInstanceId
            Write-Host "    Found running instance from .env.production: $instanceId at $ipAddress" -ForegroundColor Cyan
        } catch {}
    }
}

if (-not $instanceId) {
    $existingInstance = aws ec2 describe-instances `
      --filters "Name=instance.group-id,Values=$sgId" "Name=instance-state-name,Values=running" `
      --query "Reservations[*].Instances[*].[InstanceId,PublicIpAddress]" `
      --output json --region $Region | ConvertFrom-Json

    if ($existingInstance -and $existingInstance.Count -gt 0 -and $existingInstance[0].Count -gt 0) {
        $instanceId = $existingInstance[0][0][0]
        $ipAddress = $existingInstance[0][0][1]
        Write-Host "    Found running instance in Security Group: $instanceId at $ipAddress" -ForegroundColor Cyan
    } else {
        Write-Host "[+] Finding latest Ubuntu 24.04 LTS AMI..." -ForegroundColor Green
        $amiId = (aws ec2 describe-images --owners 099720109477 `
          --filters "Name=name,Values=ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*" "Name=state,Values=available" `
          --query "sort_by(Images, &CreationDate)[-1].ImageId" --output text --region $Region).Trim()
        Write-Host "    Selected AMI: $amiId" -ForegroundColor Cyan

        Write-Host "[+] Launching t3.micro EC2 instance (tagging skipped due to IAM permissions)..." -ForegroundColor Green
        $runResult = aws ec2 run-instances `
          --image-id $amiId `
          --instance-type t3.micro `
          --key-name $KeyName `
          --security-group-ids $sgId `
          --block-device-mappings "[{\`"DeviceName\`":\`"/dev/sda1\`",\`"Ebs\`":{\`"VolumeSize\`":30,\`"VolumeType\`":\`"gp3\`"}}]" `
          --query "Instances[0].InstanceId" --output text --region $Region
        $instanceId = $runResult.Trim()
        
        Write-Host "    Launched Instance: $instanceId" -ForegroundColor Cyan
        Write-Host "[+] Waiting for instance to enter 'running' state..." -ForegroundColor Green
        aws ec2 wait instance-running --instance-ids $instanceId --region $Region

        # Query the public IP address (skipping Elastic IP allocation due to IAM permissions)
        Write-Host "[+] Querying instance public IP address..." -ForegroundColor Green
        $ipAddress = (aws ec2 describe-instances --instance-ids $instanceId --query "Reservations[0].Instances[0].PublicIpAddress" --output text --region $Region).Trim()
        Write-Host "    Public IP Address: $ipAddress" -ForegroundColor Cyan

        # Add IP and SSH instructions to .env.production (only on first launch)
        "INSTANCE_ID=$instanceId" | Out-File -FilePath $prodEnvPath -Append -Encoding utf8
        "SERVER_IP=$ipAddress" | Out-File -FilePath $prodEnvPath -Append -Encoding utf8
        "SSH_COMMAND=ssh -i aws/$KeyName.pem ubuntu@$ipAddress" | Out-File -FilePath $prodEnvPath -Append -Encoding utf8
    }
}

# 7. Check / Install Docker on Server
Write-Host "[+] Waiting for SSH to become responsive..." -ForegroundColor Green
$sshTimeout = 300
$elapsed = 0
$sshConnected = $false
while ($elapsed -lt $sshTimeout) {
    try {
        $sshTest = & ssh -n -i $pemPath -o ConnectTimeout=3 -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ubuntu@$ipAddress "echo 'ready'" 2>$null
        if ($sshTest -like "*ready*") {
            $sshConnected = $true
            break
        }
    } catch {}
    Start-Sleep -Seconds 5
    $elapsed += 5
}
if (-not $sshConnected) {
    Write-Error "Failed to connect to EC2 via SSH."
}
Write-Host "    SSH Connection established!" -ForegroundColor Cyan

# Install Docker remotely & Setup Swap File
Write-Host "[+] Verifying Docker installation and configuring Swap File on EC2 server..." -ForegroundColor Green
$dockerCheck = & ssh -n -i $pemPath -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ubuntu@$ipAddress "which docker" 2>$null
if (-not $dockerCheck) {
    Write-Host "[+] Configuring 2GB Swap file and installing Docker..." -ForegroundColor Green
    & ssh -n -i $pemPath -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ubuntu@$ipAddress "sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile && echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab && sudo apt-get update && sudo apt-get install -y docker.io && sudo systemctl enable --now docker && sudo usermod -aG docker ubuntu && sudo curl -L https://github.com/docker/compose/releases/latest/download/docker-compose-Linux-x86_64 -o /usr/local/bin/docker-compose && sudo chmod +x /usr/local/bin/docker-compose"
}

# 8. Build and Push Local Docker Image
Write-Host "[+] Pushing local build to ECR..." -ForegroundColor Green
Write-Host "[+] Authenticating local Docker to Amazon ECR..." -ForegroundColor Green
$registry = $ecrUri.Split('/')[0]
aws ecr get-login-password --region $Region | docker login --username AWS --password-stdin $registry

Write-Host "[+] Building local Next.js Docker Image..." -ForegroundColor Green
Push-Location (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
docker build -t setu-portal .

Write-Host "[+] Tagging and pushing image to ECR..." -ForegroundColor Green
docker tag setu-portal:latest "$($ecrUri):latest"
docker push "$($ecrUri):latest"
Pop-Location

# 9. Transfer config files and launch containers
Write-Host "[+] Creating target directories on server..." -ForegroundColor Green
& ssh -n -i $pemPath -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ubuntu@$ipAddress "mkdir -p /home/ubuntu/setu"

# Write temporary production .env file to copy to server
$remoteEnvTemp = Join-Path $PSScriptRoot "temp.env"
$envContent = @"
DATABASE_PASSWORD=$DbPassword
ECR_IMAGE_URI=$($ecrUri):latest
SESSION_SECRET=$SessionSecret
TWOFACTOR_API_KEY=$TwoFactorApiKey
RAZORPAY_KEY_ID=$RazorpayKeyId
RAZORPAY_KEY_SECRET=$RazorpayKeySecret
RAZORPAY_WEBHOOK_SECRET=$RazorpayWebhookSecret
"@
$envContent | Out-File -FilePath $remoteEnvTemp -Encoding ascii

Write-Host "[+] Copying configurations to EC2 server..." -ForegroundColor Green
$composePath = Join-Path $PSScriptRoot "docker-compose.yml"
$caddyPath = Join-Path $PSScriptRoot "Caddyfile"
& scp -i $pemPath -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null $composePath $caddyPath ubuntu@$($ipAddress):/home/ubuntu/setu/
& scp -i $pemPath -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null $remoteEnvTemp ubuntu@$($ipAddress):/home/ubuntu/setu/.env
Remove-Item $remoteEnvTemp

Write-Host "[+] Logging remote Docker daemon into ECR..." -ForegroundColor Green
$loginToken = aws ecr get-login-password --region $Region
& ssh -i $pemPath -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ubuntu@$ipAddress "echo '$loginToken' | docker login --username AWS --password-stdin $registry"

Write-Host "[+] Starting container stack via Docker Compose..." -ForegroundColor Green
& ssh -n -i $pemPath -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ubuntu@$ipAddress "cd /home/ubuntu/setu && docker-compose down --remove-orphans && docker-compose pull && docker-compose up -d"

# 10. Database Initial Setup
Write-Host "[+] Running Prisma migrations in Next.js container..." -ForegroundColor Green
& ssh -n -i $pemPath -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ubuntu@$ipAddress "docker exec -i setu-app npx prisma migrate deploy"

Write-Host "[+] Seeding Maharashtra master location data..." -ForegroundColor Green
& ssh -n -i $pemPath -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ubuntu@$ipAddress "docker exec -i setu-app npm run master:import"

Write-Host "[+] Bootstrapping Admin Account (interactive setup)..." -ForegroundColor Green
Write-Host "[!] You will now enter secure terminal. Follow prompt to input email and password:" -ForegroundColor Yellow
& ssh -i $pemPath -t -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ubuntu@$ipAddress "docker exec -it setu-app npm run admin:register"

Write-Host "=============================================" -ForegroundColor Cyan
Write-Host "        DEPLOYMENT SUCCESSFUL!               " -ForegroundColor Green
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host "Portal Web URL: http://$ipAddress" -ForegroundColor Green
Write-Host "Credentials and logs saved in .env.production" -ForegroundColor Yellow
Write-Host "To connect to server: ssh -i aws/$KeyName.pem ubuntu@$ipAddress" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan
