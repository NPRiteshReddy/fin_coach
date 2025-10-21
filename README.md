# Paper Trading Simulator - Frontend

React-based web application for paper trading with AI-powered coaching features.

## 🚀 Tech Stack

- **Framework:** React 18 + Vite
- **Styling:** Tailwind CSS
- **Charts:** Recharts
- **HTTP Client:** Fetch API
- **Deployment:** Vercel

## 📋 Features

- User authentication (login/register)
- Real-time stock search and quotes
- Portfolio management with interactive charts
- Trade execution (buy/sell stocks)
- AI-powered trade feedback
- Interactive AI coaching chat
- Personalized financial newsletter
- Newsletter email delivery

## 🛠️ Setup

### Prerequisites

- Node.js 18+
- Backend API running (see backend repository)

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:5174`

### Environment Variables

Create a `.env` file in the root directory:

```bash
VITE_API_URL=http://localhost:3000
```

For production, set this variable in Vercel Dashboard.

## 📁 Project Structure

```
src/
├── App.jsx           # Main application component
├── services/
│   └── api.js        # API client for backend
├── main.jsx          # React entry point
└── index.css         # Global styles + Tailwind
```

## 🎨 Design

- **Font:** DM Sans (Google Fonts)
- **Color Scheme:** Minimalist with gray-900 accents
- **Layout:** Tab-based navigation
- **Charts:** Recharts PieChart for portfolio visualization

## 🚀 Deployment

### Deploy to Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy
vercel

# Set environment variable
vercel env add VITE_API_URL production
# Enter your backend URL

# Deploy to production
vercel --prod
```

## 📡 API Endpoints

The frontend connects to these backend endpoints:

- `/api/auth/*` - Authentication
- `/api/portfolio` - Portfolio data
- `/api/trades` - Trade execution & history
- `/api/market/*` - Stock quotes & search
- `/api/ai/*` - AI coaching & feedback
- `/api/newsletter/*` - Newsletter generation & email

## 🔐 Security

- JWT token stored in localStorage
- CORS-protected API calls
- Environment variables for sensitive configuration
- No API keys in frontend code

## 📝 License

ISC

## 🤝 Related Repositories

- **Backend:** [fin_coach_BE](https://github.com/NPRiteshReddy/fin_coach_BE)

---

**Version:** 1.0.0
**Status:** Production Ready
