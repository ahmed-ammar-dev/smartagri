const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const parcelleController = require('../controllers/parcelleController');
const dataController = require('../controllers/parcelleDataController');
const { auth } = require('../middleware/auth');

// Toutes les routes nécessitent authentification
router.use(auth);

// === PARCELLES ===
router.get('/', parcelleController.getAll);
router.get('/:id', parcelleController.getById);
router.post('/', [
  body('nom').notEmpty().withMessage('Le nom est requis.'),
  body('surface_ha').isFloat({ min: 0.01 }).withMessage('La surface doit être positive.')
], parcelleController.create);
router.put('/:id', parcelleController.update);
router.delete('/:id', parcelleController.remove);
router.get('/:id/rentabilite', parcelleController.getRentabilite);

// === CULTURES ===
router.get('/:parcelleId/cultures', dataController.getCultures);
router.post('/:parcelleId/cultures', [
  body('nom_culture').notEmpty().withMessage('Le nom de la culture est requis.')
], dataController.createCulture);
router.put('/:parcelleId/cultures/:id', dataController.updateCulture);
router.delete('/:parcelleId/cultures/:id', dataController.deleteCulture);

// === INTERVENTIONS ===
router.get('/:parcelleId/interventions', dataController.getInterventions);
router.post('/:parcelleId/interventions', [
  body('type').notEmpty().withMessage('Le type est requis.'),
  body('date').notEmpty().withMessage('La date est requise.')
], dataController.createIntervention);
router.put('/:parcelleId/interventions/:id', dataController.updateIntervention);
router.delete('/:parcelleId/interventions/:id', dataController.deleteIntervention);

// === RECOLTES ===
router.get('/:parcelleId/recoltes', dataController.getRecoltes);
router.post('/:parcelleId/recoltes', [
  body('quantite_kg').isFloat({ min: 0 }).withMessage('La quantité doit être positive.'),
  body('date_recolte').notEmpty().withMessage('La date est requise.')
], dataController.createRecolte);
router.put('/:parcelleId/recoltes/:id', dataController.updateRecolte);
router.delete('/:parcelleId/recoltes/:id', dataController.deleteRecolte);

// === DEPENSES ===
router.get('/:parcelleId/depenses', dataController.getDepenses);
router.post('/:parcelleId/depenses', [
  body('categorie').notEmpty().withMessage('La catégorie est requise.'),
  body('montant').isFloat({ min: 0 }).withMessage('Le montant doit être positif.'),
  body('date').notEmpty().withMessage('La date est requise.')
], dataController.createDepense);
router.put('/:parcelleId/depenses/:id', dataController.updateDepense);
router.delete('/:parcelleId/depenses/:id', dataController.deleteDepense);

module.exports = router;
