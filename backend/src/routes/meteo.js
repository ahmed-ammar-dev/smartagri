const express = require('express');
const router = express.Router();
const meteoController = require('../controllers/meteoController');
const { auth } = require('../middleware/auth');

router.use(auth);

// GET /api/meteo/:parcelleId/current - Météo actuelle
router.get('/:parcelleId/current', meteoController.getCurrentWeather);

// GET /api/meteo/:parcelleId/forecast - Prévisions 5 jours
router.get('/:parcelleId/forecast', meteoController.getForecast);

// GET /api/meteo/alerts - Alertes pour toutes les parcelles
router.get('/alerts/all', meteoController.getAlerts);

// GET /api/meteo/alerts/history - Historique des alertes stockées
router.get('/alerts/history', meteoController.getAlertHistory);

module.exports = router;
