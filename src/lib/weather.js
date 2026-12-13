const WMO = {
  0: ['Céu limpo', '☀️'],
  1: ['Quase limpo', '🌤️'],
  2: ['Parcialmente nublado', '⛅'],
  3: ['Nublado', '☁️'],
  45: ['Neblina', '🌫️'],
  48: ['Neblina', '🌫️'],
  51: ['Garoa leve', '🌦️'],
  53: ['Garoa', '🌦️'],
  55: ['Garoa forte', '🌦️'],
  61: ['Chuva leve', '🌧️'],
  63: ['Chuva', '🌧️'],
  65: ['Chuva forte', '🌧️'],
  71: ['Neve', '❄️'],
  73: ['Neve', '❄️'],
  75: ['Neve forte', '❄️'],
  80: ['Pancadas', '🌦️'],
  81: ['Pancadas', '🌦️'],
  82: ['Pancadas fortes', '⛈️'],
  95: ['Trovoada', '⛈️'],
  96: ['Trovoada', '⛈️'],
  99: ['Trovoada forte', '⛈️'],
}

export function wmo(code) {
  return WMO[code] || ['Tempo variável', '🌡️']
}

export function parseForecast(json) {
  const daily = json?.daily
  if (!daily?.time?.length) return null
  const out = {}
  daily.time.forEach((date, i) => {
    out[date] = {
      max: daily.temperature_2m_max?.[i] ?? null,
      min: daily.temperature_2m_min?.[i] ?? null,
      rain: daily.precipitation_probability_max?.[i] ?? null,
      code: daily.weather_code?.[i] ?? null,
      sunrise: daily.sunrise?.[i] || null,
      sunset: daily.sunset?.[i] || null,
    }
  })
  return out
}

const METEO_KEY = 'kombi-meteo-v1'
export const METEO_TTL = 3 * 60 * 60 * 1000

export function readMeteoCache(endpoint) {
  try {
    const raw = JSON.parse(localStorage.getItem(METEO_KEY) || 'null')
    if (!raw || raw.endpoint !== endpoint || !raw.daily) return null
    return raw
  } catch {
    return null
  }
}

export function writeMeteoCache(endpoint, daily) {
  try {
    localStorage.setItem(METEO_KEY, JSON.stringify({ endpoint, daily, at: Date.now() }))
  } catch {
    /* modo privado do navegador */
  }
}
