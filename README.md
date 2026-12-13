# SmartAgri — Carnet Numérique de l'Agriculteur 🌱

Application web progressive (PWA) pour la gestion numérique des exploitations agricoles.

**Module** : TP Développement Web Dynamique  
**Établissement** : ENET'Com — 2e année IDSD  
**Équipe** : Ahmed Ammar & Edam Abid

---

## 📋 Fonctionnalités

- ✅ **Authentification** (inscription, connexion, JWT)
- ✅ **Gestion des parcelles** (CRUD, géolocalisation GPS, type de sol)
- ✅ **Suivi des cultures** (semis, récolte prévue, statut)
- ✅ **Enregistrement des interventions** (arrosage, taille, traitement...)
- ✅ **Suivi des récoltes** (quantité, qualité, prix)
- ✅ **Gestion des dépenses** (intrants, main d'œuvre, matériel)
- ✅ **Calcul de rentabilité** automatique par parcelle
- ✅ **Alertes météo** (gel, canicule, pluie via OpenWeatherMap)
- ✅ **Tableau de bord** avec graphiques (Recharts)
- ✅ **Mode hors ligne** (PWA avec Service Workers)
- ✅ **Design responsive** (mobile, tablette, desktop)

## 🛠️ Technologies

| Catégorie | Technologie |
|-----------|------------|
| Frontend | React.js + Tailwind CSS (Vite) |
| Backend | Node.js + Express.js |
| Base de données | PostgreSQL |
| Auth | JWT (JSON Web Token) |
| API externe | OpenWeatherMap |
| Graphiques | Recharts |
| PWA | Service Workers |
| Version Control | Git & GitHub |

## 🚀 Installation

### Prérequis

- Node.js 18+
- PostgreSQL 14+
- npm

### 1. Cloner le projet

```bash
git clone https://github.com/ahmedammar922/smartagri.git
cd smartagri
```

### 2. Backend

```bash
cd backend
cp .env.example .env
# Modifier .env avec vos paramètres PostgreSQL et clé API OpenWeatherMap
npm install
```

Créer la base de données PostgreSQL :
```sql
CREATE DATABASE smartagri;
```

Initialiser les tables :
```bash
npm run db:init
```

Lancer le serveur :
```bash
npm run dev
```

Le backend sera accessible sur `http://localhost:5000`

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Le frontend sera accessible sur `http://localhost:3000`

## 📡 API Endpoints

### Auth
- `POST /api/auth/register` — Inscription
- `POST /api/auth/login` — Connexion
- `GET /api/auth/profile` — Profil (auth)
- `PUT /api/auth/profile` — Modifier profil (auth)

### Parcelles
- `GET /api/parcelles` — Liste des parcelles
- `GET /api/parcelles/:id` — Détail parcelle
- `POST /api/parcelles` — Créer parcelle
- `PUT /api/parcelles/:id` — Modifier parcelle
- `DELETE /api/parcelles/:id` — Supprimer parcelle
- `GET /api/parcelles/:id/rentabilite` — Rentabilité

### Cultures / Interventions / Récoltes / Dépenses
- `GET/POST /api/parcelles/:id/cultures`
- `GET/POST /api/parcelles/:id/interventions`
- `GET/POST /api/parcelles/:id/recoltes`
- `GET/POST /api/parcelles/:id/depenses`
- `PUT/DELETE` avec `/:itemId`

### Météo
- `GET /api/meteo/:parcelleId/current` — Météo actuelle
- `GET /api/meteo/:parcelleId/forecast` — Prévisions 5 jours
- `GET /api/meteo/alerts/all` — Alertes toutes parcelles

### Dashboard
- `GET /api/dashboard/stats`
- `GET /api/dashboard/recoltes-evolution`
- `GET /api/dashboard/depenses-repartition`
- `GET /api/dashboard/rentabilite-parcelles`
- `GET /api/dashboard/recent-activity`

## 📐 Architecture

```
smartagri/
├── backend/
│   ├── src/
│   │   ├── config/database.js
│   │   ├── middleware/auth.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── parcelleController.js
│   │   │   ├── parcelleDataController.js
│   │   │   ├── meteoController.js
│   │   │   └── dashboardController.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── parcelles.js
│   │   │   ├── meteo.js
│   │   │   └── dashboard.js
│   │   ├── database/init.js
│   │   └── server.js
│   ├── .env
│   └── package.json
├── frontend/
│   ├── public/
│   │   ├── manifest.json
│   │   └── sw.js
│   ├── src/
│   │   ├── components/layout/Layout.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Parcelles.jsx
│   │   │   ├── ParcelleDetail.jsx
│   │   │   ├── Finances.jsx
│   │   │   └── Profile.jsx
│   │   ├── services/api.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
└── README.md
```

## 👥 Équipe

| Membre | Responsabilités |
|--------|----------------|
| Edam Abid | Backend : API REST, authentification, gestion BDD |
| Ahmed Ammar | Frontend : interfaces React, tableau de bord, graphiques, API météo, PWA |

---

© 2026 SmartAgri — ENET'Com Sfax
