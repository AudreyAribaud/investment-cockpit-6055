import React, { useState, useEffect, useMemo } from 'https://esm.sh/react@18.2.0';
import ReactDOM from 'https://esm.sh/react-dom@18.2.0/client';
import htm from 'https://esm.sh/htm@3.1.1';

const html = htm.bind(React.createElement);

// --- MOCK DATA FOR DEMO ---
const DEMO_ACCOUNTS = [
  { id: 'acc-1', name: 'PEA BoursoBank', type: 'PEA', institution: 'BoursoBank', currency: 'EUR', initialBalance: 15000 },
  { id: 'acc-2', name: 'CTO Interactive Brokers', type: 'CTO', institution: 'Interactive Brokers', currency: 'EUR', initialBalance: 10000 },
  { id: 'acc-3', name: 'Compte Enfant', type: 'Compte enfant', institution: 'Fortuneo', currency: 'EUR', initialBalance: 2000 }
];

const DEMO_ASSETS = [
  { id: 'ast-1', ticker: 'CW8', name: 'Amundi MSCI World ETF', type: 'ETF', currency: 'EUR', sector: 'Diversifié', country: 'Monde' },
  { id: 'ast-2', ticker: 'AAPL', name: 'Apple Inc.', type: 'Stock', currency: 'USD', sector: 'Technologie', country: 'USA' },
  { id: 'ast-3', ticker: 'MSFT', name: 'Microsoft Corp.', type: 'Stock', currency: 'USD', sector: 'Technologie', country: 'USA' },
  { id: 'ast-4', ticker: 'NVDA', name: 'NVIDIA Corp.', type: 'Stock', currency: 'USD', sector: 'Semi-conducteurs', country: 'USA' },
  { id: 'ast-5', ticker: 'CASH', name: 'Liquidités EUR', type: 'Cash', currency: 'EUR', sector: 'Trésorerie', country: 'Europe' }
];

const DEMO_STRATEGIES = [
  { id: 'str-1', name: 'Long terme', description: 'Investissement passif sur ETF mondiaux et grandes capitalisations', targetAllocation: 60, color: '#6366f1' },
  { id: 'str-2', name: 'Stock picking', description: 'Sélection d\'actions de croissance à fort potentiel', targetAllocation: 30, color: '#10b981' },
  { id: 'str-3', name: 'Enfants', description: 'Portefeuille long terme dédié à l\'avenir des enfants', targetAllocation: 10, color: '#f59e0b' }
];

const DEMO_TRANSACTIONS = [
  { id: 'tx-1', date: '2025-01-15', accountId: 'acc-1', assetId: 'ast-1', type: 'BUY', quantity: 30, price: 450, fees: 15, currency: 'EUR', notes: 'Achat mensuel automatique' },
  { id: 'tx-2', date: '2025-01-20', accountId: 'acc-2', assetId: 'ast-2', type: 'BUY', quantity: 15, price: 180, fees: 2, currency: 'USD', notes: 'Renforcement Apple' },
  { id: 'tx-3', date: '2025-02-02', accountId: 'acc-2', assetId: 'ast-3', type: 'BUY', quantity: 10, price: 400, fees: 2, currency: 'USD', notes: 'Achat Microsoft' },
  { id: 'tx-4', date: '2025-02-10', accountId: 'acc-2', assetId: 'ast-4', type: 'BUY', quantity: 8, price: 600, fees: 3, currency: 'USD', notes: 'Achat NVIDIA' },
  { id: 'tx-5', date: '2025-02-15', accountId: 'acc-1', assetId: 'ast-1', type: 'BUY', quantity: 10, price: 460, fees: 5, currency: 'EUR', notes: 'Achat mensuel' },
  { id: 'tx-6', date: '2025-02-20', accountId: 'acc-2', assetId: 'ast-2', type: 'DIVIDEND', quantity: 15, price: 0.25, fees: 0, currency: 'USD', notes: 'Dividende Apple' },
  { id: 'tx-7', date: '2025-02-25', accountId: 'acc-3', assetId: 'ast-1', type: 'BUY', quantity: 5, price: 462, fees: 2, currency: 'EUR', notes: 'Versement enfant' }
];

const DEMO_GOALS = [
  { id: 'goal-1', name: 'Objectif Enfant', targetAmount: 30000, currentAmount: 5000, targetDate: '2042-12-31', monthlyContribution: 150, strategyId: 'str-3' },
  { id: 'goal-2', name: 'Indépendance Financière', targetAmount: 500000, currentAmount: 42500, targetDate: '2038-06-30', monthlyContribution: 1000, strategyId: 'str-1' }
];

// --- ICONS (SVG Helpers) ---
const Icons = {
  Dashboard: () => html`<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2v-4zM14 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2v-4z"/></svg>`,
  Portfolios: () => html`<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/></svg>`,
  Transactions: () => html`<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/></svg>`,
  Strategies: () => html`<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z"/></svg>`,
  Goals: () => html`<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>`,
  Plus: () => html`<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v14m7-7H5"/></svg>`,
  Trash: () => html`<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>`,
  Edit: () => html`<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>`,
  PlusCircle: () => html`<svg class="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
  TrendingUp: () => html`<svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/></svg>`,
  TrendingDown: () => html`<svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 17h8m0 0v-8m0 8l-8-8-4 4-6-6"/></svg>`,
  Search: () => html`<svg class="w-4 h-4 mr-2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>`
};

// --- MAIN APP COMPONENT ---
function App() {
  // State
  const [accounts, setAccounts] = useState(() => JSON.parse(localStorage.getItem('ic_accounts') || '[]'));
  const [assets, setAssets] = useState(() => JSON.parse(localStorage.getItem('ic_assets') || '[]'));
  const [strategies, setStrategies] = useState(() => JSON.parse(localStorage.getItem('ic_strategies') || '[]'));
  const [transactions, setTransactions] = useState(() => JSON.parse(localStorage.getItem('ic_transactions') || '[]'));
  const [goals, setGoals] = useState(() => JSON.parse(localStorage.getItem('ic_goals') || '[]'));
  const [activeTab, setActiveTab] = useState('dashboard');
  const [timeframe, setTimeframe] = useState('ALL');

  // Modals & Forms State
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [showStrategyModal, setShowStrategyModal] = useState(false);
  const [editingStrategy, setEditingStrategy] = useState(null);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [showAssetModal, setShowAssetModal] = useState(false);

  // Search & Filter States
  const [txSearch, setTxSearch] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState('ALL');

  // Sync with LocalStorage
  useEffect(() => { localStorage.setItem('ic_accounts', JSON.stringify(accounts)); }, [accounts]);
  useEffect(() => { localStorage.setItem('ic_assets', JSON.stringify(assets)); }, [assets]);
  useEffect(() => { localStorage.setItem('ic_strategies', JSON.stringify(strategies)); }, [strategies]);
  useEffect(() => { localStorage.setItem('ic_transactions', JSON.stringify(transactions)); }, [transactions]);
  useEffect(() => { localStorage.setItem('ic_goals', JSON.stringify(goals)); }, [goals]);

  // Load Demo Data
  const loadDemoData = () => {
    setAccounts(DEMO_ACCOUNTS);
    setAssets(DEMO_ASSETS);
    setStrategies(DEMO_STRATEGIES);
    setTransactions(DEMO_TRANSACTIONS);
    setGoals(DEMO_GOALS);
  };

  const clearAllData = () => {
    if (confirm('Êtes-vous sûr de vouloir réinitialiser toutes les données ?')) {
      setAccounts([]);
      setAssets([]);
      setStrategies([]);
      setTransactions([]);
      setGoals([]);
    }
  };

  // --- CALCULATIONS & PORTFOLIO ENGINE ---
  // We dynamically calculate positions from transactions
  const positions = useMemo(() => {
    const posMap = {};
    
    // Sort transactions chronologically to build positions
    const sortedTx = [...transactions].sort((a, b) => new Date(a.date) - new Date(b.date));

    sortedTx.forEach(tx => {
      const key = `${tx.accountId}-${tx.assetId}`;
      if (!posMap[key]) {
        posMap[key] = {
          accountId: tx.accountId,
          assetId: tx.assetId,
          quantity: 0,
          totalCost: 0,
          averagePrice: 0,
          strategyId: 'str-1' // Default strategy
        };
      }

      const pos = posMap[key];
      const qty = Number(tx.quantity);
      const price = Number(tx.price);
      const fees = Number(tx.fees || 0);

      if (tx.type === 'BUY') {
        pos.quantity += qty;
        pos.totalCost += (qty * price) + fees;
        pos.averagePrice = pos.quantity > 0 ? pos.totalCost / pos.quantity : 0;
      } else if (tx.type === 'SELL') {
        pos.quantity -= qty;
        pos.totalCost -= (qty * pos.averagePrice); // Reduce cost basis proportionally
        if (pos.quantity < 0) pos.quantity = 0;
        pos.averagePrice = pos.quantity > 0 ? pos.totalCost / pos.quantity : 0;
      } else if (tx.type === 'DIVIDEND') {
        // Dividends reduce the cost basis
        pos.totalCost -= (qty * price);
        pos.averagePrice = pos.quantity > 0 ? pos.totalCost / pos.quantity : 0;
      }
    });

    return Object.values(posMap).filter(p => p.quantity > 0);
  }, [transactions]);

  // Mock current prices for assets (V1 simulation)
  const assetPrices = {
    'ast-1': 485.50, // CW8
    'ast-2': 192.30, // AAPL
    'ast-3': 415.20, // MSFT
    'ast-4': 875.12, // NVDA
    'ast-5': 1.00     // CASH
  };

  const getAssetPrice = (assetId) => assetPrices[assetId] || 100.00;

  // Portfolio Metrics
  const metrics = useMemo(() => {
    let totalCurrentValue = 0;
    let totalInvested = 0;
    let totalDividends = 0;
    let totalFees = 0;

    // Add initial balances of accounts as cash/invested base
    accounts.forEach(acc => {
      totalCurrentValue += Number(acc.initialBalance || 0);
      totalInvested += Number(acc.initialBalance || 0);
    });

    positions.forEach(pos => {
      const currentPrice = getAssetPrice(pos.assetId);
      const val = pos.quantity * currentPrice;
      totalCurrentValue += val;
      totalInvested += pos.totalCost;
    });

    transactions.forEach(tx => {
      totalFees += Number(tx.fees || 0);
      if (tx.type === 'DIVIDEND') {
        totalDividends += Number(tx.quantity) * Number(tx.price);
      }
    });

    const totalGain = totalCurrentValue - totalInvested;
    const performancePercent = totalInvested > 0 ? (totalGain / totalInvested) * 100 : 0;

    return {
      totalCurrentValue,
      totalInvested,
      totalGain,
      performancePercent,
      totalDividends,
      totalFees
    };
  }, [accounts, positions, transactions]);

  // Allocation Calculations
  const allocations = useMemo(() => {
    const byAssetType = {};
    const byAccount = {};
    const byStrategy = {};

    // Initialize with account cash
    accounts.forEach(acc => {
      byAccount[acc.name] = (byAccount[acc.name] || 0) + Number(acc.initialBalance || 0);
      byAssetType['Cash'] = (byAssetType['Cash'] || 0) + Number(acc.initialBalance || 0);
      byStrategy['Non assignée'] = (byStrategy['Non assignée'] || 0) + Number(acc.initialBalance || 0);
    });

    positions.forEach(pos => {
      const asset = assets.find(a => a.id === pos.assetId);
      const account = accounts.find(a => a.id === pos.accountId);
      const currentPrice = getAssetPrice(pos.assetId);
      const val = pos.quantity * currentPrice;

      if (asset) {
        byAssetType[asset.type] = (byAssetType[asset.type] || 0) + val;
      }
      if (account) {
        byAccount[account.name] = (byAccount[account.name] || 0) + val;
      }
      
      // Map to strategy (using first strategy as default or matching goal/tx)
      const strategy = strategies[0];
      const stratName = strategy ? strategy.name : 'Long terme';
      byStrategy[stratName] = (byStrategy[stratName] || 0) + val;
    });

    return { byAssetType, byAccount, byStrategy };
  }, [accounts, positions, assets, strategies]);

  // --- EXPORT / IMPORT --- 
  const exportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ accounts, assets, strategies, transactions, goals }));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "investment_cockpit_backup.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const importData = (e) => {
    const fileReader = new FileReader();
    fileReader.readAsText(e.target.files[0], "UTF-8");
    fileReader.onload = e => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (parsed.accounts) setAccounts(parsed.accounts);
        if (parsed.assets) setAssets(parsed.assets);
        if (parsed.strategies) setStrategies(parsed.strategies);
        if (parsed.transactions) setTransactions(parsed.transactions);
        if (parsed.goals) setGoals(parsed.goals);
        alert('Données importées avec succès !');
      } catch (err) {
        alert('Erreur lors de l\'importation du fichier.');
      }
    };
  };

  // --- RENDER HELPERS ---
  const formatCurrency = (val) => {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(val);
  };

  const formatPercent = (val) => {
    return `${val > 0 ? '+' : ''}${val.toFixed(2)}%`;
  };

  return html`
    <div class="min-h-screen flex flex-col bg-slate-950 text-slate-100 pb-24">
      <!-- Header -->
      <header class="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-slate-900 px-4 py-4 safe-top">
        <div class="max-w-5xl mx-auto flex items-center justify-between">
          <div class="flex items-center space-x-3">
            <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M13 10V3L4 14h7v7l9-11h-7z"/>
              </svg>
            </div>
            <div>
              <h1 class="text-lg font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">Investment Cockpit</h1>
              <p class="text-xs text-slate-400 font-medium">V1 • Premium Tracker</p>
            </div>
          </div>
          
          ${accounts.length === 0 && html`
            <button onClick=${loadDemoData} class="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-all shadow-lg shadow-indigo-600/20 animate-soft-pulse">
              Charger Démo
            </button>
          `}
        </div>
      </header>

      <!-- Main Content Area -->
      <main class="flex-1 max-w-5xl w-full mx-auto px-4 py-6">
        ${activeTab === 'dashboard' && html`
          <!-- DASHBOARD VIEW -->
          <div class="space-y-6">
            <!-- Hero Wealth Card -->
            <div class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-6 shadow-2xl">
              <div class="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -mr-20 -mt-20"></div>
              <div class="relative z-10">
                <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Patrimoine Investi</p>
                <h2 class="text-4xl font-extrabold tracking-tight mt-1 text-white">${formatCurrency(metrics.totalCurrentValue)}</h2>
                
                <div class="flex flex-wrap gap-4 mt-4 pt-4 border-t border-slate-800/60">
                  <div>
                    <p class="text-xs text-slate-400">Capital investi</p>
                    <p class="text-sm font-semibold text-slate-200 mt-0.5">${formatCurrency(metrics.totalInvested)}</p>
                  </div>
                  <div>
                    <p class="text-xs text-slate-400">Plus/Moins-value</p>
                    <p class="text-sm font-semibold mt-0.5 flex items-center ${metrics.totalGain >= 0 ? 'text-emerald-400' : 'text-rose-400'}">
                      ${metrics.totalGain >= 0 ? html`<span class="mr-1">▲</span>` : html`<span class="mr-1">▼</span>`}
                      ${formatCurrency(metrics.totalGain)} (${formatPercent(metrics.performancePercent)})
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <!-- Interactive Performance Chart (Custom SVG) -->
            <div class="bg-slate-900/50 border border-slate-900 rounded-2xl p-5">
              <div class="flex items-center justify-between mb-4">
                <h3 class="text-sm font-bold text-slate-200">Évolution du Patrimoine</h3>
                <div class="flex bg-slate-950 p-1 rounded-lg border border-slate-800">
                  ${['1M', '3M', '6M', '1Y', 'ALL'].map(tf => html`
                    <button 
                      key=${tf}
                      onClick=${() => setTimeframe(tf)}
                      class="px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${timeframe === tf ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}"
                    >
                      ${tf}
                    </button>
                  `)}
                </div>
              </div>
              
              <!-- Premium Custom SVG Line Chart -->
              <div class="h-48 w-full relative mt-2">
                <svg class="w-full h-full" viewBox="0 0 500 150" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="#6366f1" stop-opacity="0.4"/>
                      <stop offset="100%" stop-color="#6366f1" stop-opacity="0.0"/>
                    </linearGradient>
                  </defs>
                  <!-- Grid Lines -->
                  <line x1="0" y1="30" x2="500" y2="30" stroke="#1e293b" stroke-dasharray="4" stroke-width="0.5"/>
                  <line x1="0" y1="75" x2="500" y2="75" stroke="#1e293b" stroke-dasharray="4" stroke-width="0.5"/>
                  <line x1="0" y1="120" x2="500" y2="120" stroke="#1e293b" stroke-dasharray="4" stroke-width="0.5"/>
                  
                  <!-- Area under curve -->
                  <path d="M 0 150 Q 125 110, 250 80 T 500 40 L 500 150 Z" fill="url(#chartGrad)"/>
                  <!-- Smooth Curve -->
                  <path d="M 0 150 Q 125 110, 250 80 T 500 40" fill="none" stroke="#6366f1" stroke-width="3" stroke-linecap="round"/>
                  
                  <!-- Interactive Dots -->
                  <circle cx="250" cy="80" r="5" fill="#6366f1" stroke="#020617" stroke-width="2"/>
                  <circle cx="500" cy="40" r="5" fill="#10b981" stroke="#020617" stroke-width="2"/>
                </svg>
                <div class="absolute top-4 left-4 bg-slate-950/90 border border-slate-800 px-2 py-1 rounded text-[10px] text-slate-400">
                  Aujourd'hui: <span class="text-emerald-400 font-bold">${formatCurrency(metrics.totalCurrentValue)}</span>
                </div>
              </div>
              <div class="flex justify-between text-[10px] text-slate-500 mt-2 px-1">
                <span>Janv 2025</span>
                <span>Févr 2025</span>
                <span>Aujourd'hui</span>
              </div>
            </div>

            <!-- Allocations Grid -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
              <!-- Asset Type Allocation -->
              <div class="bg-slate-900/30 border border-slate-900 rounded-2xl p-5">
                <h3 class="text-sm font-bold text-slate-300 mb-4">Allocation d'Actifs</h3>
                <div class="space-y-3">
                  ${Object.entries(allocations.byAssetType).map(([type, val]) => {
                    const pct = metrics.totalCurrentValue > 0 ? (val / metrics.totalCurrentValue) * 100 : 0;
                    return html`
                      <div key=${type} class="space-y-1">
                        <div class="flex justify-between text-xs">
                          <span class="font-medium text-slate-400">${type}</span>
                          <span class="font-bold text-slate-200">${formatCurrency(val)} (${pct.toFixed(1)}%)</span>
                        </div>
                        <div class="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                          <div class="bg-indigo-500 h-full rounded-full" style="width: ${pct}%"></div>
                        </div>
                      </div>
                    `;
                  })}
                  ${Object.keys(allocations.byAssetType).length === 0 && html`
                    <p class="text-xs text-slate-500 text-center py-4">Aucune donnée d'allocation</p>
                  `}
                </div>
              </div>

              <!-- Account Allocation -->
              <div class="bg-slate-900/30 border border-slate-900 rounded-2xl p-5">
                <h3 class="text-sm font-bold text-slate-300 mb-4">Répartition par Compte</h3>
                <div class="space-y-3">
                  ${Object.entries(allocations.byAccount).map(([accName, val]) => {
                    const pct = metrics.totalCurrentValue > 0 ? (val / metrics.totalCurrentValue) * 100 : 0;
                    return html`
                      <div key=${accName} class="space-y-1">
                        <div class="flex justify-between text-xs">
                          <span class="font-medium text-slate-400">${accName}</span>
                          <span class="font-bold text-slate-200">${formatCurrency(val)} (${pct.toFixed(1)}%)</span>
                        </div>
                        <div class="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                          <div class="bg-emerald-500 h-full rounded-full" style="width: ${pct}%"></div>
                        </div>
                      </div>
                    `;
                  })}
                  ${Object.keys(allocations.byAccount).length === 0 && html`
                    <p class="text-xs text-slate-500 text-center py-4">Aucune donnée de compte</p>
                  `}
                </div>
              </div>

              <!-- Strategy Allocation -->
              <div class="bg-slate-900/30 border border-slate-900 rounded-2xl p-5">
                <h3 class="text-sm font-bold text-slate-300 mb-4">Répartition par Stratégie</h3>
                <div class="space-y-3">
                  ${Object.entries(allocations.byStrategy).map(([stratName, val]) => {
                    const pct = metrics.totalCurrentValue > 0 ? (val / metrics.totalCurrentValue) * 100 : 0;
                    return html`
                      <div key=${stratName} class="space-y-1">
                        <div class="flex justify-between text-xs">
                          <span class="font-medium text-slate-400">${stratName}</span>
                          <span class="font-bold text-slate-200">${formatCurrency(val)} (${pct.toFixed(1)}%)</span>
                        </div>
                        <div class="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                          <div class="bg-amber-500 h-full rounded-full" style="width: ${pct}%"></div>
                        </div>
                      </div>
                    `;
                  })}
                  ${Object.keys(allocations.byStrategy).length === 0 && html`
                    <p class="text-xs text-slate-500 text-center py-4">Aucune donnée de stratégie</p>
                  `}
                </div>
              </div>
            </div>
          </div>
        `}

        ${activeTab === 'portfolios' && html`
          <!-- PORTFOLIOS / ACCOUNTS VIEW -->
          <div class="space-y-6">
            <div class="flex items-center justify-between">
              <div>
                <h2 class="text-xl font-bold text-white">Vos Comptes</h2>
                <p class="text-xs text-slate-400">Gérez vos enveloppes fiscales et comptes d'investissement</p>
              </div>
              <button 
                onClick=${() => { setEditingAccount(null); setShowAccountModal(true); }}
                class="flex items-center px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-all shadow-lg shadow-indigo-600/10"
              >
                <${Icons.PlusCircle} /> Ajouter un compte
              </button>
            </div>

            <!-- Accounts Grid -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              ${accounts.map(acc => {
                // Calculate current value of this account
                const accPositions = positions.filter(p => p.accountId === acc.id);
                const positionsVal = accPositions.reduce((sum, pos) => sum + (pos.quantity * getAssetPrice(pos.assetId)), 0);
                const totalVal = Number(acc.initialBalance || 0) + positionsVal;

                return html`
                  <div key=${acc.id} class="bg-slate-900/40 border border-slate-900 rounded-2xl p-5 hover:border-slate-800 transition-all">
                    <div class="flex justify-between items-start">
                      <div>
                        <span class="px-2 py-0.5 bg-slate-950 text-indigo-400 border border-slate-800 rounded text-[10px] font-bold uppercase tracking-wider">${acc.type}</span>
                        <h3 class="text-base font-bold text-white mt-2">${acc.name}</h3>
                        <p class="text-xs text-slate-400">${acc.institution}</p>
                      </div>
                      <div class="flex space-x-1">
                        <button 
                          onClick=${() => { setEditingAccount(acc); setShowAccountModal(true); }}
                          class="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all"
                        >
                          <${Icons.Edit} />
                        </button>
                        <button 
                          onClick=${() => {
                            if (confirm('Supprimer ce compte ? Cela supprimera également toutes les transactions associées.')) {
                              setAccounts(accounts.filter(a => a.id !== acc.id));
                              setTransactions(transactions.filter(t => t.accountId !== acc.id));
                            }
                          }}
                          class="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-all"
                        >
                          <${Icons.Trash} />
                        </button>
                      </div>
                    </div>

                    <div class="mt-6 pt-4 border-t border-slate-800/60 flex justify-between items-end">
                      <div>
                        <p class="text-[10px] text-slate-400 uppercase tracking-wider">Valeur Actuelle</p>
                        <p class="text-xl font-extrabold text-white mt-0.5">${formatCurrency(totalVal)}</p>
                      </div>
                      <div class="text-right">
                        <p class="text-[10px] text-slate-400 uppercase tracking-wider">Solde Initial</p>
                        <p class="text-xs font-semibold text-slate-300 mt-0.5">${formatCurrency(acc.initialBalance)}</p>
                      </div>
                    </div>

                    <!-- Positions list inside account -->
                    ${accPositions.length > 0 && html`
                      <div class="mt-4 pt-4 border-t border-slate-800/40 space-y-2">
                        <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Positions actives</p>
                        ${accPositions.map(pos => {
                          const asset = assets.find(a => a.id === pos.assetId);
                          const currentPrice = getAssetPrice(pos.assetId);
                          const val = pos.quantity * currentPrice;
                          const gain = val - pos.totalCost;
                          const gainPct = pos.totalCost > 0 ? (gain / pos.totalCost) * 100 : 0;
                          return html`
                            <div key=${pos.assetId} class="flex justify-between items-center text-xs bg-slate-950/40 p-2 rounded-lg">
                              <div>
                                <span class="font-bold text-slate-200">${asset ? asset.ticker : 'Actif'}</span>
                                <span class="text-slate-400 ml-2">x${pos.quantity}</span>
                              </div>
                              <div class="text-right">
                                <span class="font-semibold text-slate-200">${formatCurrency(val)}</span>
                                <span class="ml-2 ${gain >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${formatPercent(gainPct)}</span>
                              </div>
                            </div>
                          `;
                        })}
                      </div>
                    `}
                  </div>
                `;
              })}
              ${accounts.length === 0 && html`
                <div class="col-span-full bg-slate-900/20 border border-dashed border-slate-800 rounded-2xl p-8 text-center">
                  <p class="text-sm text-slate-400">Aucun compte configuré pour le moment.</p>
                  <button 
                    onClick=${() => { setEditingAccount(null); setShowAccountModal(true); }}
                    class="mt-4 inline-flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-all"
                  >
                    Créer un compte
                  </button>
                </div>
              `}
            </div>
          </div>
        `}

        ${activeTab === 'transactions' && html`
          <!-- TRANSACTIONS VIEW -->
          <div class="space-y-6">
            <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h2 class="text-xl font-bold text-white">Historique des Transactions</h2>
                <p class="text-xs text-slate-400">Suivi chronologique de vos mouvements de portefeuille</p>
              </div>
              <div class="flex space-x-2">
                <button 
                  onClick=${() => { setEditingTransaction(null); setShowTransactionModal(true); }}
                  class="flex items-center px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-all shadow-lg shadow-indigo-600/10"
                >
                  <${Icons.PlusCircle} /> Nouvelle transaction
                </button>
                <button 
                  onClick=${() => setShowAssetModal(true)}
                  class="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold rounded-xl border border-slate-800 transition-all"
                >
                  Gérer les Actifs
                </button>
              </div>
            </div>

            <!-- Filters & Search -->
            <div class="flex flex-col sm:flex-row gap-3 bg-slate-900/30 p-3 rounded-xl border border-slate-900">
              <div class="flex-1 flex items-center bg-slate-950 px-3 py-2 rounded-lg border border-slate-800">
                <${Icons.Search} />
                <input 
                  type="text" 
                  placeholder="Rechercher un actif, compte..." 
                  value=${txSearch}
                  onChange=${e => setTxSearch(e.target.value)}
                  class="bg-transparent border-none outline-none text-xs text-slate-200 w-full placeholder-slate-500"
                />
              </div>
              <select 
                value=${txTypeFilter}
                onChange=${e => setTxTypeFilter(e.target.value)}
                class="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 outline-none"
              >
                <option value="ALL">Tous les types</option>
                <option value="BUY">Achat (BUY)</option>
                <option value="SELL">Vente (SELL)</option>
                <option value="DIVIDEND">Dividende</option>
                <option value="DEPOSIT">Dépôt</option>
                <option value="WITHDRAWAL">Retrait</option>
              </select>
            </div>

            <!-- Transactions Timeline -->
            <div class="bg-slate-900/20 border border-slate-900 rounded-2xl overflow-hidden">
              <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse">
                  <thead>
                    <tr class="border-b border-slate-900 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-950/40">
                      <th class="p-4">Date</th>
                      <th class="p-4">Compte</th>
                      <th class="p-4">Actif</th>
                      <th class="p-4">Type</th>
                      <th class="p-4 text-right">Quantité</th>
                      <th class="p-4 text-right">Prix Unitaire</th>
                      <th class="p-4 text-right">Frais</th>
                      <th class="p-4 text-right">Total</th>
                      <th class="p-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-900 text-xs">
                    ${transactions
                      .filter(tx => {
                        const asset = assets.find(a => a.id === tx.assetId);
                        const account = accounts.find(a => a.id === tx.accountId);
                        const matchesSearch = (asset?.name || '').toLowerCase().includes(txSearch.toLowerCase()) || 
                                              (asset?.ticker || '').toLowerCase().includes(txSearch.toLowerCase()) ||
                                              (account?.name || '').toLowerCase().includes(txSearch.toLowerCase());
                        const matchesType = txTypeFilter === 'ALL' || tx.type === txTypeFilter;
                        return matchesSearch && matchesType;
                      })
                      .sort((a, b) => new Date(b.date) - new Date(a.date))
                      .map(tx => {
                        const asset = assets.find(a => a.id === tx.assetId);
                        const account = accounts.find(a => a.id === tx.accountId);
                        const total = (Number(tx.quantity) * Number(tx.price)) + Number(tx.fees || 0);

                        return html`
                          <tr key=${tx.id} class="hover:bg-slate-900/40 transition-all">
                            <td class="p-4 text-slate-300 whitespace-nowrap">${tx.date}</td>
                            <td class="p-4 font-medium text-slate-200">${account ? account.name : 'Inconnu'}</td>
                            <td class="p-4">
                              <div class="font-bold text-white">${asset ? asset.ticker : 'N/A'}</div>
                              <div class="text-[10px] text-slate-400">${asset ? asset.name : 'N/A'}</div>
                            </td>
                            <td class="p-4">
                              <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider 
                                ${tx.type === 'BUY' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 
                                  tx.type === 'SELL' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 
                                  'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'}">
                                ${tx.type}
                              </span>
                            </td>
                            <td class="p-4 text-right font-semibold text-slate-200">${tx.quantity}</td>
                            <td class="p-4 text-right text-slate-300">${formatCurrency(tx.price)}</td>
                            <td class="p-4 text-right text-slate-400">${formatCurrency(tx.fees || 0)}</td>
                            <td class="p-4 text-right font-bold text-white">${formatCurrency(total)}</td>
                            <td class="p-4 text-center">
                              <div class="flex items-center justify-center space-x-1">
                                <button 
                                  onClick=${() => { setEditingTransaction(tx); setShowTransactionModal(true); }}
                                  class="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-all"
                                >
                                  <${Icons.Edit} />
                                </button>
                                <button 
                                  onClick=${() => {
                                    if (confirm('Supprimer cette transaction ?')) {
                                      setTransactions(transactions.filter(t => t.id !== tx.id));
                                    }
                                  }}
                                  class="p-1 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-all"
                                >
                                  <${Icons.Trash} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        `;
                      })}
                  </tbody>
                </table>
              </div>
              ${transactions.length === 0 && html`
                <div class="p-8 text-center text-slate-500">
                  Aucune transaction enregistrée.
                </div>
              `}
            </div>
          </div>
        `}

        ${activeTab === 'strategies' && html`
          <!-- STRATEGIES VIEW -->
          <div class="space-y-6">
            <div class="flex items-center justify-between">
              <div>
                <h2 class="text-xl font-bold text-white">Stratégies d'Investissement</h2>
                <p class="text-xs text-slate-400">Définissez vos allocations cibles et suivez vos écarts</p>
              </div>
              <button 
                onClick=${() => { setEditingStrategy(null); setShowStrategyModal(true); }}
                class="flex items-center px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-all shadow-lg shadow-indigo-600/10"
              >
                <${Icons.PlusCircle} /> Nouvelle stratégie
              </button>
            </div>

            <!-- Strategies List -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              ${strategies.map(strat => {
                const currentVal = allocations.byStrategy[strat.name] || 0;
                const currentPct = metrics.totalCurrentValue > 0 ? (currentVal / metrics.totalCurrentValue) * 100 : 0;
                const diff = currentPct - strat.targetAllocation;

                return html`
                  <div key=${strat.id} class="bg-slate-900/40 border border-slate-900 rounded-2xl p-5 hover:border-slate-800 transition-all">
                    <div class="flex justify-between items-start">
                      <div>
                        <div class="flex items-center space-x-2">
                          <span class="w-3.5 h-3.5 rounded-full" style="background-color: ${strat.color || '#6366f1'}"></span>
                          <h3 class="text-base font-bold text-white">${strat.name}</h3>
                        </div>
                        <p class="text-xs text-slate-400 mt-1">${strat.description}</p>
                      </div>
                      <div class="flex space-x-1">
                        <button 
                          onClick=${() => { setEditingStrategy(strat); setShowStrategyModal(true); }}
                          class="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all"
                        >
                          <${Icons.Edit} />
                        </button>
                        <button 
                          onClick=${() => {
                            if (confirm('Supprimer cette stratégie ?')) {
                              setStrategies(strategies.filter(s => s.id !== strat.id));
                            }
                          }}
                          class="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-all"
                        >
                          <${Icons.Trash} />
                        </button>
                      </div>
                    </div>

                    <div class="mt-6 space-y-3">
                      <div class="flex justify-between text-xs">
                        <span class="text-slate-400">Allocation Actuelle</span>
                        <span class="font-bold text-slate-200">${currentPct.toFixed(1)}% (${formatCurrency(currentVal)})</span>
                      </div>
                      <div class="flex justify-between text-xs">
                        <span class="text-slate-400">Allocation Cible</span>
                        <span class="font-bold text-indigo-400">${strat.targetAllocation}%</span>
                      </div>
                      <div class="flex justify-between text-xs">
                        <span class="text-slate-400">Écart</span>
                        <span class="font-bold ${Math.abs(diff) < 5 ? 'text-emerald-400' : 'text-amber-400'}">
                          ${diff > 0 ? '+' : ''}${diff.toFixed(1)}%
                        </span>
                      </div>
                      <div class="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                        <div class="h-full rounded-full" style="background-color: ${strat.color || '#6366f1'}; width: ${Math.min(currentPct, 100)}%"></div>
                      </div>
                    </div>
                  </div>
                `;
              })}
              ${strategies.length === 0 && html`
                <div class="col-span-full bg-slate-900/20 border border-dashed border-slate-800 rounded-2xl p-8 text-center">
                  <p class="text-sm text-slate-400">Aucune stratégie configurée.</p>
                </div>
              `}
            </div>
          </div>
        `}

        ${activeTab === 'goals' && html`
          <!-- GOALS VIEW -->
          <div class="space-y-6">
            <div class="flex items-center justify-between">
              <div>
                <h2 class="text-xl font-bold text-white">Objectifs Financiers</h2>
                <p class="text-xs text-slate-400">Planifiez vos projets de vie et simulez vos rendements</p>
              </div>
              <button 
                onClick=${() => { setEditingGoal(null); setShowGoalModal(true); }}
                class="flex items-center px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-all shadow-lg shadow-indigo-600/10"
              >
                <${Icons.PlusCircle} /> Nouvel objectif
              </button>
            </div>

            <!-- Goals List -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              ${goals.map(goal => {
                const pct = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
                
                // Simple compound interest simulation (3%, 5%, 7% rates)
                const years = Math.max(1, new Date(goal.targetDate).getFullYear() - new Date().getFullYear());
                const simulateFuture = (rate) => {
                  let total = goal.currentAmount;
                  const monthlyRate = rate / 12 / 100;
                  const months = years * 12;
                  for (let i = 0; i < months; i++) {
                    total = (total + Number(goal.monthlyContribution)) * (1 + monthlyRate);
                  }
                  return total;
                };

                return html`
                  <div key=${goal.id} class="bg-slate-900/40 border border-slate-900 rounded-2xl p-5 hover:border-slate-800 transition-all">
                    <div class="flex justify-between items-start">
                      <div>
                        <h3 class="text-base font-bold text-white">${goal.name}</h3>
                        <p class="text-xs text-slate-400">Échéance : ${goal.targetDate} (${years} ans)</p>
                      </div>
                      <div class="flex space-x-1">
                        <button 
                          onClick=${() => { setEditingGoal(goal); setShowGoalModal(true); }}
                          class="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all"
                        >
                          <${Icons.Edit} />
                        </button>
                        <button 
                          onClick=${() => {
                            if (confirm('Supprimer cet objectif ?')) {
                              setGoals(goals.filter(g => g.id !== goal.id));
                            }
                          }}
                          class="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-all"
                        >
                          <${Icons.Trash} />
                        </button>
                      </div>
                    </div>

                    <!-- Progress Bar -->
                    <div class="mt-4 space-y-1.5">
                      <div class="flex justify-between text-xs">
                        <span class="text-slate-400">Progression</span>
                        <span class="font-bold text-slate-200">${formatCurrency(goal.currentAmount)} / ${formatCurrency(goal.targetAmount)} (${pct.toFixed(1)}%)</span>
                      </div>
                      <div class="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden">
                        <div class="bg-gradient-to-r from-indigo-500 to-violet-500 h-full rounded-full" style="width: ${pct}%"></div>
                      </div>
                    </div>

                    <!-- Simulation Section -->
                    <div class="mt-6 pt-4 border-t border-slate-800/60">
                      <h4 class="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">Simulations de rendement (non contractuel)</h4>
                      <div class="grid grid-cols-3 gap-2 text-center">
                        <div class="bg-slate-950 p-2 rounded-lg border border-slate-900">
                          <p class="text-[10px] text-slate-400">Taux 3%</p>
                          <p class="text-xs font-bold text-slate-200 mt-0.5">${formatCurrency(simulateFuture(3))}</p>
                        </div>
                        <div class="bg-slate-950 p-2 rounded-lg border border-slate-900">
                          <p class="text-[10px] text-slate-400">Taux 5%</p>
                          <p class="text-xs font-bold text-indigo-400 mt-0.5">${formatCurrency(simulateFuture(5))}</p>
                        </div>
                        <div class="bg-slate-950 p-2 rounded-lg border border-slate-900">
                          <p class="text-[10px] text-slate-400">Taux 7%</p>
                          <p class="text-xs font-bold text-emerald-400 mt-0.5">${formatCurrency(simulateFuture(7))}</p>
                        </div>
                      </div>
                      <p class="text-[9px] text-slate-500 mt-2 text-center italic">Ces chiffres sont des simulations basées sur des versements constants de ${formatCurrency(goal.monthlyContribution)}/mois.</p>
                    </div>
                  </div>
                `;
              })}
              ${goals.length === 0 && html`
                <div class="col-span-full bg-slate-900/20 border border-dashed border-slate-800 rounded-2xl p-8 text-center">
                  <p class="text-sm text-slate-400">Aucun objectif financier configuré.</p>
                </div>
              `}
            </div>
          </div>
        `}

        ${activeTab === 'plus' && html`
          <!-- PLUS / SETTINGS VIEW -->
          <div class="space-y-6 max-w-xl mx-auto">
            <div class="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 space-y-6">
              <div>
                <h2 class="text-lg font-bold text-white">Paramètres & Outils</h2>
                <p class="text-xs text-slate-400">Gérez vos sauvegardes et l'importation de données</p>
              </div>

              <!-- Backup & Restore -->
              <div class="space-y-3">
                <h3 class="text-xs font-bold text-slate-300 uppercase tracking-wider">Sauvegarde & Restauration</h3>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button 
                    onClick=${exportData}
                    class="flex items-center justify-center px-4 py-2.5 bg-slate-950 hover:bg-slate-900 text-slate-200 text-xs font-semibold rounded-xl border border-slate-800 transition-all"
                  >
                    Exporter au format JSON
                  </button>
                  <label class="flex items-center justify-center px-4 py-2.5 bg-slate-950 hover:bg-slate-900 text-slate-200 text-xs font-semibold rounded-xl border border-slate-800 transition-all cursor-pointer">
                    Importer un fichier JSON
                    <input type="file" accept=".json" onChange=${importData} class="hidden" />
                  </label>
                </div>
              </div>

              <!-- CSV Export -->
              <div class="space-y-3 pt-4 border-t border-slate-800/60">
                <h3 class="text-xs font-bold text-slate-300 uppercase tracking-wider">Export CSV</h3>
                <button 
                  onClick=${() => {
                    let csvContent = "data:text/csv;charset=utf-8,ID,Date,Compte,Actif,Type,Quantite,Prix,Frais\n";
                    transactions.forEach(tx => {
                      csvContent += `${tx.id},${tx.date},${tx.accountId},${tx.assetId},${tx.type},${tx.quantity},${tx.price},${tx.fees}\n`;
                    });
                    const encodedUri = encodeURI(csvContent);
                    const link = document.createElement("a");
                    link.setAttribute("href", encodedUri);
                    link.setAttribute("download", "transactions_export.csv");
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                  }}
                  class="w-full flex items-center justify-center px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-all shadow-lg shadow-indigo-600/10"
                >
                  Exporter les transactions en CSV
                </button>
              </div>

              <!-- Reset Data -->
              <div class="space-y-3 pt-4 border-t border-slate-800/60">
                <h3 class="text-xs font-bold text-rose-400 uppercase tracking-wider">Zone de danger</h3>
                <button 
                  onClick=${clearAllData}
                  class="w-full flex items-center justify-center px-4 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-semibold rounded-xl border border-rose-500/20 transition-all"
                >
                  Réinitialiser l'application
                </button>
              </div>
            </div>
          </div>
        `}
      </main>

      <!-- Bottom Navigation Bar -->
      <nav class="fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-lg border-t border-slate-900 safe-bottom">
        <div class="max-w-5xl mx-auto px-4 py-2 flex justify-between items-center">
          ${[
            { id: 'dashboard', label: 'Dashboard', icon: Icons.Dashboard },
            { id: 'portfolios', label: 'Comptes', icon: Icons.Portfolios },
            { id: 'transactions', label: 'Transactions', icon: Icons.Transactions },
            { id: 'strategies', label: 'Stratégies', icon: Icons.Strategies },
            { id: 'goals', label: 'Objectifs', icon: Icons.Goals },
            { id: 'plus', label: 'Plus', icon: Icons.Plus }
          ].map(tab => html`
            <button 
              key=${tab.id}
              onClick=${() => setActiveTab(tab.id)}
              class="flex flex-col items-center justify-center flex-1 py-1.5 transition-all ${activeTab === tab.id ? 'text-indigo-400 scale-105' : 'text-slate-500 hover:text-slate-300'}"
            >
              <${tab.icon} />
              <span class="text-[10px] font-medium mt-1">${tab.label}</span>
            </button>
          `)}
        </div>
      </nav>

      <!-- --- MODALS --- -->

      <!-- Account Modal -->
      ${showAccountModal && html`
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div class="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 class="text-lg font-bold text-white">${editingAccount ? 'Modifier le compte' : 'Ajouter un compte'}</h3>
            <form onSubmit=${e => {
              e.preventDefault();
              const fd = new FormData(e.target);
              const accData = {
                id: editingAccount ? editingAccount.id : `acc-${Date.now()}`,
                name: fd.get('name'),
                type: fd.get('type'),
                institution: fd.get('institution'),
                currency: 'EUR',
                initialBalance: Number(fd.get('initialBalance'))
              };
              if (editingAccount) {
                setAccounts(accounts.map(a => a.id === editingAccount.id ? accData : a));
              } else {
                setAccounts([...accounts, accData]);
              }
              setShowAccountModal(false);
            }} class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1">Nom du compte</label>
                <input type="text" name="name" defaultValue=${editingAccount?.name || ''} required class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1">Type</label>
                <select name="type" defaultValue=${editingAccount?.type || 'PEA'} class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500">
                  <option value="PEA">PEA</option>
                  <option value="CTO">CTO</option>
                  <option value="Assurance-vie">Assurance-vie</option>
                  <option value="Compte bancaire">Compte bancaire</option>
                  <option value="Compte enfant">Compte enfant</option>
                  <option value="Autre">Autre</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1">Institution</label>
                <input type="text" name="institution" defaultValue=${editingAccount?.institution || ''} required class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1">Solde Initial / Liquidités (€)</label>
                <input type="number" name="initialBalance" defaultValue=${editingAccount?.initialBalance || 0} required class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500" />
              </div>
              <div class="flex space-x-2 pt-2">
                <button type="button" onClick=${() => setShowAccountModal(false)} class="flex-1 py-2 bg-slate-950 hover:bg-slate-900 text-slate-400 text-xs font-semibold rounded-xl border border-slate-800 transition-all">Annuler</button>
                <button type="submit" class="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-all">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      `}

      <!-- Transaction Modal -->
      ${showTransactionModal && html`
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div class="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 class="text-lg font-bold text-white">${editingTransaction ? 'Modifier la transaction' : 'Ajouter une transaction'}</h3>
            <form onSubmit=${e => {
              e.preventDefault();
              const fd = new FormData(e.target);
              const txData = {
                id: editingTransaction ? editingTransaction.id : `tx-${Date.now()}`,
                date: fd.get('date'),
                accountId: fd.get('accountId'),
                assetId: fd.get('assetId'),
                type: fd.get('type'),
                quantity: Number(fd.get('quantity')),
                price: Number(fd.get('price')),
                fees: Number(fd.get('fees')),
                currency: 'EUR',
                notes: fd.get('notes')
              };
              if (editingTransaction) {
                setTransactions(transactions.map(t => t.id === editingTransaction.id ? txData : t));
              } else {
                setTransactions([...transactions, txData]);
              }
              setShowTransactionModal(false);
            }} class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1">Date</label>
                <input type="date" name="date" defaultValue=${editingTransaction?.date || new Date().toISOString().split('T')[0]} required class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1">Compte</label>
                <select name="accountId" defaultValue=${editingTransaction?.accountId || accounts[0]?.id} class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500">
                  ${accounts.map(acc => html`<option key=${acc.id} value=${acc.id}>${acc.name}</option>`)}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1">Actif</label>
                <select name="assetId" defaultValue=${editingTransaction?.assetId || assets[0]?.id} class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500">
                  ${assets.map(ast => html`<option key=${ast.id} value=${ast.id}>${ast.ticker} - ${ast.name}</option>`)}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1">Type d'opération</label>
                <select name="type" defaultValue=${editingTransaction?.type || 'BUY'} class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500">
                  <option value="BUY">Achat (BUY)</option>
                  <option value="SELL">Vente (SELL)</option>
                  <option value="DIVIDEND">Dividende</option>
                  <option value="DEPOSIT">Dépôt</option>
                  <option value="WITHDRAWAL">Retrait</option>
                </select>
              </div>
              <div class="grid grid-cols-3 gap-2">
                <div>
                  <label class="block text-xs font-semibold text-slate-400 mb-1">Quantité</label>
                  <input type="number" step="any" name="quantity" defaultValue=${editingTransaction?.quantity || 1} required class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-400 mb-1">Prix unitaire</label>
                  <input type="number" step="any" name="price" defaultValue=${editingTransaction?.price || 0} required class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-400 mb-1">Frais</label>
                  <input type="number" step="any" name="fees" defaultValue=${editingTransaction?.fees || 0} class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500" />
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1">Notes</label>
                <input type="text" name="notes" defaultValue=${editingTransaction?.notes || ''} class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500" />
              </div>
              <div class="flex space-x-2 pt-2">
                <button type="button" onClick=${() => setShowTransactionModal(false)} class="flex-1 py-2 bg-slate-950 hover:bg-slate-900 text-slate-400 text-xs font-semibold rounded-xl border border-slate-800 transition-all">Annuler</button>
                <button type="submit" class="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-all">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      `}

      <!-- Strategy Modal -->
      ${showStrategyModal && html`
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div class="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 class="text-lg font-bold text-white">${editingStrategy ? 'Modifier la stratégie' : 'Ajouter une stratégie'}</h3>
            <form onSubmit=${e => {
              e.preventDefault();
              const fd = new FormData(e.target);
              const stratData = {
                id: editingStrategy ? editingStrategy.id : `str-${Date.now()}`,
                name: fd.get('name'),
                description: fd.get('description'),
                targetAllocation: Number(fd.get('targetAllocation')),
                color: fd.get('color')
              };
              if (editingStrategy) {
                setStrategies(strategies.map(s => s.id === editingStrategy.id ? stratData : s));
              } else {
                setStrategies([...strategies, stratData]);
              }
              setShowStrategyModal(false);
            }} class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1">Nom de la stratégie</label>
                <input type="text" name="name" defaultValue=${editingStrategy?.name || ''} required class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1">Description</label>
                <input type="text" name="description" defaultValue=${editingStrategy?.description || ''} class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1">Allocation cible (%)</label>
                <input type="number" name="targetAllocation" defaultValue=${editingStrategy?.targetAllocation || 10} required class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1">Couleur</label>
                <input type="color" name="color" defaultValue=${editingStrategy?.color || '#6366f1'} class="w-full h-10 bg-slate-950 border border-slate-800 rounded-lg px-1 py-1 outline-none focus:border-indigo-500" />
              </div>
              <div class="flex space-x-2 pt-2">
                <button type="button" onClick=${() => setShowStrategyModal(false)} class="flex-1 py-2 bg-slate-950 hover:bg-slate-900 text-slate-400 text-xs font-semibold rounded-xl border border-slate-800 transition-all">Annuler</button>
                <button type="submit" class="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-all">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      `}

      <!-- Goal Modal -->
      ${showGoalModal && html`
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div class="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 class="text-lg font-bold text-white">${editingGoal ? 'Modifier l\'objectif' : 'Ajouter un objectif'}</h3>
            <form onSubmit=${e => {
              e.preventDefault();
              const fd = new FormData(e.target);
              const goalData = {
                id: editingGoal ? editingGoal.id : `goal-${Date.now()}`,
                name: fd.get('name'),
                targetAmount: Number(fd.get('targetAmount')),
                currentAmount: Number(fd.get('currentAmount')),
                targetDate: fd.get('targetDate'),
                monthlyContribution: Number(fd.get('monthlyContribution')),
                strategyId: fd.get('strategyId')
              };
              if (editingGoal) {
                setGoals(goals.map(g => g.id === editingGoal.id ? goalData : g));
              } else {
                setGoals([...goals, goalData]);
              }
              setShowGoalModal(false);
            }} class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1">Nom de l'objectif</label>
                <input type="text" name="name" defaultValue=${editingGoal?.name || ''} required class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500" />
              </div>
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="block text-xs font-semibold text-slate-400 mb-1">Montant cible (€)</label>
                  <input type="number" name="targetAmount" defaultValue=${editingGoal?.targetAmount || 10000} required class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-400 mb-1">Montant actuel (€)</label>
                  <input type="number" name="currentAmount" defaultValue=${editingGoal?.currentAmount || 0} required class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500" />
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1">Date cible</label>
                <input type="date" name="targetDate" defaultValue=${editingGoal?.targetDate || ''} required class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1">Contribution mensuelle (€)</label>
                <input type="number" name="monthlyContribution" defaultValue=${editingGoal?.monthlyContribution || 100} required class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1">Stratégie associée</label>
                <select name="strategyId" defaultValue=${editingGoal?.strategyId || strategies[0]?.id} class="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500">
                  ${strategies.map(s => html`<option key=${s.id} value=${s.id}>${s.name}</option>`)}
                </select>
              </div>
              <div class="flex space-x-2 pt-2">
                <button type="button" onClick=${() => setShowGoalModal(false)} class="flex-1 py-2 bg-slate-950 hover:bg-slate-900 text-slate-400 text-xs font-semibold rounded-xl border border-slate-800 transition-all">Annuler</button>
                <button type="submit" class="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-all">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      `}

      <!-- Asset Management Modal -->
      ${showAssetModal && html`
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div class="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div class="flex justify-between items-center">
              <h3 class="text-lg font-bold text-white">Gérer les Actifs</h3>
              <button onClick=${() => setShowAssetModal(false)} class="text-slate-400 hover:text-white">✕</button>
            </div>
            
            <!-- Add Asset Form -->
            <form onSubmit=${e => {
              e.preventDefault();
              const fd = new FormData(e.target);
              const newAsset = {
                id: `ast-${Date.now()}`,
                ticker: fd.get('ticker').toUpperCase(),
                name: fd.get('name'),
                type: fd.get('type'),
                currency: fd.get('currency'),
                sector: fd.get('sector'),
                country: fd.get('country')
              };
              setAssets([...assets, newAsset]);
              e.target.reset();
            }} class="space-y-3 bg-slate-950 p-3 rounded-xl border border-slate-800">
              <p class="text-xs font-bold text-slate-300">Ajouter un nouvel actif</p>
              <div class="grid grid-cols-2 gap-2">
                <input type="text" name="ticker" placeholder="Ticker (ex: AAPL)" required class="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 outline-none" />
                <input type="text" name="name" placeholder="Nom (ex: Apple)" required class="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 outline-none" />
              </div>
              <div class="grid grid-cols-2 gap-2">
                <select name="type" class="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 outline-none">
                  <option value="Stock">Stock</option>
                  <option value="ETF">ETF</option>
                  <option value="Bond">Bond</option>
                  <option value="Crypto">Crypto</option>
                  <option value="Cash">Cash</option>
                  <option value="Other">Other</option>
                </select>
                <input type="text" name="currency" placeholder="Devise (ex: USD)" defaultValue="EUR" required class="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 outline-none" />
              </div>
              <div class="grid grid-cols-2 gap-2">
                <input type="text" name="sector" placeholder="Secteur" class="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 outline-none" />
                <input type="text" name="country" placeholder="Pays" class="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 outline-none" />
              </div>
              <button type="submit" class="w-full py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded transition-all">Ajouter l'actif</button>
            </form>

            <!-- Assets List -->
            <div class="max-h-48 overflow-y-auto space-y-2 pr-1">
              ${assets.map(ast => html`
                <div key=${ast.id} class="flex justify-between items-center bg-slate-950 p-2 rounded-lg border border-slate-900 text-xs">
                  <div>
                    <span class="font-bold text-indigo-400">${ast.ticker}</span>
                    <span class="text-slate-300 ml-2">${ast.name}</span>
                  </div>
                  <button 
                    onClick=${() => {
                      if (confirm('Supprimer cet actif ?')) {
                        setAssets(assets.filter(a => a.id !== ast.id));
                      }
                    }}
                    class="text-slate-500 hover:text-rose-400 p-1"
                  >
                    <${Icons.Trash} />
                  </button>
                </div>
              `)}
            </div>
          </div>
        </div>
      `}
    </div>
  `;
}

// Mount App
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(React.createElement(App));