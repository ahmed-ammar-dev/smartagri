require('dotenv').config();
const pool = require('../config/database');

const initSQL = `
-- Table Utilisateur
CREATE TABLE IF NOT EXISTS utilisateurs (
  id SERIAL PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  mot_de_passe VARCHAR(255) NOT NULL,
  date_inscription TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  role VARCHAR(20) DEFAULT 'agriculteur'
);

-- Table Parcelle
CREATE TABLE IF NOT EXISTS parcelles (
  id SERIAL PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  surface_ha DECIMAL(10,2) NOT NULL,
  latitude FLOAT,
  longitude FLOAT,
  type_sol VARCHAR(50),
  description TEXT,
  id_utilisateur INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table Culture
CREATE TABLE IF NOT EXISTS cultures (
  id SERIAL PRIMARY KEY,
  nom_culture VARCHAR(100) NOT NULL,
  date_semis DATE,
  date_recolte_prevue DATE,
  statut VARCHAR(30) DEFAULT 'en_cours',
  notes TEXT,
  id_parcelle INTEGER NOT NULL REFERENCES parcelles(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table Intervention
CREATE TABLE IF NOT EXISTS interventions (
  id SERIAL PRIMARY KEY,
  type VARCHAR(50) NOT NULL,
  description TEXT,
  date DATE NOT NULL,
  produit_utilise VARCHAR(100),
  dose VARCHAR(50),
  id_parcelle INTEGER NOT NULL REFERENCES parcelles(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table Récolte
CREATE TABLE IF NOT EXISTS recoltes (
  id SERIAL PRIMARY KEY,
  quantite_kg DECIMAL(10,2) NOT NULL,
  date_recolte DATE NOT NULL,
  qualite VARCHAR(30),
  prix_vente_unitaire DECIMAL(10,2),
  id_parcelle INTEGER NOT NULL REFERENCES parcelles(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table Dépense
CREATE TABLE IF NOT EXISTS depenses (
  id SERIAL PRIMARY KEY,
  categorie VARCHAR(50) NOT NULL,
  description TEXT,
  montant DECIMAL(10,2) NOT NULL,
  date DATE NOT NULL,
  id_parcelle INTEGER NOT NULL REFERENCES parcelles(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table AlerteMeteo (stockée en BDD comme dans le diagramme UML du CDC)
CREATE TABLE IF NOT EXISTS alertes_meteo (
  id SERIAL PRIMARY KEY,
  type_alerte VARCHAR(30) NOT NULL,
  niveau VARCHAR(20) NOT NULL,
  date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  message TEXT NOT NULL,
  temperature DECIMAL(5,2),
  id_parcelle INTEGER NOT NULL REFERENCES parcelles(id) ON DELETE CASCADE,
  id_utilisateur INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE
);

-- Table cache météo (optimisation des appels API)
CREATE TABLE IF NOT EXISTS meteo_cache (
  id SERIAL PRIMARY KEY,
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  data JSONB NOT NULL,
  type VARCHAR(20) NOT NULL DEFAULT 'current',
  cached_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_parcelles_utilisateur ON parcelles(id_utilisateur);
CREATE INDEX IF NOT EXISTS idx_cultures_parcelle ON cultures(id_parcelle);
CREATE INDEX IF NOT EXISTS idx_interventions_parcelle ON interventions(id_parcelle);
CREATE INDEX IF NOT EXISTS idx_recoltes_parcelle ON recoltes(id_parcelle);
CREATE INDEX IF NOT EXISTS idx_depenses_parcelle ON depenses(id_parcelle);
CREATE INDEX IF NOT EXISTS idx_alertes_parcelle ON alertes_meteo(id_parcelle);
CREATE INDEX IF NOT EXISTS idx_alertes_utilisateur ON alertes_meteo(id_utilisateur);
CREATE INDEX IF NOT EXISTS idx_meteo_cache_coords ON meteo_cache(latitude, longitude, type);
`;

async function initDatabase() {
  try {
    console.log('🔄 Initializing database...');
    await pool.query(initSQL);
    console.log('✅ Database initialized successfully!');
    console.log('   Tables created: utilisateurs, parcelles, cultures, interventions, recoltes, depenses, alertes_meteo, meteo_cache');
  } catch (error) {
    console.error('❌ Database initialization error:', error.message);
  } finally {
    await pool.end();
  }
}

initDatabase();
