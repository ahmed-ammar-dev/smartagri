const axios = require('axios');
const pool = require('../config/database');

const OPENWEATHER_BASE = 'https://api.openweathermap.org/data/2.5';
const CACHE_TTL_MINUTES = 30; // Cache météo pour 30 minutes

// ==================== CACHE MÉTÉO ====================
async function getCachedWeather(lat, lon, type) {
  try {
    const result = await pool.query(
      `SELECT data, cached_at FROM meteo_cache 
       WHERE latitude = $1 AND longitude = $2 AND type = $3 
       AND cached_at > NOW() - INTERVAL '${CACHE_TTL_MINUTES} minutes'
       ORDER BY cached_at DESC LIMIT 1`,
      [lat, lon, type]
    );
    if (result.rows.length > 0) {
      return result.rows[0].data;
    }
    return null;
  } catch (e) { return null; }
}

async function setCacheWeather(lat, lon, type, data) {
  try {
    // Supprimer les anciens caches pour ces coordonnées
    await pool.query(
      'DELETE FROM meteo_cache WHERE latitude = $1 AND longitude = $2 AND type = $3',
      [lat, lon, type]
    );
    await pool.query(
      'INSERT INTO meteo_cache (latitude, longitude, type, data) VALUES ($1, $2, $3, $4)',
      [lat, lon, type, JSON.stringify(data)]
    );
  } catch (e) { console.error('Cache write error:', e.message); }
}

// ==================== STOCKAGE ALERTES EN BDD ====================
async function storeAlert(alert, userId) {
  try {
    await pool.query(
      `INSERT INTO alertes_meteo (type_alerte, niveau, message, temperature, id_parcelle, id_utilisateur)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [alert.type, alert.severity, alert.message, alert.temperature, alert.parcelle_id, userId]
    );
  } catch (e) { console.error('Alert store error:', e.message); }
}

// GET - Météo actuelle pour une parcelle (avec cache)
exports.getCurrentWeather = async (req, res) => {
  try {
    const parcelle = await pool.query(
      'SELECT latitude, longitude, nom FROM parcelles WHERE id = $1 AND id_utilisateur = $2',
      [req.params.parcelleId, req.user.id]
    );
    if (parcelle.rows.length === 0) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }

    const { latitude, longitude, nom } = parcelle.rows[0];
    if (!latitude || !longitude) {
      return res.status(400).json({ message: 'Coordonnées GPS manquantes pour cette parcelle.' });
    }

    // Vérifier le cache
    const cached = await getCachedWeather(latitude, longitude, 'current');
    if (cached) {
      return res.json({ ...cached, parcelle: nom, from_cache: true });
    }

    const apiKey = process.env.OPENWEATHER_API_KEY;
    const response = await axios.get(`${OPENWEATHER_BASE}/weather`, {
      params: { lat: latitude, lon: longitude, appid: apiKey, units: 'metric', lang: 'fr' }
    });

    const data = response.data;
    const result = {
      parcelle: nom,
      temperature: data.main.temp,
      feels_like: data.main.feels_like,
      humidity: data.main.humidity,
      description: data.weather[0].description,
      icon: data.weather[0].icon,
      wind_speed: data.wind.speed,
      pressure: data.main.pressure
    };

    // Mettre en cache
    await setCacheWeather(latitude, longitude, 'current', result);

    res.json(result);
  } catch (error) {
    console.error('Weather API error:', error.message);
    res.status(500).json({ message: 'Erreur lors de la récupération des données météo.' });
  }
};

// GET - Prévisions 5 jours pour une parcelle (avec cache)
exports.getForecast = async (req, res) => {
  try {
    const parcelle = await pool.query(
      'SELECT latitude, longitude, nom FROM parcelles WHERE id = $1 AND id_utilisateur = $2',
      [req.params.parcelleId, req.user.id]
    );
    if (parcelle.rows.length === 0) {
      return res.status(404).json({ message: 'Parcelle non trouvée.' });
    }

    const { latitude, longitude, nom } = parcelle.rows[0];
    if (!latitude || !longitude) {
      return res.status(400).json({ message: 'Coordonnées GPS manquantes.' });
    }

    // Vérifier le cache
    const cached = await getCachedWeather(latitude, longitude, 'forecast');
    if (cached) {
      return res.json({ parcelle: nom, forecasts: cached, from_cache: true });
    }

    const apiKey = process.env.OPENWEATHER_API_KEY;
    const response = await axios.get(`${OPENWEATHER_BASE}/forecast`, {
      params: { lat: latitude, lon: longitude, appid: apiKey, units: 'metric', lang: 'fr' }
    });

    const dailyForecasts = {};
    response.data.list.forEach(item => {
      const date = item.dt_txt.split(' ')[0];
      if (!dailyForecasts[date]) {
        dailyForecasts[date] = {
          date, temp_min: item.main.temp_min, temp_max: item.main.temp_max,
          description: item.weather[0].description, icon: item.weather[0].icon, humidity: item.main.humidity
        };
      } else {
        dailyForecasts[date].temp_min = Math.min(dailyForecasts[date].temp_min, item.main.temp_min);
        dailyForecasts[date].temp_max = Math.max(dailyForecasts[date].temp_max, item.main.temp_max);
      }
    });

    const forecasts = Object.values(dailyForecasts).slice(0, 5);

    // Mettre en cache
    await setCacheWeather(latitude, longitude, 'forecast', forecasts);

    res.json({ parcelle: nom, forecasts });
  } catch (error) {
    console.error('Forecast API error:', error.message);
    res.status(500).json({ message: 'Erreur lors de la récupération des prévisions.' });
  }
};

// GET - Alertes météo pour toutes les parcelles (avec stockage en BDD)
exports.getAlerts = async (req, res) => {
  try {
    const parcelles = await pool.query(
      'SELECT id, nom, latitude, longitude FROM parcelles WHERE id_utilisateur = $1 AND latitude IS NOT NULL AND longitude IS NOT NULL',
      [req.user.id]
    );

    if (parcelles.rows.length === 0) {
      return res.json({ alerts: [], message: 'Aucune parcelle avec coordonnées GPS.' });
    }

    const apiKey = process.env.OPENWEATHER_API_KEY;
    const alerts = [];

    for (const parcelle of parcelles.rows) {
      try {
        // Vérifier le cache d'abord
        let weatherData = await getCachedWeather(parcelle.latitude, parcelle.longitude, 'current');
        
        if (!weatherData) {
          const response = await axios.get(`${OPENWEATHER_BASE}/weather`, {
            params: { lat: parcelle.latitude, lon: parcelle.longitude, appid: apiKey, units: 'metric', lang: 'fr' }
          });
          weatherData = {
            temperature: response.data.main.temp,
            weather_main: response.data.weather[0].main,
            description: response.data.weather[0].description
          };
          await setCacheWeather(parcelle.latitude, parcelle.longitude, 'current', {
            ...weatherData, parcelle: parcelle.nom, humidity: response.data.main.humidity,
            wind_speed: response.data.wind.speed, pressure: response.data.main.pressure,
            icon: response.data.weather[0].icon, feels_like: response.data.main.feels_like
          });
        }

        const temp = weatherData.temperature;
        const weatherMain = weatherData.weather_main || '';

        // Alerte gel (< 2°C)
        if (temp <= 2) {
          const alert = { parcelle_id: parcelle.id, parcelle_nom: parcelle.nom, type: 'gel', severity: 'danger',
            message: `⚠️ Risque de gel sur "${parcelle.nom}" — Température : ${temp}°C`, temperature: temp };
          alerts.push(alert);
          await storeAlert(alert, req.user.id);
        }

        // Alerte canicule (> 40°C)
        if (temp >= 40) {
          const alert = { parcelle_id: parcelle.id, parcelle_nom: parcelle.nom, type: 'canicule', severity: 'danger',
            message: `🔥 Alerte canicule sur "${parcelle.nom}" — Température : ${temp}°C`, temperature: temp };
          alerts.push(alert);
          await storeAlert(alert, req.user.id);
        }

        // Alerte chaleur (> 35°C)
        if (temp >= 35 && temp < 40) {
          const alert = { parcelle_id: parcelle.id, parcelle_nom: parcelle.nom, type: 'chaleur', severity: 'warning',
            message: `☀️ Forte chaleur sur "${parcelle.nom}" — Température : ${temp}°C`, temperature: temp };
          alerts.push(alert);
          await storeAlert(alert, req.user.id);
        }

        // Alerte pluie
        if (weatherMain === 'Rain' || weatherMain === 'Thunderstorm') {
          const alert = { parcelle_id: parcelle.id, parcelle_nom: parcelle.nom, type: 'pluie', severity: 'info',
            message: `🌧️ Pluie prévue sur "${parcelle.nom}" — ${weatherData.description}`, temperature: temp };
          alerts.push(alert);
          await storeAlert(alert, req.user.id);
        }
      } catch (err) {
        console.error(`Weather error for parcelle ${parcelle.id}:`, err.message);
      }
    }

    res.json({ alerts, total: alerts.length });
  } catch (error) {
    console.error('Alerts error:', error);
    res.status(500).json({ message: 'Erreur lors de la vérification des alertes.' });
  }
};

// GET - Historique des alertes stockées en BDD
exports.getAlertHistory = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.*, p.nom as parcelle_nom FROM alertes_meteo a
       JOIN parcelles p ON a.id_parcelle = p.id
       WHERE a.id_utilisateur = $1
       ORDER BY a.date DESC LIMIT 50`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Alert history error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};
