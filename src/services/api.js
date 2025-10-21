/**
 * API Client for Trading Simulator Backend
 * Handles all HTTP requests to the backend API
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Token management
let authToken = localStorage.getItem('authToken');

export const setAuthToken = (token) => {
  authToken = token;
  if (token) {
    localStorage.setItem('authToken', token);
  } else {
    localStorage.removeItem('authToken');
  }
};

export const getAuthToken = () => authToken;

export const clearAuthToken = () => {
  authToken = null;
  localStorage.removeItem('authToken');
};

// HTTP request helper
const request = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  // Add auth token if available
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || 'Request failed');
    }

    return data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
};

// ============================================
// AUTHENTICATION API
// ============================================

export const authAPI = {
  register: async (email, password, name) => {
    const data = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });

    if (data.token) {
      setAuthToken(data.token);
    }

    return data;
  },

  login: async (email, password) => {
    const data = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (data.token) {
      setAuthToken(data.token);
    }

    return data;
  },

  getMe: async () => {
    return await request('/api/auth/me');
  },

  logout: () => {
    clearAuthToken();
  },
};

// ============================================
// PORTFOLIO API
// ============================================

export const portfolioAPI = {
  getPortfolio: async () => {
    return await request('/api/portfolio');
  },

  refreshPrices: async () => {
    return await request('/api/portfolio/refresh-prices', {
      method: 'POST',
    });
  },
};

// ============================================
// TRADES API
// ============================================

export const tradesAPI = {
  executeTrade: async (symbol, quantity, price, type) => {
    return await request('/api/trades', {
      method: 'POST',
      body: JSON.stringify({ symbol, quantity, price, type }),
    });
  },

  getTrades: async (filters = {}) => {
    const params = new URLSearchParams();

    if (filters.limit) params.append('limit', filters.limit);
    if (filters.offset) params.append('offset', filters.offset);
    if (filters.symbol) params.append('symbol', filters.symbol);
    if (filters.type) params.append('type', filters.type);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);

    const queryString = params.toString();
    const endpoint = queryString ? `/api/trades?${queryString}` : '/api/trades';

    return await request(endpoint);
  },

  getTrade: async (tradeId) => {
    return await request(`/api/trades/${tradeId}`);
  },
};

// ============================================
// AI COACHING API
// ============================================

export const aiAPI = {
  generateFeedback: async (tradeId) => {
    return await request('/api/ai/feedback', {
      method: 'POST',
      body: JSON.stringify({ tradeId }),
    });
  },

  generatePortfolioFeedback: async () => {
    return await request('/api/ai/portfolio-feedback', {
      method: 'POST',
    });
  },

  chat: async (message, conversationId = null) => {
    const body = { message };
    if (conversationId) {
      body.conversationId = conversationId;
    }

    return await request('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getConversation: async (conversationId) => {
    return await request(`/api/ai/conversations/${conversationId}`);
  },
};

// ============================================
// MARKET DATA API
// ============================================

export const marketAPI = {
  getQuote: async (symbol) => {
    return await request(`/api/market/quote/${symbol}`);
  },

  searchStocks: async (query, limit = 10) => {
    const params = new URLSearchParams({ q: query, limit });
    return await request(`/api/market/search?${params.toString()}`);
  },

  batchQuotes: async (symbols) => {
    return await request('/api/market/quotes/batch', {
      method: 'POST',
      body: JSON.stringify({ symbols }),
    });
  },
};

// ============================================
// NEWSLETTER API
// ============================================

export const newsletterAPI = {
  generateNewsletter: async () => {
    return await request('/api/newsletter/generate', {
      method: 'POST',
    });
  },

  sendNewsletter: async (email, newsletterData) => {
    return await request('/api/newsletter/send', {
      method: 'POST',
      body: JSON.stringify({ email, newsletterData }),
    });
  },
};

// ============================================
// HELPER FUNCTIONS
// ============================================

export const isAuthenticated = () => {
  return !!authToken;
};

export default {
  auth: authAPI,
  portfolio: portfolioAPI,
  trades: tradesAPI,
  ai: aiAPI,
  market: marketAPI,
  newsletter: newsletterAPI,
  isAuthenticated,
  setAuthToken,
  getAuthToken,
  clearAuthToken,
};
