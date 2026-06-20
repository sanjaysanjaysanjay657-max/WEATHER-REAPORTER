/**
 * Weather Dashboard Application
 * Fetches and displays real-time weather data using OpenWeatherMap API
 * Demonstrates async/await, error handling, and DOM manipulation
 */

// Configuration
const CONFIG = {
    // Using OpenWeatherMap's free API
    BASE_URL: 'https://api.openweathermap.org/data/2.5/weather',
    // NOTE: You need to get a free API key from https://openweathermap.org/api
    API_KEY: 'demo', // Replace with your actual API key
    TIMEOUT: 10000, // 10 seconds
};

// DOM Elements
const elements = {
    cityInput: document.getElementById('cityInput'),
    searchBtn: document.getElementById('searchBtn'),
    weatherContainer: document.getElementById('weatherContainer'),
    loadingSpinner: document.getElementById('loadingSpinner'),
    errorContainer: document.getElementById('errorContainer'),
    errorText: document.getElementById('errorText'),
    retryBtn: document.getElementById('retryBtn'),
    
    // Weather display elements
    cityName: document.getElementById('cityName'),
    weatherDescription: document.getElementById('weatherDescription'),
    temperature: document.getElementById('temperature'),
    feelsLike: document.getElementById('feelsLike'),
    humidity: document.getElementById('humidity'),
    humidityProgress: document.getElementById('humidityProgress'),
    windSpeed: document.getElementById('windSpeed'),
    pressure: document.getElementById('pressure'),
    visibility: document.getElementById('visibility'),
    maxTemp: document.getElementById('maxTemp'),
    minTemp: document.getElementById('minTemp'),
    weatherIcon: document.getElementById('weatherIcon'),
    sunrise: document.getElementById('sunrise'),
    sunset: document.getElementById('sunset'),
    country: document.getElementById('country'),
    coordinates: document.getElementById('coordinates'),
};

// State management
let lastSearchedCity = '';

/**
 * Initialize event listeners
 * Sets up click handlers for search button and quick city buttons
 */
function initializeEventListeners() {
    elements.searchBtn.addEventListener('click', handleSearch);
    elements.cityInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    });

    elements.retryBtn.addEventListener('click', () => {
        if (lastSearchedCity) {
            fetchWeather(lastSearchedCity);
        }
    });

    // Quick city buttons
    document.querySelectorAll('.quick-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const city = btn.dataset.city;
            elements.cityInput.value = city;
            fetchWeather(city);
        });
    });
}

/**
 * Handle search button click and input validation
 */
function handleSearch() {
    const city = elements.cityInput.value.trim();
    
    if (!city) {
        showError('Please enter a city name');
        return;
    }

    if (city.length > 50) {
        showError('City name is too long');
        return;
    }

    fetchWeather(city);
}

/**
 * Fetch weather data from API using async/await
 * @param {string} city - City name to search for
 */
async function fetchWeather(city) {
    lastSearchedCity = city;

    try {
        // Show loading state
        showLoading(true);
        hideError();

        // Validate API key
        if (CONFIG.API_KEY === 'demo') {
            throw new Error(
                'Please set up your OpenWeatherMap API key. ' +
                'Visit https://openweathermap.org/api to get a free key, ' +
                'then replace "demo" in CONFIG.API_KEY'
            );
        }

        // Construct URL with query parameters
        const url = new URL(CONFIG.BASE_URL);
        url.searchParams.append('q', city);
        url.searchParams.append('appid', CONFIG.API_KEY);
        url.searchParams.append('units', 'metric'); // Use Celsius

        // Fetch with timeout
        const weatherData = await fetchWithTimeout(url.toString(), CONFIG.TIMEOUT);

        // Validate and parse response
        if (!weatherData) {
            throw new Error('No data received from server');
        }

        // Display weather data
        renderWeatherData(weatherData);
        showLoading(false);

    } catch (error) {
        showLoading(false);
        handleFetchError(error);
    }
}

/**
 * Fetch with timeout implementation
 * Provides custom timeout handling for fetch requests
 * @param {string} url - URL to fetch
 * @param {number} timeout - Timeout in milliseconds
 * @returns {Promise<Object>} Parsed JSON response
 */
async function fetchWithTimeout(url, timeout) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
        const response = await fetch(url, {
            signal: controller.signal,
            headers: {
                'Accept': 'application/json',
            }
        });

        // Handle non-200 responses
        if (!response.ok) {
            if (response.status === 404) {
                throw new Error(`City not found. Please check the spelling and try again.`);
            } else if (response.status === 401) {
                throw new Error('Invalid API key. Please check your configuration.');
            } else if (response.status === 429) {
                throw new Error('Too many requests. Please wait a moment and try again.');
            } else {
                throw new Error(`Weather service error: ${response.status} ${response.statusText}`);
            }
        }

        // Parse and return JSON
        const data = await response.json();
        
        // Validate required fields in response
        validateWeatherData(data);
        
        return data;

    } catch (error) {
        // Re-throw with appropriate message
        if (error.name === 'AbortError') {
            throw new Error(`Request timeout. Please check your internet connection and try again. (${timeout}ms)`);
        }
        throw error;
    } finally {
        // Clear timeout
        clearTimeout(timeoutId);
    }
}

/**
 * Validate that response contains required weather data
 * @param {Object} data - Weather data object from API
 */
function validateWeatherData(data) {
    const requiredFields = ['main', 'weather', 'sys', 'wind'];
    
    for (const field of requiredFields) {
        if (!data[field]) {
            throw new Error(`Invalid weather data: missing ${field} information`);
        }
    }

    if (!Array.isArray(data.weather) || data.weather.length === 0) {
        throw new Error('Invalid weather data: no weather conditions found');
    }
}

/**
 * Render weather data to the DOM
 * Processes nested JSON objects and updates UI elements
 * @param {Object} weatherData - Complete weather data object from API
 */
function renderWeatherData(weatherData) {
    try {
        // Extract nested data with safe navigation
        const { main, weather, sys, wind, clouds, visibility, coord, dt } = weatherData;
        const [weatherCondition] = weather;

        // Update main weather card
        elements.cityName.textContent = `${weatherData.name}, ${sys.country}`;
        elements.weatherDescription.textContent = weatherCondition.main;
        
        // Format temperature (round to 1 decimal)
        elements.temperature.textContent = Math.round(main.temp * 10) / 10;
        elements.feelsLike.textContent = Math.round(main.feels_like * 10) / 10;

        // Update weather metrics
        elements.humidity.textContent = `${main.humidity}%`;
        elements.humidityProgress.style.width = `${main.humidity}%`;
        
        elements.windSpeed.textContent = `${(wind.speed * 3.6).toFixed(1)} km/h`; // Convert m/s to km/h
        elements.pressure.textContent = `${main.pressure} hPa`;
        elements.visibility.textContent = `${(visibility / 1000).toFixed(1)} km`; // Convert meters to km
        
        elements.maxTemp.textContent = `${Math.round(main.temp_max)}°C`;
        elements.minTemp.textContent = `${Math.round(main.temp_min)}°C`;

        // Set weather icon from API
        const iconCode = weatherCondition.icon;
        elements.weatherIcon.src = `https://openweathermap.org/img/wn/${iconCode}@4x.png`;
        elements.weatherIcon.alt = weatherCondition.description;

        // Format and display time information
        elements.sunrise.textContent = formatTime(sys.sunrise);
        elements.sunset.textContent = formatTime(sys.sunset);
        elements.country.textContent = sys.country;
        elements.coordinates.textContent = `${coord.lat.toFixed(2)}°N, ${coord.lon.toFixed(2)}°E`;

        // Show weather container
        elements.weatherContainer.classList.remove('hidden');

    } catch (error) {
        throw new Error(`Error rendering weather data: ${error.message}`);
    }
}

/**
 * Convert Unix timestamp to readable time format
 * @param {number} timestamp - Unix timestamp in seconds
 * @returns {string} Formatted time string (HH:MM AM/PM)
 */
function formatTime(timestamp) {
    try {
        const date = new Date(timestamp * 1000);
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    } catch (error) {
        console.error('Error formatting time:', error);
        return 'N/A';
    }
}

/**
 * Handle fetch errors with user-friendly messages
 * @param {Error} error - Error object from fetch
 */
function handleFetchError(error) {
    console.error('Weather fetch error:', error);

    let userMessage = error.message;

    // Handle network errors
    if (error instanceof TypeError) {
        userMessage = 'Network error. Please check your internet connection.';
    }

    // Check for specific error patterns
    if (error.message.includes('fetch')) {
        userMessage = 'Unable to connect to weather service. Please try again later.';
    }

    showError(userMessage);
}

/**
 * Show error message to user
 * @param {string} message - Error message to display
 */
function showError(message) {
    elements.errorText.textContent = message;
    elements.errorContainer.classList.remove('hidden');
    elements.weatherContainer.classList.add('hidden');
}

/**
 * Hide error message
 */
function hideError() {
    elements.errorContainer.classList.add('hidden');
}

/**
 * Show or hide loading spinner
 * @param {boolean} show - Whether to show the spinner
 */
function showLoading(show) {
    if (show) {
        elements.loadingSpinner.classList.remove('hidden');
        elements.weatherContainer.classList.add('hidden');
        elements.errorContainer.classList.add('hidden');
    } else {
        elements.loadingSpinner.classList.add('hidden');
    }
}

/**
 * Initialize application when DOM is ready
 */
function initialize() {
    try {
        initializeEventListeners();
        console.log('Weather Dashboard initialized successfully');
    } catch (error) {
        console.error('Failed to initialize Weather Dashboard:', error);
    }
}

// Start the application when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
} else {
    initialize();
}

// Log setup instructions to console
console.log('%c🌤️ Weather Dashboard', 'font-size: 16px; font-weight: bold; color: #667eea;');
console.log('%cSetup Instructions:', 'font-size: 12px; font-weight: bold;');
console.log('1. Visit: https://openweathermap.org/api');
console.log('2. Sign up for a free account');
console.log('3. Get your API key from the account page');
console.log('4. Open app.js and replace CONFIG.API_KEY with your key');
console.log('%cExample: CONFIG.API_KEY = "your_api_key_here"', 'color: #48bb78;');
