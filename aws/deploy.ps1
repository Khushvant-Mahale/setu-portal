# Setu Portal AWS ECS Fargate Deployment Script
# Run this script using Powershell: .\aws\deploy.ps1

$ErrorActionPreference = "Stop"

Write-Host "=============================================" -ForegroundColor Cyan
Write-Host "       SETU PORTAL AWS ECS DEPLOYMENT        " -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan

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
    # Generate 16 char secure random string
    $chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
    $random = New-Object System.Random
    $DbPassword = -join (1..16 | ForEach-Object { $chars[$random.Next(0, $chars.Length)] })
    
    # Save database credentials to .env.production
    "DATABASE_PASSWORD=$DbPassword" | Out-File -FilePath $prodEnvPath -Encoding utf8
    Write-Host "[!] Saved generated database password to .env.production." -ForegroundColor Yellow
}

# 3. Launch CloudFormation Stack
$StackName = "setu-portal-prod"
$TemplatePath = Join-Path $PSScriptRoot "setu-infrastructure.yaml"

Write-Host "[+] Deploying CloudFormation Stack '$StackName' in region 'ap-south-1'..." -ForegroundColor Green
Write-Host "[!] Note: The first deployment can take 10-15 minutes (RDS and EFS provisioning)." -ForegroundColor Yellow

& aws cloudformation deploy `
  --template-file $TemplatePath `
  --stack-name $StackName `
  --capabilities CAPABILITY_IAM `
  --parameter-overrides `
    DatabasePassword=$DbPassword `
    SessionSecret=$SessionSecret `
    TwoFactorApiKey=$TwoFactorApiKey `
    RazorpayKeyId=$RazorpayKeyId `
    RazorpayKeySecret=$RazorpayKeySecret `
    RazorpayWebhookSecret=$RazorpayWebhookSecret `
  --region ap-south-1

if ($LASTEXITCODE -ne 0) {
    Write-Error "CloudFormation deployment failed."
}

# 4. Fetch Stack Outputs
Write-Host "[+] Fetching deployment outputs..." -ForegroundColor Green
$outputs = aws cloudformation describe-stacks --stack-name $StackName --query "Stacks[0].Outputs" --output json --region ap-south-1 | ConvertFrom-Json

$EcrRepositoryUri = ($outputs | Where-Object { $_.OutputKey -eq "ECRRepositoryUri" }).OutputValue
$ALBDNSName = ($outputs | Where-Object { $_.OutputKey -eq "ALBDNSName" }).OutputValue
$RDSAddress = ($outputs | Where-Object { $_.OutputKey -eq "RDSAddress" }).OutputValue

Write-Host "    ECR URI: $EcrRepositoryUri" -ForegroundColor Cyan
Write-Host "    ALB DNS: http://$ALBDNSName" -ForegroundColor Cyan
Write-Host "    RDS Host: $RDSAddress" -ForegroundColor Cyan

# Save ALB DNS to .env.production for reference
Add-Content -Path $prodEnvPath -Value "ALB_DNS=http://$ALBDNSName"

# 5. Build and Push Docker Image
Write-Host "[+] Authenticating local Docker to Amazon ECR..." -ForegroundColor Green
$registry = $EcrRepositoryUri.Split('/')[0]
aws ecr get-login-password --region ap-south-1 | docker login --username AWS --password-stdin $registry

Write-Host "[+] Building local Next.js Docker Image..." -ForegroundColor Green
# Build the docker container in the project root
Push-Location (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
docker build -t setu-portal .

Write-Host "[+] Tagging and pushing image to ECR..." -ForegroundColor Green
docker tag setu-portal:latest "$($EcrRepositoryUri):latest"
docker push "$($EcrRepositoryUri):latest"
Pop-Location

# 6. Database Migrations and Seeding
Write-Host "[+] Authorizing your local public IP to access RDS PostgreSQL temporarily..." -ForegroundColor Green

# Fetch physical resource ID of DataSecurityGroup
$DataSgId = (aws cloudformation describe-stack-resources --stack-name $StackName --logical-resource-id DataSecurityGroup --query "StackResources[0].PhysicalResourceId" --output text --region ap-south-1).Trim()
$myIp = (Invoke-RestMethod -Uri "https://api.ipify.org").Trim()
$cidr = "$myIp/32"

Write-Host "    Your Public IP: $myIp" -ForegroundColor Cyan
Write-Host "    Data Security Group ID: $DataSgId" -ForegroundColor Cyan

# Authorize Port 5432 ingress rule
aws ec2 authorize-security-group-ingress --group-id $DataSgId --protocol tcp --port 5432 --cidr $cidr --region ap-south-1 --output text

try {
    Write-Host "[+] Running database migrations locally against RDS..." -ForegroundColor Green
    $originalDbUrl = $env:DATABASE_URL
    $env:DATABASE_URL = "postgresql://postgres:$DbPassword@$RDSAddress:5432/setu_portal?schema=public"
    
    # Run migrations
    npx prisma migrate deploy
    
    Write-Host "[+] Seeding Maharashtra Master location data..." -ForegroundColor Green
    npm run master:import
    
    Write-Host "[+] Seeding Administrator user account..." -ForegroundColor Green
    Write-Host "[!] Follow the prompts below to set your Admin credentials:" -ForegroundColor Yellow
    npm run admin:register
}
finally {
    # Ensure ingress rule is revoked even if migration fails
    Write-Host "[+] Revoking temporary RDS firewall rule..." -ForegroundColor Green
    aws ec2 revoke-security-group-ingress --group-id $DataSgId --protocol tcp --port 5432 --cidr $cidr --region ap-south-1 --output text
    $env:DATABASE_URL = $originalDbUrl
}

# 7. Force ECS Deployment
Write-Host "[+] Triggering rolling service update on AWS ECS Fargate..." -ForegroundColor Green
aws ecs update-service --cluster setu-prod-cluster --service setu-prod-service --force-new-deployment --region ap-south-1 --output text

Write-Host "=============================================" -ForegroundColor Cyan
Write-Host "        DEPLOYMENT SUCCESSFUL!               " -ForegroundColor Green
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host "Portal Web URL: http://$ALBDNSName" -ForegroundColor Green
Write-Host "Production Database Password is saved in .env.production" -ForegroundColor Yellow
Write-Host "=============================================" -ForegroundColor Cyan
