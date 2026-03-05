// ===== KONFIGURASI API =====
const API_KEY = "3c6b072c8f75e71a894db2b784633fae";
const BASE_URL = "https://api.openweathermap.org/data/2.5";

// ===== STATE MANAGEMENT =====
let recentSearches = JSON.parse(localStorage.getItem("recentSearches")) || [];
let currentTheme = localStorage.getItem("theme") || "light";

// ===== DOM ELEMENTS =====
const elements = {
  searchInput: document.getElementById("searchInput"),
  searchBtn: document.getElementById("searchBtn"),
  themeToggle: document.getElementById("themeToggle"),
  refreshBtn: document.getElementById("refreshBtn"),
  weatherDisplay: document.getElementById("weatherDisplay"),
  loadingState: document.getElementById("loadingState"),
  errorState: document.getElementById("errorState"),
  emptyState: document.getElementById("emptyState"),
  recentItems: document.getElementById("recentItems"),
  cityName: document.getElementById("cityName"),
  dateTime: document.getElementById("dateTime"),
  weatherIcon: document.getElementById("weatherIcon"),
  temperature: document.getElementById("temperature"),
  weatherDesc: document.getElementById("weatherDesc"),
  humidity: document.getElementById("humidity"),
  windSpeed: document.getElementById("windSpeed"),
  pressure: document.getElementById("pressure"),
  forecastCards: document.getElementById("forecastCards"),
  errorMessage: document.getElementById("errorMessage"),
  retryBtn: document.getElementById("retryBtn"),
};

// ===== INITIALIZATION =====
document.addEventListener("DOMContentLoaded", () => {
  initializeTheme();
  loadRecentSearches();
  setupEventListeners();

  // Load last weather if exists
  const lastCity = recentSearches[0];
  if (lastCity) {
    getWeatherData(lastCity);
  }
});

// ===== EVENT LISTENERS =====
function setupEventListeners() {
  elements.searchBtn.addEventListener("click", handleSearch);
  elements.searchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") handleSearch();
  });
  elements.themeToggle.addEventListener("click", toggleTheme);
  elements.refreshBtn.addEventListener("click", refreshWeather);
  elements.retryBtn.addEventListener("click", () => {
    const lastCity = recentSearches[0];
    if (lastCity) getWeatherData(lastCity);
  });
}

// ===== THEME FUNCTIONS =====
function initializeTheme() {
  document.documentElement.setAttribute("data-theme", currentTheme);
  updateThemeIcon();
}

function toggleTheme() {
  currentTheme = currentTheme === "light" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", currentTheme);
  localStorage.setItem("theme", currentTheme);
  updateThemeIcon();
}

function updateThemeIcon() {
  const icon = elements.themeToggle.querySelector("i");
  icon.className = currentTheme === "light" ? "fas fa-moon" : "fas fa-sun";
}

// ===== SEARCH FUNCTIONS =====
async function handleSearch() {
  const city = elements.searchInput.value.trim();
  if (!city) {
    showError("Please enter a city name");
    return;
  }

  await getWeatherData(city);
}

async function getWeatherData(city) {
  showLoading();

  try {
    // Fetch current weather
    const weatherResponse = await fetch(
      `${BASE_URL}/weather?q=${city}&units=metric&appid=${API_KEY}&lang=en`, // Changed to English
    );

    if (!weatherResponse.ok) {
      throw new Error("City not found");
    }

    const weatherData = await weatherResponse.json();

    // Fetch forecast
    const forecastResponse = await fetch(
      `${BASE_URL}/forecast?q=${city}&units=metric&appid=${API_KEY}&lang=en`, // Changed to English
    );
    const forecastData = await forecastResponse.json();

    // Update UI
    updateCurrentWeather(weatherData);
    updateForecast(forecastData);
    addToRecentSearches(city);

    showWeatherDisplay();
  } catch (error) {
    showError(error.message);
  }
}

// ===== UI UPDATE FUNCTIONS =====
function updateCurrentWeather(data) {
  elements.cityName.textContent = `${data.name}, ${data.sys.country}`;
  elements.dateTime.textContent = formatDate(new Date());
  elements.temperature.textContent = Math.round(data.main.temp);
  elements.weatherDesc.textContent = data.weather[0].description;
  elements.weatherIcon.src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@4x.png`;
  elements.weatherIcon.alt = data.weather[0].description;

  elements.humidity.textContent = `${data.main.humidity}%`;
  elements.windSpeed.textContent = `${Math.round(data.wind.speed * 3.6)} km/h`;
  elements.pressure.textContent = `${data.main.pressure} hPa`;
}

function updateForecast(data) {
  // Get data every 24 hours (8 times per day)
  const dailyForecasts = data.list
    .filter((item, index) => index % 8 === 0)
    .slice(0, 5);

  elements.forecastCards.innerHTML = dailyForecasts
    .map(
      (forecast) => `
        <div class="forecast-card">
            <div class="forecast-day">${formatDay(forecast.dt_txt)}</div>
            <div class="forecast-icon">
                <img src="https://openweathermap.org/img/wn/${forecast.weather[0].icon}.png" alt="${forecast.weather[0].description}">
            </div>
            <div class="forecast-temp">${Math.round(forecast.main.temp)}°C</div>
            <div class="forecast-desc">${forecast.weather[0].description}</div>
        </div>
    `,
    )
    .join("");
}

// ===== HELPER FUNCTIONS =====
function formatDate(date) {
  const options = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  };
  return date.toLocaleDateString("en-US", options); // Changed to English
}

function formatDay(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", { weekday: "short" }); // Changed to English
}

// ===== RECENT SEARCHES =====
function addToRecentSearches(city) {
  // Remove if already exists
  recentSearches = recentSearches.filter(
    (item) => item.toLowerCase() !== city.toLowerCase(),
  );

  // Add to beginning of array
  recentSearches.unshift(city);

  // Limit to last 5 searches
  if (recentSearches.length > 5) {
    recentSearches.pop();
  }

  // Save to localStorage
  localStorage.setItem("recentSearches", JSON.stringify(recentSearches));

  // Update display
  loadRecentSearches();
}

function loadRecentSearches() {
  if (recentSearches.length === 0) {
    elements.recentItems.innerHTML =
      '<span class="recent-item">No recent searches</span>'; // Changed to English
    return;
  }

  elements.recentItems.innerHTML = recentSearches
    .map(
      (city) => `
        <span class="recent-item" onclick="window.getWeatherData('${city}')">${city}</span>
    `,
    )
    .join("");
}

// Expose function to global for onclick
window.getWeatherData = getWeatherData;

// ===== UI STATE FUNCTIONS =====
function showLoading() {
  elements.weatherDisplay.style.display = "none";
  elements.errorState.style.display = "none";
  elements.emptyState.style.display = "none";
  elements.loadingState.style.display = "block";
}

function showWeatherDisplay() {
  elements.loadingState.style.display = "none";
  elements.errorState.style.display = "none";
  elements.emptyState.style.display = "none";
  elements.weatherDisplay.style.display = "flex";
}

function showError(message) {
  elements.loadingState.style.display = "none";
  elements.weatherDisplay.style.display = "none";
  elements.errorState.style.display = "none";
  elements.emptyState.style.display = "none";
  elements.errorState.style.display = "block";
  elements.errorMessage.textContent = message;
}

function refreshWeather() {
  const lastCity = recentSearches[0];
  if (lastCity) {
    getWeatherData(lastCity);
  } else {
    showError("No weather data available"); // Changed to English
  }
}

// ===== AUTO REFRESH (every 10 minutes) =====
setInterval(() => {
  const lastCity = recentSearches[0];
  if (lastCity && elements.weatherDisplay.style.display === "flex") {
    getWeatherData(lastCity);
  }
}, 600000); // 10 minutes
