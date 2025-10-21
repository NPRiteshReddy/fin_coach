# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Full-stack Paper Trading Simulator with AI Coaching - A React + Express application where users can practice stock trading with virtual money ($100,000 starting balance) and receive AI-powered feedback and coaching.

## Tech Stack

### Frontend
- **Framework**: React 18 + Vite
- **Styling**: Tailwind CSS with DM Sans font
- **Charts**: Recharts (PieChart for portfolio visualization)
- **Icons**: React Icons (FiExternalLink)
- **HTTP Client**: Custom API service (`src/services/api.js`)

### Backend
- **Framework**: Express.js (Node.js)
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT with bcrypt password hashing
- **External APIs**:
  - Groq API (llama-3.3-70b-versatile) for AI coaching
  - Alpha Vantage API for stock market data

## Development Commands

### Frontend
```bash
# Install dependencies
npm install

# Run development server (port 5174)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Backend
```bash
cd backend

# Install dependencies
npm install

# Run development server with auto-reload (port 3000)
npm run dev

# Run production server
npm start

# Prisma commands
npm run prisma:generate     # Generate Prisma Client
npm run prisma:migrate      # Run database migrations
npm run prisma:studio       # Open Prisma Studio (database GUI)
```

## Environment Variables

### Frontend (`.env`)
- `VITE_API_URL` - Backend API URL (default: `http://localhost:3000`)
- `VITE_GROQ_API_KEY` - Groq API key (currently used in frontend for newsletter feature)
- `VITE_ALPHA_VANTAGE_API_KEY` - Alpha Vantage API key

### Backend (`backend/.env`)
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret key for JWT token signing
- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment (development/production)
- `FRONTEND_URL` - Frontend URL for CORS (default: `http://localhost:5174`)
- `GROQ_API_KEY` - Groq API key for AI services
- `ALPHA_VANTAGE_API_KEY` - Alpha Vantage API key for market data

## Architecture

### Backend Architecture (Express + Prisma)

**Directory Structure:**
```
backend/
├── src/
│   ├── server.js              # Express app setup, middleware, routes
│   ├── config/
│   │   └── database.js        # Prisma client initialization
│   ├── middleware/
│   │   ├── auth.js            # JWT authentication middleware
│   │   └── errorHandler.js    # Global error handling
│   ├── controllers/           # Request handlers for each domain
│   │   ├── authController.js
│   │   ├── portfolioController.js
│   │   ├── tradesController.js
│   │   ├── aiController.js
│   │   └── marketController.js
│   ├── routes/                # Express route definitions
│   │   ├── auth.js
│   │   ├── portfolio.js
│   │   ├── trades.js
│   │   ├── ai.js
│   │   └── market.js
│   └── utils/                 # Helper functions
├── prisma/
│   ├── schema.prisma          # Database schema definition
│   └── migrations/            # Database migration files
└── package.json
```

**Database Schema (Prisma):**
- **Users**: Authentication, profile data
- **Portfolios**: Cash balance, total value, invested amount (1:1 with User)
- **Holdings**: Stock positions with quantity, avg price, current price
- **Trades**: Complete trade history with portfolio snapshots
- **AiFeedback**: AI-generated feedback for each trade
- **Conversations**: AI chat conversation threads
- **Messages**: Individual messages in conversations (user/assistant)
- **MarketDataCache**: Cached stock price data

### Frontend Architecture (React Single-Component)

**Key Files:**
- `src/App.jsx` (~1450 lines) - Monolithic React component with all UI and state
- `src/services/api.js` - HTTP client for backend API calls
- `src/newsFeeds.json` - RSS feed configuration for newsletter feature
- `src/main.jsx` - React entry point
- `src/index.css` - Global styles + Tailwind imports

**State Management (in App.jsx):**
- **Authentication**: `isLoggedIn`, `user`, `authError`, `isAuthLoading`
- **Portfolio**: `portfolio` object (`cash`, `holdings[]`, `totalValue`, `invested`)
- **Trading**: `trades[]` array, `newTrade` form state
- **AI Features**:
  - `aiFeedback` - Post-trade analysis
  - `chatMessages[]` - Coach conversation history
  - `conversationId` - Current chat session ID
- **Newsletter**: `newsletterContent`, `newsArticles[]`, newsletter generation state

**Main Features & Tabs:**
1. **Trade Tab**: Execute buy/sell orders, view trade history
2. **Feedback Tab**: AI analysis of entire portfolio (diversification, risk level, strengths, improvements)
   - User-initiated via "Analyze Portfolio" button (not automatic after trades)
   - Requires at least one holding to generate feedback
3. **Portfolio Tab**:
   - Real-time metrics (Total Value, Invested, Cash, P&L)
   - Donut chart visualization with 16-color palette
   - Holdings details with gain/loss tracking and quick trade buttons
   - Buy/Sell buttons on each holding to pre-fill trade form
   - "Refresh Prices" button (calls backend API)
4. **Coach Tab**: Interactive AI chat with executable trade suggestions
5. **Fin Newsletter Tab**: RSS news scraper + AI-generated personalized newsletter

**Quick Trade Actions (Portfolio Tab):**
Each holding displays Buy and Sell buttons that pre-fill the trade form:
- **Buy button**: Pre-fills symbol and current price, leaves quantity empty for user input
- **Sell button**: Pre-fills symbol, current price, and total quantity owned (user can edit)
- Both buttons call `editHolding(holding, tradeType)` function (App.jsx:173-186)
- Automatically switches to Trade tab with smooth scroll
- Related functions: `executeSuggestedTrade()` (for AI suggestions) follows same pattern

## Backend API Architecture

### Authentication Flow
1. User registers/logs in via `/api/auth/register` or `/api/auth/login`
2. Backend validates credentials, hashes password (bcrypt)
3. Returns JWT token + user object
4. Frontend stores token in localStorage
5. Subsequent requests include token in `Authorization: Bearer <token>` header
6. Backend middleware (`auth.js`) verifies JWT on protected routes

### Trade Execution Flow
1. Frontend sends trade details to `POST /api/trades`
2. Backend validates trade within database transaction:
   - For BUY: Check `cash >= total`, deduct cash, create/update holding
   - For SELL: Check `quantity <= holding.quantity`, add cash, reduce/remove holding
3. Create trade record with portfolio snapshots (before/after)
4. Recalculate portfolio `totalValue` and `invested`
5. Return updated portfolio + trade data
6. Frontend reloads portfolio data to reflect changes

### AI Integration Patterns

**Portfolio Feedback** (backend handles):
- Endpoint: `POST /api/ai/portfolio-feedback` (no body required)
- Controller fetches user's complete portfolio with all holdings
- Fetches recent trades for pattern analysis
- Calculates portfolio metrics (P&L, position sizes, diversification)
- Constructs comprehensive context and calls Groq API
- Parses JSON response: `{overall, strengths[], improvements[], riskLevel, diversificationScore, educationalTip}`
- Returns structured feedback + portfolio metrics to frontend (not stored in database)
- User-initiated only, not automatic after trades

**AI Coach Chat** (backend handles):
- Endpoint: `POST /api/ai/chat` with `{ message, conversationId? }`
- Controller loads conversation history if `conversationId` provided
- Includes portfolio context in system prompt
- Calls Groq API with conversation messages
- Parses trade suggestions using delimiter pattern:
  ```
  ~~~TRADE_SUGGESTIONS~~~
  [{"symbol": "AAPL", "quantity": 10, "type": "buy", "price": 150.00, "reason": "..."}]
  ~~~END_SUGGESTIONS~~~
  ```
- Stores message in database
- Returns `{ conversationId, response: { message, tradeSuggestions[] } }`

**Newsletter Generation** (frontend handles directly):
- Fetches RSS feeds client-side via CORS proxy (allorigins.win)
- Filters articles relevant to portfolio symbols
- Calls Groq API directly from frontend
- Generates personalized newsletter with market insights

## Important Business Logic

### Portfolio Calculation Rules
**Critical**: Portfolio value must be calculated consistently across frontend and backend:

```javascript
// Total portfolio value
totalValue = cash + Σ(holding.quantity × (holding.currentPrice || holding.avgPrice))

// Profit/Loss
profitLoss = totalValue - STARTING_BALANCE  // STARTING_BALANCE = 100000

// When buying
cash = cash - (quantity × price)
invested = invested + (quantity × price)
holding.quantity = holding.quantity + quantity
holding.avgPrice = ((old_avgPrice × old_quantity) + (price × quantity)) / (old_quantity + quantity)

// When selling
cash = cash + (quantity × price)
invested = invested - (quantity × price)
holding.quantity = holding.quantity - quantity
// If holding.quantity reaches 0, delete holding
```

### Trade Validation
**Buy:**
- `portfolio.cash >= (quantity × price)`
- Quantity must be positive integer
- Symbol must be valid ticker format (3-5 uppercase letters)

**Sell:**
- User must own the stock
- `holding.quantity >= sell_quantity`
- Cannot sell more shares than owned

### Price Refresh Logic
- Backend fetches latest prices from Alpha Vantage API
- Updates `currentPrice` field on each holding
- Recalculates `totalValue` using current prices
- Caches price data to respect API rate limits (5 req/min free tier)

## Styling Guidelines

- **Design System**: Minimalist with white background, gray-900 (#1f2937) accents
- **Typography**: DM Sans font (weights 300-700), primarily `font-light` class
- **Forms**: Borderless inputs with bottom border (`border-b`), focus state changes to `border-gray-900`
- **Buttons**: Gray-900 background, light font weight, rounded corners
- **Tab Navigation**: Underline indicator with `border-b-2 border-gray-900` for active state
- **Color Palette** (Portfolio Chart - App.jsx:1113):
  ```javascript
  ['#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed', '#db2777',
   '#0891b2', '#ea580c', '#4f46e5', '#be123c', '#0d9488', '#ca8a04',
   '#6366f1', '#e11d48', '#0e7490', '#b45309']
  ```
  - Cash is always `#6b7280` (gray)
  - Must update both PieChart cells AND legend when changing colors

## API Client Pattern (Frontend)

The frontend uses a centralized API service (`src/services/api.js`):

```javascript
import api from './services/api';

// Authentication
await api.auth.register(email, password, name);
await api.auth.login(email, password);
const userData = await api.auth.getMe();
api.auth.logout();

// Portfolio
const portfolio = await api.portfolio.getPortfolio();
const updated = await api.portfolio.refreshPrices();

// Trades
const result = await api.trades.executeTrade(symbol, quantity, price, type);
const trades = await api.trades.getTrades({ limit: 100 });
const trade = await api.trades.getTrade(tradeId);

// AI
const portfolioFeedback = await api.ai.generatePortfolioFeedback();
const chatResponse = await api.ai.chat(message, conversationId);
const conversation = await api.ai.getConversation(conversationId);

// Market Data
const quote = await api.market.getQuote(symbol);
const results = await api.market.searchStocks(query);
```

**Error Handling:**
All API calls throw errors with `.message` property. Frontend should wrap in try-catch.

## Database Migrations (Prisma)

When modifying schema:
```bash
cd backend

# 1. Edit prisma/schema.prisma
# 2. Create and apply migration
npm run prisma:migrate

# 3. Regenerate Prisma Client
npm run prisma:generate
```

**Migration Best Practices:**
- Always create migrations in development first
- Test migrations before deploying to production
- Never edit migration files manually after creation
- Use descriptive migration names

## Important Conventions

1. **No Real Financial Advice**: All AI prompts emphasize this is educational/simulator only
2. **Atomic Trades**: All trade operations must be atomic (database transactions handle this in backend)
3. **Portfolio Consistency**: Always recalculate `totalValue` after any trade or price update
4. **Price Handling**: Use `currentPrice || avgPrice` fallback for holdings without refreshed prices
5. **AI Response Parsing**: Clean markdown artifacts from Groq responses:
   ```javascript
   .replace(/```json\n?/g, "").replace(/```\n?/g, "").trim()
   ```
6. **JWT Token Management**: Frontend stores token in localStorage, includes in all authenticated requests
7. **CORS Configuration**: Backend allows `FRONTEND_URL` origin with credentials
8. **Error Responses**: Backend returns consistent error format:
   ```json
   {
     "success": false,
     "error": {
       "code": "ERROR_CODE",
       "message": "Human-readable message",
       "details": {}
     }
   }
   ```

## Testing & Development

**Backend Development:**
- Use Prisma Studio (`npm run prisma:studio`) to inspect database
- Check `/health` endpoint to verify server is running
- Development logging enabled automatically in dev environment
- Use Postman/Insomnia to test API endpoints

**Frontend Development:**
- React DevTools for component inspection
- Check browser console for API errors
- Use React Strict Mode (enabled in main.jsx)

## Key Integration Points

**Frontend → Backend:**
- Authentication: JWT token in localStorage, sent in Authorization header
- Portfolio sync: Load on login, update after trades
- Real-time prices: Manual refresh via button (calls backend API)
- AI portfolio feedback: User-initiated via "Analyze Portfolio" button
- Chat: Maintains conversationId for message history
- Quick trade actions: Buy/Sell buttons on holdings pre-fill trade form and switch tabs

**Backend → External APIs:**
- Groq (AI): Generate feedback, handle chat conversations
- Alpha Vantage: Fetch real-time stock quotes
- Both APIs require rate limit handling

## Common Development Tasks

### Adding a new API endpoint:
1. Define route in `backend/src/routes/[domain].js`
2. Create controller function in `backend/src/controllers/[domain]Controller.js`
3. Add Prisma query if database access needed
4. Add corresponding function in `src/services/api.js` (frontend)
5. Update frontend component to use new API function

### Adding a database table:
1. Define model in `backend/prisma/schema.prisma`
2. Run `npm run prisma:migrate` to create migration
3. Run `npm run prisma:generate` to update Prisma Client
4. Create controller and route for CRUD operations
5. Update frontend API service

### Modifying AI behavior:
- Backend: Edit system prompts in AI controller (`backend/src/controllers/aiController.js`)
- Frontend: Newsletter generation uses direct Groq API call in `App.jsx` (lines 548-606)
- LLM behavior guidelines documented in `LLM.md`

## Deployment Notes

**Backend:**
- Requires PostgreSQL database (production: managed service recommended)
- Set all environment variables in production environment
- Run migrations before starting server
- Enable HTTPS in production
- Configure CORS for production frontend URL

**Frontend:**
- Build with `npm run build`
- Serve static files from `dist/` directory
- Update `VITE_API_URL` to production backend URL

## Documentation References

- Full backend API specification: `backend_prd.md` (comprehensive PRD with all endpoints)
- AI/LLM design guidelines: `LLM.md`
- Frontend structure: `src/App.jsx` (all UI logic in single component)
- Database schema: `backend/prisma/schema.prisma`
