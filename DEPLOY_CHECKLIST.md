# Deployment Checklist for Paper Trading Simulator

## 📋 Pre-Deployment Setup

### 1. Environment Variables Ready
- [ ] Backend `.env` file configured with production values
- [ ] Frontend `.env.production` file created
- [ ] New JWT secret generated (64+ characters)
- [ ] All API keys tested and working

### 2. Database Prepared
- [ ] Supabase project created and configured
- [ ] Pooler connection string obtained (port 6543)
- [ ] All Prisma migrations run successfully
- [ ] Database backup enabled in Supabase dashboard

### 3. Code Ready
- [ ] All features tested locally
- [ ] No console errors in browser
- [ ] Backend running without errors
- [ ] Git repository clean and pushed

---

## 🚀 Deployment Steps

### Phase 1: Deploy Database (Already Done ✅)
Your Supabase database is already configured and running!

**Connection String:**
```
postgresql://postgres.ufibmzcgotcxusgmroyl:fin_coach%40123@aws-1-us-east-2.pooler.supabase.com:5432/postgres
```

---

### Phase 2: Deploy Backend to Railway

#### Step 1: Create Railway Account
1. Go to https://railway.app
2. Sign up with GitHub
3. Authorize Railway to access your repositories

#### Step 2: Create New Project
1. Click **"New Project"**
2. Select **"Deploy from GitHub repo"**
3. Choose your `fin_coach` repository
4. Select **"backend"** as root directory

#### Step 3: Configure Environment Variables
In Railway Dashboard → **Variables** tab, add:

```bash
DATABASE_URL=postgresql://postgres.ufibmzcgotcxusgmroyl:fin_coach%40123@aws-1-us-east-2.pooler.supabase.com:5432/postgres
JWT_SECRET=<GENERATE_NEW_SECRET>
JWT_EXPIRES_IN=7d
PORT=3000
NODE_ENV=production
GROQ_API_KEY=your-groq-api-key-here
ALPHA_VANTAGE_API_KEY=your-alpha-vantage-key-here
FRONTEND_URL=https://your-app.vercel.app
EMAIL_USER=iriteshreddy@gmail.com
EMAIL_PASSWORD=your-gmail-app-password-here
```

**Generate New JWT Secret:**
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

#### Step 4: Deploy
- Railway will automatically deploy on push to `main` branch
- Or click **"Deploy"** button in Railway dashboard

#### Step 5: Get Backend URL
- Railway assigns a URL like: `https://fin-coach-backend.railway.app`
- Copy this URL for frontend configuration

**Checklist:**
- [ ] Railway project created
- [ ] All environment variables added
- [ ] Backend deployed successfully
- [ ] Backend URL copied
- [ ] Test health endpoint: `https://your-backend.railway.app/health`

---

### Phase 3: Deploy Frontend to Vercel

#### Step 1: Update Environment Variable
Edit `.env.production`:
```bash
VITE_API_URL=https://your-backend.railway.app
```

Commit and push:
```bash
git add .env.production
git commit -m "Update production backend URL"
git push origin main
```

#### Step 2: Install Vercel CLI
```bash
npm install -g vercel
```

#### Step 3: Login to Vercel
```bash
vercel login
```

#### Step 4: Deploy to Vercel
```bash
# From project root directory
vercel

# Follow prompts:
# - Set up and deploy? Yes
# - Which scope? Your account
# - Link to existing project? No
# - Project name? fin-coach
# - In which directory is your code? ./
# - Want to modify settings? No
```

#### Step 5: Set Environment Variable
```bash
vercel env add VITE_API_URL production
# Enter: https://your-backend.railway.app
```

#### Step 6: Deploy to Production
```bash
vercel --prod
```

#### Step 7: Get Frontend URL
Vercel provides a URL like: `https://fin-coach.vercel.app`

**Checklist:**
- [ ] `.env.production` updated with backend URL
- [ ] Vercel CLI installed
- [ ] Logged into Vercel
- [ ] Project deployed
- [ ] Environment variable set
- [ ] Production deployment successful
- [ ] Frontend URL copied

---

### Phase 4: Update CORS Configuration

#### Update Railway Environment Variable
1. Go to Railway Dashboard → **Variables**
2. Update `FRONTEND_URL` to your Vercel URL: `https://fin-coach.vercel.app`
3. Click **"Redeploy"** to apply changes

**Checklist:**
- [ ] FRONTEND_URL updated in Railway
- [ ] Backend redeployed
- [ ] CORS working correctly

---

## ✅ Post-Deployment Testing

### Test All Features

#### 1. Authentication
- [ ] User registration works
- [ ] User login works
- [ ] JWT token stored correctly
- [ ] Protected routes work

#### 2. Trading
- [ ] Stock search returns results
- [ ] Live prices fetch correctly
- [ ] Buy trade executes successfully
- [ ] Sell trade executes successfully
- [ ] Trade history displays

#### 3. Portfolio
- [ ] Portfolio metrics display correctly
- [ ] Donut chart renders
- [ ] Holdings table shows data
- [ ] Refresh prices works

#### 4. AI Features
- [ ] Trade feedback generates after trade
- [ ] AI Coach chat responds
- [ ] Trade suggestions parse correctly
- [ ] Execute suggestion button works

#### 5. Newsletter
- [ ] Newsletter generates successfully
- [ ] Email sending works
- [ ] Email arrives in Gmail inbox
- [ ] Gmail-only validation works

---

## 🔧 Optional: Custom Domain Setup

### For Frontend (Vercel)
1. Vercel Dashboard → **Settings** → **Domains**
2. Add your domain (e.g., `tradingsimulator.com`)
3. Follow DNS configuration instructions
4. Add CNAME record: `cname.vercel-dns.com`

### For Backend (Railway)
1. Railway Dashboard → **Settings** → **Domains**
2. Add custom domain (e.g., `api.tradingsimulator.com`)
3. Add CNAME record pointing to Railway domain
4. Update `VITE_API_URL` in Vercel to use custom domain

**Checklist:**
- [ ] Custom domain purchased (if desired)
- [ ] DNS configured for frontend
- [ ] DNS configured for backend
- [ ] SSL certificate auto-provisioned
- [ ] Both domains accessible via HTTPS

---

## 📊 Setup Monitoring

### 1. Uptime Monitoring (UptimeRobot)
1. Go to https://uptimerobot.com
2. Sign up for free account
3. Add monitor for backend: `https://your-backend.railway.app/health`
4. Add monitor for frontend: `https://your-app.vercel.app`
5. Configure email alerts

**Checklist:**
- [ ] UptimeRobot account created
- [ ] Backend monitor added
- [ ] Frontend monitor added
- [ ] Email alerts configured

### 2. Error Tracking (Optional - Sentry)
```bash
# Backend
cd backend
npm install @sentry/node

# Frontend
npm install @sentry/react
```

See `DEPLOYMENT.md` for Sentry setup instructions.

**Checklist:**
- [ ] Sentry account created (optional)
- [ ] Sentry configured in backend (optional)
- [ ] Sentry configured in frontend (optional)

---

## 🔐 Security Hardening

### 1. Rate Limiting
Install in backend:
```bash
cd backend
npm install express-rate-limit
```

Add to `backend/src/server.js` (see DEPLOYMENT.md for code).

### 2. Compression
Install in backend:
```bash
cd backend
npm install compression
```

Add to `backend/src/server.js` (see DEPLOYMENT.md for code).

**Checklist:**
- [ ] Rate limiting added
- [ ] Compression enabled
- [ ] Backend redeployed with security updates

---

## 🎯 Quick Command Reference

### Generate New JWT Secret
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### Test Backend Health
```bash
curl https://your-backend.railway.app/health
```

### Deploy Frontend to Vercel
```bash
vercel --prod
```

### Check Railway Logs
```bash
# Via Railway CLI
railway logs

# Or via Railway Dashboard → Deployments → View Logs
```

### Run Prisma Migrations
```bash
cd backend
npx prisma migrate deploy
```

---

## 📞 Support Resources

### Platform Documentation
- **Vercel:** https://vercel.com/docs
- **Railway:** https://docs.railway.app
- **Supabase:** https://supabase.com/docs

### API Documentation
- **Groq:** https://console.groq.com/docs
- **Alpha Vantage:** https://www.alphavantage.co/documentation
- **Nodemailer:** https://nodemailer.com/usage/using-gmail

### Monitoring
- **UptimeRobot:** https://uptimerobot.com/dashboard
- **Railway Dashboard:** https://railway.app/dashboard
- **Vercel Dashboard:** https://vercel.com/dashboard
- **Supabase Dashboard:** https://supabase.com/dashboard

---

## ✨ You're Done!

Your Paper Trading Simulator is now live and accessible to users worldwide! 🎉

**URLs:**
- Frontend: `https://your-app.vercel.app`
- Backend API: `https://your-backend.railway.app`
- Database: Supabase (managed)

**Next Steps:**
1. Share the app URL with users
2. Monitor uptime and errors
3. Gather user feedback
4. Plan feature updates
5. Scale as needed

---

**Deployment Date:** _______________
**Frontend URL:** _______________
**Backend URL:** _______________
**Version:** 1.0.0
