// State Management
const DEFAULT_STATE = {
    portfolio: {
        value: 87450,
        performance: 8.7,
        accounts: [
            { id: 'pea', name: 'PEA Fortuneo', value: 62450 },
            { id: 'cto', name: 'CTO Interactive Brokers', value: 25000 }
        ],
        positions: [
            { ticker: 'VUAA', name: 'Vanguard S&P 500', qty: 80, avgPrice: 75, value: 6800, perf: 13.3, sector: 'ETF', country: 'US', thesis: 'Core holding pour la croissance long terme de l\'économie américaine.' },
            { ticker: 'NVDA', name: 'NVIDIA Corp', qty: 15, avgPrice: 480, value: 17200, perf: 45.2, sector: 'Technology', country: 'US', thesis: 'Leader incontesté des puces IA. Forte croissance mais valorisation exigeante.' },
            { ticker: 'ASML', name: 'ASML Holding', qty: 5, avgPrice: 850, value: 4250, perf: 8.5, sector: 'Technology', country: 'NL', thesis: 'Monopole technologique sur les machines EUV. Moat exceptionnel.' },
            { ticker: 'O', name: 'Realty Income', qty: 120, avgPrice: 55, value: 6600, perf: -2.1, sector: 'Real Estate', country: 'US', thesis: 'Dividende mensuel stable. Idéal pour générer de la trésorerie passive.' },
            { ticker: 'AAPL-PUT-220', name: 'AAPL Put $220 45 DTE', qty: 2, avgPrice: 3.5, value: 700, perf: 15.0, sector: 'Options', country: 'US', thesis: 'Stratégie Wheel sur Apple. Objectif d\'entrer sous 220 ou d\'encaisser la prime.' }
        ]
    },
    strategies: [
        { id: 'lt', name: 'Long Term Growth', targetAlloc: 60, currentAlloc: 58, rules: 'Investir dans des ETF larges et des leaders technologiques à fort moat. Maximum 15% par ligne individuelle.', compliance: 92 },
        { id: 'wheel', name: 'Wheel Strategy', targetAlloc: 20, currentAlloc: 18, rules: 'Vendre des Cash-Secured Puts à 0.30 delta, 30-45 DTE. Accepter l\'assignation uniquement sur des dossiers solides.', compliance: 74 },
        { id: 'dividend', name: 'Dividend Income', targetAlloc: 20, currentAlloc: 24, rules: 'Focus sur les aristocrates de dividendes avec un payout ratio inférieur à 70%.', compliance: 81 }
    ],
    goals: [
        { id: 'g1', name: 'Retraite Anticipée', current: 87450, target: 500000, date: '2035-12-31', monthlyContribution: 1000 },
        { id: 'g2', name: 'Apport Immobilier', current: 15000, target: 50000, date: '2027-06-30', monthlyContribution: 500 }
    ],
    history: [
        { date: '2024-10-15', type: 'Achat', asset: 'VUAA', qty: 5, price: 78, total: 390 },
        { date: '2024-10-10', type: 'Option Premium', asset: 'AAPL Put $220', qty: 2, price: 3.5, total: 700 },
        { date: '2024-10-01', type: 'Dividende', asset: 'O', qty: 120, price: 0.26, total: 31.2 }
    ],
    journal: [
        { id: 'j1', date: '2024-10-10', asset: 'AAPL', type: 'Option', why: 'Vente de Put pour initier la Wheel. Apple est solide sous 220.', hypothesis: 'Le support technique à 215 devrait tenir à court terme.', risk: 'Baisse brutale du marché tech.', horizon: '45 jours', invalidation: 'Chute sous 200 sans raison fondamentale.' }
    ],
    alertsConfig: {
        maxPositionSize: 15,
        maxAllocationDrift: 5,
        wheelMaxExposure: 25
    },
    aiSettings: {
        provider: 'demo',
        apiKey: '',
        endpoint: ''
    }
};

let state = JSON.parse(localStorage.getItem('investment_copilot_state')) || DEFAULT_STATE;

// Save state helper
function saveState() {
    localStorage.setItem('investment_copilot_state', JSON.stringify(state));
    renderAll();
}

// View Switcher
function switchView(viewId) {
    document.querySelectorAll('.view-section').forEach(section => section.classList.add('hidden'));
    document.getElementById(`view-${viewId}`).classList.remove('hidden');
    
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    const activeBtn = Array.from(document.querySelectorAll('.nav-btn')).find(btn => btn.getAttribute('onclick').includes(viewId));
    if (activeBtn) activeBtn.classList.add('active');
}

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    renderAll();
    // Set initial alert config values in inputs
    document.getElementById('threshold-max-pos').value = state.alertsConfig.maxPositionSize;
    document.getElementById('threshold-drift').value = state.alertsConfig.maxAllocationDrift;
    document.getElementById('threshold-wheel').value = state.alertsConfig.wheelMaxExposure;
    document.getElementById('ai-provider-select').value = state.aiSettings.provider;
    document.getElementById('ai-api-key').value = state.aiSettings.apiKey;
    toggleApiKeyInput();
});

// Render All Components
function renderAll() {
    calculatePortfolioValue();
    renderDashboard();
    renderStrategies();
    renderStockPicking();
    renderJournalAndAlerts();
    updateAiBadge();
}

// Dynamic Calculations
function calculatePortfolioValue() {
    let total = 0;
    state.portfolio.positions.forEach(pos => {
        total += pos.qty * pos.avgPrice * (1 + (pos.perf / 100));
    });
    state.portfolio.value = Math.round(total);
    
    // Update goals current values
    if (state.goals.length > 0) {
        state.goals[0].current = state.portfolio.value;
    }
}

function calculateHealthScore() {
    // 1. Diversification (Max 20 pts)
    const maxPosSize = Math.max(...state.portfolio.positions.map(p => ((p.qty * p.avgPrice * (1 + p.perf/100)) / state.portfolio.value) * 100));
    const divScore = maxPosSize > state.alertsConfig.maxPositionSize ? Math.max(0, 20 - (maxPosSize - state.alertsConfig.maxPositionSize) * 2) : 20;

    // 2. Strategic Consistency (Max 20 pts)
    let driftSum = 0;
    state.strategies.forEach(s => {
        driftSum += Math.abs(s.targetAlloc - s.currentAlloc);
    });
    const allocScore = Math.max(0, 20 - driftSum);

    // 3. Discipline (Max 20 pts)
    // Ratio of positions with documented theses
    const positionsWithThesis = state.portfolio.positions.filter(p => p.thesis && p.thesis.length > 10).length;
    const disciplineScore = Math.round((positionsWithThesis / state.portfolio.positions.length) * 20);

    // 4. Risk Management (Max 20 pts)
    // Wheel exposure vs threshold
    const wheelExposure = state.portfolio.positions
        .filter(p => p.ticker.includes('PUT') || p.ticker.includes('CALL'))
        .reduce((acc, p) => acc + (p.qty * p.avgPrice), 0);
    const wheelPct = (wheelExposure / state.portfolio.value) * 100;
    const riskScore = wheelPct > state.alertsConfig.wheelMaxExposure ? Math.max(0, 20 - (wheelPct - state.alertsConfig.wheelMaxExposure) * 2) : 20;

    // 5. Progression towards goals (Max 20 pts)
    let goalProgressSum = 0;
    state.goals.forEach(g => {
        goalProgressSum += Math.min(100, (g.current / g.target) * 100);
    });
    const goalScore = Math.round((goalProgressSum / (state.goals.length || 1)) / 5);

    const totalScore = Math.round(divScore + allocScore + disciplineScore + riskScore + goalScore);
    
    return {
        total: totalScore,
        breakdown: {
            diversification: Math.round(divScore),
            allocation: Math.round(allocScore),
            discipline: Math.round(disciplineScore),
            risk: Math.round(riskScore),
            goals: Math.round(goalScore)
        }
    };
}

// Render Dashboard
function renderDashboard() {
    document.getElementById('dash-networth').innerText = `${state.portfolio.value.toLocaleString('fr-FR')} €`;
    
    const health = calculateHealthScore();
    document.getElementById('dash-healthscore').innerText = health.total;
    
    // Render positions
    const tbody = document.getElementById('positions-table-body');
    tbody.innerHTML = '';
    state.portfolio.positions.forEach(pos => {
        const val = Math.round(pos.qty * pos.avgPrice * (1 + (pos.perf / 100)));
        const perfClass = pos.perf >= 0 ? 'text-emerald-400' : 'text-red-400';
        const perfSign = pos.perf >= 0 ? '+' : '';
        
        tbody.innerHTML += `
            <tr class="hover:bg-slate-800/20 transition-all">
                <td class="py-3 px-2 font-mono font-bold text-white">${pos.ticker}</td>
                <td class="py-3 px-2 text-slate-300">${pos.name}</td>
                <td class="py-3 px-2 text-right font-mono">${pos.qty}</td>
                <td class="py-3 px-2 text-right font-mono">${pos.avgPrice.toLocaleString('fr-FR')} €</td>
                <td class="py-3 px-2 text-right font-mono font-bold text-white">${val.toLocaleString('fr-FR')} €</td>
                <td class="py-3 px-2 text-right font-mono ${perfClass}">${perfSign}${pos.perf}%</td>
                <td class="py-3 px-2 text-xs text-slate-400">${pos.sector}</td>
            </tr>
        `;
    });

    // Render Goals
    const goalsList = document.getElementById('goals-list');
    goalsList.innerHTML = '';
    state.goals.forEach(g => {
        const pct = Math.min(100, Math.round((g.current / g.target) * 100));
        goalsList.innerHTML += `
            <div class="space-y-1">
                <div class="flex justify-between text-xs">
                    <span class="font-semibold text-slate-300">${g.name}</span>
                    <span class="text-slate-400">${g.current.toLocaleString('fr-FR')} € / ${g.target.toLocaleString('fr-FR')} € (${pct}%)</span>
                </div>
                <div class="w-full bg-slate-800 rounded-full h-2">
                    <div class="bg-emerald-500 h-2 rounded-full" style="width: ${pct}%"></div>
                </div>
                <div class="flex justify-between text-[10px] text-slate-500">
                    <span>Versement : ${g.monthlyContribution} €/mois</span>
                    <span>Échéance : ${new Date(g.date).toLocaleDateString('fr-FR')}</span>
                </div>
            </div>
        `;
    });

    // Render Strategies List on Dashboard
    const stratList = document.getElementById('dashboard-strategies-list');
    stratList.innerHTML = '';
    state.strategies.forEach(s => {
        stratList.innerHTML += `
            <div class="flex items-center justify-between p-3 bg-slate-800/20 border border-slate-800 rounded-lg">
                <div>
                    <h4 class="font-bold text-sm text-white">${s.name}</h4>
                    <span class="text-xs text-slate-400">Cible : ${s.targetAlloc}% | Actuel : ${s.currentAlloc}%</span>
                </div>
                <div class="text-right">
                    <span class="text-xs font-bold px-2.5 py-1 rounded-full ${s.compliance >= 80 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}">
                        ${s.compliance}% conforme
                    </span>
                </div>
            </div>
        `;
    });

    // Update alerts count
    const activeAlerts = getActiveAlerts();
    document.getElementById('dash-alerts-count').innerText = `${activeAlerts.length} élément${activeAlerts.length > 1 ? 's' : ''}`;
}

// Health Score Panel Toggle
let healthPanelOpen = false;
function showHealthScoreDetails() {
    const panel = document.getElementById('health-score-panel');
    const breakdownContainer = document.getElementById('health-score-breakdown');
    const health = calculateHealthScore();
    
    breakdownContainer.innerHTML = `
        <div class="bg-slate-900/50 p-4 rounded-lg border border-slate-800">
            <div class="flex justify-between items-center mb-2">
                <span class="font-semibold text-slate-300">Diversification</span>
                <span class="font-mono font-bold text-emerald-400">${health.breakdown.diversification} / 20</span>
            </div>
            <p class="text-xs text-slate-400">Pénalisé si une seule position dépasse le seuil de ${state.alertsConfig.maxPositionSize}% du portefeuille total.</p>
        </div>
        <div class="bg-slate-900/50 p-4 rounded-lg border border-slate-800">
            <div class="flex justify-between items-center mb-2">
                <span class="font-semibold text-slate-300">Cohérence Stratégique</span>
                <span class="font-mono font-bold text-emerald-400">${health.breakdown.allocation} / 20</span>
            </div>
            <p class="text-xs text-slate-400">Mesure l'écart global entre vos allocations réelles et vos cibles stratégiques.</p>
        </div>
        <div class="bg-slate-900/50 p-4 rounded-lg border border-slate-800">
            <div class="flex justify-between items-center mb-2">
                <span class="font-semibold text-slate-300">Discipline & Thèses</span>
                <span class="font-mono font-bold text-emerald-400">${health.breakdown.discipline} / 20</span>
            </div>
            <p class="text-xs text-slate-400">Calcule le pourcentage de vos positions qui possèdent une thèse d'investissement rédigée.</p>
        </div>
        <div class="bg-slate-900/50 p-4 rounded-lg border border-slate-800">
            <div class="flex justify-between items-center mb-2">
                <span class="font-semibold text-slate-300">Gestion du Risque</span>
                <span class="font-mono font-bold text-emerald-400">${health.breakdown.risk} / 20</span>
            </div>
            <p class="text-xs text-slate-400">Surveille l'exposition globale aux options (Wheel) par rapport à votre limite de ${state.alertsConfig.wheelMaxExposure}%.</p>
        </div>
        <div class="bg-slate-900/50 p-4 rounded-lg border border-slate-800">
            <div class="flex justify-between items-center mb-2">
                <span class="font-semibold text-slate-300">Progression Objectifs</span>
                <span class="font-mono font-bold text-emerald-400">${health.breakdown.goals} / 20</span>
            </div>
            <p class="text-xs text-slate-400">Évalue l'avancement moyen vers la réalisation de vos objectifs financiers définis.</p>
        </div>
    `;
    
    panel.classList.remove('hidden');
}

function toggleHealthPanel() {
    document.getElementById('health-score-panel').classList.add('hidden');
}

// Render Strategies & Coach
function renderStrategies() {
    const grid = document.getElementById('strategies-coach-grid');
    grid.innerHTML = '';
    
    state.strategies.forEach(s => {
        grid.innerHTML += `
            <div class="bg-slate-800/30 border border-slate-800 rounded-xl p-6 space-y-4">
                <div class="flex justify-between items-start">
                    <div>
                        <h3 class="font-bold text-lg text-white">${s.name}</h3>
                        <span class="text-xs text-slate-400">Allocation Cible : ${s.targetAlloc}% | Actuelle : ${s.currentAlloc}%</span>
                    </div>
                    <span class="text-xs font-bold px-2.5 py-1 rounded-full ${s.compliance >= 80 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}">
                        ${s.compliance}% conforme
                    </span>
                </div>
                <div class="bg-slate-900/50 p-3 rounded-lg border border-slate-800">
                    <span class="text-xs text-slate-400 block mb-1 font-semibold">Règles définies :</span>
                    <p class="text-xs text-slate-300 leading-relaxed">${s.rules}</p>
                </div>
                <div class="pt-2">
                    <button onclick="runStrategyCoach('${s.id}')" class="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2">
                        <i class="fa-solid fa-user-doctor text-emerald-400"></i> Lancer l'audit Strategy Coach
                    </button>
                </div>
                <div id="coach-result-${s.id}" class="hidden bg-emerald-500/5 border border-emerald-500/20 p-4 rounded-lg space-y-2 text-xs">
                    <!-- Dynamic Coach Output -->
                </div>
            </div>
        `;
    });
}

// Strategy Coach Audit Simulation
function runStrategyCoach(stratId) {
    const resultDiv = document.getElementById(`coach-result-${stratId}`);
    const strat = state.strategies.find(s => s.id === stratId);
    
    resultDiv.classList.remove('hidden');
    resultDiv.innerHTML = `<div class="flex items-center gap-2 text-slate-400"><i class="fa-solid fa-spinner animate-spin"></i> Analyse en cours par le Coach...</div>`;
    
    setTimeout(() => {
        let feedback = '';
        if (stratId === 'wheel') {
            feedback = `
                <p class="font-bold text-emerald-400 mb-1"><i class="fa-solid fa-circle-check"></i> Éléments respectant vos règles :</p>
                <ul class="list-disc pl-4 space-y-1 text-slate-300 mb-3">
                    <li>La taille de la position AAPL-PUT-220 représente 0.8% du portefeuille, bien en dessous de la limite de concentration.</li>
                    <li>L'échéance (DTE) de 45 jours respecte parfaitement la règle des 30-45 jours.</li>
                </ul>
                <p class="font-bold text-amber-400 mb-1"><i class="fa-solid fa-circle-exclamation"></i> Éléments à surveiller / contredisant vos règles :</p>
                <ul class="list-disc pl-4 space-y-1 text-slate-300 mb-3">
                    <li>Le rendement actuel de la stratégie Wheel est de 15%, mais l'exposition globale aux options approche de votre seuil d'alerte.</li>
                </ul>
                <p class="text-slate-400 leading-relaxed"><strong>Scénarios possibles :</strong> Si Apple baisse sous 220, vous serez assigné. Assurez-vous de disposer des liquidités nécessaires (44 000 $) pour honorer l'achat des 200 actions, ou envisagez de rouler (roll) l'option à l'approche de l'échéance.</p>
            `;
        } else {
            feedback = `
                <p class="font-bold text-emerald-400 mb-1"><i class="fa-solid fa-circle-check"></i> Éléments respectant vos règles :</p>
                <ul class="list-disc pl-4 space-y-1 text-slate-300 mb-3">
                    <li>L'allocation actuelle (${strat.currentAlloc}%) est très proche de la cible (${strat.targetAlloc}%).</li>
                    <li>Les actifs sélectionnés (VUAA, ASML) possèdent des barrières à l'entrée exceptionnelles (moat).</li>
                </ul>
                <p class="font-bold text-amber-400 mb-1"><i class="fa-solid fa-circle-exclamation"></i> Éléments à surveiller :</p>
                <ul class="list-disc pl-4 space-y-1 text-slate-300 mb-3">
                    <li>La position NVDA représente une part importante de la performance récente. Attention à la concentration sectorielle technologique.</li>
                </ul>
                <p class="text-slate-400 leading-relaxed"><strong>Scénarios possibles :</strong> Envisagez de sécuriser une partie des gains sur NVDA pour réinvestir dans des actifs sous-pondérés si l'écart d'allocation dépasse votre seuil de tolérance.</p>
            `;
        }
        resultDiv.innerHTML = feedback;
    }, 1000);
}

// Render Stock Picking
function renderStockPicking() {
    const grid = document.getElementById('stock-picking-grid');
    grid.innerHTML = '';
    
    state.portfolio.positions.forEach(pos => {
        if (pos.sector === 'Options') return; // Skip options for stock picking thesis
        
        const confidence = pos.ticker === 'NVDA' ? 85 : pos.ticker === 'ASML' ? 90 : 72;
        
        grid.innerHTML += `
            <div class="bg-slate-800/30 border border-slate-800 rounded-xl p-6 space-y-4">
                <div class="flex justify-between items-start">
                    <div>
                        <h3 class="font-bold text-lg text-white">${pos.name} (${pos.ticker})</h3>
                        <span class="text-xs text-slate-400">Secteur : ${pos.sector} | Pays : ${pos.country}</span>
                    </div>
                    <div class="text-right">
                        <span class="text-xs text-slate-400 block">Confidence Score</span>
                        <span class="text-lg font-bold text-emerald-400">${confidence}/100</span>
                    </div>
                </div>
                <div class="bg-slate-900/50 p-3 rounded-lg border border-slate-800">
                    <span class="text-xs text-slate-400 block mb-1 font-semibold">Thèse initiale :</span>
                    <p class="text-xs text-slate-300 leading-relaxed">${pos.thesis || 'Aucune thèse rédigée pour le moment.'}</p>
                </div>
                <div class="pt-2">
                    <button onclick="runThesisReview('${pos.ticker}')" class="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2">
                        <i class="fa-solid fa-magnifying-glass-chart text-emerald-400"></i> Investment Thesis Review
                    </button>
                </div>
                <div id="thesis-result-${pos.ticker}" class="hidden bg-emerald-500/5 border border-emerald-500/20 p-4 rounded-lg space-y-2 text-xs">
                    <!-- Dynamic Thesis Review Output -->
                </div>
            </div>
        `;
    });

    // Update thesis select options in modal
    const select = document.getElementById('thesis-ticker-select');
    select.innerHTML = '';
    state.portfolio.positions.forEach(pos => {
        if (pos.sector !== 'Options') {
            select.innerHTML += `<option value="${pos.ticker}">${pos.ticker} - ${pos.name}</option>`;
        }
    });
}

// Thesis Review Simulation
function runThesisReview(ticker) {
    const resultDiv = document.getElementById(`thesis-result-${ticker}`);
    resultDiv.classList.remove('hidden');
    resultDiv.innerHTML = `<div class="flex items-center gap-2 text-slate-400"><i class="fa-solid fa-spinner animate-spin"></i> Analyse de la thèse en cours...</div>`;
    
    setTimeout(() => {
        let review = '';
        if (ticker === 'NVDA') {
            review = `
                <div class="space-y-2">
                    <div class="flex justify-between items-center">
                        <span class="font-bold text-emerald-400"><i class="fa-solid fa-circle-check"></i> Thèse Confirmée</span>
                        <span class="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full">Forte visibilité</span>
                    </div>
                    <p class="text-slate-300">La demande pour les puces Blackwell dépasse largement l'offre. Les résultats financiers confirment l'hyper-croissance.</p>
                    <div class="border-t border-slate-800 pt-2 mt-2">
                        <span class="font-bold text-amber-400 block mb-1"><i class="fa-solid fa-circle-exclamation"></i> Risques & Infos manquantes :</span>
                        <p class="text-slate-400">Valorisation élevée (Forward P/E > 40). Manque de visibilité sur la durabilité des dépenses d'infrastructure des hyperscalers à un horizon de 3 ans.</p>
                    </div>
                </div>
            `;
        } else if (ticker === 'ASML') {
            review = `
                <div class="space-y-2">
                    <div class="flex justify-between items-center">
                        <span class="font-bold text-emerald-400"><i class="fa-solid fa-circle-check"></i> Thèse Confirmée</span>
                        <span class="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full">Monopole intact</span>
                    </div>
                    <p class="text-slate-300">ASML reste le seul fournisseur mondial de machines de lithographie EUV indispensables pour les puces de pointe.</p>
                    <div class="border-t border-slate-800 pt-2 mt-2">
                        <span class="font-bold text-amber-400 block mb-1"><i class="fa-solid fa-circle-exclamation"></i> Risques & Infos manquantes :</span>
                        <p class="text-slate-400">Restrictions d'exportation vers la Chine plus strictes que prévu, impactant potentiellement 10-15% du carnet de commandes futur.</p>
                    </div>
                </div>
            `;
        } else {
            review = `
                <div class="space-y-2">
                    <div class="flex justify-between items-center">
                        <span class="font-bold text-amber-400"><i class="fa-solid fa-circle-exclamation"></i> Thèse Affaiblie</span>
                        <span class="text-[10px] bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full">Sensibilité taux</span>
                    </div>
                    <p class="text-slate-300">La hausse prolongée des taux d'intérêt pèse sur le coût de refinancement de la dette immobilière.</p>
                    <div class="border-t border-slate-800 pt-2 mt-2">
                        <span class="font-bold text-emerald-400 block mb-1"><i class="fa-solid fa-circle-check"></i> Points positifs résiduels :</span>
                        <p class="text-slate-400">Le taux d'occupation des actifs reste supérieur à 98%, garantissant la pérennité du dividende mensuel à court terme.</p>
                    </div>
                </div>
            `;
        }
        resultDiv.innerHTML = review;
    }, 1000);
}

// Render Journal & Alerts
function renderJournalAndAlerts() {
    // Render Journal Entries
    const journalList = document.getElementById('journal-entries-list');
    journalList.innerHTML = '';
    state.journal.forEach(j => {
        journalList.innerHTML += `
            <div class="bg-slate-900/50 border border-slate-800 rounded-lg p-4 space-y-3 text-xs">
                <div class="flex justify-between items-center">
                    <span class="font-bold text-white text-sm">${j.asset} - ${j.type}</span>
                    <span class="text-slate-500">${new Date(j.date).toLocaleDateString('fr-FR')}</span>
                </div>
                <p class="text-slate-300 leading-relaxed"><strong>Pourquoi :</strong> ${j.why}</p>
                <div class="grid grid-cols-2 gap-2 text-[11px] text-slate-400 border-t border-slate-800/50 pt-2">
                    <div><strong>Hypothèse :</strong> ${j.hypothesis}</div>
                    <div><strong>Risque :</strong> ${j.risk}</div>
                    <div><strong>Horizon :</strong> ${j.horizon}</div>
                    <div><strong>Invalidation :</strong> ${j.invalidation}</div>
                </div>
            </div>
        `;
    });

    // Render Transactions
    const txBody = document.getElementById('transactions-table-body');
    txBody.innerHTML = '';
    state.history.forEach(tx => {
        txBody.innerHTML += `
            <tr class="hover:bg-slate-800/20 transition-all">
                <td class="py-2 px-2 text-slate-400 font-mono">${new Date(tx.date).toLocaleDateString('fr-FR')}</td>
                <td class="py-2 px-2 text-slate-300">${tx.type}</td>
                <td class="py-2 px-2 font-mono font-bold text-white">${tx.asset}</td>
                <td class="py-2 px-2 text-right font-mono">${tx.qty}</td>
                <td class="py-2 px-2 text-right font-mono">${tx.price.toLocaleString('fr-FR')} €</td>
                <td class="py-2 px-2 text-right font-mono font-bold text-white">${tx.total.toLocaleString('fr-FR')} €</td>
            </tr>
        `;
    });

    // Render Active Alerts
    const alertsList = document.getElementById('active-alerts-list');
    alertsList.innerHTML = '';
    const activeAlerts = getActiveAlerts();
    
    if (activeAlerts.length === 0) {
        alertsList.innerHTML = `<div class="text-xs text-emerald-400 bg-emerald-500/5 border border-emerald-500/10 p-3 rounded-lg">Aucune alerte active. Votre portefeuille respecte tous les seuils configurés.</div>`;
    } else {
        activeAlerts.forEach(alert => {
            alertsList.innerHTML += `
                <div class="bg-amber-500/10 border border-amber-500/20 p-3 rounded-lg flex items-start gap-2.5 text-xs text-amber-300">
                    <i class="fa-solid fa-triangle-exclamation mt-0.5 shrink-0"></i>
                    <div>
                        <span class="font-bold block">${alert.title}</span>
                        <p class="text-[11px] text-slate-400 mt-0.5">${alert.desc}</p>
                    </div>
                </div>
            `;
        });
    }
}

// Get Active Alerts Helper
function getActiveAlerts() {
    const alerts = [];
    
    // 1. Position size alert
    state.portfolio.positions.forEach(pos => {
        const pct = ((pos.qty * pos.avgPrice * (1 + pos.perf/100)) / state.portfolio.value) * 100;
        if (pct > state.alertsConfig.maxPositionSize) {
            alerts.push({
                title: `Concentration élevée sur ${pos.ticker}`,
                desc: `La position représente ${pct.toFixed(1)}% du portefeuille, dépassant votre seuil de ${state.alertsConfig.maxPositionSize}%.` 
            });
        }
    });

    // 2. Allocation drift alert
    state.strategies.forEach(s => {
        if (Math.abs(s.targetAlloc - s.currentAlloc) > state.alertsConfig.maxAllocationDrift) {
            alerts.push({
                title: `Dérive d'allocation sur ${s.name}`,
                desc: `L'écart entre l'allocation cible (${s.targetAlloc}%) et réelle (${s.currentAlloc}%) dépasse votre seuil de ${state.alertsConfig.maxAllocationDrift}%.` 
            });
        }
    });

    // 3. Missing investment thesis alert
    state.portfolio.positions.forEach(pos => {
        if (pos.sector !== 'Options' && (!pos.thesis || pos.thesis.length < 10)) {
            alerts.push({
                title: `Thèse manquante pour ${pos.ticker}`,
                desc: `Aucune thèse d'investissement n'est documentée pour cette position importante.` 
            });
        }
    });

    return alerts;
}

// Save Alert Thresholds
function saveAlertThresholds() {
    state.alertsConfig.maxPositionSize = parseFloat(document.getElementById('threshold-max-pos').value) || 15;
    state.alertsConfig.maxAllocationDrift = parseFloat(document.getElementById('threshold-drift').value) || 5;
    state.alertsConfig.wheelMaxExposure = parseFloat(document.getElementById('threshold-wheel').value) || 25;
    saveState();
    alert('Seuils d\'alerte enregistrés avec succès !');
}

// AI Settings & Provider Management
function toggleApiKeyInput() {
    const provider = document.getElementById('ai-provider-select').value;
    const container = document.getElementById('api-key-container');
    if (provider === 'demo') {
        container.classList.add('hidden');
    } else {
        container.classList.remove('hidden');
    }
}

function saveAiSettings() {
    state.aiSettings.provider = document.getElementById('ai-provider-select').value;
    state.aiSettings.apiKey = document.getElementById('ai-api-key').value;
    saveState();
    alert('Configuration de l\'IA enregistrée !');
}

function updateAiBadge() {
    const badge = document.getElementById('ai-mode-badge');
    if (state.aiSettings.provider === 'demo') {
        badge.innerText = 'Demo';
        badge.className = 'text-xs bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full font-medium';
    } else {
        badge.innerText = state.aiSettings.provider.toUpperCase();
        badge.className = 'text-xs bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full font-medium';
    }
}

// Chat & AI Logic
function clearChat() {
    const chatMessages = document.getElementById('chat-messages');
    chatMessages.innerHTML = `
        <div class="flex gap-3 max-w-[85%]">
            <div class="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                <i class="fa-solid fa-robot"></i>
            </div>
            <div class="bg-slate-800 p-3 rounded-xl rounded-tl-none space-y-2">
                <p>Historique effacé. Comment puis-je vous aider aujourd'hui ?</p>
            </div>
        </div>
    `;
}

function appendUserMessage(text) {
    const chatMessages = document.getElementById('chat-messages');
    chatMessages.innerHTML += `
        <div class="flex gap-3 max-w-[85%] ml-auto justify-end">
            <div class="bg-emerald-500 text-slate-950 p-3 rounded-xl rounded-tr-none">
                <p>${text}</p>
            </div>
        </div>
    `;
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function appendAiMessage(htmlContent) {
    const chatMessages = document.getElementById('chat-messages');
    chatMessages.innerHTML += `
        <div class="flex gap-3 max-w-[85%]">
            <div class="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                <i class="fa-solid fa-robot"></i>
            </div>
            <div class="bg-slate-800 p-3 rounded-xl rounded-tl-none space-y-2 text-slate-100">
                ${htmlContent}
            </div>
        </div>
    `;
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function handleChatSubmit(event) {
    event.preventDefault();
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text) return;
    
    appendUserMessage(text);
    input.value = '';
    
    processAiQuery(text);
}

function sendSuggestedPrompt(promptText) {
    switchView('copilot');
    appendUserMessage(promptText);
    processAiQuery(promptText);
}

// Simulated AI Service (Demo Mode) & API Abstraction
function processAiQuery(query) {
    appendAiMessage(`<div class="flex items-center gap-2 text-slate-400"><i class="fa-solid fa-spinner animate-spin"></i> Copilot réfléchit...</div>`);
    
    // Remove the temporary loading message on response
    const removeLoading = () => {
        const messages = document.getElementById('chat-messages');
        if (messages.lastElementChild) {
            messages.removeChild(messages.lastElementChild);
        }
    };

    setTimeout(() => {
        removeLoading();
        
        let responseHtml = '';
        const q = query.toLowerCase();

        if (q.includes('analyse mon portefeuille') || q.includes('analyse de mon portefeuille')) {
            responseHtml = generatePortfolioAnalysisResponse();
        } else if (q.includes('1 000') || q.includes('rebalancer') || q.includes('investir')) {
            responseHtml = generateRebalanceResponse(1000);
        } else if (q.includes('risques') || q.includes('risque')) {
            responseHtml = generateRisksResponse();
        } else if (q.includes('baisse de 30') || q.includes('s&p 500')) {
            responseHtml = generateWhatIfResponse('S&P 500 -30%');
        } else if (q.includes('nvda') && q.includes('50')) {
            responseHtml = generateWhatIfResponse('NVDA -50%');
        } else if (q.includes('300 €') || q.includes('15 ans')) {
            responseHtml = generateWhatIfResponse('Savings 300/mo');
        } else {
            responseHtml = `
                <p><strong>Analyse de votre demande :</strong> "${query}"</p>
                <p class="text-slate-300">En tant qu'Investment Copilot, j'analyse vos données locales pour vous guider. Pour une réponse précise, essayez l'un des outils d'analyse automatique ou de rebalancement dans le panneau latéral droit.</p>
                <p class="text-xs text-slate-400"><em>Note : En mode Démo, je réponds de manière optimale aux questions sur l'analyse globale, le rebalancement de 1 000 €, et les simulations de krach.</em></p>
            `;
        }
        
        appendAiMessage(responseHtml);
    }, 1500);
}

// AI Response Generators (Structured Output)
function generatePortfolioAnalysisResponse() {
    const health = calculateHealthScore();
    return `
        <h4 class="font-bold text-emerald-400 text-base mb-2"><i class="fa-solid fa-chart-pie"></i> Rapport d'Analyse Automatique</h4>
        
        <div class="space-y-3 text-xs">
            <div>
                <span class="font-bold text-white block">1. Résumé du Portefeuille</span>
                <p class="text-slate-300">Votre portefeuille présente une excellente dynamique de croissance avec un patrimoine de <strong>${state.portfolio.value.toLocaleString('fr-FR')} €</strong> et un score de santé global de <strong>${health.total}/100</strong>. La performance historique est solide (+8.7%).</p>
            </div>
            
            <div>
                <span class="font-bold text-emerald-400 block">2. Points Positifs (Top 3)</span>
                <ul class="list-disc pl-4 text-slate-300 space-y-1">
                    <li>Excellente sélection d'actifs de fond de portefeuille (VUAA, ASML) avec de forts moats économiques.</li>
                    <li>Génération de revenus passifs via Realty Income (O) et primes d'options (Wheel) bien structurée.</li>
                    <li>Bonne discipline globale avec des thèses d'investissement rédigées pour la majorité des lignes.</li>
                </ul>
            </div>
            
            <div>
                <span class="font-bold text-amber-400 block">3. Risques Majeurs (Top 2)</span>
                <ul class="list-disc pl-4 text-slate-300 space-y-1">
                    <li>Concentration sectorielle élevée sur la technologie (NVIDIA représente une part importante de l'allocation).</li>
                    <li>Exposition aux options (Wheel) qui nécessite une surveillance rigoureuse des liquidités en cas d'assignation.</li>
                </ul>
            </div>
            
            <div>
                <span class="font-bold text-red-400 block">4. Incohérences Détectées</span>
                <p class="text-slate-300">La stratégie "Dividend Income" est sur-pondérée à 24% (cible 20%) tandis que la stratégie "Wheel" est légèrement sous-pondérée. De plus, la position NVDA dépasse individuellement le seuil recommandé de 15% de concentration.</p>
            </div>
            
            <div class="bg-slate-900/50 p-2.5 rounded border border-slate-700/50 text-[11px] text-slate-400 leading-relaxed">
                <strong>Avertissement :</strong> Cette analyse est générée automatiquement sur la base de vos données déclaratives et ne constitue pas un conseil en investissement.
            </div>
        </div>
    `;
}

function generateRebalanceResponse(amount) {
    return `
        <h4 class="font-bold text-emerald-400 text-base mb-2"><i class="fa-solid fa-scale-balanced"></i> Proposition de Rebalancement pour ${amount} €</h4>
        <p class="text-xs text-slate-300 mb-3">Voici trois scénarios d'allocation basés sur vos objectifs et vos dérives actuelles :</p>
        
        <div class="space-y-4 text-xs">
            <div class="bg-slate-900/40 p-3 rounded border border-slate-800">
                <span class="font-bold text-white block text-sm mb-1">Scénario A — Aucun changement (Allocation Cible)</span>
                <p class="text-slate-300 mb-2">Investir strictement selon les cibles définies pour chaque stratégie.</p>
                <ul class="list-disc pl-4 text-slate-400 space-y-1 mb-2">
                    <li>Achat <strong>VUAA</strong> : 600 € (Stratégie Long Terme)</li>
                    <li>Achat <strong>O</strong> : 200 € (Stratégie Dividendes)</li>
                    <li>Conserver en cash pour <strong>Wheel</strong> : 200 €</li>
                </ul>
                <span class="text-[10px] text-slate-500 block"><strong>Justification :</strong> Maintient l'équilibre théorique sans tenter de timer le marché.</span>
            </div>

            <div class="bg-slate-900/40 p-3 rounded border border-slate-800">
                <span class="font-bold text-emerald-400 block text-sm mb-1">Scénario B — Réduction du risque (Recommandé)</span>
                <p class="text-slate-300 mb-2">Privilégier les actifs sous-pondérés et réduire les concentrations technologiques.</p>
                <ul class="list-disc pl-4 text-slate-400 space-y-1 mb-2">
                    <li>Achat <strong>VUAA</strong> : 800 € (Renforcement du cœur de portefeuille)</li>
                    <li>Conserver en cash pour <strong>Wheel</strong> : 200 €</li>
                    <li><em>Aucun achat sur NVDA ou O (déjà sur-pondérés).</em></li>
                </ul>
                <span class="text-[10px] text-slate-500 block"><strong>Justification :</strong> Dilue la concentration sur NVDA et renforce la diversification globale.</span>
            </div>

            <div class="bg-slate-900/40 p-3 rounded border border-slate-800">
                <span class="font-bold text-amber-400 block text-sm mb-1">Scénario C — Respect strict de la stratégie</span>
                <p class="text-slate-300 mb-2">Corriger uniquement les écarts définis par l'utilisateur.</p>
                <ul class="list-disc pl-4 text-slate-400 space-y-1 mb-2">
                    <li>Achat <strong>ASML</strong> : 500 € (Sous-pondéré par rapport à NVDA dans la tech)</li>
                    <li>Conserver en cash pour <strong>Wheel</strong> : 500 €</li>
                </ul>
                <span class="text-[10px] text-slate-500 block"><strong>Justification :</strong> Rééquilibre l'exposition interne de la stratégie de croissance.</span>
            </div>
        </div>
    `;
}

function generateRisksResponse() {
    return `
        <h4 class="font-bold text-amber-400 text-base mb-2"><i class="fa-solid fa-triangle-exclamation"></i> Analyse des Risques du Portefeuille</h4>
        <div class="space-y-3 text-xs text-slate-300">
            <p>Voici les principaux facteurs de risque identifiés sur vos positions actuelles :</p>
            <ol class="list-decimal pl-4 space-y-2">
                <li><strong>Concentration sur NVIDIA (NVDA) :</strong> NVDA représente près de 20% de la valeur de votre portefeuille. Une correction sectorielle des semi-conducteurs ou de l'IA impacterait lourdement votre patrimoine.</li>
                <li><strong>Risque d'assignation sur Options :</strong> Votre contrat AAPL-PUT-220 vous expose à une obligation d'achat de 44 000 $ si Apple chute sous 220 $. Assurez-vous d'avoir la marge ou le cash disponible.</li>
                <li><strong>Sensibilité aux taux d'intérêt :</strong> Realty Income (O) est sensible aux taux d'intérêt élevés. Une baisse des taux de la Fed soutiendrait ce titre, mais une inflation persistante pourrait le maintenir sous pression.</li>
            </ol>
        </div>
    `;
}

function generateWhatIfResponse(scenarioType) {
    if (scenarioType === 'S&P 500 -30%') {
        return `
            <h4 class="font-bold text-red-400 text-base mb-2"><i class="fa-solid fa-circle-question"></i> Simulation : Krach de -30% sur le S&P 500</h4>
            <div class="space-y-3 text-xs">
                <div>
                    <span class="font-bold text-white block">Hypothèse de simulation :</span>
                    <p class="text-slate-300">Baisse brutale et généralisée des marchés actions américains de 30% sur une période de 3 mois.</p>
                </div>
                <div>
                    <span class="font-bold text-white block">Impact estimé sur vos positions :</span>
                    <ul class="list-disc pl-4 text-slate-300 space-y-1">
                        <li><strong>VUAA (S&P 500) :</strong> -30% (Perte latente de ~2 040 €)</li>
                        <li><strong>NVDA (Beta élevé ~1.8) :</strong> -45% à -50% (Perte latente de ~8 000 €)</li>
                        <li><strong>ASML (Beta ~1.3) :</strong> -35% (Perte latente de ~1 480 €)</li>
                        <li><strong>O (Défensif, Beta ~0.6) :</strong> -15% (Perte latente de ~990 €)</li>
                        <li><strong>AAPL Put :</strong> Assignation quasi-certaine sous 220 $.</li>
                    </ul>
                </div>
                <div class="bg-slate-900/50 p-2.5 rounded border border-slate-800">
                    <span class="font-bold text-white block">Résultat global simulé :</span>
                    <p class="text-slate-300">La valeur de votre portefeuille passerait de <strong>87 450 €</strong> à environ <strong>58 500 €</strong> (-33%).</p>
                </div>
                <p class="text-[10px] text-slate-500 italic">Attention : Cette simulation est purement théorique et basée sur des corrélations historiques. Elle ne constitue pas une prédiction exacte.</p>
            </div>
        `;
    } else if (scenarioType === 'NVDA -50%') {
        return `
            <h4 class="font-bold text-red-400 text-base mb-2"><i class="fa-solid fa-circle-question"></i> Simulation : Chute de -50% sur NVIDIA (NVDA)</h4>
            <div class="space-y-3 text-xs">
                <div>
                    <span class="font-bold text-white block">Hypothèse :</span>
                    <p class="text-slate-300">Correction sévère spécifique au secteur de l'IA ou déception majeure sur les résultats de NVDA.</p>
                </div>
                <div>
                    <span class="font-bold text-white block">Impact direct :</span>
                    <p class="text-slate-300">Votre ligne NVDA perdrait 8 600 € de valeur latente.</p>
                </div>
                <div class="bg-slate-900/50 p-2.5 rounded border border-slate-800">
                    <span class="font-bold text-white block">Résultat global simulé :</span>
                    <p class="text-slate-300">Votre patrimoine global reculerait de <strong>9.8%</strong> pour s'établir à <strong>78 850 €</strong>, démontrant l'importance de la diversification pour atténuer le risque spécifique.</p>
                </div>
            </div>
        `;
    } else {
        return `
            <h4 class="font-bold text-emerald-400 text-base mb-2"><i class="fa-solid fa-circle-question"></i> Simulation : Épargne mensuelle de 300 € sur 15 ans</h4>
            <div class="space-y-3 text-xs">
                <div>
                    <span class="font-bold text-white block">Hypothèse :</span>
                    <p class="text-slate-300">Versement récurrent de 300 €/mois avec un rendement annuel moyen de 7% (historique S&P 500 net d'inflation).</p>
                </div>
                <div>
                    <span class="font-bold text-white block">Projection chiffrée :</span>
                    <ul class="list-disc pl-4 text-slate-300 space-y-1">
                        <li>Capital total versé : 54 000 €</li>
                        <li>Intérêts composés générés : ~41 200 €</li>
                    </ul>
                </div>
                <div class="bg-slate-900/50 p-2.5 rounded border border-slate-800">
                    <span class="font-bold text-white block">Résultat futur estimé :</span>
                    <p class="text-slate-300">La valeur finale de cette poche d'épargne dédiée serait d'environ <strong>95 200 €</strong> au bout de 15 ans.</p>
                </div>
            </div>
        `;
    }
}

// Quick Actions
function triggerQuickAnalysis() {
    switchView('copilot');
    appendUserMessage("Analyse mon portefeuille");
    processAiQuery("Analyse mon portefeuille");
}

function triggerRebalance() {
    const amount = document.getElementById('rebalance-amount').value || 1000;
    switchView('copilot');
    appendUserMessage(`Comment investir mes prochains ${amount} € ?`);
    processAiQuery(`Comment investir mes prochains ${amount} € ?`);
}

// Modals Management
function openAddPositionModal() {
    document.getElementById('modal-add-position').classList.remove('hidden');
}

function openAddStrategyModal() {
    document.getElementById('modal-add-strategy').classList.remove('hidden');
}

function openAddThesisModal() {
    document.getElementById('modal-add-thesis').classList.remove('hidden');
}

function openJournalModal() {
    document.getElementById('modal-add-journal').classList.remove('hidden');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

// Form Submissions
function handleAddPositionSubmit(e) {
    e.preventDefault();
    const ticker = document.getElementById('pos-ticker').value.toUpperCase();
    const name = document.getElementById('pos-name').value;
    const qty = parseFloat(document.getElementById('pos-qty').value);
    const price = parseFloat(document.getElementById('pos-price').value);
    const sector = document.getElementById('pos-sector').value;
    const country = document.getElementById('pos-country').value;
    const thesis = document.getElementById('pos-thesis').value;

    state.portfolio.positions.push({
        ticker, name, qty, avgPrice: price, value: qty * price, perf: 0, sector, country, thesis
    });

    // Add to history
    state.history.unshift({
        date: new Date().toISOString().split('T')[0],
        type: 'Achat',
        asset: ticker,
        qty,
        price,
        total: qty * price
    });

    closeModal('modal-add-position');
    e.target.reset();
    saveState();
}

function handleAddStrategySubmit(e) {
    e.preventDefault();
    const name = document.getElementById('strat-name').value;
    const targetAlloc = parseFloat(document.getElementById('strat-target').value);
    const rules = document.getElementById('strat-rules').value;

    state.strategies.push({
        id: name.toLowerCase().replace(/\s+/g, '-'),
        name,
        targetAlloc,
        currentAlloc: 0,
        rules,
        compliance: 100
    });

    closeModal('modal-add-strategy');
    e.target.reset();
    saveState();
}

function handleAddThesisSubmit(e) {
    e.preventDefault();
    const ticker = document.getElementById('thesis-ticker-select').value;
    const thesisText = document.getElementById('thesis-text').value;

    const pos = state.portfolio.positions.find(p => p.ticker === ticker);
    if (pos) {
        pos.thesis = thesisText;
    }

    closeModal('modal-add-thesis');
    e.target.reset();
    saveState();
}

function handleAddJournalSubmit(e) {
    e.preventDefault();
    const asset = document.getElementById('journal-asset').value.toUpperCase();
    const type = document.getElementById('journal-type').value;
    const why = document.getElementById('journal-why').value;
    const hypothesis = document.getElementById('journal-hypothesis').value;
    const risk = document.getElementById('journal-risk').value;
    const horizon = document.getElementById('journal-horizon').value;
    const invalidation = document.getElementById('journal-invalidation').value;

    state.journal.unshift({
        id: 'j' + Date.now(),
        date: new Date().toISOString().split('T')[0],
        asset, type, why, hypothesis, risk, horizon, invalidation
    });

    closeModal('modal-add-journal');
    e.target.reset();
    saveState();
}

// Data Management (Export/Import/Delete)
function exportData() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "investment_copilot_data.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
}

function triggerImport() {
    document.getElementById('import-file-input').click();
}

function importData(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedState = JSON.parse(e.target.result);
            if (importedState.portfolio && importedState.strategies) {
                state = importedState;
                saveState();
                alert('Données importées avec succès !');
            } else {
                alert('Format de fichier invalide.');
            }
        } catch (err) {
            alert('Erreur lors de la lecture du fichier.');
        }
    };
    reader.readAsText(file);
}

function clearAllData() {
    if (confirm('Êtes-vous sûr de vouloir supprimer toutes vos données ? Cette action est irréversible.')) {
        state = DEFAULT_STATE;
        saveState();
        alert('Toutes les données ont été réinitialisées.');
    }
}