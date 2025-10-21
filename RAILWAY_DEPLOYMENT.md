# Railway Backend Deployment Guide

## 🚀 Step-by-Step Railway Deployment

### Step 1: Create Railway Account

1. Go to **https://railway.app**
2. Click **"Login"** or **"Start a New Project"**
3. Sign up with **GitHub** (recommended for auto-deployment)
4. Authorize Railway to access your GitHub repositories

✅ **Checkpoint:** You should now be on the Railway dashboard

---

### Step 2: Create New Project

1. Click **"New Project"** button (top right)
2. Select **"Deploy from GitHub repo"**
3. **Authorize Railway** to access your repositories (if prompted)
4. Find and select your **`fin_coach`** repository
5. Click on the repository to deploy

✅ **Checkpoint:** Railway starts analyzing your repository

---

### Step 3: Configure Root Directory

Railway will detect your project structure. You need to configure it to use the `backend` folder:

1. After selecting the repo, Railway will show deployment settings
2. Click on the service that was created
3. Go to **Settings** tab
4. Under **"Service Settings"**, find **"Root Directory"**
5. Set Root Directory to: **`backend`**
6. Scroll down and click **"Save Changes"**

✅ **Checkpoint:** Root directory is set to `backend`

---

### Step 4: Add Environment Variables

1. In your Railway project, click on the **service** (backend)
2. Click the **"Variables"** tab
3. Click **"+ New Variable"** and add each of these:

**Copy these from `backend/.env.production.template`:**

```bash
# Database
DATABASE_URL=postgresql://postgres.ufibmzcgotcxusgmroyl:fin_coach%40123@aws-1-us-east-2.pooler.supabase.com:5432/postgres

# JWT (NEW PRODUCTION SECRET)
JWT_SECRET=your-64-char-jwt-secret-here
JWT_EXPIRES_IN=7d

# Server
PORT=3000
NODE_ENV=production

# Groq API
GROQ_API_KEY=your-groq-api-key-here

# Alpha Vantage
ALPHA_VANTAGE_API_KEY=your-alpha-vantage-key-here

# CORS (Update after frontend deployment)
FRONTEND_URL=http://localhost:5174

# Email (Gmail)
EMAIL_USER=iriteshreddy@gmail.com
EMAIL_PASSWORD=your-gmail-app-password-here
```

**How to add each variable:**
1. Click **"+ New Variable"**
2. Enter **Variable Name** (e.g., `DATABASE_URL`)
3. Enter **Value** (paste the value)
4. Click **"Add"**
5. Repeat for all variables above

✅ **Checkpoint:** All 10 environment variables added

---

### Step 5: Configure Build & Start Commands (Optional)

Railway should auto-detect these, but verify:

1. Go to **Settings** tab
2. Scroll to **"Build"** section
3. Verify:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`

If not set, add them manually.

✅ **Checkpoint:** Build and start commands configured

---

### Step 6: Deploy!

Railway will automatically deploy when you push to GitHub, but for the first deployment:

1. Go to **Deployments** tab
2. Click **"Deploy"** or wait for auto-deployment
3. Watch the build logs in real-time

**Expected output:**
```
Installing dependencies...
Running build script...
Generating Prisma Client...
Starting server...
✅ Deployment successful!
```

✅ **Checkpoint:** Deployment completed successfully

---

### Step 7: Get Your Backend URL

1. In Railway dashboard, click on your **service**
2. Go to **Settings** tab
3. Scroll to **"Domains"** section
4. You'll see a URL like: **`https://fin-coach-backend.railway.app`**
5. **COPY THIS URL** - you'll need it for frontend deployment

**Alternative:** Railway auto-generates a domain. You can also:
- Click **"Generate Domain"** to get a public URL
- Or add a custom domain

✅ **Checkpoint:** Backend URL copied

---

### Step 8: Test Backend Health

Open your browser or use curl:

```bash
curl https://your-backend-url.railway.app/health
```

**Expected response:**
```json
{
  "success": true,
  "message": "Trading Simulator API is running",
  "timestamp": "2025-10-21T...",
  "environment": "production"
}
```

✅ **Checkpoint:** Backend is live and responding!

---

### Step 9: Update FRONTEND_URL (After Frontend Deployment)

**⚠️ IMPORTANT:** After deploying your frontend to Vercel (next step), come back here:

1. Go to Railway dashboard → Your service → **Variables** tab
2. Find **`FRONTEND_URL`**
3. Click **"Edit"**
4. Update to your Vercel URL: `https://fin-coach.vercel.app`
5. Click **"Save"**
6. Railway will automatically redeploy with new CORS settings

---

## 🔍 Monitoring & Logs

### View Logs
1. Click on your service
2. Go to **Deployments** tab
3. Click on the latest deployment
4. View real-time logs

### Monitor Metrics
1. Go to **Metrics** tab
2. View:
   - CPU usage
   - Memory usage
   - Network traffic
   - Request count

---

## ⚙️ Railway CLI (Optional)

Install Railway CLI for local control:

```bash
npm install -g @railway/cli
```

Login:
```bash
railway login
```

Link project:
```bash
cd backend
railway link
```

View logs:
```bash
railway logs
```

Deploy from CLI:
```bash
railway up
```

---

## 🐛 Troubleshooting

### Issue: Build fails with Prisma error

**Solution:**
Ensure `package.json` has the build script:
```json
"scripts": {
  "build": "npx prisma generate"
}
```

### Issue: Database connection fails

**Solution:**
1. Check `DATABASE_URL` is correct in Railway variables
2. Ensure using **pooler connection string** (port 5432 or 6543)
3. Verify Supabase is allowing connections

### Issue: Environment variables not loading

**Solution:**
1. Verify all variables are added in Railway dashboard
2. Click **"Redeploy"** after adding variables
3. Check deployment logs for errors

### Issue: CORS errors

**Solution:**
1. Update `FRONTEND_URL` in Railway variables
2. Ensure value matches your Vercel URL exactly
3. Redeploy backend

---

## ✅ Deployment Checklist

- [ ] Railway account created with GitHub
- [ ] New project created from `fin_coach` repo
- [ ] Root directory set to `backend`
- [ ] All 10 environment variables added
- [ ] First deployment completed successfully
- [ ] Backend URL obtained
- [ ] Health endpoint tested and working
- [ ] Ready for frontend deployment!

---

## 📊 Current Configuration

**Database:** Supabase PostgreSQL ✅
**Backend:** Railway (Node.js + Express) 🚀
**Frontend:** Next → Vercel
**Email:** Gmail SMTP ✅

**Estimated deployment time:** 10-15 minutes

---

## 🎯 Next Steps

After backend deployment is complete:

1. **Test all endpoints** with tools like Postman or curl
2. **Deploy frontend** to Vercel (see DEPLOY_CHECKLIST.md)
3. **Update FRONTEND_URL** in Railway with Vercel URL
4. **Test full application** end-to-end

---

**Backend URL:** ___________________ (Fill in after deployment)
**Deployed:** ___________________ (Date)
**Status:** 🟢 Production
