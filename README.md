# 🌤️ Weather Dashboard

A real-time weather dashboard application that demonstrates modern asynchronous JavaScript, REST API integration, comprehensive error handling, and dynamic DOM manipulation.

## Features

### ✨ Core Functionality
- **Real-time Weather Data**: Fetch live weather information using the OpenWeatherMap API
- **Async/Await**: Modern asynchronous JavaScript with proper error handling
- **Search Functionality**: Search weather by city name with input validation
- **Quick Access**: One-click weather lookup for popular cities (London, New York, Tokyo, Paris)
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices

### 📊 Weather Metrics Displayed
- **Temperature**: Current temperature and "feels like" temperature
- **Humidity**: With visual progress bar indicator
- **Wind Speed**: Converted from m/s to km/h for readability
- **Atmospheric Pressure**: In hectopascals (hPa)
- **Visibility**: Converted from meters to kilometers
- **Temperature Range**: Minimum and maximum temperatures
- **Sunrise/Sunset Times**: Formatted in user's local time
- **Location**: City name, country code, and precise coordinates

### 🛡️ Error Handling
- **Network Timeout**: Automatic abort after 10 seconds with clear messaging
- **API Errors**: Specific error messages for 404, 401, 429, and other HTTP errors
- **Input Validation**: City name length and empty input checks
- **Retry Mechanism**: Users can retry failed requests without page reload
- **Console Logging**: Detailed error logs for debugging

### 🎨 User Experience
- **Loading States**: Visual spinner while fetching data
- **Smooth Animations**: CSS transitions for all interactions
- **Visual Feedback**: Hover effects and state indicators
- **Accessibility**: ARIA labels and semantic HTML
- **Dark Theme**: Eye-friendly interface with gradient effects

## Project Structure

```
weather-dashboard/
├── index.html          # Main HTML file with semantic structure
├── styles.css          # Complete styling with animations and responsiveness
├── app.js              # Core JavaScript with async/await logic
└── README.md           # This file
```

## Getting Started

### Prerequisites
- Modern web browser (Chrome, Firefox, Safari, Edge)
- Internet connection
- Free OpenWeatherMap API key

### Setup Instructions

#### 1. Get API Key
1. Visit https://openweathermap.org/api
2. Click "Sign Up" and create a free account
3. Log in to your account
4. Navigate to "API keys" section
5. Copy your API key (usually named "Default")

#### 2. Configure Application
1. Open `app.js`
2. Find the `CONFIG` object at the top
3. Replace `API_KEY: 'demo'` with your actual API key:

```javascript
const CONFIG = {
    BASE_URL: 'https://api.openweathermap.org/data/2.5/weather',
    API_KEY: 'your_actual_api_key_here',  // Replace this
    TIMEOUT: 10000,
};
```

#### 3. Run the Application
1. Open `index.html` in your web browser
2. Enter a city name or click a quick city button
3. View real-time weather information

## Code Structure & Key Concepts

### Async/Await Implementation

```javascript
async function fetchWeather(city) {
    try {
        showLoading(true);
        const weatherData = await fetchWithTimeout(url, timeout);
        renderWeatherData(weatherData);
    } catch (error) {
        handleFetchError(error);
    }
}
```

### Error Handling Strategy

The application implements multi-level error handling:

```javascript
try {
    // Validate input
    // Make fetch request with timeout
    // Validate response
    // Parse JSON
    // Validate data structure
} catch (error) {
    // Handle specific error types
    // Provide user-friendly messages
}
```

### Fetch with Timeout

A custom implementation using AbortController:

```javascript
async function fetchWithTimeout(url, timeout) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    
    try {
        const response = await fetch(url, { signal: controller.signal });
        // Process response
    } finally {
        clearTimeout(timeoutId);
    }
}
```

### Dynamic JSON Parsing

The application safely accesses nested JSON properties:

```javascript
const { main, weather, sys, wind } = weatherData;
const [weatherCondition] = weather;

// Safe rendering of nested data
elements.temperature.textContent = Math.round(main.temp * 10) / 10;
elements.windSpeed.textContent = `${(wind.speed * 3.6).toFixed(1)} km/h`;
```

## Key JavaScript Features Used

### Modern JavaScript
- **Async/Await**: For clean, readable asynchronous code
- **Arrow Functions**: Concise function syntax
- **Destructuring**: Extract values from objects and arrays
- **Template Literals**: String interpolation
- **const/let**: Block-scoped variable declarations

### DOM Manipulation
- **querySelector**: Select DOM elements
- **classList**: Manage CSS classes dynamically
- **textContent**: Update text safely
- **setAttribute**: Set HTML attributes

### Error Handling
- **try/catch/finally**: Structured exception handling
- **Custom Error Messages**: User-friendly error strings
- **Error Validation**: Check response structure before processing

## API Response Structure

The OpenWeatherMap API returns nested JSON with this structure:

```json
{
  "name": "London",
  "main": {
    "temp": 15.5,
    "feels_like": 14.2,
    "temp_min": 12.1,
    "temp_max": 18.3,
    "humidity": 72,
    "pressure": 1013
  },
  "weather": [
    {
      "main": "Clouds",
      "description": "overcast clouds",
      "icon": "04d"
    }
  ],
  "wind": {
    "speed": 4.5
  },
  "sys": {
    "country": "GB",
    "sunrise": 1620000000,
    "sunset": 1620050000
  },
  "coord": {
    "lon": -0.1278,
    "lat": 51.5074
  }
}
```

## Troubleshooting

### "City not found" Error
- Check the spelling of the city name
- Try using the city's English name
- Some smaller cities may not be available in the API

### "Invalid API key" Error
- Verify you've replaced the demo key with your actual API key
- Check that you copied the entire key correctly
- API keys can take a few minutes to activate after creation

### "Request timeout" Error
- Check your internet connection
- Try again after a few seconds
- The OpenWeatherMap API might be experiencing issues

### No Data Displayed
- Open browser console (F12) to see error messages
- Check that your API key is valid and active
- Ensure you've entered a valid city name

## Performance Considerations

- **Timeout**: 10-second timeout prevents indefinite requests
- **Input Validation**: Prevents unnecessary API calls
- **Lazy Loading**: Weather icon loads from CDN on demand
- **Single State**: `lastSearchedCity` maintains context for retry

## Browser Compatibility

- ✅ Chrome 55+
- ✅ Firefox 52+
- ✅ Safari 10.1+
- ✅ Edge 15+
- ⚠️ IE 11 (not supported - uses modern ES6+ features)

## Extending the Application

### Add More Weather Metrics
The API provides additional data like:
- Cloudiness percentage
- Dew point
- UV index (with separate endpoint)
- Air pollution data

### Add Forecast Data
Use the 5-day forecast endpoint instead:
```
https://api.openweathermap.org/data/2.5/forecast
```

### Add Location Services
Use Geolocation API to auto-fetch user's location:
```javascript
navigator.geolocation.getCurrentPosition(position => {
    fetchByCoordinates(position.coords.latitude, position.coords.longitude);
});
```

### Add Local Storage
Persist user preferences and search history:
```javascript
localStorage.setItem('lastCity', city);
const lastCity = localStorage.getItem('lastCity');
```

## API Rate Limits

The free tier of OpenWeatherMap API has:
- 60 calls/minute
- 1,000,000 calls/month

For production use, consider upgrading to a paid plan.

## Learning Outcomes

By studying this project, you'll learn:
- ✅ Modern async/await patterns
- ✅ Comprehensive error handling strategies
- ✅ REST API integration
- ✅ DOM manipulation techniques
- ✅ JSON parsing and validation
- ✅ Responsive CSS design
- ✅ User experience best practices
- ✅ Accessible web development

## License

This project is provided as-is for educational purposes.

## Credits

- Weather data provided by [OpenWeatherMap](https://openweathermap.org/)
- Icons and imagery from OpenWeatherMap API
- Built with modern web standards

---

**Happy weather tracking! 🌤️⛈️🌈**

For questions or improvements, check the console logs and browser developer tools for detailed information about the application's behavior.
