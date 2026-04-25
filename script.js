const defaultCity = "Hyderabad";
const degreeSymbol = String.fromCharCode(176);

const elements = {
  condition: document.getElementById("condition"),
  description: document.getElementById("description"),
  details: document.getElementById("details"),
  temperature: document.getElementById("temperature"),
  location: document.getElementById("location"),
  feelsLike: document.getElementById("feels-like"),
  weatherStatus: document.getElementById("weather-status"),
  wind: document.getElementById("wind"),
  sunrise: document.getElementById("sunrise"),
  sunset: document.getElementById("sunset"),
  dateTime: document.getElementById("date-time"),
  errorMessage: document.getElementById("error-message"),
  forecastContainer: document.getElementById("forecast-container"),
  forecastCurvePath: document.getElementById("forecast-curve-path"),
  searchModal: document.getElementById("search-modal"),
  searchInput: document.getElementById("search-input"),
  windBars: Array.from(document.querySelectorAll("#wind-bars .bar")),
  windWave: document.getElementById("wind-wave")
};

const weatherCodes = {
  0: { label: "Clear", icon: "fa-sun", theme: "clear" },
  1: { label: "Mainly clear", icon: "fa-cloud-sun", theme: "clear" },
  2: { label: "Partly cloudy", icon: "fa-cloud-sun", theme: "clouds" },
  3: { label: "Overcast", icon: "fa-cloud", theme: "clouds" },
  45: { label: "Fog", icon: "fa-smog", theme: "mist" },
  48: { label: "Depositing rime fog", icon: "fa-smog", theme: "mist" },
  51: { label: "Light drizzle", icon: "fa-cloud-rain", theme: "rain" },
  53: { label: "Moderate drizzle", icon: "fa-cloud-rain", theme: "rain" },
  55: { label: "Dense drizzle", icon: "fa-cloud-rain", theme: "rain" },
  56: { label: "Freezing drizzle", icon: "fa-cloud-rain", theme: "rain" },
  57: { label: "Dense freezing drizzle", icon: "fa-cloud-rain", theme: "rain" },
  61: { label: "Slight rain", icon: "fa-cloud-showers-heavy", theme: "rain" },
  63: { label: "Moderate rain", icon: "fa-cloud-showers-heavy", theme: "rain" },
  65: { label: "Heavy rain", icon: "fa-cloud-showers-heavy", theme: "rain" },
  66: { label: "Freezing rain", icon: "fa-cloud-rain", theme: "rain" },
  67: { label: "Heavy freezing rain", icon: "fa-cloud-rain", theme: "rain" },
  71: { label: "Slight snow", icon: "fa-snowflake", theme: "snow" },
  73: { label: "Moderate snow", icon: "fa-snowflake", theme: "snow" },
  75: { label: "Heavy snow", icon: "fa-snowflake", theme: "snow" },
  77: { label: "Snow grains", icon: "fa-snowflake", theme: "snow" },
  80: { label: "Rain showers", icon: "fa-cloud-showers-heavy", theme: "rain" },
  81: { label: "Moderate rain showers", icon: "fa-cloud-showers-heavy", theme: "rain" },
  82: { label: "Violent rain showers", icon: "fa-cloud-showers-heavy", theme: "storm" },
  85: { label: "Snow showers", icon: "fa-snowflake", theme: "snow" },
  86: { label: "Heavy snow showers", icon: "fa-snowflake", theme: "snow" },
  95: { label: "Thunderstorm", icon: "fa-bolt", theme: "storm" },
  96: { label: "Thunderstorm with hail", icon: "fa-cloud-bolt", theme: "storm" },
  99: { label: "Heavy thunderstorm with hail", icon: "fa-cloud-bolt", theme: "storm" }
};

function updateDateTime() {
  elements.dateTime.textContent = new Date().toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function setError(message) {
  elements.errorMessage.hidden = false;
  elements.errorMessage.textContent = message;
}

function clearError() {
  elements.errorMessage.hidden = true;
  elements.errorMessage.textContent = "";
}

function openSearchModal() {
  elements.searchModal.hidden = false;
  elements.searchInput.focus();
}

function closeSearchModal() {
  elements.searchModal.hidden = true;
  elements.searchInput.value = "";
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Unable to load weather data right now.");
  }

  return response.json();
}

function getWeatherMeta(code) {
  return weatherCodes[code] || { label: "Weather update", icon: "fa-cloud", theme: "clear" };
}

function formatTime(value) {
  if (!value) {
    return "--";
  }

  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function setTheme(themeName) {
  document.body.dataset.theme = themeName;
}

function buildCurvePath(values) {
  if (!values.length) {
    return "M0,155 C120,85 240,195 370,135 C500,75 650,180 780,120 C865,85 935,115 1000,95";
  }

  const maxTemp = Math.max(...values);
  const minTemp = Math.min(...values);
  const range = Math.max(maxTemp - minTemp, 1);
  const step = 1000 / Math.max(values.length - 1, 1);
  const points = values.map((value, index) => {
    const x = index * step;
    const y = 160 - ((value - minTemp) / range) * 78;
    return { x, y };
  });

  let path = `M${points[0].x},${points[0].y}`;

  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    const controlX = current.x + step / 2;
    path += ` C${controlX},${current.y} ${controlX},${next.y} ${next.x},${next.y}`;
  }

  return path;
}

function updateWindVisuals(speed) {
  const normalizedSpeed = Math.max(8, Math.min(speed, 42));
  const peaks = elements.windBars.map((bar, index) => {
    const waveOffset = Math.sin((index + normalizedSpeed / 5) * 0.85);
    const height = Math.max(18, Math.min(84, 26 + normalizedSpeed * 1.25 + waveOffset * 16));
    bar.style.height = `${height}px`;
    bar.classList.toggle("highlight", index % 4 === Math.round(normalizedSpeed) % 4 || height > 66);
    return height;
  });

  const points = peaks.map((height, index) => {
    const x = index * (200 / (peaks.length - 1));
    const y = 58 - height * 0.45;
    return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
  });

  elements.windWave.setAttribute("d", points.join(" "));
}

function setActiveForecast(button) {
  document.querySelectorAll(".forecast-icon-btn").forEach((item) => {
    item.classList.toggle("is-active", item === button);
  });
}

function renderForecast(daily) {
  const items = daily.time.slice(0, 5).map((day, index) => ({
    dayLabel: new Date(day).toLocaleDateString("en-IN", { weekday: "short" }),
    temp: Math.round(daily.temperature_2m_max[index]),
    code: daily.weather_code[index]
  }));

  elements.forecastCurvePath.setAttribute("d", buildCurvePath(items.map((item) => item.temp)));
  elements.forecastContainer.innerHTML = "";

  items.forEach((item, index) => {
    const meta = getWeatherMeta(item.code);
    const left = items.length === 1 ? 50 : index * (100 / (items.length - 1));
    const tempValues = items.map((entry) => entry.temp);
    const maxTemp = Math.max(...tempValues);
    const minTemp = Math.min(...tempValues);
    const range = Math.max(maxTemp - minTemp, 1);
    const top = 126 - ((item.temp - minTemp) / range) * 58;

    const forecastCard = document.createElement("article");
    forecastCard.className = "forecast-day";
    forecastCard.style.left = `${left}%`;
    forecastCard.style.top = `${top}px`;
    forecastCard.innerHTML = `
      <span class="day">${item.dayLabel}</span>
      <button class="forecast-icon-btn ${index === 0 ? "is-active" : ""}" type="button" aria-label="${item.dayLabel} forecast ${item.temp} degrees">
        <i class="fa-solid ${meta.icon}"></i>
      </button>
      <div class="temp">${item.temp}&deg;C</div>
    `;

    const button = forecastCard.querySelector(".forecast-icon-btn");
    button.addEventListener("click", () => setActiveForecast(button));
    elements.forecastContainer.appendChild(forecastCard);
  });
}

function updateWeatherUI(weatherData, cityLabel) {
  const current = weatherData.current;
  const daily = weatherData.daily;
  const meta = getWeatherMeta(current.weather_code);

  setTheme(meta.theme);
  elements.condition.textContent = meta.label;
  elements.description.textContent = `Weather report for ${cityLabel}`;
  elements.details.textContent = `Humidity ${current.relative_humidity_2m}% | Pressure ${current.surface_pressure} hPa`;
  elements.temperature.innerHTML = `${Math.round(current.temperature_2m)}&deg;C`;
  elements.location.innerHTML = `<i class="fa-solid fa-location-dot"></i><span>${cityLabel}</span>`;
  elements.feelsLike.textContent = `${Math.round(current.apparent_temperature)}${degreeSymbol}C`;
  elements.wind.textContent = `${Math.round(current.wind_speed_10m)}`;
  elements.sunrise.textContent = `Sunrise: ${formatTime(daily.sunrise[0])}`;
  elements.sunset.textContent = `Sunset: ${formatTime(daily.sunset[0])}`;
  elements.weatherStatus.textContent = "Current weather";
  updateDateTime();
  updateWindVisuals(current.wind_speed_10m);
  renderForecast(daily);
}

async function geocodeCity(city) {
  const trimmedCity = city.trim();
  if (!trimmedCity) {
    throw new Error("Please enter a city name.");
  }

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmedCity)}&count=1&language=en&format=json`;
  const data = await fetchJson(url);

  if (!data.results || !data.results.length) {
    throw new Error("City not found. Try another city name.");
  }

  return data.results[0];
}

async function reverseGeocode(lat, lon) {
  const url = `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${lat}&longitude=${lon}&language=en&format=json`;
  const data = await fetchJson(url);

  if (!data.results || !data.results.length) {
    return "Current location";
  }

  const place = data.results[0];
  return [place.name, place.country].filter(Boolean).join(", ");
}

async function detectLocationByIp() {
  const data = await fetchJson("https://ipapi.co/json/");

  if (typeof data.latitude !== "number" || typeof data.longitude !== "number") {
    throw new Error("Unable to detect your location automatically.");
  }

  return {
    latitude: data.latitude,
    longitude: data.longitude,
    label: [data.city, data.country_name].filter(Boolean).join(", ") || "Current location"
  };
}

async function fetchWeather(lat, lon, timezone) {
  const params = [
    `latitude=${lat}`,
    `longitude=${lon}`,
    `timezone=${encodeURIComponent(timezone || "auto")}`,
    "current=temperature_2m,apparent_temperature,relative_humidity_2m,surface_pressure,weather_code,wind_speed_10m",
    "daily=weather_code,temperature_2m_max,sunrise,sunset"
  ].join("&");

  return fetchJson(`https://api.open-meteo.com/v1/forecast?${params}`);
}

async function loadLocationFromCoordinates(lat, lon, label) {
  const [resolvedLabel, weatherData] = await Promise.all([
    label ? Promise.resolve(label) : reverseGeocode(lat, lon),
    fetchWeather(lat, lon, "auto")
  ]);

  updateWeatherUI(weatherData, resolvedLabel);
}

async function loadCityWeather(city) {
  try {
    clearError();
    elements.weatherStatus.textContent = "Loading weather";
    const place = await geocodeCity(city);
    const cityLabel = [place.name, place.country].filter(Boolean).join(", ");
    const weatherData = await fetchWeather(place.latitude, place.longitude, place.timezone || "auto");
    updateWeatherUI(weatherData, cityLabel);
    closeSearchModal();
  } catch (error) {
    setError(error.message || "Could not load weather for that city.");
    elements.weatherStatus.textContent = "Current weather";
  }
}

async function loadCurrentLocationWeather() {
  clearError();
  elements.weatherStatus.textContent = "Detecting your location";

  if (!navigator.geolocation) {
    try {
      const ipLocation = await detectLocationByIp();
      await loadLocationFromCoordinates(ipLocation.latitude, ipLocation.longitude, ipLocation.label);
    } catch (error) {
      setError(error.message || "Could not load weather for your location.");
      elements.weatherStatus.textContent = "Current weather";
    }
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        await loadLocationFromCoordinates(latitude, longitude);
      } catch (error) {
        setError(error.message || "Could not load weather for your location.");
        elements.weatherStatus.textContent = "Current weather";
      }
    },
    async () => {
      try {
        const ipLocation = await detectLocationByIp();
        await loadLocationFromCoordinates(ipLocation.latitude, ipLocation.longitude, ipLocation.label);
      } catch (error) {
        setError("Location access was denied, and automatic fallback also failed.");
        elements.weatherStatus.textContent = "Current weather";
      }
    }
  );
}

document.getElementById("nav-home").addEventListener("click", () => {
  loadCityWeather(defaultCity);
});

document.getElementById("nav-search").addEventListener("click", openSearchModal);
document.getElementById("nav-location").addEventListener("click", loadCurrentLocationWeather);
document.getElementById("close-search").addEventListener("click", closeSearchModal);

document.getElementById("search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  loadCityWeather(elements.searchInput.value);
});

elements.searchModal.addEventListener("click", (event) => {
  if (event.target === elements.searchModal) {
    closeSearchModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !elements.searchModal.hidden) {
    closeSearchModal();
  }
});

updateDateTime();
setInterval(updateDateTime, 60000);
updateWindVisuals(12);
loadCityWeather(defaultCity);
