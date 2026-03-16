# EromiChat - Deployment Guide

## 🚀 Deployment Platforms

### Quick Comparison

| Platform | Cost | Ease | Scaling | Support |
|----------|------|------|---------|---------|
| **Heroku** | $50-500/mo | ⭐⭐⭐⭐⭐ | Auto | Excellent |
| **Railway** | $5-100/mo | ⭐⭐⭐⭐ | 1-click | Good |
| **Render** | $7-100/mo | ⭐⭐⭐⭐ | Auto | Good |
| **AWS** | $20-200/mo | ⭐⭐ | Manual | Professional |
| **DigitalOcean** | $6-50/mo | ⭐⭐⭐ | Manual | Good |

---

## 📦 Heroku Deployment (Easiest)

### Step 1: Create Heroku Account

```bash
# Install Heroku CLI
# macOS: brew tap heroku/brew && brew install heroku
# Windows: Download from https://devcenter.heroku.com/articles/heroku-cli

# Login
heroku login
```

### Step 2: Create App

```bash
cd EromiChat-Backend

# Create app on Heroku
heroku create eromichat-myname

# Add PostgreSQL database
heroku addons:create heroku-postgresql:standard-0

# Add Redis cache
heroku addons:create heroku-redis:premium-0
```

### Step 3: Configure Environment Variables

```bash
# All vars at once
heroku config:set \
  NODE_ENV=production \
  JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))") \
  JWT_REFRESH_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))") \
  CLIENT_URL=https://myapp.expo.dev \
  SENTRY_DSN=https://...@sentry.io/... \
  SMTP_HOST=smtp.mailtrap.io \
  SMTP_PORT=587 \
  SMTP_USER=your_user \
  SMTP_PASS=your_pass \
  EMAIL_FROM=noreply@eromichat.app \
  AWS_REGION=us-east-1 \
  AWS_ACCESS_KEY_ID=your_key \
  AWS_SECRET_ACCESS_KEY=your_secret \
  AWS_S3_BUCKET=eromichat-uploads \
  FIREBASE_PROJECT_ID=your_project \
  FIREBASE_CLIENT_EMAIL=your_email \
  FIREBASE_PRIVATE_KEY="your_key_with_newlines"

# Or set one by one
heroku config:set JWT_SECRET=abc123...
```

### Step 4: Deploy

```bash
# Deploy to Heroku
git push heroku main

# Watch logs
heroku logs --tail

# Run migrations (if not auto-run)
heroku run "npm run db:migrate"
```

### Step 5: Verify

```bash
# Check app is running
heroku open

# Or test endpoint
curl https://eromichat-myname.herokuapp.com/health
```

---

## 🚂 Railway Deployment

### Step 1: Create Railway Account

```bash
npm install -g @railway/cli
railway login
```

### Step 2: Initialize Project

```bash
cd EromiChat-Backend
railway init
```

**Select:**
- `Node.js`
- `Backend API`

### Step 3: Add Services

```bash
# Postgres database
railway add

# Redis cache
railway add

# View services
railway services
```

### Step 4: Configure Variables

```bash
# Set all environment variables in Railway dashboard
# Or via CLI
railway variables set JWT_SECRET=abc123...
```

### Step 5: Deploy

```bash
# Deploy
railway up

# View URL
railway open

# Logs
railway logs
```

---

## 🎯 AWS Deployment (ECS + RDS)

### Architecture

```
Route 53 (DNS)
    ↓
CloudFront (CDN)
    ↓
ALB (Load Balancer)
    ↓
ECS Cluster (Auto-scaling)
    ├─ Task 1 (Node.js)
    ├─ Task 2 (Node.js)
    └─ Task 3 (Node.js)
    ↓
RDS (PostgreSQL)
ElastiCache (Redis)
S3 (File Storage)
```

### Step 1: Create RDS Database

```bash
aws rds create-db-instance \
  --db-instance-identifier eromichat-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --master-username admin \
  --master-user-password "StrongPassword123!" \
  --allocated-storage 20
```

### Step 2: Create ElastiCache

```bash
aws elasticache create-cache-cluster \
  --cache-cluster-id eromichat-redis \
  --cache-node-type cache.t3.micro \
  --engine redis \
  --num-cache-nodes 1
```

### Step 3: Create ECS Cluster

```bash
# Create cluster
aws ecs create-cluster --cluster-name eromichat

# Create task definition (from Dockerfile)
aws ecs register-task-definition \
  --family eromichat \
  --container-definitions file://task-definition.json
```

### Step 4: Deploy Service

```bash
aws ecs create-service \
  --cluster eromichat \
  --service-name eromichat-api \
  --task-definition eromichat \
  --desired-count 3
```

---

## 🐳 Docker Deployment

### Step 1: Create Dockerfile

```dockerfile
# Dockerfile (in EromiChat-Backend)
FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm install --production

# Copy source
COPY . .

# Run migrations
RUN npm run db:migrate

# Expose port
EXPOSE 5000

# Start server
CMD ["npm", "start"]
```

### Step 2: Build Image

```bash
docker build -t eromichat:latest .

# Test locally
docker run -p 5000:5000 \
  -e DATABASE_URL=postgresql://... \
  -e REDIS_URL=redis://... \
  eromichat:latest
```

### Step 3: Push to Registry

```bash
# Docker Hub
docker tag eromichat:latest username/eromichat:latest
docker push username/eromichat:latest

# AWS ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin 123456789.dkr.ecr.us-east-1.amazonaws.com
docker tag eromichat:latest 123456789.dkr.ecr.us-east-1.amazonaws.com/eromichat:latest
docker push 123456789.dkr.ecr.us-east-1.amazonaws.com/eromichat:latest
```

---

## 📱 Mobile App Deployment

### iOS (App Store)

```bash
cd EromiChat-Mobile

# 1. Build for production
expo build:ios --release-channel production

# 2. Upload to App Store Connect
# (use Xcode or Transporter)

# 3. Submit for review
# (App Store Connect dashboard)
```

### Android (Google Play)

```bash
# 1. Build Android APK
expo build:android --release-channel production

# 2. Sign APK
jarsigner -verbose release.apk ~/android.keystore

# 3. Upload to Google Play Console
# (upload APK/AAB)

# 4. Submit for review
```

---

## 🔐 SSL/TLS Configuration

### Heroku (Automatic)

```bash
# Heroku provides free SSL certificate
# Auto-renewed, already enabled
https://eromichat-myname.herokuapp.com

# Force HTTPS
heroku config:set FORCE_HTTPS=true
```

### Custom Domain + SSL

```bash
# 1. Add custom domain
heroku domains:add api.mycompany.com

# 2. Point DNS to Heroku
# Add CNAME: api.mycompany.com → eromichat-myname.herokuapp.com

# 3. Auto SSL certificate
heroku certs:auto:enable
```

### Let's Encrypt (Free)

```bash
# Using Certbot
sudo certbot certonly --standalone -d api.mycompany.com

# Copy certificates
sudo cp /etc/letsencrypt/live/api.mycompany.com/fullchain.pem ./certs/
sudo cp /etc/letsencrypt/live/api.mycompany.com/privkey.pem ./certs/

# Start with SSL
NODE_ENV=production npm start \
  --cert=./certs/fullchain.pem \
  --key=./certs/privkey.pem
```

---

## 📊 Monitoring in Production

### Sentry Setup

```bash
# 1. Create Sentry project at sentry.io
# 2. Get DSN: https://xxxxx@sentry.io/12345

# 3. Add to heroku config
heroku config:set SENTRY_DSN=https://xxxxx@sentry.io/12345

# 4. Errors auto-reported to Sentry dashboard
```

### Health Checks

```bash
# Heroku auto-restart on failure if Health Check passes
curl https://eromichat-myname.herokuapp.com/health

# Advanced health check
heroku ps:wait
```

### Database Backups

```bash
# Heroku automatic backups
heroku pg:backups

# Manual backup
heroku pg:backups:capture

# Download backup
heroku pg:backups:download
```

---

## ⚡ Performance Optimization

### Database Connection Pooling

```javascript
// db.js
const pool = new Pool({
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});
```

### Redis Caching

```javascript
// All user data cached 60 seconds
const userDmCount = 100 / 60;  // Hits = 100 req/min, 60s TTL
const cacheSizeKB = (userDmCount * 0.5);  // ~50MB for 100k users
```

### Bundle Optimization

```bash
# Check what's large
npm list

# Reduce bundle
# - Remove unused dependencies
# - Use smaller alternatives: lodash → lodash-es
# - Tree-shaking: import specific functions
```

---

## 🔄 CI/CD Pipeline

### GitHub Actions

```yaml
# .github/workflows/deploy.yml
name: Deploy to Heroku

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Deploy to Heroku
        run: |
          npm run build
          git push https://heroku:${{ secrets.HEROKU_API_KEY }}@git.heroku.com/eromichat-myname.git main
```

---

## 📋 Pre-Deployment Checklist

- [ ] All environment variables configured
- [ ] Database migrations run successfully
- [ ] SSL certificate installed
- [ ] CORS configured for frontend URL
- [ ] JWT secrets strong (64+ chars)
- [ ] File uploads configured (S3)
- [ ] Email SMTP configured
- [ ] Firebase configured for push
- [ ] Sentry monitoring active
- [ ] Database backups configured
- [ ] Monitoring/alerting set up
- [ ] Rate limiting configured
- [ ] HTTPS enforced
- [ ] Health check endpoint working
- [ ] Logs aggregated (Sentry/Winston)

---

See Also:
- [Security Production Checklist](SECURITY.md#production-security-checklist)
- [Setup Guide](SETUP.md)
- [Troubleshooting](TROUBLESHOOTING.md)
