const pool = require('../config/database');

// GET - Liste de tous les utilisateurs (admin)
exports.getAllUsers = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, nom, email, date_inscription, role FROM utilisateurs ORDER BY date_inscription DESC'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Admin getUsers error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// PUT - Changer le rôle d'un utilisateur
exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!['agriculteur', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Rôle invalide.' });
    }
    const result = await pool.query(
      'UPDATE utilisateurs SET role = $1 WHERE id = $2 RETURNING id, nom, email, role',
      [role, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Utilisateur non trouvé.' });
    res.json({ message: 'Rôle mis à jour.', user: result.rows[0] });
  } catch (error) {
    console.error('Admin updateRole error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// DELETE - Supprimer un utilisateur
exports.deleteUser = async (req, res) => {
  try {
    if (parseInt(req.params.id) === req.user.id) {
      return res.status(400).json({ message: 'Vous ne pouvez pas supprimer votre propre compte.' });
    }
    const result = await pool.query('DELETE FROM utilisateurs WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ message: 'Utilisateur non trouvé.' });
    res.json({ message: 'Utilisateur supprimé.' });
  } catch (error) {
    console.error('Admin deleteUser error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// GET - Statistiques globales (admin)
exports.getGlobalStats = async (req, res) => {
  try {
    const [users, parcelles, cultures, interventions] = await Promise.all([
      pool.query('SELECT COUNT(*) as total FROM utilisateurs'),
      pool.query('SELECT COUNT(*) as total FROM parcelles'),
      pool.query('SELECT COUNT(*) as total FROM cultures'),
      pool.query('SELECT COUNT(*) as total FROM interventions'),
    ]);
    res.json({
      total_utilisateurs: parseInt(users.rows[0].total),
      total_parcelles: parseInt(parcelles.rows[0].total),
      total_cultures: parseInt(cultures.rows[0].total),
      total_interventions: parseInt(interventions.rows[0].total),
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};
