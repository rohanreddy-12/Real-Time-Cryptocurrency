/**
 * Real-Time Cryptocurrency Detail Page
 * Uses CoinLore API for market stats and Binance API for historical chart data.
 */

const CONFIG = {
    API_BASE_URL: 'https://api.coinlore.net/api',
    BINANCE_API_URL: 'https://api.binance.com/api/v3',
    LOGO_CDN: 'https://cdn.jsdelivr.net/gh/simplr-sh/coin-logos/images',
    UI_TICK_INTERVAL: 1000,
    PRICE_POLL_INTERVAL: 15000,
    CANDLE_DURATION: 60000,
    MAX_CANDLES: 100,
};

const state = {
    coinId: null,
    nameid: null,
    chart: null,
    candlestickSeries: null,
    currentPrice: null,
    previousPrice: null,
    updateTimer: null,
    uiTimer: null,
    inFlight: false,
    nextFetchAt: 0,
    isLoading: false,
    candleData: [],
    currentCandle: null,
};

const elements = {
    loading: document.getElementById('loading'),
    error: document.getElementById('error'),
    errorMessage: document.getElementById('errorMessage'),
    retryBtn: document.getElementById('retryBtn'),
    coinHeader: document.getElementById('coinHeader'),
    coinLogo: document.getElementById('coinLogo'),
    coinName: document.getElementById('coinName'),
    coinSymbol: document.getElementById('coinSymbol'),
    currentPrice: document.getElementById('currentPrice'),
    priceChange: document.getElementById('priceChange'),
    changeIcon: document.getElementById('changeIcon'),
    changePercentage: document.getElementById('changePercentage'),
    chartContainer: document.getElementById('chartContainer'),
    marketStats: document.getElementById('marketStats'),
    marketCap: document.getElementById('marketCap'),
    volume24h: document.getElementById('volume24h'),
    high24h: document.getElementById('high24h'),
    low24h: document.getElementById('low24h'),
    circulatingSupply: document.getElementById('circulatingSupply'),
    totalSupply: document.getElementById('totalSupply'),
};

const utils = {
    formatCurrency(value) {
        if (value === null || value === undefined) return 'N/A';
        const num = parseFloat(value);
        if (isNaN(num)) return 'N/A';
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2,
            maximumFractionDigits: 8,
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

    formatSupply(supply, symbol) {
        if (!supply) return 'N/A';
        const num = parseFloat(supply);
        if (isNaN(num)) return 'N/A';
        const formatted = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(num);
        return `${formatted} ${(symbol || '').toUpperCase()}`;
    },

    getUrlParameter(name) {
        return new URLSearchParams(window.location.search).get(name);
    },

    getCandleStartTime(timestamp) {
        return Math.floor(timestamp / (CONFIG.CANDLE_DURATION / 1000)) * (CONFIG.CANDLE_DURATION / 1000);
    },
};

const api = {
    async fetchCoinData(coinId) {
        const url = `${CONFIG.API_BASE_URL}/ticker/?id=${coinId}`;
        const response = await fetch(url, { method: 'GET', headers: { 'Accept': 'application/json' } });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const text = await response.text();
        if (!text || text.trim() === '') {
            throw new Error('Empty response from API');
        }
        
        try {
            const data = JSON.parse(text);
            if (!Array.isArray(data) || data.length === 0) {
                throw new Error('Coin not found or invalid response');
            }
            return data[0];
        } catch (parseError) {
            console.error('JSON parse error:', parseError);
            throw new Error(`Invalid JSON response: ${parseError.message}`);
        }
    },

    async fetchBinanceKlines(symbol, interval = '1m', limit = 100) {
        // Binance pairs usually pair with USDT (e.g., BTCUSDT)
        const pair = `${symbol.toUpperCase()}USDT`;
        const url = `${CONFIG.BINANCE_API_URL}/klines?symbol=${pair}&interval=${interval}&limit=${limit}`;
        
        try {
            const response = await fetch(url);
            if (!response.ok) {
                console.warn(`Binance API returned ${response.status} for pair ${pair}. It might not exist.`);
                return [];
            }
            
            const data = await response.json();
            
            // Map Binance data to Lightweight Charts format { time, open, high, low, close }
            return data.map(candle => ({
                time: Math.floor(candle[0] / 1000), // Open time in seconds
                open: parseFloat(candle[1]),
                high: parseFloat(candle[2]),
                low: parseFloat(candle[3]),
                close: parseFloat(candle[4])
            }));
        } catch (error) {
            console.error('Error fetching data from Binance:', error);
            return [];
        }
    }
};

const chartManager = {
    initChart() {
        const chartContainer = document.getElementById('candlestickChart');
        if (!chartContainer) return;

        state.chart = LightweightCharts.createChart(chartContainer, {
            width: chartContainer.clientWidth,
            height: chartContainer.clientHeight,
            layout: { background: { color: '#ffffff' }, textColor: '#1e293b' },
            grid: { vertLines: { color: '#e2e8f0' }, horzLines: { color: '#e2e8f0' } },
            crosshair: { mode: LightweightCharts.CrosshairMode.Normal },
            rightPriceScale: { borderColor: '#e2e8f0' },
            timeScale: { borderColor: '#e2e8f0', timeVisible: true, secondsVisible: false },
        });

        state.candlestickSeries = state.chart.addCandlestickSeries({
            upColor: '#10b981',
            downColor: '#ef4444',
            borderVisible: false,
            wickUpColor: '#10b981',
            wickDownColor: '#ef4444',
        });

        window.addEventListener('resize', () => {
            if (state.chart && chartContainer) {
                state.chart.applyOptions({ width: chartContainer.clientWidth, height: chartContainer.clientHeight });
            }
        });
    },

    setInitialData(data) {
        if (!state.candlestickSeries || !data.length) return;
        
        // 1. Deduplicate and strictly sort ascending to guarantee no crashes
        const uniqueDataMap = new Map();
        data.forEach(candle => uniqueDataMap.set(candle.time, candle));
        const sortedData = Array.from(uniqueDataMap.values()).sort((a, b) => a.time - b.time);
        
        try {
            state.candlestickSeries.setData(sortedData);
            // 2. Clone the last candle so we can safely update it
            state.currentCandle = { ...sortedData[sortedData.length - 1] };
        } catch (error) {
            console.error("Error setting initial chart data:", error);
        }
    },

    updateCandle(price) {
        if (!state.candlestickSeries || price === null || isNaN(price)) return;

        const now = Date.now();
        // Calculate the exact start time of the local current minute in seconds
        let time = Math.floor(now / 60000) * 60;

        if (state.currentCandle) {
            // CLOCK SYNC FIX: If local time is lagging behind Binance server time, 
            // force the time to match the active Binance candle to prevent backward time travel.
            if (time < state.currentCandle.time) {
                time = state.currentCandle.time;
            }

            if (time === state.currentCandle.time) {
                // Still in the same minute -> update the highs, lows, and close
                state.currentCandle.high = Math.max(state.currentCandle.high, price);
                state.currentCandle.low = Math.min(state.currentCandle.low, price);
                state.currentCandle.close = price;
            } else {
                // Time has advanced -> start a new candle, carrying over the previous close as the new open
                state.currentCandle = { 
                    time: time, 
                    open: state.currentCandle.close, 
                    high: Math.max(state.currentCandle.close, price), 
                    low: Math.min(state.currentCandle.close, price), 
                    close: price 
                };
            }
        } else {
            // Fallback if historical fetch failed entirely
            state.currentCandle = { time: time, open: price, high: price, low: price, close: price };
        }

        try {
            state.candlestickSeries.update(state.currentCandle);
        } catch (error) {
            console.error("Chart update error:", error);
        }
    },
};

const ui = {
    showLoading() {
        elements.loading.style.display = 'flex';
        elements.error.style.display = 'none';
        elements.coinHeader.style.display = 'none';
        elements.chartContainer.style.display = 'none';
        elements.marketStats.style.display = 'none';
    },

    hideLoading() {
        elements.loading.style.display = 'none';
    },

    showError(message) {
        elements.error.style.display = 'flex';
        elements.errorMessage.textContent = message;
        elements.loading.style.display = 'none';
        elements.coinHeader.style.display = 'none';
        elements.chartContainer.style.display = 'none';
        elements.marketStats.style.display = 'none';
    },

    hideError() {
        elements.error.style.display = 'none';
    },

    updateCoinHeader(coin) {
        const logoUrl = coin.nameid ? `${CONFIG.LOGO_CDN}/${coin.nameid}/standard.png` : '';
        elements.coinLogo.src = logoUrl;
        elements.coinLogo.alt = `${coin.name} logo`;
        elements.coinLogo.onerror = () => {
            elements.coinLogo.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Crect fill='%23e2e8f0' width='64' height='64'/%3E%3C/svg%3E";
        };
        elements.coinName.textContent = coin.name || '--';
        elements.coinSymbol.textContent = (coin.symbol || '--').toUpperCase();
        elements.coinHeader.style.display = 'flex';
    },

    updatePrice(price, change24h) {
        const num = parseFloat(change24h) || 0;
        const isPositive = num >= 0;
        elements.currentPrice.textContent = utils.formatCurrency(price);
        const changeClass = isPositive ? 'coin-header__change--positive' : num < 0 ? 'coin-header__change--negative' : 'coin-header__change--neutral';
        elements.priceChange.className = `coin-header__change ${changeClass}`;
        elements.changeIcon.textContent = isPositive ? '↑' : num < 0 ? '↓' : '→';
        elements.changePercentage.textContent = utils.formatPercentage(change24h);
    },

    updateMarketStats(coin) {
        elements.marketCap.textContent = utils.formatMarketCap(coin.market_cap_usd);
        elements.volume24h.textContent = utils.formatMarketCap(coin.volume24);
        elements.high24h.textContent = 'N/A';
        elements.low24h.textContent = 'N/A';
        elements.circulatingSupply.textContent = utils.formatSupply(coin.csupply, coin.symbol);
        elements.totalSupply.textContent = utils.formatSupply(coin.tsupply, coin.symbol) || 'N/A';
        elements.marketStats.style.display = 'grid';
    },
};

const app = {
    async loadInitialData() {
        try {
            state.isLoading = true;
            ui.showLoading();
            ui.hideError();

            state.coinId = utils.getUrlParameter('id');
            state.nameid = utils.getUrlParameter('nameid') || '';

            if (!state.coinId) {
                throw new Error('Coin ID not provided in URL');
            }

            const coinIdNum = parseInt(state.coinId, 10);
            if (isNaN(coinIdNum) || coinIdNum <= 0) {
                throw new Error(`Invalid coin ID: "${state.coinId}". Please go back and select a valid coin.`);
            }

            // 1. Fetch main coin info first
            const coinData = await api.fetchCoinData(state.coinId);
            if (!coinData || !coinData.id) {
                throw new Error(`Coin with ID "${state.coinId}" not found. Please go back and select a valid coin.`);
            }

            // 2. THE FIX: Hide the loading spinner and show the container BEFORE drawing the chart
            ui.hideLoading();
            elements.chartContainer.style.display = 'block';
            
            // 3. Init UI and Chart (now that the container has physical dimensions)
            chartManager.initChart();
            
            // 4. Load Historical Binance Data for the Graph
            if (coinData.symbol) {
                const klineData = await api.fetchBinanceKlines(coinData.symbol, '1m', CONFIG.MAX_CANDLES);
                if (klineData && klineData.length > 0) {
                    chartManager.setInitialData(klineData);
                }
            }

            // 5. Populate the rest of the UI
            ui.updateCoinHeader(coinData);
            ui.updatePrice(coinData.price_usd, coinData.percent_change_24h);
            ui.updateMarketStats(coinData);

            state.currentPrice = parseFloat(coinData.price_usd) || 0;
            state.previousPrice = state.currentPrice;

            if (state.currentPrice > 0) chartManager.updateCandle(state.currentPrice);

            state.isLoading = false;

            // 6. Start the polling
            setTimeout(() => app.startRealTimeUpdates(), 2000);
            
        } catch (error) {
            console.error('Error loading coin data:', error);
            ui.hideLoading();
            ui.showError(error.message || 'Failed to load cryptocurrency data. Please try again.');
            state.isLoading = false;
        }
    },

    async fetchLatestPrice() {
        if (state.isLoading || !state.coinId || state.inFlight) return;
        if (Date.now() < state.nextFetchAt) return;

        state.inFlight = true;
        try {
            const coinData = await api.fetchCoinData(state.coinId);
            if (coinData && coinData.price_usd !== undefined) {
                const newPrice = parseFloat(coinData.price_usd);
                const change24h = coinData.percent_change_24h || 0;

                ui.updatePrice(newPrice, change24h);
                chartManager.updateCandle(newPrice);

                // if (state.previousPrice !== null) {
                //     chartManager.updateChartColors(newPrice >= state.previousPrice);
                // }

                state.previousPrice = state.currentPrice;
                state.currentPrice = newPrice;
            }
            state.nextFetchAt = Date.now() + CONFIG.PRICE_POLL_INTERVAL;
        } catch (error) {
            state.nextFetchAt = Date.now() + CONFIG.PRICE_POLL_INTERVAL;
            console.error('Error fetching price:', error.message);
        } finally {
            state.inFlight = false;
        }
    },

    startRealTimeUpdates() {
        if (state.uiTimer) clearInterval(state.uiTimer);
        state.nextFetchAt = Date.now() + 2000;

        state.uiTimer = setInterval(() => {
            if (state.currentPrice !== null && state.currentPrice > 0) {
                chartManager.updateCandle(state.currentPrice);
            }
            app.fetchLatestPrice();
        }, CONFIG.UI_TICK_INTERVAL);
    },

    stopRealTimeUpdates() {
        if (state.uiTimer) clearInterval(state.uiTimer);
        state.uiTimer = null;
    },

    init() {
        elements.retryBtn.addEventListener('click', () => app.loadInitialData());
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) app.stopRealTimeUpdates();
            else app.startRealTimeUpdates();
        });
        window.addEventListener('beforeunload', () => app.stopRealTimeUpdates());
        app.loadInitialData();
    },
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => app.init());
} else {
    app.init();
}