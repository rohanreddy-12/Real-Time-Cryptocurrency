/**
 * Real-Time Cryptocurrency Dashboard
 * Uses CoinLore API - free, no API key required, no CORS issues
 */

// ============================================
// Configuration
// ============================================
const CONFIG = {
    API_BASE_URL: 'https://api.coinlore.net/api',
    LOGO_CDN: 'https://cdn.jsdelivr.net/gh/simplr-sh/coin-logos/images',
    REFRESH_INTERVAL: 60000,
};

// ============================================
// State Management
// ============================================
const state = {
    isLoading: false,
    lastUpdate: null,
    refreshTimer: null,
};

// ============================================
// DOM Elements
// ============================================
const elements = {
    cryptoGrid: document.getElementById('cryptoGrid'),
    loading: document.getElementById('loading'),
    error: document.getElementById('error'),
    errorMessage: document.getElementById('errorMessage'),
    refreshBtn: document.getElementById('refreshBtn'),
    retryBtn: document.getElementById('retryBtn'),
    updateTime: document.getElementById('updateTime'),
    lastUpdated: document.getElementById('lastUpdated'),
};

// ============================================
// Utility Functions
// ============================================
const utils = {
    formatCurrency(value) {
        if (value === null || value === undefined) return 'N/A';
        const num = parseFloat(value);
        if (isNaN(num)) return 'N/A';
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2,
            maximumFractionDigits: 6,
        }).format(num);
    },

    formatMarketCap(value) {
        if (value === null || value === undefined) return 'N/A';
        const num = parseFloat(value);
        if (isNaN(num)) return 'N/A';
        if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
        if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
        if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
        if (num >= 1e3) return `$${(num / 1e3).toFixed(2)}K`;
        return `$${num.toFixed(2)}`;
    },

    formatPercentage(value) {
        if (value === null || value === undefined) return '0.00%';
        const num = parseFloat(value);
        if (isNaN(num)) return '0.00%';
        const sign = num >= 0 ? '+' : '';
        return `${sign}${num.toFixed(2)}%`;
    },

    formatDateTime(date) {
        if (!date) return '--';
        return new Intl.DateTimeFormat('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
        }).format(date);
    },

    getChangeClass(change) {
        const num = parseFloat(change) || 0;
        if (num > 0) return 'crypto-card__change--positive';
        if (num < 0) return 'crypto-card__change--negative';
        return 'crypto-card__change--neutral';
    },

    getChangeIcon(change) {
        const num = parseFloat(change) || 0;
        if (num > 0) return '↑';
        if (num < 0) return '↓';
        return '→';
    },

    getLogoUrl(nameid) {
        if (!nameid) return '';
        return `${CONFIG.LOGO_CDN}/${nameid}/standard.png`;
    },
};

// ============================================
// API Functions
// ============================================
const api = {
    async fetchMarketData() {
        const url = `${CONFIG.API_BASE_URL}/tickers/`;
        const response = await fetch(url, {
            method: 'GET',
            headers: { 'Accept': 'application/json' },
        });
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const json = await response.json();
        return json.data || [];
    },
};

// ============================================
// UI Functions
// ============================================
const ui = {
    showLoading() {
        elements.loading.style.display = 'flex';
        elements.error.style.display = 'none';
        elements.cryptoGrid.style.display = 'none';
        elements.refreshBtn.disabled = true;
    },

    hideLoading() {
        elements.loading.style.display = 'none';
        elements.refreshBtn.disabled = false;
    },

    showError(message) {
        elements.error.style.display = 'flex';
        elements.errorMessage.textContent = message;
        elements.loading.style.display = 'none';
        elements.cryptoGrid.style.display = 'none';
        elements.refreshBtn.disabled = false;
    },

    hideError() {
        elements.error.style.display = 'none';
    },

    updateTimestamp() {
        const now = new Date();
        state.lastUpdate = now;
        elements.updateTime.textContent = utils.formatDateTime(now);
    },

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    formatSupply(supply, symbol) {
        if (!supply) return 'N/A';
        const num = parseFloat(supply);
        if (isNaN(num)) return 'N/A';
        const formatted = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(num);
        return `${formatted} ${(symbol || '').toUpperCase()}`;
    },

    createCryptoCard(coin) {
        const card = document.createElement('div');
        card.className = 'crypto-card';
        card.setAttribute('role', 'article');
        card.setAttribute('aria-label', `${coin.name} price information`);
        card.style.cursor = 'pointer';
        card.setAttribute('data-coin-id', coin.id);

        const change24h = coin.percent_change_24h || 0;
        const changeClass = utils.getChangeClass(change24h);
        const changeIcon = utils.getChangeIcon(change24h);
        const logoUrl = utils.getLogoUrl(coin.nameid);

        card.innerHTML = `
            <div class="crypto-card__header">
                <div class="crypto-card__info">
                    <img src="${logoUrl}" alt="${this.escapeHtml(coin.name)} logo" class="crypto-card__icon" loading="lazy"
                        onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect fill=%22%23e2e8f0%22 width=%2240%22 height=%2240%22/%3E%3C/svg%3E'">
                    <div class="crypto-card__name-group">
                        <h3 class="crypto-card__name">${this.escapeHtml(coin.name)}</h3>
                        <span class="crypto-card__symbol">${this.escapeHtml(coin.symbol)}</span>
                    </div>
                </div>
                <span class="crypto-card__rank">#${coin.rank || 'N/A'}</span>
            </div>
            <div class="crypto-card__price">
                <div class="crypto-card__current-price">${utils.formatCurrency(coin.price_usd)}</div>
                <div class="crypto-card__change ${changeClass}">
                    <span class="crypto-card__change-icon">${changeIcon}</span>
                    <span>${utils.formatPercentage(change24h)}</span>
                </div>
            </div>
            <div class="crypto-card__market-data">
                <div class="crypto-card__data-row">
                    <span class="crypto-card__data-label">Market Cap</span>
                    <span class="crypto-card__data-value">${utils.formatMarketCap(coin.market_cap_usd)}</span>
                </div>
                <div class="crypto-card__data-row">
                    <span class="crypto-card__data-label">24h Volume</span>
                    <span class="crypto-card__data-value">${utils.formatMarketCap(coin.volume24)}</span>
                </div>
                <div class="crypto-card__data-row">
                    <span class="crypto-card__data-label">Circulating Supply</span>
                    <span class="crypto-card__data-value">${this.formatSupply(coin.csupply, coin.symbol)}</span>
                </div>
            </div>
            <div class="crypto-card__view-details"><span>View Details →</span></div>
        `;

        card.addEventListener('click', () => {
            window.location.href = `coin-detail.html?id=${encodeURIComponent(coin.id)}&nameid=${encodeURIComponent(coin.nameid || '')}`;
        });

        return card;
    },

    renderCryptoCards(coins) {
        elements.cryptoGrid.innerHTML = '';
        if (!coins || coins.length === 0) {
            elements.cryptoGrid.innerHTML = '<p style="text-align:center;color:var(--text-secondary);grid-column:1/-1;">No cryptocurrency data available.</p>';
            return;
        }
        coins.slice(0, 20).forEach((coin) => {
            elements.cryptoGrid.appendChild(this.createCryptoCard(coin));
        });
        elements.cryptoGrid.style.display = 'flex';
    },
};

// ============================================
// Main Application Logic
// ============================================
const app = {
    async loadCryptoData() {
        try {
            state.isLoading = true;
            ui.showLoading();
            ui.hideError();

            const data = await api.fetchMarketData();

            ui.renderCryptoCards(data);
            ui.updateTimestamp();
            ui.hideLoading();
            state.isLoading = false;
        } catch (error) {
            console.error('Error loading crypto data:', error);
            ui.hideLoading();
            ui.showError(error.message || 'Failed to load cryptocurrency data. Please try again.');
            state.isLoading = false;
        }
    },

    startAutoRefresh() {
        if (state.refreshTimer) clearInterval(state.refreshTimer);
        state.refreshTimer = setInterval(() => {
            if (!state.isLoading) app.loadCryptoData();
        }, CONFIG.REFRESH_INTERVAL);
    },

    stopAutoRefresh() {
        if (state.refreshTimer) {
            clearInterval(state.refreshTimer);
            state.refreshTimer = null;
        }
    },

    init() {
        elements.refreshBtn.addEventListener('click', () => app.loadCryptoData());
        elements.retryBtn.addEventListener('click', () => app.loadCryptoData());
        app.loadCryptoData();
        app.startAutoRefresh();
        window.addEventListener('beforeunload', () => app.stopAutoRefresh());
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) app.stopAutoRefresh();
            else {
                app.startAutoRefresh();
                app.loadCryptoData();
            }
        });
    },
};

// ============================================
// Initialize Application
// ============================================
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => app.init());
} else {
    app.init();
}
