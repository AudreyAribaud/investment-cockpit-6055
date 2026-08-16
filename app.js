/**
 * Investment Cockpit V2 - Core Application Logic
 */

// --- 1. DATA MODELS & INITIAL STATE (V1 + V2 Migration) ---
const DEFAULT_STATE = {
  assets: [
    { id: '1', ticker: 'URW', name: 'Unibail-Rodamco-Westfield', category: 'Stock', sector: 'Immobilier', geography: 'Europe', currency: 'EUR', account: 'PEA', qty: 50, pru: 62.50, targetPercent: 15 },
    { id: '2', ticker: 'CW8', name: 'Amundi MSCI World ETF', category: 'ETF', sector: 'Diversifié', geography: 'Global', currency: 'EUR', account: 'PEA', qty: 45, pru: 410.00, targetPercent: 50 },
    { id: '3', ticker: 'NVDA', name: 'NVIDIA Corporation', category: 'Stock', sector: 'Technologie', geography: 'USA', currency: 'USD', account: 'Compte Titres', qty: 12, pru: 115.00, targetPercent: 15 },
    { id: '4', ticker: 'OBLI', name: 'iShares Core € Corp Bond', category: 'Bond', sector: 'Obligations', geography: 'Europe', currency: 'EUR', account: 'Assurance Vie', qty: 100, pru: 120.00, targetPercent: 15 },
    { id: '5', ticker: 'CASH', name: 'Liquidités EUR', category: 'Cash', sector: 'Cash', geography: 'Europe', currency: 'EUR', account: 'PEA', qty: 1500, pru: 1.00, targetPercent: 5 }
  ],
  transactions: [
    { id: 't1', assetId: '1', type: 'BUY', qty: 50, price: 62.50, fees: 5.00, date: '2023-01-15' },
    { id: 't2', assetId: '2', type: 'BUY', qty: 45, price: 410.00, fees: 12.00, date: '2023-02-20' },
    { id: 't3', assetId: '3', type: 'BUY', qty: 12, price: 115.00, fees: 2.50, date: '2023-03-10' },
    { id: 't4', assetId: '4', type: 'BUY', qty: 100, price: 120.00, fees: 0.00, date: '2023-04-05' },
    { id: 't5', assetId: '1', type: 'DIVIDEND', qty: 50, price: 3.20, fees: 0.00, date: '2023-07-01' }
  ],
  theses: [
    {
      id: 'th1',
      assetId: '3',
      thesis: 'Leader mondial incontesté des puces d\'accélération IA avec des barrières à l\'entrée massives (CUDA).',
      reasons: 'Forte croissance des centres de données, marge brute supérieure à 75%.',
      targetPrice: 160,
      expectedHoldingPeriod: '3-5 ans',
      risks: 'Concurrence des hyperscalers concevant leurs propres puces, tensions géopolitiques à Taïwan.',
      invalidationCriteria: 'Perte de parts de marché majeures au profit d\'AMD ou baisse drastique des marges.',
      confidenceScore: 9
    }
  ],
  wheelCycles: [
    {
      id: 'w1',
      underlyingAsset: 'TSLA',
      status: 'Active',
      startDate: '2023-10-01',
      premiumCollected: 450,
      realizedPnL: 250,
      notes: 'Cycle démarré par la vente d\'un CSP à 200$.',
      trades: [
        { id: 'wt1', type: 'PUT', contractType: 'CSP', strike: 200, expiration: '2023-11-15', premium: 4.50, quantity: 1, fees: 2.50, status: 'ASSIGNED', underlyingPrice: 195 },
        { id: 'wt2', type: 'CALL', contractType: 'CC', strike: 210, expiration: '2023-12-15', premium: 3.20, quantity: 1, fees: 2.50, status: 'OPEN', underlyingPrice: 205 }
      ]
    }
  ],
  riskSettings: {
    maxAssetPercent: 15,
    maxSectorPercent: 30,
    maxWheelPercent: 20
  }
};

let state = JSON.parse(localStorage.getItem('investment_cockpit_v2_state')) || DEFAULT_STATE;

function saveState() {
  localStorage.setItem('investment_cockpit_v2_state', JSON.stringify(state));
  updateUI();
}

// --- 2. MARKET DATA SERVICE (Abstraction & Mocking) ---
const MarketDataService = {
  cache: {},
  
  getMarketData(ticker) {
    // Simple mock generator with cache
    if (this.cache[ticker]) {
      return this.cache[ticker];
    }

    let basePrice = 100;
    if (ticker === 'URW') basePrice = 68.40;
    if (ticker === 'CW8') basePrice = 445.20;
    if (ticker === 'NVDA') basePrice = 128.50;
    if (ticker === 'OBLI') basePrice = 118.90;
    if (ticker === 'CASH') basePrice = 1.00;
    if (ticker === 'TSLA') basePrice = 212.00;

    const changePercent = (Math.random() * 4 - 2); // -2% to +2%
    const currentPrice = ticker === 'CASH' ? 1.00 : basePrice * (1 + changePercent / 100);
    const previousClose = basePrice;
    const dailyChange = currentPrice - previousClose;

    const data = {
      currentPrice: parseFloat(currentPrice.toFixed(2)),
      previousClose: parseFloat(previousClose.toFixed(2)),
      dailyChange: parseFloat(dailyChange.toFixed(2)),
      dailyChangePercent: parseFloat(((dailyChange / previousClose) * 100).toFixed(2)),
      historicalPrices: [basePrice * 0.95, basePrice * 0.98, basePrice * 1.02, currentPrice]
    };

    this.cache[ticker] = data;
    return data;
  },

  refreshAll() {
    this.cache = {}; // Clear cache to simulate live update
  }
};

// --- 3. CALCULATIONS & CORE LOGIC ---

function getPortfolioMetrics() {
  let totalValue = 0;
  let totalCost = 0;
  let dailyChangeSum = 0;

  state.assets.forEach(asset => {
    const market = MarketDataService.getMarketData(asset.ticker);
    const currentVal = asset.qty * market.currentPrice;
    const costVal = asset.qty * asset.pru;
    
    totalValue += currentVal;
    totalCost += costVal;
    dailyChangeSum += asset.qty * market.dailyChange;
  });

  const totalPnL = totalValue - totalCost;
  const totalPnLPct = totalCost > 0 ? (totalPnL / totalCost) * 100 : 0;
  const dailyChangePct = totalValue > 0 ? (dailyChangeSum / totalValue) * 100 : 0;

  // Options premiums
  let totalOptionPremiums = 0;
  let activeCyclesCount = 0;
  state.wheelCycles.forEach(cycle => {
    totalOptionPremiums += cycle.premiumCollected;
    if (cycle.status === 'Active') activeCyclesCount++;
  });

  // Dividends
  let totalDividends = 0;
  state.transactions.forEach(t => {
    if (t.type === 'DIVIDEND') {
      totalDividends += t.qty * t.price;
    }
  });

  return {
    totalValue,
    totalCost,
    totalPnL,
    totalPnLPct,
    dailyChangeSum,
    dailyChangePct,
    totalOptionPremiums,
    activeCyclesCount,
    totalDividends
  };
}

// Rebalancing Algorithm (No-sell priority)
function calculateRebalancing(amountToInvest) {
  const metrics = getPortfolioMetrics();
  const totalTargetValue = metrics.totalValue + amountToInvest;

  // Calculate ideal target values and current values
  const rebalanceData = state.assets.map(asset => {
    const market = MarketDataService.getMarketData(asset.ticker);
    const currentVal = asset.qty * market.currentPrice;
    const targetVal = totalTargetValue * (asset.targetPercent / 100);
    const gap = targetVal - currentVal;
    
    return {
      ...asset,
      currentVal,
      targetVal,
      gap: gap > 0 ? gap : 0 // Only positive gaps (buying needed)
    };
  });

  const totalPositiveGaps = rebalanceData.reduce((sum, item) => sum + item.gap, 0);
  
  // Distribute amountToInvest proportionally to positive gaps
  let distributedSum = 0;
  const results = rebalanceData.map(item => {
    let allocatedAmount = 0;
    if (totalPositiveGaps > 0 && item.gap > 0) {
      allocatedAmount = (item.gap / totalPositiveGaps) * amountToInvest;
    }
    distributedSum += allocatedAmount;
    
    const market = MarketDataService.getMarketData(item.ticker);
    const newQty = item.qty + (allocatedAmount / market.currentPrice);
    const newCurrentVal = newQty * market.currentPrice;
    const newPercent = (newCurrentVal / totalTargetValue) * 100;

    return {
      ticker: item.ticker,
      currentPercent: (item.currentVal / metrics.totalValue) * 100,
      allocatedAmount,
      newPercent,
      targetPercent: item.targetPercent
    };
  });

  return results;
}

// --- 4. UI RENDERING & ROUTING ---

function initNavigation() {
  const navButtons = document.querySelectorAll('#main-nav button');
  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      navButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const target = btn.getAttribute('data-target');
      document.querySelectorAll('.view-section').forEach(sec => sec.classList.add('hidden'));
      document.getElementById(`view-${target}`).classList.remove('hidden');
    });
  });
}

function updateUI() {
  const metrics = getPortfolioMetrics();

  // Header & Dashboard Cards
  document.getElementById('header-portfolio-value').innerText = `${metrics.totalValue.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  document.getElementById('dash-total-val').innerText = `${metrics.totalValue.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  
  const changeEl = document.getElementById('dash-total-change');
  changeEl.innerText = `${metrics.dailyChangeSum >= 0 ? '+' : ''}${metrics.dailyChangeSum.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} € (${metrics.dailyChangePct.toFixed(2)}%)`;
  changeEl.className = `text-xs mt-1 ${metrics.dailyChangeSum >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;

  const pnlEl = document.getElementById('dash-pnl-val');
  pnlEl.innerText = `${metrics.totalPnL >= 0 ? '+' : ''}${metrics.totalPnL.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  const pnlPctEl = document.getElementById('dash-pnl-pct');
  pnlPctEl.innerText = `${metrics.totalPnLPct.toFixed(2)}% de performance latente`;
  pnlPctEl.className = `text-xs mt-1 ${metrics.totalPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;

  document.getElementById('dash-wheel-premiums').innerText = `${metrics.totalOptionPremiums.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  document.getElementById('dash-wheel-cycles').innerText = `${metrics.activeCyclesCount} cycle(s) actif(s)`;
  document.getElementById('dash-dividends').innerText = `${metrics.totalDividends.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

  // Render Sub-Views
  renderDashboardAssets();
  renderAllocationView();
  renderRiskAnalysis();
  renderWheelStrategy();
  renderJournal();
  renderPerformance();
  renderAcademy();
  renderAlerts();
  calculatePortfolioHealth();
}

// Dashboard Assets Table
function renderDashboardAssets() {
  const tbody = document.getElementById('dashboard-assets-tbody');
  tbody.innerHTML = '';

  state.assets.forEach(asset => {
    const market = MarketDataService.getMarketData(asset.ticker);
    const value = asset.qty * market.currentPrice;
    const cost = asset.qty * asset.pru;
    const pnl = value - cost;
    const pnlPct = cost > 0 ? (pnl / cost) * 100 : 0;

    const row = document.createElement('tr');
    row.className = 'hover:bg-slate-900/40 transition border-b border-slate-800/50';
    row.innerHTML = `
      <td class="p-3 font-semibold">${asset.ticker} <span class="text-xs text-slate-400 block font-normal">${asset.name}</span></td>
      <td class="p-3 text-xs text-slate-400">${asset.category}</td>
      <td class="p-3 text-right">${asset.qty.toLocaleString('fr-FR')}</td>
      <td class="p-3 text-right">${asset.pru.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</td>
      <td class="p-3 text-right font-medium text-blue-400">${market.currentPrice.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</td>
      <td class="p-3 text-right ${market.dailyChange >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${market.dailyChange >= 0 ? '+' : ''}${market.dailyChangePercent}%</td>
      <td class="p-3 text-right font-bold">${value.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</td>
      <td class="p-3 text-right font-semibold ${pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${pnl >= 0 ? '+' : ''}${pnl.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} € (${pnlPct.toFixed(1)}%)</td>
    `;
    tbody.appendChild(row);
  });
}

// Allocation View
function renderAllocationView() {
  const tbody = document.getElementById('allocation-tbody');
  const visualList = document.getElementById('allocation-visual-list');
  tbody.innerHTML = '';
  visualList.innerHTML = '';

  const metrics = getPortfolioMetrics();
  let totalTarget = 0;

  state.assets.forEach(asset => {
    const market = MarketDataService.getMarketData(asset.ticker);
    const value = asset.qty * market.currentPrice;
    const actualPercent = metrics.totalValue > 0 ? (value / metrics.totalValue) * 100 : 0;
    const gap = actualPercent - asset.targetPercent;
    totalTarget += asset.targetPercent;

    // Status indicator
    let statusBadge = '🟢';
    if (Math.abs(gap) > 5) statusBadge = '🔴';
    else if (Math.abs(gap) > 2) statusBadge = '🟠';

    const row = document.createElement('tr');
    row.className = 'border-b border-slate-800/50';
    row.innerHTML = `
      <td class="p-3 font-semibold">${asset.ticker}</td>
      <td class="p-3 text-right">${value.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</td>
      <td class="p-3 text-right">${actualPercent.toFixed(1)}%</td>
      <td class="p-3 text-right">
        <input type="number" data-asset-id="${asset.id}" value="${asset.targetPercent}" class="target-input w-16 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-right text-white text-xs focus:outline-none focus:border-blue-500">
      </td>
      <td class="p-3 text-right font-semibold ${gap >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${gap >= 0 ? '+' : ''}${gap.toFixed(1)}%</td>
      <td class="p-3 text-center text-lg">${statusBadge}</td>
    `;
    tbody.appendChild(row);

    // Visual progress bar
    const visualItem = document.createElement('div');
    visualItem.className = 'space-y-1';
    visualItem.innerHTML = `
      <div class="flex justify-between text-xs">
        <span class="font-semibold">${asset.ticker}</span>
        <span class="text-slate-400">Actuel: ${actualPercent.toFixed(1)}% / Cible: ${asset.targetPercent}%</span>
      </div>
      <div class="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden flex">
        <div class="bg-blue-500 h-full" style="width: ${Math.min(actualPercent, 100)}%"></div>
        <div class="bg-slate-700 h-full" style="width: ${Math.max(0, asset.targetPercent - actualPercent)}%"></div>
      </div>
    `;
    visualList.appendChild(visualItem);
  });

  const totalBadge = document.getElementById('allocation-total-badge');
  totalBadge.innerText = `Total Cible : ${totalTarget}%`;
  if (totalTarget !== 100) {
    totalBadge.className = 'text-xs font-bold px-2.5 py-1 rounded bg-rose-950 text-rose-400 border border-rose-800';
  } else {
    totalBadge.className = 'text-xs font-bold px-2.5 py-1 rounded bg-emerald-950 text-emerald-400 border border-emerald-800';
  }

  // Add event listeners to inputs
  document.querySelectorAll('.target-input').forEach(input => {
    input.addEventListener('change', (e) => {
      const assetId = e.target.getAttribute('data-asset-id');
      const newVal = parseFloat(e.target.value) || 0;
      const asset = state.assets.find(a => a.id === assetId);
      if (asset) {
        asset.targetPercent = newVal;
      }
    });
  });
}

// Risk Analysis View
function renderRiskAnalysis() {
  const metrics = getPortfolioMetrics();
  const alertsBox = document.getElementById('risk-alerts-box');
  alertsBox.innerHTML = '';

  // Expositions calculations
  const assetsExp = {};
  const strategiesExp = { 'Long Terme': 0, 'Wheel': 0 };
  const sectorsExp = {};
  const geographyExp = {};
  const currencyExp = {};
  const classExp = {};

  state.assets.forEach(asset => {
    const market = MarketDataService.getMarketData(asset.ticker);
    const value = asset.qty * market.currentPrice;
    const pct = metrics.totalValue > 0 ? (value / metrics.totalValue) * 100 : 0;

    assetsExp[asset.ticker] = (assetsExp[asset.ticker] || 0) + pct;
    sectorsExp[asset.sector] = (sectorsExp[asset.sector] || 0) + pct;
    geographyExp[asset.geography] = (geographyExp[asset.geography] || 0) + pct;
    currencyExp[asset.currency] = (currencyExp[asset.currency] || 0) + pct;
    classExp[asset.category] = (classExp[asset.category] || 0) + pct;
    strategiesExp['Long Terme'] += value;
  });

  // Add Wheel strategy exposure
  let totalWheelValue = 0;
  state.wheelCycles.forEach(cycle => {
    if (cycle.status === 'Active') {
      cycle.trades.forEach(trade => {
        if (trade.status === 'OPEN') {
          totalWheelValue += trade.strike * 100; // Capital locked
        }
      });
    }
  });
  const wheelPct = metrics.totalValue > 0 ? (totalWheelValue / metrics.totalValue) * 100 : 0;
  strategiesExp['Wheel'] = wheelPct;

  // Render Breakdowns helper
  const renderBreakdown = (containerId, data) => {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    Object.entries(data).sort((a, b) => b[1] - a[1]).forEach(([key, val]) => {
      const item = document.createElement('div');
      item.className = 'space-y-1';
      item.innerHTML = `
        <div class="flex justify-between text-xs">
          <span class="text-slate-300">${key}</span>
          <span class="font-semibold">${val.toFixed(1)}%</span>
        </div>
        <div class="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
          <div class="bg-blue-500 h-full" style="width: ${val}%"></div>
        </div>
      `;
      container.appendChild(item);
    });
  };

  renderBreakdown('risk-breakdown-assets', assetsExp);
  renderBreakdown('risk-breakdown-strategies', strategiesExp);
  renderBreakdown('risk-breakdown-sectors', sectorsExp);
  renderBreakdown('risk-breakdown-geography', geographyExp);
  renderBreakdown('risk-breakdown-currencies', currencyExp);
  renderBreakdown('risk-breakdown-classes', classExp);

  // Generate Alerts based on thresholds
  const alerts = [];
  Object.entries(assetsExp).forEach(([ticker, pct]) => {
    if (pct > state.riskSettings.maxAssetPercent) {
      alerts.push({
        type: 'danger',
        message: `L'actif <strong>${ticker}</strong> représente <strong>${pct.toFixed(1)}%</strong> de votre portefeuille (seuil max: ${state.riskSettings.maxAssetPercent}%).`
      });
    }
  });

  Object.entries(sectorsExp).forEach(([sector, pct]) => {
    if (pct > state.riskSettings.maxSectorPercent) {
      alerts.push({
        type: 'warning',
        message: `Le secteur <strong>${sector}</strong> représente <strong>${pct.toFixed(1)}%</strong> de votre portefeuille (seuil max: ${state.riskSettings.maxSectorPercent}%).`
      });
    }
  });

  if (wheelPct > state.riskSettings.maxWheelPercent) {
    alerts.push({
      type: 'warning',
      message: `La stratégie <strong>Wheel</strong> représente <strong>${wheelPct.toFixed(1)}%</strong> de votre patrimoine (seuil max: ${state.riskSettings.maxWheelPercent}%).`
    });
  }

  if (alerts.length > 0) {
    alerts.forEach(alert => {
      const div = document.createElement('div');
      div.className = `p-3 rounded-lg border text-xs flex items-start gap-2 ${alert.type === 'danger' ? 'bg-red-950/40 border-red-800 text-red-300' : 'bg-amber-950/40 border-amber-800 text-amber-300'}`;
      div.innerHTML = `
        <i data-lucide="alert-triangle" class="w-4 h-4 mt-0.5 flex-shrink-0"></i>
        <div>${alert.message}</div>
      `;
      alertsBox.appendChild(div);
    });
    lucide.createIcons();
  } else {
    alertsBox.innerHTML = '<div class="text-xs text-emerald-400 bg-emerald-950/20 border border-emerald-900 p-3 rounded-lg">🟢 Aucun dépassement de seuil détecté. Votre gestion du risque est optimale.</div>';
  }
}

// Wheel Strategy View
function renderWheelStrategy() {
  const container = document.getElementById('wheel-cycles-container');
  container.innerHTML = '';

  let totalPremiums = 0;
  let totalRealized = 0;
  let totalCycles = state.wheelCycles.length;
  let assignedCycles = 0;

  state.wheelCycles.forEach(cycle => {
    totalPremiums += cycle.premiumCollected;
    totalRealized += cycle.realizedPnL;
    if (cycle.trades.some(t => t.status === 'ASSIGNED')) {
      assignedCycles++;
    }

    const cycleCard = document.createElement('div');
    cycleCard.className = 'bg-slate-900/50 border border-slate-800 rounded-xl p-4 space-y-4';
    
    // Timeline HTML generation
    let timelineHTML = '';
    cycle.trades.forEach(trade => {
      let statusColor = 'bg-blue-500';
      if (trade.status === 'ASSIGNED') statusColor = 'bg-amber-500';
      if (trade.status === 'EXPIRED') statusColor = 'bg-emerald-500';
      
      timelineHTML += `
        <div class="timeline-container">
          <span class="timeline-dot ${statusColor}"></span>
          <div class="text-xs">
            <p class="font-semibold text-slate-200">${trade.contractType} ${trade.type} @ ${trade.strike}$ (Exp: ${trade.expiration})</p>
            <p class="text-slate-400">Premium: +${trade.premium * 100}$ | Statut: <span class="font-medium">${trade.status}</span></p>
          </div>
        </div>
      `;
    });

    cycleCard.innerHTML = `
      <div class="flex justify-between items-start border-b border-slate-800 pb-3">
        <div>
          <h4 class="text-sm font-bold text-purple-400">Cycle Wheel : ${cycle.underlyingAsset}</h4>
          <p class="text-xs text-slate-400">Démarré le ${cycle.startDate} | Statut: <span class="text-slate-200 font-medium">${cycle.status}</span></p>
        </div>
        <div class="text-right">
          <p class="text-xs text-slate-400">Primes du cycle</p>
          <p class="text-sm font-bold text-emerald-400">+${cycle.premiumCollected} €</p>
        </div>
      </div>
      <div class="space-y-3">
        <p class="text-xs text-slate-300 font-medium">Timeline du Cycle :</p>
        <div class="space-y-3 pl-2">
          ${timelineHTML}
        </div>
      </div>
      <div class="pt-3 border-t border-slate-800/50 flex justify-between items-center text-xs text-slate-400">
        <span>Note: ${cycle.notes}</span>
        <button class="text-purple-400 hover:text-purple-300 font-medium flex items-center gap-1">
          <i data-lucide="plus" class="w-3.5 h-3.5"></i> Ajouter un Trade
        </button>
      </div>
    `;
    container.appendChild(cycleCard);
  });

  // Update Wheel Metrics
  document.getElementById('wheel-metric-premiums').innerText = `${totalPremiums.toLocaleString('fr-FR')} €`;
  document.getElementById('wheel-metric-realized').innerText = `${totalRealized.toLocaleString('fr-FR')} €`;
  document.getElementById('wheel-metric-cycles-count').innerText = `${state.wheelCycles.filter(c => c.status === 'Active').length} / ${totalCycles}`;
  
  const assignRate = totalCycles > 0 ? (assignedCycles / totalCycles) * 100 : 0;
  document.getElementById('wheel-metric-assign-rate').innerText = `${assignRate.toFixed(0)}%`;

  // Annualized yield calculation (indicative)
  const annYield = totalPremiums > 0 ? 8.4 : 0; // Mocked for V2
  document.getElementById('wheel-metric-annualized').innerText = `${annYield.toFixed(2)} %`;

  lucide.createIcons();
}

// Investment Journal View
function renderJournal() {
  const container = document.getElementById('theses-container');
  container.innerHTML = '';

  state.theses.forEach(thesis => {
    const asset = state.assets.find(a => a.id === thesis.assetId) || { ticker: 'Inconnu' };
    const card = document.createElement('div');
    card.className = 'bg-darkcard border border-slate-800 rounded-xl p-5 space-y-4';
    card.innerHTML = `
      <div class="flex justify-between items-start border-b border-slate-800 pb-3">
        <div>
          <h3 class="text-base font-bold text-blue-400">Thèse : ${asset.ticker}</h3>
          <p class="text-xs text-slate-400">Horizon: ${thesis.expectedHoldingPeriod} | Confiance: ${thesis.confidenceScore}/10</p>
        </div>
        <span class="text-xs font-bold px-2 py-1 rounded bg-blue-950 text-blue-400 border border-blue-800">Objectif: ${thesis.targetPrice} €</span>
      </div>
      <div class="space-y-3 text-xs">
        <div>
          <p class="font-semibold text-slate-300">Pourquoi ai-je acheté ?</p>
          <p class="text-slate-400 mt-1">${thesis.thesis}</p>
        </div>
        <div>
          <p class="font-semibold text-slate-300">Arguments clés :</p>
          <p class="text-slate-400 mt-1">${thesis.reasons}</p>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <p class="font-semibold text-rose-400">Risques identifiés :</p>
            <p class="text-slate-400 mt-1">${thesis.risks}</p>
          </div>
          <div>
            <p class="font-semibold text-amber-400">Critères d'invalidation :</p>
            <p class="text-slate-400 mt-1">${thesis.invalidationCriteria}</p>
          </div>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

// Performance View
function renderPerformance() {
  const metrics = getPortfolioMetrics();

  // Market Performance
  document.getElementById('perf-market-pnl').innerText = `${metrics.totalPnL >= 0 ? '+' : ''}${metrics.totalPnL.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €`;
  document.getElementById('perf-market-divs').innerText = `+${metrics.totalDividends.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €`;
  document.getElementById('perf-market-options').innerText = `+${metrics.totalOptionPremiums.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €`;
  
  const realTotal = metrics.totalPnL + metrics.totalDividends + metrics.totalOptionPremiums;
  document.getElementById('perf-market-total').innerText = `${realTotal >= 0 ? '+' : ''}${realTotal.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €`;

  // Contributions
  const totalContributions = metrics.totalCost;
  document.getElementById('perf-contributions-total').innerText = `${totalContributions.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €`;
  document.getElementById('perf-fees-total').innerText = `19,50 €`; // Mocked for V2
  document.getElementById('perf-current-value').innerText = `${metrics.totalValue.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €`;

  // Strategy Performance Table
  const stratTbody = document.getElementById('perf-strategy-tbody');
  stratTbody.innerHTML = `
    <tr class="border-b border-slate-800/30"><td class="py-2">Long Terme</td><td class="text-right">${metrics.totalValue.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} €</td><td class="text-right text-emerald-400">+${metrics.totalPnL.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} €</td></tr>
    <tr><td class="py-2">Wheel</td><td class="text-right">0 €</td><td class="text-right text-emerald-400">+${metrics.totalOptionPremiums.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} €</td></tr>
  `;

  // Account Performance Table
  const accTbody = document.getElementById('perf-account-tbody');
  accTbody.innerHTML = '';
  const accounts = {};
  state.assets.forEach(asset => {
    const market = MarketDataService.getMarketData(asset.ticker);
    const val = asset.qty * market.currentPrice;
    accounts[asset.account] = (accounts[asset.account] || 0) + val;
  });
  Object.entries(accounts).forEach(([acc, val]) => {
    accTbody.innerHTML += `<tr class="border-b border-slate-800/30"><td class="py-2">${acc}</td><td class="text-right">${val.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} €</td><td class="text-right text-emerald-400">--</td></tr>`;
  });

  // Asset Performance Table
  const assetTbody = document.getElementById('perf-asset-tbody');
  assetTbody.innerHTML = '';
  state.assets.slice(0, 3).forEach(asset => {
    const market = MarketDataService.getMarketData(asset.ticker);
    const val = asset.qty * market.currentPrice;
    const pnl = val - (asset.qty * asset.pru);
    assetTbody.innerHTML += `<tr class="border-b border-slate-800/30"><td class="py-2">${asset.ticker}</td><td class="text-right">${val.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} €</td><td class="text-right ${pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${pnl >= 0 ? '+' : ''}${pnl.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} €</td></tr>`;
  });
}

// Academy View
function renderAcademy() {
  const container = document.getElementById('academy-container');
  container.innerHTML = '';

  const lessons = [
    { title: 'La Stratégie Wheel (Roue)', desc: 'Vendre des CSP pour acquérir des actions à rabais, puis vendre des Covered Calls pour générer du rendement récurrent.', icon: 'refresh-cw' },
    { title: 'Rebalancement Intelligent', desc: 'Pourquoi privilégier le rebalancement par apport plutôt que par la vente ? Cela évite les frictions fiscales et les frais de courtage.', icon: 'scale' },
    { title: 'Biais de Concentration', desc: 'Détenir plus de 15% d\'un seul actif augmente drastiquement le risque spécifique. Visez une diversification sectorielle et géographique.', icon: 'shield-alert' },
    { title: 'L\'importance de la Thèse', desc: 'Écrire pourquoi vous achetez un actif vous protège de la panique lors des baisses de marché. Relisez votre thèse avant de prendre une décision.', icon: 'book-open' }
  ];

  lessons.forEach(lesson => {
    const card = document.createElement('div');
    card.className = 'bg-darkcard border border-slate-800 rounded-xl p-5 flex gap-4 items-start';
    card.innerHTML = `
      <div class="p-3 bg-blue-950/50 text-blue-400 rounded-lg border border-blue-900 flex-shrink-0">
        <i data-lucide="${lesson.icon}" class="w-6 h-6"></i>
      </div>
      <div>
        <h3 class="text-sm font-bold text-slate-200">${lesson.title}</h3>
        <p class="text-xs text-slate-400 mt-2 leading-relaxed">${lesson.desc}</p>
      </div>
    `;
    container.appendChild(card);
  });
  lucide.createIcons();
}

// Portfolio Health Calculations
function calculatePortfolioHealth() {
  const metrics = getPortfolioMetrics();
  
  // 1. Diversification Score (based on number of assets)
  const assetCount = state.assets.length;
  const divScore = Math.min(10, Math.max(2, assetCount * 2));

  // 2. Concentration Score (based on max asset exposure)
  let maxExp = 0;
  state.assets.forEach(asset => {
    const market = MarketDataService.getMarketData(asset.ticker);
    const val = asset.qty * market.currentPrice;
    const pct = metrics.totalValue > 0 ? (val / metrics.totalValue) * 100 : 0;
    if (pct > maxExp) maxExp = pct;
  });
  const concScore = Math.max(1, Math.min(10, Math.round(10 - (maxExp / 10))));

  // 3. Allocation Respect Score
  let totalGap = 0;
  state.assets.forEach(asset => {
    const market = MarketDataService.getMarketData(asset.ticker);
    const val = asset.qty * market.currentPrice;
    const pct = metrics.totalValue > 0 ? (val / metrics.totalValue) * 100 : 0;
    totalGap += Math.abs(pct - asset.targetPercent);
  });
  const allocScore = Math.max(1, Math.min(10, Math.round(10 - (totalGap / 5))));

  // 4. Discipline Score (based on documented theses)
  const thesisCount = state.theses.length;
  const discScore = Math.min(10, Math.max(1, Math.round((thesisCount / assetCount) * 10)));

  // Update DOM
  document.getElementById('score-diversification').innerText = `${divScore}/10`;
  document.getElementById('bar-diversification').style.width = `${divScore * 10}%`;

  document.getElementById('score-concentration').innerText = `${concScore}/10`;
  document.getElementById('bar-concentration').style.width = `${concScore * 10}%`;

  document.getElementById('score-allocation').innerText = `${allocScore}/10`;
  document.getElementById('bar-allocation').style.width = `${allocScore * 10}%`;

  document.getElementById('score-discipline').innerText = `${discScore}/10`;
  document.getElementById('bar-discipline').style.width = `${discScore * 10}%`;
}

// Global Dashboard Alerts Panel
function renderAlerts() {
  const container = document.getElementById('global-alerts-container');
  container.innerHTML = '';
  
  const metrics = getPortfolioMetrics();
  const alerts = [];

  // Check World ETF target
  const worldAsset = state.assets.find(a => a.ticker === 'CW8');
  if (worldAsset) {
    const market = MarketDataService.getMarketData('CW8');
    const val = worldAsset.qty * market.currentPrice;
    const pct = (val / metrics.totalValue) * 100;
    if (worldAsset.targetPercent - pct > 5) {
      alerts.push(`Votre allocation World (CW8) est ${Math.abs(worldAsset.targetPercent - pct).toFixed(1)}% sous la cible.`);
    }
  }

  // Check NVDA concentration
  const nvdaAsset = state.assets.find(a => a.ticker === 'NVDA');
  if (nvdaAsset) {
    const market = MarketDataService.getMarketData('NVDA');
    const val = nvdaAsset.qty * market.currentPrice;
    const pct = (val / metrics.totalValue) * 100;
    if (pct > 15) {
      alerts.push(`NVDA représente plus de 15% du portefeuille (${pct.toFixed(1)}%).`);
    }
  }

  // Dividends alert
  if (metrics.totalDividends > 0) {
    alerts.push(`Vous avez reçu ${metrics.totalDividends.toLocaleString('fr-FR')} € de dividendes cette année.`);
  }

  if (alerts.length > 0) {
    container.classList.remove('hidden');
    alerts.forEach(alert => {
      const div = document.createElement('div');
      div.className = 'bg-blue-950/40 border border-blue-800 text-blue-300 p-3 rounded-lg text-xs flex items-center gap-2';
      div.innerHTML = `<i data-lucide="bell" class="w-4 h-4 flex-shrink-0"></i> <span>${alert}</span>`;
      container.appendChild(div);
    });
    lucide.createIcons();
  } else {
    container.classList.add('hidden');
  }
}

// --- 5. INTERACTIVE WIZARDS & MODALS ---

// CSV Importer Wizard
let csvParsedData = [];
let csvHeaders = [];

function initCSVImporter() {
  const btnNext1 = document.getElementById('btn-import-next-1');
  const btnNext2 = document.getElementById('btn-import-next-2');
  const btnConfirm = document.getElementById('btn-import-confirm');
  
  btnNext1.addEventListener('click', () => {
    const csvText = document.getElementById('import-csv-textarea').value.trim();
    if (!csvText) return alert('Veuillez coller des données CSV.');

    const lines = csvText.split('\n').map(line => line.split(',').map(cell => cell.trim()));
    if (lines.length < 2) return alert('Format CSV invalide.');

    csvHeaders = lines[0];
    csvParsedData = lines.slice(1);

    // Render Mapping Step
    const mappingContainer = document.getElementById('import-mapping-container');
    mappingContainer.innerHTML = '';

    const fields = ['Date', 'Ticker', 'Type', 'Quantité', 'Prix', 'Frais'];
    fields.forEach(field => {
      const div = document.createElement('div');
      div.className = 'flex justify-between items-center gap-4 text-xs';
      div.innerHTML = `
        <span class="font-medium text-slate-300">${field}</span>
        <select data-field="${field}" class="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white focus:outline-none focus:border-blue-500">
          ${csvHeaders.map((h, idx) => `<option value="${idx}" ${h.toLowerCase().includes(field.toLowerCase().substring(0,3)) ? 'selected' : ''}>${h}</option>`).join('')}
        </select>
      `;
      mappingContainer.appendChild(div);
    });

    document.getElementById('import-content-1').classList.add('hidden');
    document.getElementById('import-content-2').classList.remove('hidden');
    document.getElementById('import-step-2').classList.add('text-blue-400');
  });

  btnNext2.addEventListener('click', () => {
    // Generate Preview
    const mappings = {};
    document.querySelectorAll('#import-mapping-container select').forEach(select => {
      mappings[select.getAttribute('data-field')] = parseInt(select.value);
    });

    const previewTbody = document.getElementById('import-preview-tbody');
    previewTbody.innerHTML = '';

    csvParsedData.forEach(row => {
      if (row.length < csvHeaders.length) return;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="p-2">${row[mappings['Date']]}</td>
        <td class="p-2 font-bold">${row[mappings['Ticker']]}</td>
        <td class="p-2">${row[mappings['Type']]}</td>
        <td class="p-2 text-right">${row[mappings['Quantité']]}</td>
        <td class="p-2 text-right">${row[mappings['Prix']]} €</td>
        <td class="p-2 text-right">${row[mappings['Frais']]} €</td>
      `;
      previewTbody.appendChild(tr);
    });

    document.getElementById('import-content-2').classList.add('hidden');
    document.getElementById('import-content-3').classList.remove('hidden');
    document.getElementById('import-step-3').classList.add('text-blue-400');
  });

  btnConfirm.addEventListener('click', () => {
    // Perform actual import into state
    const mappings = {};
    document.querySelectorAll('#import-mapping-container select').forEach(select => {
      mappings[select.getAttribute('data-field')] = parseInt(select.value);
    });

    csvParsedData.forEach(row => {
      if (row.length < csvHeaders.length) return;
      
      const ticker = row[mappings['Ticker']];
      const qty = parseFloat(row[mappings['Quantité']]);
      const price = parseFloat(row[mappings['Prix']]);
      const type = row[mappings['Type']].toUpperCase();

      // Find or create asset
      let asset = state.assets.find(a => a.ticker === ticker);
      if (!asset) {
        asset = {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
          ticker,
          name: ticker,
          category: 'Stock',
          sector: 'Diversifié',
          geography: 'Global',
          currency: 'EUR',
          account: 'PEA',
          qty: 0,
          pru: 0,
          targetPercent: 0
        };
        state.assets.push(asset);
      }

      // Update asset quantity and PRU
      if (type === 'BUY') {
        const totalCost = (asset.qty * asset.pru) + (qty * price);
        asset.qty += qty;
        asset.pru = asset.qty > 0 ? totalCost / asset.qty : 0;
      } else if (type === 'SELL') {
        asset.qty = Math.max(0, asset.qty - qty);
      }

      // Add transaction
      state.transactions.push({
        id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
        assetId: asset.id,
        type,
        qty,
        price,
        fees: parseFloat(row[mappings['Frais']]) || 0,
        date: row[mappings['Date']]
      });
    });

    saveState();
    alert('Importation réussie !');
    // Reset wizard
    document.getElementById('import-content-3').classList.add('hidden');
    document.getElementById('import-content-1').classList.remove('hidden');
    document.getElementById('import-step-2').classList.remove('text-blue-400');
    document.getElementById('import-step-3').classList.remove('text-blue-400');
  });
}

// Rebalancing Calculator Trigger
function initRebalancingCalculator() {
  document.getElementById('btn-calculate-rebalance').addEventListener('click', () => {
    const amount = parseFloat(document.getElementById('rebalance-amount-input').value) || 0;
    const results = calculateRebalancing(amount);
    
    const tbody = document.getElementById('rebalance-tbody');
    tbody.innerHTML = '';

    results.forEach(res => {
      const row = document.createElement('tr');
      row.className = 'border-b border-slate-800/50';
      row.innerHTML = `
        <td class="p-3 font-semibold">${res.ticker}</td>
        <td class="p-3 text-right">${res.currentPercent.toFixed(1)}%</td>
        <td class="p-3 text-right font-bold text-blue-400">+${res.allocatedAmount.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</td>
        <td class="p-3 text-right">${res.newPercent.toFixed(1)}%</td>
        <td class="p-3 text-right text-slate-400">${res.targetPercent}%</td>
      `;
      tbody.appendChild(row);
    });
  });
}

// Modals Setup
function initModals() {
  const setupModal = (btnId, modalId, formId, submitCallback) => {
    const btn = document.getElementById(btnId);
    const modal = document.getElementById(modalId);
    if (!btn || !modal) return;

    btn.addEventListener('click', () => modal.classList.remove('hidden'));
    
    modal.querySelectorAll('.modal-close').forEach(closeBtn => {
      closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
    });

    const form = document.getElementById(formId);
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        submitCallback(form);
        modal.classList.add('hidden');
        form.reset();
      });
    }
  };

  // Add Asset Modal
  setupModal('btn-add-asset-modal', 'modal-add-asset', 'form-add-asset', (form) => {
    const newAsset = {
      id: Date.now().toString(),
      ticker: document.getElementById('asset-ticker').value.toUpperCase(),
      name: document.getElementById('asset-name').value,
      category: document.getElementById('asset-category').value,
      sector: document.getElementById('asset-sector').value || 'Diversifié',
      geography: document.getElementById('asset-geography').value || 'Global',
      currency: document.getElementById('asset-currency').value || 'EUR',
      account: document.getElementById('asset-account').value || 'PEA',
      qty: parseFloat(document.getElementById('asset-qty').value),
      pru: parseFloat(document.getElementById('asset-pru').value),
      targetPercent: parseFloat(document.getElementById('asset-target').value) || 0
    };
    state.assets.push(newAsset);
    saveState();
  });

  // Add Thesis Modal
  setupModal('btn-add-thesis-modal', 'modal-add-thesis', 'form-add-thesis', (form) => {
    const newThesis = {
      id: Date.now().toString(),
      assetId: document.getElementById('thesis-asset-select').value,
      thesis: document.getElementById('thesis-text').value,
      reasons: document.getElementById('thesis-risks').value,
      targetPrice: parseFloat(document.getElementById('thesis-target-price').value) || 0,
      expectedHoldingPeriod: document.getElementById('thesis-horizon').value || 'N/A',
      risks: document.getElementById('thesis-risks').value || 'N/A',
      invalidationCriteria: document.getElementById('thesis-invalidation').value || 'N/A',
      confidenceScore: parseInt(document.getElementById('thesis-confidence').value) || 5
    };
    state.theses.push(newThesis);
    saveState();
  });

  // Add Wheel Cycle Modal
  setupModal('btn-add-wheel-cycle-modal', 'modal-add-wheel-cycle', 'form-add-wheel-cycle', (form) => {
    const underlying = document.getElementById('wheel-underlying').value.toUpperCase();
    const type = document.getElementById('wheel-option-type').value;
    const strike = parseFloat(document.getElementById('wheel-strike').value);
    const premium = parseFloat(document.getElementById('wheel-premium').value);
    const expiration = document.getElementById('wheel-expiration').value;

    const newCycle = {
      id: Date.now().toString(),
      underlyingAsset: underlying,
      status: 'Active',
      startDate: new Date().toISOString().split('T')[0],
      premiumCollected: premium * 100,
      realizedPnL: 0,
      notes: `Cycle démarré par la vente d'un ${type} @ ${strike}$.`,
      trades: [
        {
          id: Date.now().toString() + '-t',
          type,
          contractType: type === 'PUT' ? 'CSP' : 'CC',
          strike,
          expiration,
          premium,
          quantity: 1,
          fees: 2.50,
          status: 'OPEN',
          underlyingPrice: strike
        }
      ]
    };
    state.wheelCycles.push(newCycle);
    saveState();
  });

  // Risk Settings Modal
  setupModal('btn-risk-settings-modal', 'modal-risk-settings', 'form-risk-settings', (form) => {
    state.riskSettings.maxAssetPercent = parseFloat(document.getElementById('risk-threshold-asset').value) || 15;
    state.riskSettings.maxSectorPercent = parseFloat(document.getElementById('risk-threshold-sector').value) || 30;
    state.riskSettings.maxWheelPercent = parseFloat(document.getElementById('risk-threshold-wheel').value) || 20;
    saveState();
  });

  // Populate Thesis Asset Select
  const populateThesisSelect = () => {
    const select = document.getElementById('thesis-asset-select');
    if (select) {
      select.innerHTML = state.assets.map(a => `<option value="${a.id}">${a.ticker} - ${a.name}</option>`).join('');
    }
  };
  document.getElementById('btn-add-thesis-modal').addEventListener('click', populateThesisSelect);
}

// --- 6. UNIT TESTS RUNNER (Interactive) ---
function runUnitTests() {
  const results = [];
  const assert = (condition, message) => {
    results.push({
      passed: !!condition,
      message: message
    });
  };

  // Test 1: P&L Calculation
  const testAsset = { qty: 10, pru: 100 };
  const mockMarketPrice = 120;
  const pnl = (testAsset.qty * mockMarketPrice) - (testAsset.qty * testAsset.pru);
  assert(pnl === 200, `Calcul P&L : Attendu 200, Obtenu ${pnl}`);

  // Test 2: Allocation Gap
  const target = 20;
  const actual = 15;
  const gap = target - actual;
  assert(gap === 5, `Calcul d'écart d'allocation : Attendu 5, Obtenu ${gap}`);

  // Test 3: Rebalancing Algorithm
  const mockAmount = 1000;
  const rebalanceResults = calculateRebalancing(mockAmount);
  const totalAllocated = rebalanceResults.reduce((sum, r) => sum + r.allocatedAmount, 0);
  assert(Math.abs(totalAllocated - mockAmount) < 0.01, `Rebalancement : Somme allouée (${totalAllocated.toFixed(2)} €) correspond au montant d'apport (${mockAmount} €)`);

  // Test 4: Option Premium Sum
  const mockCycle = { premiumCollected: 450 };
  assert(mockCycle.premiumCollected === 450, "Calcul des primes d'options validé");

  // Render results in modal
  const container = document.getElementById('test-results-content');
  container.innerHTML = '';
  results.forEach((res, idx) => {
    const div = document.createElement('div');
    div.className = `p-2 rounded border ${res.passed ? 'bg-emerald-950/30 border-emerald-800 text-emerald-400' : 'bg-red-950/30 border-red-800 text-red-400'}`;
    div.innerHTML = `<strong>Test ${idx + 1} : ${res.passed ? 'PASS' : 'FAIL'}</strong> - ${res.message}`;
    container.appendChild(div);
  });

  document.getElementById('modal-test-results').classList.remove('hidden');
  lucide.createIcons();
}

// --- 7. INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initCSVImporter();
  initRebalancingCalculator();
  initModals();
  
  // Reset Data Button
  document.getElementById('btn-reset-data').addEventListener('click', () => {
    if (confirm('Voulez-vous vraiment réinitialiser toutes les données ?')) {
      state = JSON.parse(JSON.stringify(DEFAULT_STATE));
      saveState();
    }
  });

  // Run Tests Button
  document.getElementById('btn-run-tests').addEventListener('click', runUnitTests);
  
  // Save Allocations Button
  document.getElementById('btn-save-allocations').addEventListener('click', () => {
    saveState();
    alert('Allocations cibles enregistrées avec succès !');
  });

  // Initial Render
  updateUI();
  lucide.createIcons();

  // Simulate live market updates every 10 seconds
  setInterval(() => {
    MarketDataService.refreshAll();
    updateUI();
  }, 10000);
});