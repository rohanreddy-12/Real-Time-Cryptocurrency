# Real-Time Cryptocurrency Dashboard

[![Netlify Status](https://img.shields.io/badge/Netlify-Deployed-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://real-cryptocurrency.netlify.app/)

A responsive web application that tracks real-time cryptocurrency prices and provides detailed, live-updating candlestick charts for individual coins. 

**🚀 [Live Demo: Try the Dashboard Here!](https://real-cryptocurrency.netlify.app/)**

## ✨ Features

* **Real-Time Dashboard**: View a dynamic grid of top cryptocurrencies with live prices, market cap, and 24-hour volume data.
* **Detailed Coin View**: Navigate to a dedicated page for individual coins to see in-depth market statistics like circulating supply and 24h highs/lows.
* **Live Candlestick Charts**: Integrates TradingView's Lightweight Charts library to display live, 1-minute interval candlestick data synchronized with current prices.
* **Auto-Refresh Functionality**: The main dashboard automatically updates market data every 60 seconds. The individual coin detail pages poll for price updates every 15 seconds and feature real-time chart UI ticks.
* **Visual Indicators**: Utilizes color-coded UI elements (green for positive changes, red for negative changes) and directional arrows to quickly communicate 24-hour price movements.
* **Responsive Design**: Built with a mobile-first approach using CSS Flexbox and Grid, ensuring the dashboard and charts adapt perfectly to desktop, tablet, and mobile screens.
* **Asynchronous Loading & Error Handling**: Employs JavaScript Promises for non-blocking data fetching, complete with loading spinners and graceful error states with retry buttons.

## 🛠️ Technologies & APIs Used

* **HTML5 & CSS3**: For semantic structure and responsive styling.
* **Vanilla JavaScript (ES6+)**: Handles all API integrations, state management, and DOM manipulation without heavy frontend frameworks.
* **CoinLore API**: A free public API used to fetch the main dashboard market data and individual coin statistics.
* **Binance API**: Used to fetch accurate historical K-line (candlestick) data for the live charts.
* **Lightweight Charts**: A fast, standalone charting library used to render the financial candlestick graphs.

## 📁 Project Structure

* `index.html`: The main dashboard structure.
* `styles.css`: CSS styling and responsive layout for the main dashboard.
* `script.js`: Core logic for fetching CoinLore data and rendering the dashboard cards.
* `coin-detail.html`: The structure for the individual cryptocurrency detail page.
* `coin-detail.css`: Specific styling for the chart container and detail metrics.
* `coin-detail.js`: Complex logic managing the Lightweight Chart rendering, Binance K-line data fetching, and clock synchronization for live candle updates.

## 🚀 Getting Started (Local Setup)

1. Clone or download the project files.
2. Open `index.html` in any modern web browser (Chrome, Firefox, Safari, Edge).
3. The dashboard will automatically load the top cryptocurrencies. 
4. Click the "Refresh" button to manually update the grid, or wait for the 60-second auto-refresh.
5. Click on any specific cryptocurrency card to navigate to its detailed chart view.



## 📁 Project Structure

```
Real-Time Cryptocurrency
├── coin-detail.css
├── coin-detail.html
├── coin-detail.js
├── index.html
├── script.js
└── styles.css
```

