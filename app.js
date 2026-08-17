class InvestmentCockpit {
  constructor() {
    this.state = {
      assets: [],
      transactions: [],
      theme: 'dark'
    };

    this.charts = {
      performance: null,
      allocation: null,
      calc: null
    };

    this.init();
  }

  init() {
    this.loadData();
    this.setupEventListeners();
    this.updateCurrentDate();
    this.switchView('dashboard');
    this.renderAll();
    this.registerServiceWorker();
  }

  // LocalStorage Management
  loadData() {
    const savedAssets = localStorage.getItem('ic_assets');
    const savedTransactions = localStorage.getItem('ic_transactions');
    const savedTheme = localStorage.getItem('ic_theme');

    if (savedAssets && savedTransactions) {
      this.state.assets = JSON.parse(savedAssets);
      this.state.transactions = JSON.parse(savedTransactions);
    } else {
      // Load Mock Data for first-time users
      this.loadMockData();
    }

    if (savedTheme) {
      this.state.theme = savedTheme;
      this.applyTheme();
    }
  }

  saveData() {
    localStorage.setItem('ic_assets', JSON.stringify(this.state.assets));
    localStorage.setItem('ic_transactions', JSON.stringify(this.state.transactions));
  }

  loadMockData() {
    this.state.assets = [
      { id: '1', name: 'Apple Inc.', ticker: 'AAPL', category: 'Actions', currentPrice: 175.50 },
      { id: '2', name: 'Bitcoin', ticker: 'BTC', category: 'Crypto', currentPrice: 62000.00 },
      { id: '3', name: 'Assurance Vie', ticker: 'AV-GEN', category: 'Cash', currentPrice: 1.00 },
      { id: '4', name: 'ETF MSCI World', ticker: 'CW8', category: 'Actions', currentPrice: 450.20 }
    ];

    this.state.transactions = [
      { id: 't1', assetId: '1', type: 'buy', qty: 10, price: 150.00, fee: 5.00, date: '2023-10-15' },
      { id: 't2', assetId: '2', type: 'buy', qty: 0.25, price: 45000.00, fee: 15.00, date: '2023-11-01' },
      { id: 't3', assetId: '3', type: 'buy', qty: 5000, price: 1.00, fee: 0.00, date: '2023-01-01' },
      { id: 't4', assetId: '4', type: 'buy', qty: 15, price: 400.00, fee: 8.00, date: '2023-12-10' }
    ];
    this.saveData();
  }

  // UI Navigation & Theme
  setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const target = e.currentTarget.getAttribute('data-target');
        this.switchView(target);
      });
    });

    // Theme Toggle
    document.getElementById('theme-toggle-btn').addEventListener('click', () => {
      this.state.theme = this.state.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('ic_theme', this.state.theme);
      this.applyTheme();
    });

    // Modals Open/Close
    document.getElementById('quick-add-btn').addEventListener('click', () => this.openTransactionModal());
    document.getElementById('add-asset-btn').addEventListener('click', () => this.openAssetModal());
    document.getElementById('add-transaction-btn').addEventListener('click', () => this.openTransactionModal());

    document.querySelectorAll('.close-modal').forEach(btn => {
      btn.addEventListener('click', () => this.closeAllModals());
    });

    // Form Submissions
    document.getElementById('asset-form').addEventListener('submit', (e) => this.handleAssetSubmit(e));
    document.getElementById('transaction-form').addEventListener('submit', (e) => this.handleTransactionSubmit(e));
    document.getElementById('calc-form').addEventListener('submit', (e) => this.handleCalculatorSubmit(e));

    // Filters
    document.getElementById('search-transaction').addEventListener('input', () => this.renderTransactions());
    document.getElementById('filter-type').addEventListener('change', () => this.renderTransactions());
  }

  switchView(viewId) {
    document.querySelectorAll('.view').forEach(view => view.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));

    const targetView = document.getElementById(`view-${viewId}`);
    if (targetView) {
      targetView.classList.add('active');
      const activeBtn = document.querySelector(`.nav-btn[data-target="${viewId}"]`);
      if (activeBtn) activeBtn.classList.add('active');
      
      // Update Header Title
      const titles = {
        dashboard: 'Tableau de bord',
        holdings: 'Mes Actifs',
        transactions: 'Historique des Transactions',
        calculator: 'Simulateur d\'Intérêts'
      };
      document.getElementById('page-title').textContent = titles[viewId] || 'Investment Cockpit';
    }
  }

  applyTheme() {
    if (this.state.theme === 'light') {
      document.body.classList.remove('dark-theme');
      document.body.classList.add('light-theme');
      document.getElementById('theme-toggle-btn').innerHTML = '<i class="fa-solid fa-moon"></i> <span>Mode Sombre</span>';
    } else {
      document.body.classList.remove('light-theme');
      document.body.classList.add('dark-theme');
      document.getElementById('theme-toggle-btn').innerHTML = '<i class="fa-solid fa-sun"></i> <span>Mode Clair</span>';
    }
    this.renderCharts(); // Redraw charts with new theme colors if needed
  }

  updateCurrentDate() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('current-date').textContent = new Date().toLocaleDateString('fr-FR', options);
  }

  // Calculations & Rendering
  calculateMetrics() {
    let totalInvested = 0;
    let totalCurrentValue = 0;
    let cashBalance = 0;

    // Calculate holdings based on transactions
    const holdings = {};
    this.state.assets.forEach(asset => {
      holdings[asset.id] = { qty: 0, invested: 0, currentPrice: asset.currentPrice, category: asset.category };
    });

    this.state.transactions.forEach(tx => {
      const holding = holdings[tx.assetId];
      if (!holding) return;

      if (tx.type === 'buy') {
        holding.qty += Number(tx.qty);
        holding.invested += (Number(tx.qty) * Number(tx.price)) + Number(tx.fee);
        totalInvested += (Number(tx.qty) * Number(tx.price)) + Number(tx.fee);
      } else if (tx.type === 'sell') {
        holding.qty -= Number(tx.qty);
        holding.invested -= (Number(tx.qty) * Number(tx.price)) - Number(tx.fee);
        totalInvested -= (Number(tx.qty) * Number(tx.price)) - Number(tx.fee);
      } else if (tx.type === 'dividend') {
        cashBalance += Number(tx.qty) * Number(tx.price); // Dividends add to cash
      }
    });

    // Calculate current values
    Object.keys(holdings).forEach(assetId => {
      const h = holdings[assetId];
      if (h.category === 'Cash') {
        cashBalance += h.qty * h.currentPrice;
        totalCurrentValue += h.qty * h.currentPrice;
      } else {
        totalCurrentValue += h.qty * h.currentPrice;
      }
    });

    const totalGainAbsolute = totalCurrentValue - totalInvested;
    const totalGainPercent = totalInvested > 0 ? (totalGainAbsolute / totalInvested) * 100 : 0;

    return {
      totalInvested,
      totalCurrentValue,
      cashBalance,
      totalGainAbsolute,
      totalGainPercent
    };
  }

  renderAll() {
    this.renderMetrics();
    this.renderCharts();
    this.renderRecentTransactions();
    this.renderHoldings();
    this.renderTransactions();
    this.populateAssetDropdowns();
  }

  renderMetrics() {
    const metrics = this.calculateMetrics();

    document.getElementById('total-value').textContent = this.formatCurrency(metrics.totalCurrentValue);
    document.getElementById('total-invested').textContent = this.formatCurrency(metrics.totalInvested);
    document.getElementById('cash-balance').textContent = this.formatCurrency(metrics.cashBalance);
    
    const gainAbsEl = document.getElementById('total-gain-absolute');
    const gainPctEl = document.getElementById('total-gain-percent');

    gainAbsEl.textContent = this.formatCurrency(metrics.totalGainAbsolute);
    if (metrics.totalGainAbsolute >= 0) {
      gainAbsEl.className = 'metric-value text-success';
      gainPctEl.className = 'metric-footer text-success';
      gainPctEl.innerHTML = `<i class="fa-solid fa-arrow-trend-up"></i> +${metrics.totalGainPercent.toFixed(2)}%`;
    } else {
      gainAbsEl.className = 'metric-value text-danger';
      gainPctEl.className = 'metric-footer text-danger';
      gainPctEl.innerHTML = `<i class="fa-solid fa-arrow-trend-down"></i> ${metrics.totalGainPercent.toFixed(2)}%`;
    }
  }

  renderRecentTransactions() {
    const list = document.getElementById('recent-transactions-list');
    list.innerHTML = '';

    const sorted = [...this.state.transactions]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);

    sorted.forEach(tx => {
      const asset = this.state.assets.find(a => a.id === tx.assetId);
      if (!asset) return;

      const total = (tx.qty * tx.price).toFixed(2);
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${this.formatDate(tx.date)}</td>
        <td><strong>${asset.name}</strong> <span class="text-muted">(${asset.ticker})</span></td>
        <td><span class="holding-badge" style="background-color: ${this.getTxTypeColor(tx.type)}">${this.getTxTypeLabel(tx.type)}</span></td>
        <td>${tx.qty}</td>
        <td>${this.formatCurrency(tx.price)}</td>
        <td><strong>${this.formatCurrency(total)}</strong></td>
      `;
      list.appendChild(row);
    });
  }

  renderHoldings() {
    const container = document.getElementById('holdings-container');
    container.innerHTML = '';

    // Calculate current holdings
    const holdingsMap = {};
    this.state.transactions.forEach(tx => {
      if (!holdingsMap[tx.assetId]) {
        holdingsMap[tx.assetId] = { qty: 0, invested: 0 };
      }
      if (tx.type === 'buy') {
        holdingsMap[tx.assetId].qty += Number(tx.qty);
        holdingsMap[tx.assetId].invested += (Number(tx.qty) * Number(tx.price)) + Number(tx.fee);
      } else if (tx.type === 'sell') {
        holdingsMap[tx.assetId].qty -= Number(tx.qty);
        holdingsMap[tx.assetId].invested -= (Number(tx.qty) * Number(tx.price)) - Number(tx.fee);
      }
    });

    this.state.assets.forEach(asset => {
      const holding = holdingsMap[asset.id] || { qty: 0, invested: 0 };
      if (holding.qty <= 0 && asset.category !== 'Cash') return; // Hide empty holdings unless cash

      const currentValue = holding.qty * asset.currentPrice;
      const profitLoss = currentValue - holding.invested;
      const profitLossPct = holding.invested > 0 ? (profitLoss / holding.invested) * 100 : 0;

      const card = document.createElement('div');
      card.className = 'holding-card';
      card.innerHTML = `
        <div class="holding-header">
          <div>
            <h3>${asset.name}</h3>
            <span class="text-muted">${asset.ticker}</span>
          </div>
          <span class="holding-badge">${asset.category}</span>
        </div>
        <div class="holding-stats">
          <div class="holding-stat-item">
            <span class="text-muted">Quantité</span>
            <strong>${holding.qty}</strong>
          </div>
          <div class="holding-stat-item">
            <span class="text-muted">Valeur Actuelle</span>
            <strong>${this.formatCurrency(currentValue)}</strong>
          </div>
          <div class="holding-stat-item">
            <span class="text-muted">P.R.U</span>
            <strong>${this.formatCurrency(holding.qty > 0 ? holding.invested / holding.qty : 0)}</strong>
          </div>
          <div class="holding-stat-item">
            <span class="text-muted">Plus/Moins-value</span>
            <strong class="${profitLoss >= 0 ? 'text-success' : 'text-danger'}">
              ${this.formatCurrency(profitLoss)} (${profitLossPct.toFixed(2)}%)
            </strong>
          </div>
        </div>
        <div class="holding-actions">
          <button class="btn btn-secondary btn-sm" onclick="app.editAsset('${asset.id}')"><i class="fa-solid fa-pen"></i></button>
          <button class="btn btn-danger btn-sm" onclick="app.deleteAsset('${asset.id}')"><i class="fa-solid fa-trash"></i></button>
        </div>
      `;
      container.appendChild(card);
    });
  }

  renderTransactions() {
    const list = document.getElementById('full-transactions-list');
    list.innerHTML = '';

    const searchQuery = document.getElementById('search-transaction').value.toLowerCase();
    const typeFilter = document.getElementById('filter-type').value;

    const filtered = this.state.transactions.filter(tx => {
      const asset = this.state.assets.find(a => a.id === tx.assetId);
      if (!asset) return false;

      const matchesSearch = asset.name.toLowerCase().includes(searchQuery) || asset.ticker.toLowerCase().includes(searchQuery);
      const matchesType = typeFilter === 'all' || tx.type === typeFilter;

      return matchesSearch && matchesType;
    });

    filtered.sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(tx => {
      const asset = this.state.assets.find(a => a.id === tx.assetId);
      if (!asset) return;

      const total = (tx.qty * tx.price).toFixed(2);
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${this.formatDate(tx.date)}</td>
        <td><strong>${asset.name}</strong> <span class="text-muted">(${asset.ticker})</span></td>
        <td><span class="holding-badge" style="background-color: ${this.getTxTypeColor(tx.type)}">${this.getTxTypeLabel(tx.type)}</span></td>
        <td>${tx.qty}</td>
        <td>${this.formatCurrency(tx.price)}</td>
        <td>${this.formatCurrency(tx.fee)}</td>
        <td><strong>${this.formatCurrency(total)}</strong></td>
        <td>
          <button class="btn btn-secondary btn-sm" onclick="app.deleteTransaction('${tx.id}')"><i class="fa-solid fa-trash"></i></button>
        </td>
      `;
      list.appendChild(row);
    });
  }

  populateAssetDropdowns() {
    const select = document.getElementById('tx-asset');
    select.innerHTML = '';
    this.state.assets.forEach(asset => {
      const opt = document.createElement('option');
      opt.value = asset.id;
      opt.textContent = `${asset.name} (${asset.ticker})`;
      select.appendChild(opt);
    });
  }

  // Charts Integration
  renderCharts() {
    const isDark = this.state.theme === 'dark';
    const textColor = isDark ? '#94a3b8' : '#64748b';
    const gridColor = isDark ? '#334155' : '#e2e8f0';

    // 1. Allocation Chart (Pie/Doughnut)
    const allocationCtx = document.getElementById('allocationChart').getContext('2d');
    if (this.charts.allocation) this.charts.allocation.destroy();

    // Calculate allocation by category
    const categories = {};
    this.state.assets.forEach(asset => {
      categories[asset.category] = 0;
    });

    // Simple allocation calculation
    this.state.transactions.forEach(tx => {
      const asset = this.state.assets.find(a => a.id === tx.assetId);
      if (!asset) return;
      if (tx.type === 'buy') {
        categories[asset.category] += (tx.qty * asset.currentPrice);
      } else if (tx.type === 'sell') {
        categories[asset.category] -= (tx.qty * asset.currentPrice);
      }
    });

    const labels = Object.keys(categories).filter(cat => categories[cat] > 0);
    const data = labels.map(cat => categories[cat]);

    this.charts.allocation = new Chart(allocationCtx, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: ['#6366f1', '#10b981', '#f59e0b', '#3b82f6', '#ec4899'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: textColor }
          }
        }
      }
    });

    // 2. Performance Chart (Line)
    const performanceCtx = document.getElementById('performanceChart').getContext('2d');
    if (this.charts.performance) this.charts.performance.destroy();

    // Mock historical performance data based on current transactions
    const historyLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const historyData = [10000, 10500, 11200, 10800, 12000, 12500, 13100, 12900, 13500, 14200, 15000, this.calculateMetrics().totalCurrentValue];

    this.charts.performance = new Chart(performanceCtx, {
      type: 'line',
      data: {
        labels: historyLabels,
        datasets: [{
          label: 'Valeur du Portefeuille (€)',
          data: historyData,
          borderColor: '#6366f1',
          backgroundColor: 'rgba(99, 102, 241, 0.1)',
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: {
            grid: { color: gridColor },
            ticks: { color: textColor }
          },
          y: {
            grid: { color: gridColor },
            ticks: { color: textColor }
          }
        }
      }
    });
  }

  // Modals Management
  openAssetModal(assetId = null) {
    const modal = document.getElementById('asset-modal');
    const title = document.getElementById('asset-modal-title');
    const form = document.getElementById('asset-form');

    form.reset();
    if (assetId) {
      title.textContent = 'Modifier l\'Actif';
      const asset = this.state.assets.find(a => a.id === assetId);
      document.getElementById('asset-id').value = asset.id;
      document.getElementById('asset-name').value = asset.name;
      document.getElementById('asset-ticker').value = asset.ticker;
      document.getElementById('asset-category').value = asset.category;
      document.getElementById('asset-current-price').value = asset.currentPrice;
    } else {
      title.textContent = 'Ajouter un Actif';
      document.getElementById('asset-id').value = '';
    }
    modal.classList.add('active');
  }

  openTransactionModal() {
    const modal = document.getElementById('transaction-modal');
    document.getElementById('transaction-form').reset();
    document.getElementById('tx-date').value = new Date().toISOString().split('T')[0];
    modal.classList.add('active');
  }

  closeAllModals() {
    document.querySelectorAll('.modal').forEach(modal => modal.classList.remove('active'));
  }

  // Form Handlers
  handleAssetSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('asset-id').value || Date.now().toString();
    const name = document.getElementById('asset-name').value;
    const ticker = document.getElementById('asset-ticker').value.toUpperCase();
    const category = document.getElementById('asset-category').value;
    const currentPrice = Number(document.getElementById('asset-current-price').value);

    const existingIndex = this.state.assets.findIndex(a => a.id === id);
    if (existingIndex > -1) {
      this.state.assets[existingIndex] = { id, name, ticker, category, currentPrice };
      this.showToast('Actif mis à jour avec succès !');
    } else {
      this.state.assets.push({ id, name, ticker, category, currentPrice });
      this.showToast('Nouvel actif créé !');
    }

    this.saveData();
    this.renderAll();
    this.closeAllModals();
  }

  handleTransactionSubmit(e) {
    e.preventDefault();
    const id = Date.now().toString();
    const assetId = document.getElementById('tx-asset').value;
    const type = document.getElementById('tx-type').value;
    const qty = Number(document.getElementById('tx-qty').value);
    const price = Number(document.getElementById('tx-price').value);
    const fee = Number(document.getElementById('tx-fee').value);
    const date = document.getElementById('tx-date').value;

    this.state.transactions.push({ id, assetId, type, qty, price, fee, date });
    this.saveData();
    this.renderAll();
    this.closeAllModals();
    this.showToast('Transaction enregistrée !');
  }

  handleCalculatorSubmit(e) {
    e.preventDefault();
    const initial = Number(document.getElementById('calc-initial').value);
    const monthly = Number(document.getElementById('calc-monthly').value);
    const rate = Number(document.getElementById('calc-rate').value) / 100;
    const years = Number(document.getElementById('calc-years').value);

    let total = initial;
    let totalInvested = initial;
    const yearlyData = [initial];
    const labels = ['Année 0'];

    for (let i = 1; i <= years; i++) {
      // Compound monthly
      for (let m = 0; m < 12; m++) {
        total = (total + monthly) * (1 + rate / 12);
        totalInvested += monthly;
      }
      yearlyData.push(Math.round(total));
      labels.push(`Année ${i}`);
    }

    document.getElementById('calc-result-total').textContent = this.formatCurrency(total);
    document.getElementById('calc-result-invested').textContent = this.formatCurrency(totalInvested);
    document.getElementById('calc-result-interest').textContent = this.formatCurrency(total - totalInvested);

    // Render Calculator Chart
    const calcCtx = document.getElementById('calcChart').getContext('2d');
    if (this.charts.calc) this.charts.calc.destroy();

    this.charts.calc = new Chart(calcCtx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Projection de croissance (€)',
          data: yearlyData,
          backgroundColor: '#6366f1',
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: { ticks: { color: '#94a3b8' } },
          y: { ticks: { color: '#94a3b8' } }
        }
      }
    });
  }

  // Actions
  editAsset(id) {
    this.openAssetModal(id);
  }

  deleteAsset(id) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet actif ? Cela supprimera également ses transactions.')) {
      this.state.assets = this.state.assets.filter(a => a.id !== id);
      this.state.transactions = this.state.transactions.filter(t => t.assetId !== id);
      this.saveData();
      this.renderAll();
      this.showToast('Actif supprimé.');
    }
  }

  deleteTransaction(id) {
    if (confirm('Supprimer cette transaction ?')) {
      this.state.transactions = this.state.transactions.filter(t => t.id !== id);
      this.saveData();
      this.renderAll();
      this.showToast('Transaction supprimée.');
    }
  }

  // Helpers
  formatCurrency(value) {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(value);
  }

  formatDate(dateStr) {
    return new Date(dateStr).toLocaleDateString('fr-FR');
  }

  getTxTypeColor(type) {
    switch (type) {
      case 'buy': return 'rgba(16, 185, 129, 0.15)';
      case 'sell': return 'rgba(239, 68, 68, 0.15)';
      case 'dividend': return 'rgba(245, 158, 11, 0.15)';
      default: return 'rgba(99, 102, 241, 0.15)';
    }
  }

  getTxTypeLabel(type) {
    switch (type) {
      case 'buy': return 'Achat';
      case 'sell': return 'Vente';
      case 'dividend': return 'Dividende';
      default: return type;
    }
  }

  showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 3000);
  }

  registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js')
        .then(() => console.log('Service Worker Registered'))
        .catch(err => console.error('Service Worker Registry Failed', err));
    }
  }
}

// Instantiate App
const app = new InvestmentCockpit();