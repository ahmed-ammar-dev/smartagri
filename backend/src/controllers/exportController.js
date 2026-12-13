const pool = require('../config/database');

// GET - Export rentabilité en CSV
exports.exportCSV = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT 
        p.nom AS parcelle,
        p.surface_ha,
        p.type_sol,
        COALESCE(SUM(r.quantite_kg * r.prix_vente_unitaire), 0) AS revenus,
        COALESCE((SELECT SUM(d.montant) FROM depenses d WHERE d.id_parcelle = p.id), 0) AS depenses,
        COALESCE(SUM(r.quantite_kg * r.prix_vente_unitaire), 0) - COALESCE((SELECT SUM(d.montant) FROM depenses d WHERE d.id_parcelle = p.id), 0) AS marge_nette
       FROM parcelles p
       LEFT JOIN recoltes r ON r.id_parcelle = p.id
       WHERE p.id_utilisateur = $1
       GROUP BY p.id, p.nom, p.surface_ha, p.type_sol
       ORDER BY p.nom`,
      [userId]
    );

    // Générer le CSV
    const headers = ['Parcelle', 'Surface (ha)', 'Type de sol', 'Revenus (TND)', 'Dépenses (TND)', 'Marge nette (TND)'];
    let csv = '\uFEFF' + headers.join(';') + '\n'; // BOM UTF-8 pour Excel

    result.rows.forEach(row => {
      csv += [
        row.parcelle,
        row.surface_ha,
        row.type_sol || '',
        parseFloat(row.revenus).toFixed(2),
        parseFloat(row.depenses).toFixed(2),
        parseFloat(row.marge_nette).toFixed(2)
      ].join(';') + '\n';
    });

    // Total
    const totalRevenus = result.rows.reduce((s, r) => s + parseFloat(r.revenus), 0);
    const totalDepenses = result.rows.reduce((s, r) => s + parseFloat(r.depenses), 0);
    csv += ['TOTAL', '', '', totalRevenus.toFixed(2), totalDepenses.toFixed(2), (totalRevenus - totalDepenses).toFixed(2)].join(';') + '\n';

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=smartagri-rentabilite-${new Date().toISOString().split('T')[0]}.csv`);
    res.send(csv);
  } catch (error) {
    console.error('Export CSV error:', error);
    res.status(500).json({ message: 'Erreur lors de l\'export.' });
  }
};

// GET - Export détaillé des interventions en CSV
exports.exportInterventionsCSV = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.nom AS parcelle, i.type, i.description, i.date, i.produit_utilise, i.dose
       FROM interventions i
       JOIN parcelles p ON i.id_parcelle = p.id
       WHERE p.id_utilisateur = $1
       ORDER BY i.date DESC`,
      [req.user.id]
    );

    const headers = ['Parcelle', 'Type', 'Description', 'Date', 'Produit utilisé', 'Dose'];
    let csv = '\uFEFF' + headers.join(';') + '\n';

    result.rows.forEach(row => {
      csv += [
        row.parcelle, row.type, row.description || '',
        new Date(row.date).toLocaleDateString('fr-FR'),
        row.produit_utilise || '', row.dose || ''
      ].join(';') + '\n';
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=smartagri-interventions-${new Date().toISOString().split('T')[0]}.csv`);
    res.send(csv);
  } catch (error) {
    console.error('Export interventions CSV error:', error);
    res.status(500).json({ message: 'Erreur lors de l\'export.' });
  }
};
