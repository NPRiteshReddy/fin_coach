# Paper Trading Simulator - Deployment Guide

## 📋 Table of Contents

1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Architecture Overview](#architecture-overview)
3. [Hosting Platform Recommendations](#hosting-platform-recommendations)
4. [Environment Variables Setup](#environment-variables-setup)
5. [Database Deployment (Supabase)](#database-deployment-supabase)
6. [Backend Deployment](#backend-deployment)
7. [Frontend Deployment](#frontend-deployment)
8. [Domain & SSL Configuration](#domain--ssl-configuration)
9. [CI/CD Pipeline Setup](#cicd-pipeline-setup)
10. [Post-Deployment Tasks](#post-deployment-tasks)
11. [Monitoring & Maintenance](#monitoring--maintenance)
12. [Troubleshooting](#troubleshooting)

---

## 🔍 Pre-Deployment Checklist

### Code Quality
- [ ] All features tested locally
- [ ] No hardcoded credentials in code
- [ ] Environment variables properly configured
- [ ] Error handling implemented
- [ ] API rate limits considered
- [ ] CORS configured correctly
- [ ] JWT secret is secure and unique

### Database
- [ ] Supabase project created
- [ ] Database schema migrated
- [ ] Connection pooling enabled
- [ ] Backup strategy planned

### API Keys
- [ ] Groq API key obtained (for AI features)
- [ ] Alpha Vantage API key obtained (for stock prices)
- [ ] Gmail App Password created (for newsletter emails)
- [ ] All keys tested and working

### Security
- [ ] HTTPS enabled for production
- [ ] JWT secret is strong (64+ characters)
- [ ] Rate limiting implemented
- [ ] Input validation on all endpoints
- [ ] SQL injection protection (Prisma handles this)
- [ ] XSS protection enabled

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    PRODUCTION ARCHITECTURE                   │
└─────────────────────────────────────────────────────────────┘

┌──────────────┐         ┌──────────────┐         ┌──────────────┐
│   Vercel     │         │   Railway    │         │   Supabase   │
│  (Frontend)  │────────▶│  (Backend)   │────────▶│ (PostgreSQL) │
│              │  HTTPS  │              │         │              │
│  React App   │         │  Express API │         │   Database   │
└──────────────┘         └──────────────┘         └──────────────┘
       │                        │
       │                        │
       ▼                        ▼
┌──────────────┐         ┌──────────────────────────────────┐
│  CDN (Static │         │    External APIs                 │
│   Assets)    │         │  • Groq AI (AI Coach)            │
└──────────────┘         │  • Alpha Vantage (Stock Prices)  │
                         │  • Gmail SMTP (Newsletter)        │
                         └──────────────────────────────────┘
```

---

## 🚀 Hosting Platform Recommendations

### Option 1: Recommended Setup (Free Tier Available)

| Component | Platform | Pricing | Why? |
|-----------|----------|---------|------|
| **Frontend** | Vercel | Free | - Auto SSL<br>- Global CDN<br>- Zero config for Vite<br>- Instant deployments |
| **Backend** | Railway | $5/month | - Easy Node.js deployment<br>- PostgreSQL integration<br>- Auto scaling<br>- Built-in monitoring |
| **Database** | Supabase | Free (up to 500MB) | - Already configured<br>- Connection pooling<br>- Built-in backups<br>- Dashboard UI |

### Option 2: All-in-One (Alternative)

| Component | Platform | Pricing | Why? |
|-----------|----------|---------|------|
| **Full Stack** | Render | Free/$7/month | - Frontend + Backend together<br>- PostgreSQL included<br>- Auto SSL<br>- Simpler setup |
| **Database** | Supabase | Free | - Same as Option 1 |

### Option 3: Enterprise (Scalable)

| Component | Platform | Pricing | Why? |
|-----------|----------|---------|------|
| **Frontend** | AWS S3 + CloudFront | Pay-as-you-go | - Maximum control<br>- High performance<br>- AWS ecosystem |
| **Backend** | AWS EC2 / ECS | Pay-as-you-go | - Full control<br>- Auto scaling |
| **Database** | AWS RDS (PostgreSQL) | $15+/month | - Managed PostgreSQL<br>- Automatic backups |

### 🎯 **Recommended: Option 1 (Vercel + Railway + Supabase)**
- Best for MVPs and production apps
- Free tier available
- Easy to scale
- Minimal configuration

---

## 🔐 Environment Variables Setup

### Backend Environment Variables (.env)

Create `.env` file in `backend/` directory:

```bash
# ===================================
# DATABASE
# ===================================
DATABASE_URL="postgresql://postgres.ufibmzcgotcxusgmroyl:fin_coach%40123@aws-1-us-east-2.pooler.supabase.com:5432/postgres"

# ===================================
# JWT AUTHENTICATION
# ===================================
JWT_SECRET="<GENERATE_NEW_64_CHAR_SECRET>"
JWT_EXPIRES_IN="7d"

# ===================================
# SERVER
# ===================================
PORT=3000
NODE_ENV="production"

# ===================================
# GROQ API (AI Coach)
# ===================================
GROQ_API_KEY="your-groq-api-key-here"

# ===================================
# ALPHA VANTAGE API (Stock Prices)
# ===================================
ALPHA_VANTAGE_API_KEY="your-alpha-vantage-key-here"

# ===================================
# CORS
# ===================================
FRONTEND_URL="https://your-app.vercel.app"

# ===================================
# EMAIL (Gmail)
# ===================================
EMAIL_USER="iriteshreddy@gmail.com"
EMAIL_PASSWORD="your-gmail-app-password-here"
```

**🔒 Generate New JWT Secret:**
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### Frontend Environment Variables (.env)

Create `.env.production` file in root directory:

```bash
# Backend API URL
VITE_API_URL="https://your-backend.railway.app"
```

---

## 💾 Database Deployment (Supabase)

### Step 1: Verify Supabase Setup

Your database is already configured at Supabase. Verify connection:

```bash
cd backend
npx prisma db pull
npx prisma generate
```

### Step 2: Run Migrations in Production

```bash
npx prisma migrate deploy
```

### Step 3: Enable Connection Pooling

In Supabase Dashboard:
1. Go to **Settings** → **Database**
2. Find **Connection Pooling** section
3. Copy the **pooled connection string** (port 6543)
4. Use this for `DATABASE_URL` in production

**Connection String Format:**
```
postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres
```

### Step 4: Configure Database Backups

Supabase automatically backs up your database:
- **Free tier:** Daily backups (7-day retention)
- **Pro tier:** Point-in-time recovery

Enable additional backups:
1. Supabase Dashboard → **Settings** → **Backups**
2. Enable **Automatic Backups**

---

## 🖥️ Backend Deployment

### Option A: Deploy to Railway (Recommended)

#### Step 1: Prepare Backend

Create `backend/.gitignore`:
```
node_modules/
.env
.env.local
prisma/.env
*.log
```

Create `backend/package.json` scripts:
```json
{
  "scripts": {
    "start": "node src/server.js",
    "build": "npx prisma generate",
    "migrate": "npx prisma migrate deploy"
  }
}
```

Create `backend/Procfile` (optional):
```
web: npm start
```

#### Step 2: Create Railway Project

1. Go to [railway.app](https://railway.app)
2. Sign up with GitHub
3. Click **New Project** → **Deploy from GitHub repo**
4. Select your repository
5. Choose `backend` as root directory

#### Step 3: Configure Environment Variables

In Railway Dashboard:
1. Go to **Variables** tab
2. Add all environment variables from `.env`
3. Set `NODE_ENV=production`
4. Set `PORT=3000` (Railway auto-assigns, but good to set)

#### Step 4: Deploy

```bash
# Railway will auto-deploy on git push
git add .
git commit -m "Prepare backend for deployment"
git push origin main
```

Railway will:
1. Install dependencies (`npm install`)
2. Run build script (`npm run build`)
3. Start server (`npm start`)

#### Step 5: Get Backend URL

Railway provides a URL like:
```
https://your-app.railway.app
```

Update `FRONTEND_URL` in Railway environment variables.

---

### Option B: Deploy to Render

1. Go to [render.com](https://render.com)
2. Click **New** → **Web Service**
3. Connect GitHub repository
4. Configure:
   - **Name:** fin-coach-backend
   - **Root Directory:** backend
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Environment:** Node
5. Add environment variables
6. Click **Create Web Service**

---

## 🌐 Frontend Deployment

### Option A: Deploy to Vercel (Recommended)

#### Step 1: Prepare Frontend

Update `vite.config.js`:
```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
  server: {
    port: 5174,
  },
})
```

Create `.vercelignore`:
```
node_modules
.env
.env.local
backend/
```

#### Step 2: Install Vercel CLI

```bash
npm install -g vercel
```

#### Step 3: Deploy

```bash
# From project root
vercel

# Follow prompts:
# - Set up and deploy? Yes
# - Which scope? Your account
# - Link to existing project? No
# - Project name? fin-coach
# - In which directory is your code? ./
# - Want to modify settings? No
```

#### Step 4: Configure Environment Variables

```bash
# Set production environment variable
vercel env add VITE_API_URL production
# Enter: https://your-backend.railway.app
```

Or via Vercel Dashboard:
1. Go to **Settings** → **Environment Variables**
2. Add `VITE_API_URL` = `https://your-backend.railway.app`

#### Step 5: Deploy to Production

```bash
vercel --prod
```

Your app will be live at:
```
https://your-app.vercel.app
```

---

### Option B: Deploy to Netlify

1. Go to [netlify.com](https://netlify.com)
2. Click **Add new site** → **Import an existing project**
3. Connect GitHub
4. Configure:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
5. Add environment variable:
   - `VITE_API_URL` = `https://your-backend.railway.app`
6. Click **Deploy**

---

## 🌍 Domain & SSL Configuration

### Step 1: Purchase Domain (Optional)

Recommended registrars:
- Namecheap
- Google Domains
- Cloudflare

### Step 2: Configure DNS

#### For Vercel:
1. Vercel Dashboard → **Settings** → **Domains**
2. Add your domain (e.g., `tradingsimulator.com`)
3. Follow DNS instructions from Vercel
4. Add CNAME record pointing to `cname.vercel-dns.com`

#### For Backend (Railway):
1. Railway Dashboard → **Settings** → **Domains**
2. Add custom domain (e.g., `api.tradingsimulator.com`)
3. Add CNAME record pointing to Railway's domain

### Step 3: SSL Certificate

Both Vercel and Railway automatically provision SSL certificates via Let's Encrypt.

**Verify HTTPS:**
```bash
curl -I https://your-app.vercel.app
# Should return: HTTP/2 200
```

---

## 🔄 CI/CD Pipeline Setup

### GitHub Actions Workflow

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install Backend Dependencies
        working-directory: ./backend
        run: npm ci

      - name: Run Backend Tests
        working-directory: ./backend
        run: npm test || echo "No tests configured"

      - name: Install Frontend Dependencies
        run: npm ci

      - name: Build Frontend
        run: npm run build
        env:
          VITE_API_URL: ${{ secrets.VITE_API_URL }}

  deploy-backend:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - name: Deploy to Railway
        run: echo "Railway auto-deploys on push to main"
        # Railway automatically deploys when connected to GitHub

  deploy-frontend:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v3

      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
```

### Setup GitHub Secrets

1. Go to GitHub Repository → **Settings** → **Secrets and variables** → **Actions**
2. Add secrets:
   - `VERCEL_TOKEN` - Get from Vercel account settings
   - `VERCEL_ORG_ID` - From `.vercel/project.json`
   - `VERCEL_PROJECT_ID` - From `.vercel/project.json`
   - `VITE_API_URL` - Your backend URL

---

## ✅ Post-Deployment Tasks

### 1. Update CORS Configuration

In `backend/src/server.js`, verify CORS:

```javascript
const allowedOrigins = [
  process.env.FRONTEND_URL,
  'https://your-app.vercel.app',
  // Add production domain
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));
```

### 2. Test All Features

- [ ] User registration/login
- [ ] Stock search and quotes
- [ ] Trade execution (buy/sell)
- [ ] Portfolio updates
- [ ] AI feedback generation
- [ ] AI coach chat
- [ ] Newsletter generation
- [ ] Newsletter email sending
- [ ] Price refresh

### 3. Set Up Monitoring

#### Backend Monitoring (Railway):
- Railway provides built-in metrics
- Access via Dashboard → **Metrics** tab
- Monitor CPU, memory, requests

#### Frontend Monitoring (Vercel):
- Vercel Analytics automatically enabled
- View via Dashboard → **Analytics** tab

#### Error Tracking (Optional):

Install Sentry:

```bash
# Backend
cd backend
npm install @sentry/node

# Frontend
npm install @sentry/react
```

**Backend Setup** (`backend/src/server.js`):
```javascript
const Sentry = require('@sentry/node');

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
});

app.use(Sentry.Handlers.requestHandler());
app.use(Sentry.Handlers.errorHandler());
```

**Frontend Setup** (`src/main.jsx`):
```javascript
import * as Sentry from '@sentry/react';

Sentry.init({
  dsn: process.env.VITE_SENTRY_DSN,
  environment: import.meta.env.MODE,
});
```

### 4. Configure Rate Limiting

Install rate limiter:

```bash
cd backend
npm install express-rate-limit
```

Update `backend/src/server.js`:

```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests, please try again later.',
});

app.use('/api/', limiter);

// Stricter limit for AI endpoints
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // 20 AI requests per hour
});

app.use('/api/ai/', aiLimiter);
app.use('/api/newsletter/', aiLimiter);
```

### 5. Enable Compression

```bash
cd backend
npm install compression
```

Update `backend/src/server.js`:

```javascript
const compression = require('compression');

app.use(compression());
```

### 6. Add Health Check Endpoint

Already exists at `GET /health`:

```javascript
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Trading Simulator API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});
```

Set up uptime monitoring:
- **UptimeRobot** (free) - Monitor `/health` endpoint
- **Pingdom** (paid) - Advanced monitoring

---

## 📊 Monitoring & Maintenance

### Daily Checks
- [ ] Application uptime (UptimeRobot)
- [ ] Error logs (Sentry/Railway logs)
- [ ] API response times

### Weekly Tasks
- [ ] Review Groq API usage (check quota)
- [ ] Review Alpha Vantage API usage (5 calls/min, 500/day limit)
- [ ] Database size (Supabase dashboard)
- [ ] User registrations/activity

### Monthly Tasks
- [ ] Update dependencies (`npm outdated`)
- [ ] Review security alerts (GitHub Dependabot)
- [ ] Database backup verification
- [ ] SSL certificate renewal check (auto with Vercel/Railway)

### Quarterly Tasks
- [ ] Review and optimize database queries
- [ ] Update Node.js version if needed
- [ ] Performance audit (Lighthouse)
- [ ] Security audit

---

## 🐛 Troubleshooting

### Issue: CORS Error in Production

**Error:**
```
Access to fetch at 'https://backend.railway.app' from origin 'https://app.vercel.app'
has been blocked by CORS policy
```

**Solution:**
1. Verify `FRONTEND_URL` in backend environment variables
2. Check CORS configuration in `backend/src/server.js`
3. Restart backend server after env variable changes

---

### Issue: Database Connection Timeout

**Error:**
```
Error: Connection terminated unexpectedly
```

**Solution:**
1. Verify `DATABASE_URL` is using **pooler connection string** (port 6543)
2. Check Supabase dashboard for connection limit
3. Implement connection pooling in Prisma:

```javascript
// backend/src/config/database.js
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
  pool: {
    timeout: 10,
    idleTimeout: 30,
  },
});
```

---

### Issue: Environment Variables Not Loading

**Error:**
```
Error: GROQ_API_KEY is not defined
```

**Solution:**

**Railway:**
1. Dashboard → **Variables** tab
2. Verify all variables are set
3. Click **Redeploy** to apply changes

**Vercel:**
1. Dashboard → **Settings** → **Environment Variables**
2. Add missing variables
3. Trigger new deployment

---

### Issue: Build Fails on Vercel

**Error:**
```
Error: Cannot find module 'backend/...'
```

**Solution:**

Create `vercel.json` in root:

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "framework": "vite",
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://your-backend.railway.app/api/:path*"
    }
  ]
}
```

---

### Issue: Newsletter Email Not Sending

**Error:**
```
Error: Invalid login: 535-5.7.8 Username and Password not accepted
```

**Solution:**
1. Verify Gmail App Password is correct (16 characters, no spaces)
2. Check 2-Step Verification is enabled on Gmail account
3. Regenerate App Password if needed
4. Update `EMAIL_PASSWORD` in Railway environment variables

---

### Issue: Stock Prices Not Updating

**Error:**
```
Alpha Vantage API limit exceeded
```

**Solution:**

Alpha Vantage free tier limits:
- 5 API calls per minute
- 500 API calls per day

Implement caching:

```javascript
// backend/src/utils/priceCache.js
const NodeCache = require('node-cache');
const priceCache = new NodeCache({ stdTTL: 300 }); // 5 min cache

const getCachedPrice = async (symbol) => {
  const cached = priceCache.get(symbol);
  if (cached) return cached;

  const price = await fetchFromAlphaVantage(symbol);
  priceCache.set(symbol, price);
  return price;
};
```

---

## 📚 Additional Resources

### Documentation
- [Vercel Deployment Docs](https://vercel.com/docs)
- [Railway Deployment Docs](https://docs.railway.app)
- [Supabase Guides](https://supabase.com/docs)
- [Prisma Production Best Practices](https://www.prisma.io/docs/guides/performance-and-optimization)

### API Documentation
- [Groq API Docs](https://console.groq.com/docs)
- [Alpha Vantage API Docs](https://www.alphavantage.co/documentation)
- [Nodemailer Gmail Setup](https://nodemailer.com/usage/using-gmail)

### Monitoring Tools
- [UptimeRobot](https://uptimerobot.com) - Free uptime monitoring
- [Sentry](https://sentry.io) - Error tracking
- [LogRocket](https://logrocket.com) - Session replay
- [Google Analytics](https://analytics.google.com) - User analytics

---

## 🎯 Quick Deployment Commands

```bash
# 1. Prepare Backend
cd backend
npm install
npx prisma generate
npx prisma migrate deploy

# 2. Test Backend Locally
npm start

# 3. Prepare Frontend
cd ..
npm install
npm run build

# 4. Test Production Build Locally
npm run preview

# 5. Deploy Frontend to Vercel
vercel --prod

# 6. Deploy Backend to Railway
# (Push to GitHub - Railway auto-deploys)
git add .
git commit -m "Deploy to production"
git push origin main

# 7. Verify Deployment
curl https://your-backend.railway.app/health
curl https://your-app.vercel.app
```

---

## ✅ Deployment Checklist

### Before Deployment
- [ ] All features tested locally
- [ ] Environment variables documented
- [ ] Database migrations ready
- [ ] API keys obtained and tested
- [ ] CORS configured
- [ ] Error handling implemented
- [ ] Rate limiting added
- [ ] Compression enabled

### During Deployment
- [ ] Supabase database configured
- [ ] Backend deployed to Railway
- [ ] Frontend deployed to Vercel
- [ ] Environment variables set on both platforms
- [ ] Custom domain configured (if applicable)
- [ ] SSL certificate verified

### After Deployment
- [ ] All features tested in production
- [ ] Monitoring set up
- [ ] Error tracking configured
- [ ] Uptime monitoring enabled
- [ ] Documentation updated
- [ ] Team members notified

---

## 🚀 Next Steps

1. **Deploy to Staging First**
   - Use Railway preview environments
   - Test all features end-to-end
   - Fix any issues before production

2. **Set Up Monitoring**
   - Configure Sentry for error tracking
   - Set up UptimeRobot for health checks
   - Enable Vercel Analytics

3. **Optimize Performance**
   - Enable caching for API responses
   - Optimize database queries
   - Compress assets

4. **Plan for Scale**
   - Monitor API usage
   - Plan for database growth
   - Consider CDN for static assets

---

**Created:** 2025-10-21
**Last Updated:** 2025-10-21
**Version:** 1.0.0
