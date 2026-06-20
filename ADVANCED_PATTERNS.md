/**
 * ADVANCED PATTERNS & BEST PRACTICES
 * This file demonstrates advanced JavaScript patterns used in the Weather Dashboard
 * Reference these examples to understand and extend the application
 */

// ============================================================================
// 1. ASYNC/AWAIT PATTERNS
// ============================================================================

/**
 * Basic async/await pattern - Sequential execution
 */
async function basicAsyncPattern() {
    try {
        const data = await fetchData();
        const processed = await processData(data);
        return processed;
    } catch (error) {
        console.error('Error:', error.message);
    }
}

/**
 * Parallel execution using Promise.all()
 * Execute multiple async operations simultaneously
 */
async function parallelAsyncPattern(cities) {
    try {
        // Fetch weather for multiple cities in parallel
        const promises = cities.map(city => 
            fetchWeatherAPI(city).catch(err => ({
                city,
                error: err.message
            }))
        );
        
        const results = await Promise.all(promises);
        return results;
    } catch (error) {
        console.error('Parallel fetch failed:', error);
    }
}

/**
 * Race pattern - Complete when first promise resolves
 * Useful for timeouts
 */
async function fetchWithRaceTimeout(url, timeoutMs) {
    const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Timeout')), timeoutMs)
    );
    
    return Promise.race([fetch(url), timeoutPromise]);
}

/**
 * Advanced error handling with retry logic
 */
async function fetchWithRetry(url, maxAttempts = 3, delayMs = 1000) {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return await response.json();
        } catch (error) {
            console.log(`Attempt ${attempt} failed:`, error.message);
            
            if (attempt === maxAttempts) {
                throw error; // Final attempt failed
            }
            
            // Wait before retrying
            await new Promise(resolve => setTimeout(resolve, delayMs * attempt));
        }
    }
}

// ============================================================================
// 2. FETCH API BEST PRACTICES
// ============================================================================

/**
 * Complete fetch request with all best practices
 */
async function advancedFetch(url, options = {}) {
    const {
        method = 'GET',
        timeout = 5000,
        retries = 2,
        headers = {},
        onProgress = null,
    } = options;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
        const response = await fetch(url, {
            method,
            signal: controller.signal,
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                ...headers,
            },
        });

        // Check response status
        if (!response.ok) {
            throw new Error(
                `HTTP Error ${response.status}: ${response.statusText}`
            );
        }

        // Track progress if provided
        if (onProgress) {
            const contentLength = response.headers.get('content-length');
            let receivedLength = 0;
            const reader = response.body.getReader();
            
            const chunks = [];
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                
                chunks.push(value);
                receivedLength += value.length;
                onProgress(receivedLength, contentLength);
            }
        }

        return await response.json();

    } catch (error) {
        if (error.name === 'AbortError') {
            throw new Error('Request timeout');
        }
        throw error;

    } finally {
        clearTimeout(timeoutId);
    }
}

// ============================================================================
// 3. ERROR HANDLING STRATEGIES
// ============================================================================

/**
 * Custom error class for application-specific errors
 */
class WeatherAPIError extends Error {
    constructor(message, statusCode = null, originalError = null) {
        super(message);
        this.name = 'WeatherAPIError';
        this.statusCode = statusCode;
        this.originalError = originalError;
        this.timestamp = new Date();
    }

    toJSON() {
        return {
            name: this.name,
            message: this.message,
            statusCode: this.statusCode,
            timestamp: this.timestamp,
        };
    }
}

/**
 * Error handler with different strategies based on error type
 */
function handleError(error) {
    // Network errors
    if (error instanceof TypeError) {
        console.error('Network Error:', error.message);
        return 'Unable to connect. Check your internet connection.';
    }

    // Custom application errors
    if (error instanceof WeatherAPIError) {
        console.error('API Error:', error.statusCode, error.message);
        
        switch (error.statusCode) {
            case 404:
                return 'City not found. Please check the spelling.';
            case 401:
                return 'Invalid API key. Please check your configuration.';
            case 429:
                return 'Too many requests. Please wait a moment.';
            default:
                return error.message;
        }
    }

    // Timeout errors
    if (error.message.includes('timeout')) {
        console.error('Timeout Error:', error.message);
        return 'Request took too long. Please try again.';
    }

    // Generic error
    console.error('Unknown Error:', error);
    return 'An unexpected error occurred. Please try again.';
}

// ============================================================================
// 4. JSON PARSING & VALIDATION
// ============================================================================

/**
 * Safe JSON parser with validation
 */
function safeJsonParse(jsonString, schema = null) {
    try {
        const data = JSON.parse(jsonString);
        
        // Validate schema if provided
        if (schema) {
            validateSchema(data, schema);
        }
        
        return data;
    } catch (error) {
        if (error instanceof SyntaxError) {
            throw new Error(`Invalid JSON: ${error.message}`);
        }
        throw error;
    }
}

/**
 * Schema validation for nested objects
 */
function validateSchema(data, schema) {
    const errors = [];

    for (const [key, expectedType] of Object.entries(schema)) {
        if (!(key in data)) {
            errors.push(`Missing required field: ${key}`);
            continue;
        }

        const actualType = typeof data[key];
        if (actualType !== expectedType) {
            errors.push(
                `Field '${key}' should be ${expectedType}, ` +
                `got ${actualType}`
            );
        }
    }

    if (errors.length > 0) {
        throw new Error(`Validation failed:\n${errors.join('\n')}`);
    }
}

/**
 * Deep object access with fallback
 */
function getNestedValue(obj, path, defaultValue = null) {
    try {
        const value = path.split('.').reduce((current, prop) => {
            if (current === null || current === undefined) {
                return null;
            }
            return current[prop];
        }, obj);

        return value !== null && value !== undefined ? value : defaultValue;
    } catch (error) {
        console.warn(`Error accessing path "${path}":`, error.message);
        return defaultValue;
    }
}

// Usage example:
// const temp = getNestedValue(weatherData, 'main.temp', 'N/A');

// ============================================================================
// 5. DOM MANIPULATION BEST PRACTICES
// ============================================================================

/**
 * Efficient DOM update with document fragment
 */
function efficientDomUpdate(container, items, renderFn) {
    // Clear previous content
    container.innerHTML = '';

    // Create fragment (not added to DOM immediately)
    const fragment = document.createDocumentFragment();

    // Add items to fragment
    items.forEach(item => {
        const element = renderFn(item);
        fragment.appendChild(element);
    });

    // Add entire fragment to DOM (single reflow)
    container.appendChild(fragment);
}

/**
 * Debounced function to limit rapid calls
 */
function debounce(func, delay = 300) {
    let timeoutId;

    return function debounced(...args) {
        clearTimeout(timeoutId);
        
        timeoutId = setTimeout(() => {
            func.apply(this, args);
        }, delay);
    };
}

/**
 * Throttled function to limit call frequency
 */
function throttle(func, limit = 300) {
    let inThrottle;

    return function throttled(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => (inThrottle = false), limit);
        }
    };
}

// Usage:
// const debouncedSearch = debounce((query) => fetchWeather(query), 500);
// input.addEventListener('input', (e) => debouncedSearch(e.target.value));

// ============================================================================
// 6. CACHING STRATEGIES
// ============================================================================

/**
 * Simple cache implementation with expiration
 */
class WeatherCache {
    constructor(ttlMs = 60000) {
        this.cache = new Map();
        this.ttl = ttlMs;
    }

    set(key, value) {
        this.cache.set(key, {
            value,
            timestamp: Date.now(),
        });
    }

    get(key) {
        const item = this.cache.get(key);

        if (!item) return null;

        // Check if expired
        if (Date.now() - item.timestamp > this.ttl) {
            this.cache.delete(key);
            return null;
        }

        return item.value;
    }

    clear() {
        this.cache.clear();
    }
}

// Usage:
// const cache = new WeatherCache(5 * 60 * 1000); // 5 minutes
// cache.set('London', weatherData);
// const cached = cache.get('London');

// ============================================================================
// 7. ADVANCED ASYNC PATTERNS
// ============================================================================

/**
 * Generator function for async operations
 */
async function* fetchWeatherGenerator(cities) {
    for (const city of cities) {
        try {
            const data = await fetchWeatherAPI(city);
            yield { city, data, error: null };
        } catch (error) {
            yield { city, data: null, error: error.message };
        }
    }
}

// Usage:
// for await (const result of fetchWeatherGenerator(['London', 'Paris'])) {
//     console.log(result);
// }

/**
 * Promise.allSettled() - Wait for all promises to settle (resolve or reject)
 */
async function fetchMultipleCitiesWithFallback(cities) {
    const promises = cities.map(city => fetchWeatherAPI(city));
    const results = await Promise.allSettled(promises);

    return results.map((result, index) => ({
        city: cities[index],
        success: result.status === 'fulfilled',
        data: result.status === 'fulfilled' ? result.value : null,
        error: result.status === 'rejected' ? result.reason : null,
    }));
}

// ============================================================================
// 8. DATA TRANSFORMATION & FORMATTING
// ============================================================================

/**
 * Transform API response to application model
 */
function transformWeatherData(apiData) {
    return {
        city: apiData.name,
        country: apiData.sys.country,
        temperature: Math.round(apiData.main.temp),
        feelsLike: Math.round(apiData.main.feels_like),
        humidity: apiData.main.humidity,
        windSpeed: (apiData.wind.speed * 3.6).toFixed(1), // m/s to km/h
        pressure: apiData.main.pressure,
        description: apiData.weather[0].description,
        icon: apiData.weather[0].icon,
        sunrise: new Date(apiData.sys.sunrise * 1000),
        sunset: new Date(apiData.sys.sunset * 1000),
        coordinates: {
            latitude: apiData.coord.lat,
            longitude: apiData.coord.lon,
        },
    };
}

/**
 * Format data for display
 */
function formatWeatherDisplay(weatherData) {
    return {
        ...weatherData,
        sunrise: weatherData.sunrise.toLocaleTimeString(),
        sunset: weatherData.sunset.toLocaleTimeString(),
        coordinates: `${weatherData.coordinates.latitude.toFixed(2)}°, ` +
                     `${weatherData.coordinates.longitude.toFixed(2)}°`,
    };
}

// ============================================================================
// 9. PERFORMANCE OPTIMIZATION
// ============================================================================

/**
 * Lazy loading with Intersection Observer
 */
function setupLazyLoading(selector) {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                loadResource(entry.target);
                observer.unobserve(entry.target);
            }
        });
    });

    document.querySelectorAll(selector).forEach(element => {
        observer.observe(element);
    });
}

/**
 * Request animation frame for smooth animations
 */
function smoothUpdate(element, targetValue, duration = 1000) {
    const startTime = performance.now();
    const startValue = parseFloat(element.textContent) || 0;
    const difference = targetValue - startValue;

    function animate(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const currentValue = startValue + (difference * progress);

        element.textContent = currentValue.toFixed(1);

        if (progress < 1) {
            requestAnimationFrame(animate);
        }
    }

    requestAnimationFrame(animate);
}

// ============================================================================
// 10. TESTING HELPER FUNCTIONS
// ============================================================================

/**
 * Mock fetch for testing
 */
function mockFetch(response) {
    global.fetch = jest.fn(() =>
        Promise.resolve({
            ok: true,
            json: () => Promise.resolve(response),
        })
    );
}

/**
 * Unit test example
 */
function testWeatherParsing() {
    const mockData = {
        name: 'London',
        main: { temp: 15.5, humidity: 72 },
        weather: [{ description: 'cloudy' }],
    };

    const result = transformWeatherData(mockData);
    
    console.assert(result.city === 'London', 'City parsing failed');
    console.assert(result.temperature === 16, 'Temperature rounding failed');
    console.assert(result.humidity === 72, 'Humidity parsing failed');
    
    console.log('✓ Weather parsing tests passed');
}

// ============================================================================
// USAGE EXAMPLES & BEST PRACTICES SUMMARY
// ============================================================================

/**
 * SUMMARY OF BEST PRACTICES:
 * 
 * 1. ASYNC/AWAIT
 *    - Use async/await for readable asynchronous code
 *    - Use try/catch for error handling
 *    - Use Promise.all() for parallel operations
 *    - Use Promise.race() for timeout patterns
 * 
 * 2. FETCH API
 *    - Always check response.ok before processing
 *    - Use AbortController for timeout handling
 *    - Validate response data structure
 *    - Set appropriate headers
 * 
 * 3. ERROR HANDLING
 *    - Create custom error classes
 *    - Provide user-friendly error messages
 *    - Log errors for debugging
 *    - Implement retry logic when appropriate
 * 
 * 4. JSON & VALIDATION
 *    - Validate data structure before use
 *    - Use safe property access patterns
 *    - Provide default values for missing data
 *    - Document expected data structures
 * 
 * 5. DOM MANIPULATION
 *    - Minimize DOM reflows and repaints
 *    - Use document fragments for batch updates
 *    - Debounce/throttle frequent operations
 *    - Use textContent instead of innerHTML when possible
 * 
 * 6. PERFORMANCE
 *    - Cache API responses when appropriate
 *    - Implement lazy loading
 *    - Use requestAnimationFrame for animations
 *    - Minimize bundle size and dependencies
 * 
 * 7. TESTING
 *    - Write unit tests for critical functions
 *    - Mock external APIs in tests
 *    - Test error scenarios
 *    - Document test expectations
 */

export {
    basicAsyncPattern,
    parallelAsyncPattern,
    fetchWithRetry,
    advancedFetch,
    WeatherAPIError,
    handleError,
    safeJsonParse,
    validateSchema,
    getNestedValue,
    debounce,
    throttle,
    WeatherCache,
    transformWeatherData,
    formatWeatherDisplay,
};
