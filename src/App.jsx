import { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { FiExternalLink } from 'react-icons/fi';
import api from './services/api';

export default function PaperTradingApp() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeTab, setActiveTab] = useState('trade');
  const [user, setUser] = useState(null);
  const [showLogin, setShowLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [authError, setAuthError] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  const [trades, setTrades] = useState([]);
  const STARTING_BALANCE = 100000;
  const [portfolio, setPortfolio] = useState({
    cash: STARTING_BALANCE,
    holdings: [],
    totalValue: STARTING_BALANCE,
    invested: 0
  });

  const [newTrade, setNewTrade] = useState({
    symbol: '',
    quantity: '',
    price: '',
    type: 'buy'
  });

  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [conversationId, setConversationId] = useState(null);

  const [aiFeedback, setAiFeedback] = useState(null);
  const [isLoadingFeedback, setIsLoadingFeedback] = useState(false);

  const [isLoadingPrices, setIsLoadingPrices] = useState(false);

  // Newsletter state
  const [newsletterContent, setNewsletterContent] = useState(null);
  const [userEmail, setUserEmail] = useState('');
  const [isGeneratingNewsletter, setIsGeneratingNewsletter] = useState(false);

  // Check authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      if (api.isAuthenticated()) {
        try {
          const userData = await api.auth.getMe();
          setUser(userData.user);
          setIsLoggedIn(true);
          await loadPortfolioData();
        } catch (error) {
          console.error('Auth check failed:', error);
          api.auth.logout();
        }
      }
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  // Load portfolio and trades data
  const loadPortfolioData = async () => {
    try {
      // Load portfolio
      const portfolioData = await api.portfolio.getPortfolio();
      setPortfolio({
        cash: portfolioData.portfolio.cash,
        holdings: portfolioData.portfolio.holdings || [],
        totalValue: portfolioData.portfolio.totalValue,
        invested: portfolioData.portfolio.invested
      });

      // Load trades
      const tradesData = await api.trades.getTrades({ limit: 100 });
      setTrades(tradesData.trades || []);
    } catch (error) {
      console.error('Error loading portfolio data:', error);
    }
  };

  const handleRegister = async () => {
    if (!email || !password) {
      setAuthError('Email and password are required');
      return;
    }

    setIsAuthLoading(true);
    setAuthError('');

    try {
      const data = await api.auth.register(email, password, name || email.split('@')[0]);
      setUser(data.user);
      setIsLoggedIn(true);
      setEmail('');
      setPassword('');
      setName('');
      setConversationId(null); // Start fresh conversation for new user
      await loadPortfolioData();
    } catch (error) {
      setAuthError(error.message || 'Registration failed');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      setAuthError('Email and password are required');
      return;
    }

    setIsAuthLoading(true);
    setAuthError('');

    try {
      const data = await api.auth.login(email, password);
      setUser(data.user);
      setIsLoggedIn(true);
      setEmail('');
      setPassword('');
      setConversationId(null); // Start fresh conversation for returning user
      await loadPortfolioData();
    } catch (error) {
      setAuthError(error.message || 'Login failed');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogout = () => {
    api.auth.logout();
    setIsLoggedIn(false);
    setUser(null);
    setActiveTab('trade');
    setPortfolio({
      cash: STARTING_BALANCE,
      holdings: [],
      totalValue: STARTING_BALANCE,
      invested: 0
    });
    setTrades([]);
    setChatMessages([]);
    setAiFeedback(null);
    setConversationId(null); // Reset conversation ID for new user session
  };

  const executeSuggestedTrade = (suggestion) => {
    // Pre-fill the trade form with AI suggestion
    setNewTrade({
      symbol: suggestion.symbol.toUpperCase(),
      quantity: suggestion.quantity.toString(),
      price: suggestion.price.toString(),
      type: suggestion.type
    });
    // Switch to trade tab
    setActiveTab('trade');
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const editHolding = (holding, tradeType) => {
    // Pre-fill the trade form with holding data
    const currentPrice = holding.currentPrice || holding.avgPrice;
    setNewTrade({
      symbol: holding.symbol,
      quantity: tradeType === 'sell' ? holding.quantity.toString() : '',
      price: currentPrice.toString(),
      type: tradeType
    });
    // Switch to trade tab
    setActiveTab('trade');
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updatePortfolioPrices = async () => {
    if (portfolio.holdings.length === 0) return;

    setIsLoadingPrices(true);

    try {
      await api.portfolio.refreshPrices();
      // Reload full portfolio data after refresh
      await loadPortfolioData();
    } catch (error) {
      console.error('Error updating prices:', error);
      alert('Failed to refresh prices. Please try again.');
    } finally {
      setIsLoadingPrices(false);
    }
  };

  const handleAddTrade = async () => {
    if (!newTrade.symbol || !newTrade.quantity || !newTrade.price) {
      alert('Please fill in all trade fields');
      return;
    }

    const quantity = parseInt(newTrade.quantity);
    const price = parseFloat(newTrade.price);
    const total = quantity * price;

    // Client-side validation
    if (newTrade.type === 'buy') {
      if (portfolio.cash < total) {
        alert('Insufficient funds for this purchase');
        return;
      }
    } else if (newTrade.type === 'sell') {
      const holding = portfolio.holdings.find(h => h.symbol === newTrade.symbol);
      if (!holding || holding.quantity < quantity) {
        alert('Insufficient shares to sell');
        return;
      }
    }

    try {
      // Execute trade via API
      const result = await api.trades.executeTrade(
        newTrade.symbol.toUpperCase(),
        quantity,
        price,
        newTrade.type
      );

      // Update local state with new portfolio (no holdings in trade response)
      setPortfolio(prev => ({
        ...prev,
        cash: result.portfolio.cash,
        totalValue: result.portfolio.totalValue,
        invested: result.portfolio.invested
      }));

      // Reload full portfolio data to get updated holdings
      await loadPortfolioData();

      // Clear form
      setNewTrade({ symbol: '', quantity: '', price: '', type: 'buy' });
    } catch (error) {
      console.error('Error executing trade:', error);
      alert(error.message || 'Failed to execute trade. Please try again.');
    }
  };

  const generatePortfolioFeedback = async () => {
    if (portfolio.holdings.length === 0) {
      alert('Please add some holdings to your portfolio first before requesting feedback.');
      return;
    }

    setIsLoadingFeedback(true);

    try {
      const result = await api.ai.generatePortfolioFeedback();
      setAiFeedback(result.feedback);
    } catch (error) {
      console.error("Error generating portfolio feedback:", error);
      setAiFeedback({
        overall: "Unable to generate feedback at this time.",
        strengths: [],
        improvements: [],
        riskLevel: "Unknown",
        diversificationScore: "Unknown"
      });
    } finally {
      setIsLoadingFeedback(false);
    }
  };

  const handleChatSubmit = async () => {
    if (!chatInput.trim()) return;

    const userMessage = { role: 'user', content: chatInput };
    const updatedMessages = [...chatMessages, userMessage];
    setChatMessages(updatedMessages);
    setChatInput('');
    setIsLoadingAI(true);

    try {
      const result = await api.ai.chat(chatInput, conversationId);

      // Set conversation ID if it's a new conversation
      if (!conversationId && result.conversationId) {
        setConversationId(result.conversationId);
      }

      // Backend already parses trade suggestions and returns {message, tradeSuggestions}
      const aiMessage = result.response.message || result.response;
      const tradeSuggestions = result.response.tradeSuggestions || [];

      setChatMessages([...updatedMessages, {
        role: 'assistant',
        content: aiMessage,
        tradeSuggestions: tradeSuggestions.length > 0 ? tradeSuggestions : undefined
      }]);
    } catch (error) {
      console.error("Error in chat:", error);
      setChatMessages([...updatedMessages, {
        role: 'assistant',
        content: `Error: ${error.message || "I'm having trouble responding right now. Please try again."}`
      }]);
    } finally {
      setIsLoadingAI(false);
    }
  };

  // Newsletter Functions - Now using backend
  const generatePersonalizedNewsletter = async () => {
    setIsGeneratingNewsletter(true);

    try {
      console.log('Generating newsletter via backend...');

      const result = await api.newsletter.generateNewsletter();

      if (!result.success) {
        throw new Error(result.error?.message || 'Failed to generate newsletter');
      }

      setNewsletterContent(result.newsletter);
      console.log('Newsletter generated successfully!');

    } catch (error) {
      console.error('Error generating newsletter:', error);
      alert(error.message || 'Failed to generate newsletter. Please try again.');
    } finally {
      setIsGeneratingNewsletter(false);
    }
  };

  const sendNewsletterEmail = async () => {
    if (!userEmail) {
      alert('Please enter your Gmail address');
      return;
    }

    if (!newsletterContent) {
      alert('Please generate newsletter content first');
      return;
    }

    // Validate Gmail address
    const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;
    if (!gmailRegex.test(userEmail)) {
      alert('Only Gmail addresses are supported. Please enter a valid @gmail.com address.');
      return;
    }

    try {
      console.log('Sending newsletter to', userEmail);

      const result = await api.newsletter.sendNewsletter(userEmail, newsletterContent);

      if (result.success) {
        if (result.simulated) {
          alert('✅ Email service not configured. Newsletter would be sent to: ' + userEmail);
        } else {
          alert('✅ Newsletter sent successfully to ' + userEmail + '! Check your inbox.');
        }
        setUserEmail(''); // Clear email field
      }
    } catch (error) {
      console.error('Error sending newsletter:', error);
      alert(error.message || 'Failed to send newsletter. Please try again.');
    }
  };

  // Show loading state on initial app load
  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-gray-400">Loading...</div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-light text-gray-900 mb-3">Trading Simulator</h1>
            <p className="text-gray-500">Practice trading with AI coaching</p>
          </div>

          <div className="flex gap-1 mb-8 bg-gray-100 p-1 rounded">
            <button
              onClick={() => setShowLogin(true)}
              className={`flex-1 py-2 rounded font-light transition ${showLogin ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'}`}
            >
              Login
            </button>
            <button
              onClick={() => setShowLogin(false)}
              className={`flex-1 py-2 rounded font-light transition ${!showLogin ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'}`}
            >
              Sign Up
            </button>
          </div>

          {authError && (
            <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
              {authError}
            </div>
          )}

          <div className="space-y-4 mb-8">
            {!showLogin && (
              <div>
                <label className="block text-xs font-light text-gray-600 mb-2 uppercase tracking-wider">Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleRegister()}
                  className="w-full px-0 py-2 border-b border-gray-300 focus:border-gray-900 focus:outline-none bg-transparent"
                  placeholder="John Doe"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-light text-gray-600 mb-2 uppercase tracking-wider">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (showLogin ? handleLogin() : handleRegister())}
                className="w-full px-0 py-2 border-b border-gray-300 focus:border-gray-900 focus:outline-none bg-transparent"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="block text-xs font-light text-gray-600 mb-2 uppercase tracking-wider">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (showLogin ? handleLogin() : handleRegister())}
                className="w-full px-0 py-2 border-b border-gray-300 focus:border-gray-900 focus:outline-none bg-transparent"
                placeholder="••••••••"
              />
            </div>

            <button
              onClick={showLogin ? handleLogin : handleRegister}
              disabled={isAuthLoading}
              className="w-full bg-gray-900 text-white py-3 rounded font-light hover:bg-gray-800 transition mt-8 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isAuthLoading ? 'Please wait...' : (showLogin ? 'Login' : 'Sign Up')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-light text-gray-900">Trading Simulator</h1>
            <div className="flex items-center gap-6">
              <span className="text-sm text-gray-600">{user?.name}</span>
              <button
                onClick={handleLogout}
                className="text-sm text-gray-600 hover:text-gray-900 transition"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex gap-12">
            {[
              { id: 'trade', label: 'Trade' },
              { id: 'feedback', label: 'Feedback' },
              { id: 'portfolio', label: 'Portfolio' },
              { id: 'qa', label: 'Coach' },
              { id: 'newsletter', label: 'Fin Newsletter' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 border-b-2 transition font-light ${
                  activeTab === tab.id
                    ? 'border-gray-900 text-gray-900'
                    : 'border-transparent text-gray-500 hover:text-gray-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {activeTab === 'trade' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div>
              <h2 className="text-xl font-light text-gray-900 mb-8">New Trade</h2>
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-light text-gray-600 mb-2 uppercase tracking-wider">Symbol</label>
                  <input
                    type="text"
                    value={newTrade.symbol}
                    onChange={(e) => setNewTrade({...newTrade, symbol: e.target.value.toUpperCase()})}
                    className="w-full px-0 py-2 border-b border-gray-300 focus:border-gray-900 focus:outline-none bg-transparent"
                    placeholder="AAPL"
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-light text-gray-600 mb-2 uppercase tracking-wider">Quantity</label>
                    <input
                      type="number"
                      value={newTrade.quantity}
                      onChange={(e) => setNewTrade({...newTrade, quantity: e.target.value})}
                      className="w-full px-0 py-2 border-b border-gray-300 focus:border-gray-900 focus:outline-none bg-transparent"
                      placeholder="10"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-light text-gray-600 mb-2 uppercase tracking-wider">Price</label>
                    <input
                      type="number"
                      step="0.01"
                      value={newTrade.price}
                      onChange={(e) => setNewTrade({...newTrade, price: e.target.value})}
                      className="w-full px-0 py-2 border-b border-gray-300 focus:border-gray-900 focus:outline-none bg-transparent"
                      placeholder="150.00"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-light text-gray-600 mb-3 uppercase tracking-wider">Type</label>
                  <div className="flex gap-1 bg-gray-100 p-1 rounded">
                    <button
                      onClick={() => setNewTrade({...newTrade, type: 'buy'})}
                      className={`flex-1 py-2 rounded font-light transition ${
                        newTrade.type === 'buy'
                          ? 'bg-white text-gray-900 shadow-sm'
                          : 'text-gray-600'
                      }`}
                    >
                      Buy
                    </button>
                    <button
                      onClick={() => setNewTrade({...newTrade, type: 'sell'})}
                      className={`flex-1 py-2 rounded font-light transition ${
                        newTrade.type === 'sell'
                          ? 'bg-white text-gray-900 shadow-sm'
                          : 'text-gray-600'
                      }`}
                    >
                      Sell
                    </button>
                  </div>
                </div>

                <button
                  onClick={handleAddTrade}
                  className="w-full bg-gray-900 text-white py-3 rounded font-light hover:bg-gray-800 transition mt-8"
                >
                  Execute
                </button>
              </div>
            </div>

            <div>
              <h2 className="text-xl font-light text-gray-900 mb-8">History</h2>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {trades.length === 0 ? (
                  <p className="text-gray-400 py-8">No trades yet</p>
                ) : (
                  trades.slice().reverse().map(trade => (
                    <div key={trade.id} className="border-b border-gray-200 pb-3">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-baseline gap-3">
                          <span className="font-light text-lg text-gray-900">{trade.symbol}</span>
                          <span className="text-xs uppercase tracking-wider text-gray-500">
                            {trade.type}
                          </span>
                        </div>
                        <span className="text-xs text-gray-400">
                          {new Date(trade.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="flex gap-6 text-sm text-gray-600">
                        <span>{trade.quantity} @ ${trade.price}</span>
                        <span className="text-gray-900">${trade.total.toFixed(2)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'feedback' && (
          <div className="max-w-4xl">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-xl font-light text-gray-900">Portfolio Analysis</h2>
              <button
                onClick={generatePortfolioFeedback}
                disabled={isLoadingFeedback || portfolio.holdings.length === 0}
                className="px-6 py-2 bg-gray-900 text-white font-light hover:bg-gray-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoadingFeedback ? 'Analyzing...' : 'Analyze Portfolio'}
              </button>
            </div>

            {isLoadingFeedback ? (
              <div className="py-12">
                <div className="text-center text-gray-400">Analyzing your portfolio...</div>
              </div>
            ) : aiFeedback ? (
              <div className="space-y-8">
                <div className="border-l-2 border-gray-900 pl-6">
                  <h3 className="text-xs uppercase tracking-wider text-gray-500 mb-2">Overall Assessment</h3>
                  <p className="text-gray-700 font-light">{aiFeedback.overall}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <h3 className="text-xs uppercase tracking-wider text-gray-500 mb-4">Strengths</h3>
                    <ul className="space-y-2">
                      {aiFeedback.strengths.map((strength, idx) => (
                        <li key={idx} className="text-gray-700 font-light pl-4 border-l border-gray-300">
                          {strength}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xs uppercase tracking-wider text-gray-500 mb-4">Areas for Improvement</h3>
                    <ul className="space-y-2">
                      {aiFeedback.improvements.map((improvement, idx) => (
                        <li key={idx} className="text-gray-700 font-light pl-4 border-l border-gray-300">
                          {improvement}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-200 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex justify-between items-center">
                      <span className="text-xs uppercase tracking-wider text-gray-500">Risk Level</span>
                      <span className="text-sm font-light text-gray-900">
                        {aiFeedback.riskLevel}
                      </span>
                    </div>

                    {aiFeedback.diversificationScore && (
                      <div className="flex justify-between items-center">
                        <span className="text-xs uppercase tracking-wider text-gray-500">Diversification</span>
                        <span className="text-sm font-light text-gray-900">
                          {aiFeedback.diversificationScore}
                        </span>
                      </div>
                    )}
                  </div>

                  {aiFeedback.educationalTip && (
                    <div className="bg-gray-50 p-4 rounded">
                      <h3 className="text-xs uppercase tracking-wider text-gray-500 mb-2">💡 Learning Tip</h3>
                      <p className="text-gray-700 font-light text-sm">{aiFeedback.educationalTip}</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center">
                <p className="text-gray-400 mb-4">
                  {portfolio.holdings.length === 0
                    ? 'Add some holdings to your portfolio, then click "Analyze Portfolio" to receive AI-powered insights.'
                    : 'Click "Analyze Portfolio" to receive comprehensive feedback on your portfolio strategy, diversification, and risk management.'}
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'portfolio' && (
          <div className="space-y-12">
            <div className="flex justify-between items-center mb-8">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-8 flex-1">
                <div className="border-b border-gray-200 pb-4">
                  <div className="text-xs uppercase tracking-wider text-gray-500 mb-2">Total Value</div>
                  <div className="text-3xl font-light text-gray-900">${portfolio.totalValue.toLocaleString()}</div>
                </div>

                <div className="border-b border-gray-200 pb-4">
                  <div className="text-xs uppercase tracking-wider text-gray-500 mb-2">Invested</div>
                  <div className="text-3xl font-light text-gray-900">${portfolio.invested.toLocaleString()}</div>
                </div>

                <div className="border-b border-gray-200 pb-4">
                  <div className="text-xs uppercase tracking-wider text-gray-500 mb-2">Cash</div>
                  <div className="text-3xl font-light text-gray-900">${portfolio.cash.toLocaleString()}</div>
                </div>

                <div className="border-b border-gray-200 pb-4">
                  <div className="text-xs uppercase tracking-wider text-gray-500 mb-2">P&L</div>
                  <div className={`text-3xl font-light ${portfolio.totalValue >= STARTING_BALANCE ? 'text-gray-900' : 'text-gray-400'}`}>
                    ${(portfolio.totalValue - STARTING_BALANCE).toLocaleString()}
                  </div>
                </div>
              </div>

              {portfolio.holdings.length > 0 && (
                <button
                  onClick={updatePortfolioPrices}
                  disabled={isLoadingPrices}
                  className="ml-8 px-4 py-2 bg-gray-900 text-white text-sm font-light rounded hover:bg-gray-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoadingPrices ? 'Updating...' : 'Refresh Prices'}
                </button>
              )}
            </div>

            {portfolio.holdings.length > 0 && (
              <div className="max-w-4xl mx-auto">
                {/* Portfolio Allocation Donut Chart */}
                <div>
                  <h2 className="text-xl font-light text-gray-900 mb-8">Portfolio Allocation</h2>
                  <div className="flex items-center gap-8">
                    <div className="flex-1">
                      <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                          <Pie
                            data={[
                              ...portfolio.holdings.map(h => ({
                                name: h.symbol,
                                value: h.quantity * (h.currentPrice || h.avgPrice)
                              })),
                              { name: 'Cash', value: portfolio.cash }
                            ]}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={100}
                            paddingAngle={2}
                            dataKey="value"
                          >
                            {portfolio.holdings.map((_, index) => (
                              <Cell key={`cell-${index}`} fill={['#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed', '#db2777', '#0891b2', '#ea580c', '#4f46e5', '#be123c', '#0d9488', '#ca8a04', '#6366f1', '#e11d48', '#0e7490', '#b45309'][index % 16]} />
                            ))}
                            <Cell key="cash" fill="#6b7280" />
                          </Pie>
                          <Tooltip
                            formatter={(value) => `$${Number(value).toLocaleString()}`}
                            contentStyle={{
                              backgroundColor: 'white',
                              border: '1px solid #e5e7eb',
                              borderRadius: '4px',
                              fontSize: '14px',
                              fontWeight: '300'
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Legend on the right */}
                    <div className="space-y-3">
                      {[...portfolio.holdings, { symbol: 'Cash', quantity: 1, avgPrice: portfolio.cash, currentPrice: portfolio.cash }].map((h, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-8 min-w-[200px]">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{
                                backgroundColor: h.symbol === 'Cash'
                                  ? '#6b7280'
                                  : ['#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed', '#db2777', '#0891b2', '#ea580c', '#4f46e5', '#be123c', '#0d9488', '#ca8a04', '#6366f1', '#e11d48', '#0e7490', '#b45309'][idx % 16]
                              }}
                            />
                            <span className="font-light text-gray-700 text-sm">{h.symbol}</span>
                          </div>
                          <span className="text-gray-900 font-light text-sm">
                            ${(h.quantity * (h.currentPrice || h.avgPrice)).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div>
              <h2 className="text-xl font-light text-gray-900 mb-8">Holdings Details</h2>
              {portfolio.holdings.length === 0 ? (
                <p className="text-gray-400 py-8">No holdings</p>
              ) : (
                <div className="space-y-4">
                  {portfolio.holdings.map((holding, idx) => {
                    const currentValue = holding.quantity * (holding.currentPrice || holding.avgPrice);
                    const costBasis = holding.quantity * holding.avgPrice;
                    const gainLoss = currentValue - costBasis;
                    const gainLossPercent = ((gainLoss / costBasis) * 100).toFixed(2);

                    return (
                      <div key={idx} className="border-b border-gray-200 pb-4">
                        <div className="flex justify-between items-baseline mb-2">
                          <span className="text-lg font-light text-gray-900">{holding.symbol}</span>
                          <div className="flex items-center gap-3">
                            <span className="text-gray-900">${currentValue.toFixed(2)}</span>
                            <div className="flex gap-2">
                              <button
                                onClick={() => editHolding(holding, 'buy')}
                                className="px-3 py-1 bg-gray-900 text-white text-xs font-light rounded hover:bg-gray-800 transition"
                              >
                                Buy
                              </button>
                              <button
                                onClick={() => editHolding(holding, 'sell')}
                                className="px-3 py-1 bg-gray-100 text-gray-900 text-xs font-light rounded hover:bg-gray-200 transition"
                              >
                                Sell
                              </button>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-6 text-sm text-gray-500 mt-1">
                          <span>{holding.quantity} shares</span>
                          <span>Avg: ${holding.avgPrice.toFixed(2)}</span>
                          {holding.currentPrice && (
                            <span>Current: ${holding.currentPrice.toFixed(2)}</span>
                          )}
                        </div>
                        {holding.currentPrice && (
                          <div className={`text-sm mt-1 ${gainLoss >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {gainLoss >= 0 ? '+' : ''}{gainLoss.toFixed(2)} ({gainLoss >= 0 ? '+' : ''}{gainLossPercent}%)
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'newsletter' && (
          <div className="max-w-4xl mx-auto">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h1 className="text-3xl font-light text-gray-900 mb-2">Fin Newsletter</h1>
                <p className="text-gray-600">
                  Real-time news about your portfolio stocks from major financial news sources
                </p>
              </div>
              <button
                onClick={generatePersonalizedNewsletter}
                disabled={isGeneratingNewsletter}
                className="px-6 py-3 bg-gray-900 text-white font-light rounded hover:bg-gray-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isGeneratingNewsletter ? 'Generating...' : 'Generate Newsletter'}
              </button>
            </div>

            {isGeneratingNewsletter && (
              <div className="py-12 text-center text-gray-400">
                Generating newsletter...
              </div>
            )}

            {!isGeneratingNewsletter && newsletterContent ? (
              <div className="space-y-8">
                {/* Newsletter Header */}
                <div className="border-b-2 border-gray-900 pb-6">
                  <h2 className="text-3xl font-light text-gray-900 mb-2">{newsletterContent.headline}</h2>
                  <p className="text-sm text-gray-500">
                    Generated on {new Date(newsletterContent.generatedAt).toLocaleString()}
                  </p>
                </div>

                {/* Market Overview */}
                <div className="space-y-3">
                  <h3 className="text-xs uppercase tracking-wider text-gray-500">Market Overview</h3>
                  <p className="text-gray-700 font-light leading-relaxed">{newsletterContent.marketOverview}</p>
                </div>

                {/* Portfolio Insights */}
                <div className="bg-gray-50 p-6 rounded space-y-3">
                  <h3 className="text-xs uppercase tracking-wider text-gray-500">Your Portfolio Insights</h3>
                  <p className="text-gray-700 font-light leading-relaxed">{newsletterContent.portfolioInsights}</p>
                </div>

                {/* Key Takeaways */}
                <div className="space-y-4">
                  <h3 className="text-xs uppercase tracking-wider text-gray-500">Key Takeaways</h3>
                  <div className="space-y-3">
                    {newsletterContent.keyTakeaways.map((takeaway, idx) => (
                      <div key={idx} className="border-l-2 border-gray-900 pl-4 py-2">
                        <p className="text-gray-700 font-light">{takeaway}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Featured Articles */}
                {newsletterContent.featuredArticles && newsletterContent.featuredArticles.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-xs uppercase tracking-wider text-gray-500">Featured Articles</h3>
                    <div className="space-y-4">
                      {newsletterContent.featuredArticles.map((article, idx) => (
                        <div key={idx} className="border border-gray-200 rounded p-4">
                          <h4 className="font-light text-gray-900 mb-2">{article.title}</h4>
                          <p className="text-sm text-gray-600 mb-2">{article.summary}</p>
                          <p className="text-xs text-gray-500 italic">
                            <strong>Why this matters:</strong> {article.relevance}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Latest News Articles */}
                {newsletterContent.articles && newsletterContent.articles.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-xs uppercase tracking-wider text-gray-500">Latest Market News</h3>
                    <div className="grid md:grid-cols-2 gap-4">
                      {newsletterContent.articles.slice(0, 6).map((article, idx) => (
                        <a
                          key={idx}
                          href={article.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="border border-gray-200 rounded p-4 hover:shadow-md transition-shadow"
                        >
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="text-sm font-light text-gray-900 flex-1">{article.title}</h4>
                            <FiExternalLink className="ml-2 text-gray-400 flex-shrink-0" />
                          </div>
                          <p className="text-xs text-gray-600 mb-2 line-clamp-2">{article.summary}</p>
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-gray-500">{article.source}</span>
                            <div className="flex gap-1">
                              {article.relevantSymbols && article.relevantSymbols.length > 0 ? (
                                article.relevantSymbols.map((symbol, idx) => (
                                  <span key={idx} className="px-2 py-1 rounded bg-green-100 text-green-700 font-medium">
                                    {symbol}
                                  </span>
                                ))
                              ) : (
                                <span className="px-2 py-1 rounded bg-blue-100 text-blue-700">
                                  {article.category || 'News'}
                                </span>
                              )}
                            </div>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Educational Tip */}
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-6">
                  <h3 className="text-xs uppercase tracking-wider text-gray-500 mb-2">Learning Tip</h3>
                  <p className="text-gray-700 font-light">{newsletterContent.educationalTip}</p>
                </div>

                {/* Email Section */}
                <div className="border-t border-gray-200 pt-8">
                  <h3 className="text-xl font-light text-gray-900 mb-4">Send to Gmail</h3>
                  <p className="text-gray-600 mb-4">Receive your personalized newsletter directly in your Gmail inbox</p>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="email"
                      value={userEmail}
                      onChange={(e) => setUserEmail(e.target.value)}
                      placeholder="your.email@gmail.com"
                      className="flex-1 px-4 py-2 border-b border-gray-300 focus:border-gray-900 focus:outline-none bg-transparent"
                    />
                    <button
                      onClick={sendNewsletterEmail}
                      className="px-6 py-2 bg-gray-900 text-white font-light rounded hover:bg-gray-800 transition"
                    >
                      Send
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    📧 Only Gmail addresses are supported. Make sure to check your spam folder.
                  </p>
                </div>
              </div>
            ) : !isGeneratingNewsletter ? (
              <div className="py-12 text-center space-y-6">
                <div className="text-gray-400">
                  <p className="mb-4">Click "Generate Newsletter" to get real-time news about your portfolio stocks</p>
                  <div className="text-sm text-gray-500 space-y-2">
                    <p className="font-medium mb-2">📰 What you'll get:</p>
                    <ul className="list-disc list-inside space-y-1 text-left max-w-md mx-auto">
                      <li><strong>Real-time news</strong> from major financial sources</li>
                      <li><strong>Portfolio-filtered content</strong> - Only articles mentioning your stocks</li>
                      <li><strong>AI-generated insights</strong> connecting news to your holdings</li>
                      <li><strong>Downloadable HTML</strong> newsletter for email</li>
                    </ul>
                    {portfolio.holdings.length > 0 ? (
                      <p className="mt-4 text-green-600">
                        ✓ Will search for news about: {portfolio.holdings.map(h => h.symbol).join(', ')}
                      </p>
                    ) : (
                      <p className="mt-4 text-amber-600">
                        ⚠️ No stocks in portfolio. Will use default market news.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {activeTab === 'qa' && (
          <div className="max-w-4xl">
            <h2 className="text-xl font-light text-gray-900 mb-8">AI Coach</h2>

            <div className="mb-8 h-96 overflow-y-auto space-y-4">
              {chatMessages.length === 0 ? (
                <div className="py-12 text-center text-gray-400">
                  Ask me about trading strategies
                </div>
              ) : (
                chatMessages.map((msg, idx) => (
                  <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div className={`max-w-xl px-4 py-3 ${
                      msg.role === 'user'
                        ? 'bg-gray-900 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}>
                      <p className="text-sm font-light whitespace-pre-wrap">{msg.content}</p>
                    </div>

                    {/* Trade Suggestions */}
                    {msg.tradeSuggestions && msg.tradeSuggestions.length > 0 && (
                      <div className="mt-3 space-y-2 w-full max-w-xl">
                        <div className="text-xs uppercase tracking-wider text-gray-500 mb-2">💡 Suggested Trades</div>
                        {msg.tradeSuggestions.map((suggestion, sIdx) => (
                          <div key={sIdx} className="border border-gray-300 rounded p-3 bg-white">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <div className="font-light text-gray-900">
                                  <span className="font-medium">{suggestion.symbol}</span>
                                  <span className="text-xs uppercase ml-2 text-gray-500">{suggestion.type}</span>
                                </div>
                                <div className="text-sm text-gray-600 mt-1">
                                  {suggestion.quantity} shares @ ${suggestion.price}
                                </div>
                              </div>
                              <button
                                onClick={() => executeSuggestedTrade(suggestion)}
                                className="px-3 py-1 bg-gray-900 text-white text-xs font-light rounded hover:bg-gray-800 transition"
                              >
                                Execute
                              </button>
                            </div>
                            <p className="text-xs text-gray-500 mt-2 italic">{suggestion.reason}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
              {isLoadingAI && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 px-4 py-3">
                    <div className="text-sm text-gray-400">...</div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-4">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleChatSubmit()}
                className="flex-1 px-0 py-2 border-b border-gray-300 focus:border-gray-900 focus:outline-none bg-transparent"
                placeholder="Ask a question..."
                disabled={isLoadingAI}
              />
              <button
                onClick={handleChatSubmit}
                disabled={isLoadingAI}
                className="px-6 py-2 bg-gray-900 text-white font-light hover:bg-gray-800 transition disabled:opacity-50"
              >
                Send
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
