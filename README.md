# Real-Time Cryptocurrency Dashboard

A responsive web dashboard that tracks real-time cryptocurrency prices using the CoinGecko Public API.

## Features

- **Real-Time Data**: Fetches live cryptocurrency market data from CoinGecko API
- **Asynchronous Loading**: Uses JavaScript Promises for non-blocking data fetching
- **Dynamic Rendering**: Automatically updates pricing cards with current market data
- **Color-Coded Indicators**: Visual indicators for 24-hour price changes (green for gains, red for losses)
- **Responsive Design**: Mobile-friendly layout using CSS Flexbox
- **Auto-Refresh**: Automatically updates data every 60 seconds
- **Error Handling**: Graceful error handling with retry functionality
- **Loading States**: Visual feedback during data fetching

## Technologies Used

- HTML5
- CSS3 (Flexbox for responsive layout)
- Vanilla JavaScript (ES6+)
- CoinGecko Public API

## Getting Started

1. Open `index.html` in a modern web browser
2. The dashboard will automatically load cryptocurrency data
3. Click the "Refresh" button to manually update data
4. Data refreshes automatically every 60 seconds

## Project Structure

```
Real-Time Cryptocurrency/
├── index.html      # Main HTML structure
├── styles.css      # CSS styling and responsive layout
├── script.js       # JavaScript logic and API integration
└── README.md       # Project documentation
```

## API Information

This project uses the [CoinGecko Public API](https://www.coingecko.com/en/api) which is free and doesn't require authentication for basic market data.

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Features Breakdown

### Asynchronous Data Fetching
- Uses `async/await` with Promises
- Non-blocking UI updates
- Error handling with try-catch blocks

### Dynamic DOM Manipulation
- Creates cryptocurrency cards dynamically
- Updates content without page reload
- Efficient rendering with minimal DOM operations

### Color-Coded Indicators
- Green background for positive 24h changes
- Red background for negative 24h changes
- Neutral gray for zero change
- Includes directional arrows (↑ ↓ →)

### Responsive Design
- Mobile-first approach
- Flexbox grid layout
- Adapts to different screen sizes
- Touch-friendly buttons

## License

This project is open source and available for educational purposes.
