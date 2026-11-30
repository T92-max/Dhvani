import { WeatherCity, WeatherReport } from '../types';

export const PRESET_CITIES: WeatherCity[] = [
  { nameEn: 'Bengaluru', nameKn: 'ಬೆಂಗಳೂರು', latitude: 12.9716, longitude: 77.5946 },
  { nameEn: 'Mysuru', nameKn: 'ಮೈಸೂರು', latitude: 12.2958, longitude: 76.6394 },
  { nameEn: 'Mangaluru', nameKn: 'ಮಂಗಳೂರು', latitude: 12.9141, longitude: 74.856 },
  { nameEn: 'Hubballi', nameKn: 'ಹುಬ್ಬಳ್ಳಿ', latitude: 15.3647, longitude: 75.124 },
  { nameEn: 'Shivamogga', nameKn: 'ಶಿವಮೊಗ್ಗ', latitude: 13.9299, longitude: 75.5681 },
  { nameEn: 'Chennai', nameKn: 'ಚೆನ್ನೈ', latitude: 13.0827, longitude: 80.2707 },
  { nameEn: 'Mumbai', nameKn: 'ಮುಂಬೈ', latitude: 19.076, longitude: 72.8777 },
];

export const DEFAULT_CITY: WeatherCity = PRESET_CITIES[0];

interface WmoMeta {
  emoji: string;
  conditionEn: string;
  conditionKn: string;
  summaryEn: string;
  summaryKn: string;
}

function interpretWmoCode(code: number, rainExpectedLater: boolean): WmoMeta {
  if (code === 0) {
    return rainExpectedLater
      ? {
          emoji: '⛅',
          conditionEn: 'Clear now, rain possible later',
          conditionKn: 'ಈಗ ಶುಭ್ರ, ನಂತರ ಮಳೆ ಸಾಧ್ಯತೆ',
          summaryEn: 'Clear skies right now, with light rain possible later today. Keep an umbrella handy.',
          summaryKn: 'ಈಗ ಆಕಾಶ ಶುಭ್ರವಾಗಿದೆ, ನಂತರ ಸ್ವಲ್ಪ ಮಳೆ ಬರಬಹುದು. ಛತ್ರಿ ಹತ್ತಿರ ಇಟ್ಟುಕೊಳ್ಳಿ.',
        }
      : {
          emoji: '☀️',
          conditionEn: 'Clear and sunny',
          conditionKn: 'ಬಿಸಿಲು ಮತ್ತು ಶುಭ್ರ',
          summaryEn: 'Clear and sunny weather today. Drink plenty of water if going out.',
          summaryKn: 'ಇಂದು ಶುಭ್ರ ಮತ್ತು ಬಿಸಿಲಿನ ವಾತಾವರಣ ಇದೆ. ಹೊರಗೆ ಹೋದರೆ ಸಾಕಷ್ಟು ನೀರು ಕುಡಿಯಿರಿ.',
        };
  }
  if (code >= 1 && code <= 3) {
    return rainExpectedLater
      ? {
          emoji: '🌦️',
          conditionEn: 'Partly cloudy, rain later',
          conditionKn: 'ಮೋಡಕವಿದ ವಾತಾವರಣ, ಮಳೆ ಸಾಧ್ಯತೆ',
          summaryEn: 'Partly cloudy now. Light rain is expected later today, so take an umbrella.',
          summaryKn: 'ಈಗ ಸ್ವಲ್ಪ ಮೋಡ ಇದೆ. ಇಂದು ನಂತರ ಮಳೆ ಬರಬಹುದು, ಛತ್ರಿ ತೆಗೆದುಕೊಂಡು ಹೋಗಿ.',
        }
      : {
          emoji: '⛅',
          conditionEn: 'Partly cloudy',
          conditionKn: 'ಸ್ವಲ್ಪ ಮೋಡ',
          summaryEn: 'Pleasant, partly cloudy weather today. Good for a gentle walk.',
          summaryKn: 'ಇಂದು ಹಿತವಾದ, ಸ್ವಲ್ಪ ಮೋಡಕವಿದ ವಾತಾವರಣ ಇದೆ. ನಡಿಗೆಗೆ ಒಳ್ಳೆಯ ಸಮಯ.',
        };
  }
  if (code === 45 || code === 48) {
    return {
      emoji: '🌫️',
      conditionEn: 'Foggy or misty',
      conditionKn: 'ಮಂಜು ಕವಿದಿದೆ',
      summaryEn: 'Misty and foggy outside. Walk carefully if you step out.',
      summaryKn: 'ಹೊರಗೆ ಮಂಜು ಕವಿದಿದೆ. ಹೊರಗೆ ಹೋಗುವಾಗ ಜಾಗರೂಕರಾಗಿ ನಡೆಯಿರಿ.',
    };
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return {
      emoji: '🌧️',
      conditionEn: 'Rainy',
      conditionKn: 'ಮಳೆ',
      summaryEn: 'Rain is falling or expected soon. Please take an umbrella and wear non-slip footwear.',
      summaryKn: 'ಮಳೆ ಬರುತ್ತಿದೆ ಅಥವಾ ಶೀಘ್ರದಲ್ಲೇ ಬರಬಹುದು. ದಯವಿಟ್ಟು ಛತ್ರಿ ತೆಗೆದುಕೊಂಡು ಹೋಗಿ.',
    };
  }
  if (code >= 95) {
    return {
      emoji: '⛈️',
      conditionEn: 'Thunderstorm',
      conditionKn: 'ಗುಡುಗು ಸಹಿತ ಮಳೆ',
      summaryEn: 'Thunderstorms are expected. It is safest to stay indoors right now.',
      summaryKn: 'ಗುಡುಗು ಸಹಿತ ಮಳೆ ಬರಬಹುದು. ಈಗ ಮನೆಯ ಒಳಗೇ ಇರುವುದು ಸುರಕ್ಷಿತ.',
    };
  }
  return {
    emoji: '🌤️',
    conditionEn: 'Mild weather',
    conditionKn: 'ಸಾಮಾನ್ಯ ಹವಾಮಾನ',
    summaryEn: 'Comfortable weather today.',
    summaryKn: 'ಇಂದು ಸಾಮಾನ್ಯ ಮತ್ತು ಹಿತವಾದ ಹವಾಮಾನ ಇದೆ.',
  };
}

function getDeviceCoordinates(timeoutMs = 3500): Promise<{ lat: number; lon: number } | null> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve(null);
      return;
    }
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, timeoutMs);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        }
      },
      () => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          resolve(null);
        }
      },
      { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 300_000 }
    );
  });
}

export async function fetchWeatherReport(defaultCity: WeatherCity = DEFAULT_CITY): Promise<WeatherReport> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      cityEn: defaultCity.nameEn,
      cityKn: defaultCity.nameKn,
      temperatureC: 26,
      weatherCode: 2,
      emoji: '⛅',
      conditionEn: 'Offline',
      conditionKn: 'ಇಂಟರ್ನೆಟ್ ಇಲ್ಲ',
      summaryEn: `You appear to be offline right now, so I couldn't fetch live weather for ${defaultCity.nameEn}. Please check again once connected.`,
      summaryKn: `ಈಗ ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಇಲ್ಲದ ಕಾರಣ ${defaultCity.nameKn} ಹವಾಮಾನ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಸಂಪರ್ಕ ಬಂದ ನಂತರ ಮತ್ತೆ ಕೇಳಿ.`,
      usedFallbackCity: true,
      fallbackReason: 'offline',
      isOffline: true,
    };
  }

  let lat = defaultCity.latitude;
  let lon = defaultCity.longitude;
  let cityEn = defaultCity.nameEn;
  let cityKn = defaultCity.nameKn;
  let usedFallbackCity = false;
  let fallbackReason: WeatherReport['fallbackReason'] = undefined;

  const coords = await getDeviceCoordinates(3200);
  if (coords) {
    lat = coords.lat;
    lon = coords.lon;
    // Check if coordinates are close to the configured default city (~35km)
    const distDeg = Math.hypot(lat - defaultCity.latitude, lon - defaultCity.longitude);
    if (distDeg > 0.35) {
      cityEn = 'Your Area';
      cityKn = 'ನಿಮ್ಮ ಪ್ರದೇಶ';
    }
  } else {
    usedFallbackCity = true;
    fallbackReason = 'location_denied';
  }

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
      `&current=temperature_2m,weather_code&hourly=precipitation_probability&forecast_days=1&timezone=auto`;

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`Weather API returned ${res.status}`);
    }

    const json = (await res.json()) as {
      current?: { temperature_2m?: number; weather_code?: number };
      hourly?: { precipitation_probability?: number[] };
    };

    const temp = Math.round(json.current?.temperature_2m ?? 26);
    const code = json.current?.weather_code ?? 1;
    const probs = json.hourly?.precipitation_probability ?? [];
    const currentHour = new Date().getHours();
    const upcomingProbs = probs.slice(currentHour, Math.min(probs.length, currentHour + 8));
    const rainExpectedLater = upcomingProbs.some((p) => p >= 45);

    const meta = interpretWmoCode(code, rainExpectedLater);

    return {
      cityEn,
      cityKn,
      temperatureC: temp,
      weatherCode: code,
      emoji: meta.emoji,
      conditionEn: meta.conditionEn,
      conditionKn: meta.conditionKn,
      summaryEn: meta.summaryEn,
      summaryKn: meta.summaryKn,
      usedFallbackCity,
      fallbackReason,
      isOffline: false,
    };
  } catch {
    return {
      cityEn: defaultCity.nameEn,
      cityKn: defaultCity.nameKn,
      temperatureC: 26,
      weatherCode: 2,
      emoji: '⛅',
      conditionEn: 'Weather unavailable',
      conditionKn: 'ಹವಾಮಾನ ಲಭ್ಯವಿಲ್ಲ',
      summaryEn: `I couldn't reach the weather service for ${defaultCity.nameEn} right now. Please try again in a moment.`,
      summaryKn: `ಈಗ ${defaultCity.nameKn} ಹವಾಮಾನ ಮಾಹಿತಿ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಕೇಳಿ.`,
      usedFallbackCity: true,
      fallbackReason: 'offline',
      isOffline: true,
    };
  }
}
