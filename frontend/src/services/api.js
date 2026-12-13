import axios from 'axios';
import { queueRequest } from './offlineSync';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour ajouter le token JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('smartagri_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Intercepteur pour gérer les erreurs d'authentification et le mode hors ligne
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('smartagri_token');
      localStorage.removeItem('smartagri_user');
      window.location.href = '/login';
    }

    // Queue mutation requests when offline (network error, no response)
    if (!error.response && error.config && ['post', 'put', 'delete'].includes(error.config.method)) {
      await queueRequest({
        method: error.config.method.toUpperCase(),
        url: error.config.baseURL + error.config.url,
        data: error.config.data ? JSON.parse(error.config.data) : null,
        headers: error.config.headers,
      });
    }

    return Promise.reject(error);
  }
);

// ==================== AUTH ====================
export const authService = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

// ==================== PARCELLES ====================
export const parcelleService = {
  getAll: () => api.get('/parcelles'),
  getById: (id) => api.get(`/parcelles/${id}`),
  create: (data) => api.post('/parcelles', data),
  update: (id, data) => api.put(`/parcelles/${id}`, data),
  delete: (id) => api.delete(`/parcelles/${id}`),
  getRentabilite: (id) => api.get(`/parcelles/${id}/rentabilite`),
};

// ==================== CULTURES ====================
export const cultureService = {
  getAll: (parcelleId) => api.get(`/parcelles/${parcelleId}/cultures`),
  create: (parcelleId, data) => api.post(`/parcelles/${parcelleId}/cultures`, data),
  update: (parcelleId, id, data) => api.put(`/parcelles/${parcelleId}/cultures/${id}`, data),
  delete: (parcelleId, id) => api.delete(`/parcelles/${parcelleId}/cultures/${id}`),
};

// ==================== INTERVENTIONS ====================
export const interventionService = {
  getAll: (parcelleId) => api.get(`/parcelles/${parcelleId}/interventions`),
  create: (parcelleId, data) => api.post(`/parcelles/${parcelleId}/interventions`, data),
  update: (parcelleId, id, data) => api.put(`/parcelles/${parcelleId}/interventions/${id}`, data),
  delete: (parcelleId, id) => api.delete(`/parcelles/${parcelleId}/interventions/${id}`),
};

// ==================== RECOLTES ====================
export const recolteService = {
  getAll: (parcelleId) => api.get(`/parcelles/${parcelleId}/recoltes`),
  create: (parcelleId, data) => api.post(`/parcelles/${parcelleId}/recoltes`, data),
  update: (parcelleId, id, data) => api.put(`/parcelles/${parcelleId}/recoltes/${id}`, data),
  delete: (parcelleId, id) => api.delete(`/parcelles/${parcelleId}/recoltes/${id}`),
};

// ==================== DEPENSES ====================
export const depenseService = {
  getAll: (parcelleId) => api.get(`/parcelles/${parcelleId}/depenses`),
  create: (parcelleId, data) => api.post(`/parcelles/${parcelleId}/depenses`, data),
  update: (parcelleId, id, data) => api.put(`/parcelles/${parcelleId}/depenses/${id}`, data),
  delete: (parcelleId, id) => api.delete(`/parcelles/${parcelleId}/depenses/${id}`),
};

// ==================== METEO ====================
export const meteoService = {
  getCurrent: (parcelleId) => api.get(`/meteo/${parcelleId}/current`),
  getForecast: (parcelleId) => api.get(`/meteo/${parcelleId}/forecast`),
  getAlerts: () => api.get('/meteo/alerts/all'),
  getAlertHistory: () => api.get('/meteo/alerts/history'),
};

// ==================== DASHBOARD ====================
export const dashboardService = {
  getStats: () => api.get('/dashboard/stats'),
  getRecoltesEvolution: () => api.get('/dashboard/recoltes-evolution'),
  getDepensesRepartition: () => api.get('/dashboard/depenses-repartition'),
  getRentabiliteParcelles: () => api.get('/dashboard/rentabilite-parcelles'),
  getRecentActivity: () => api.get('/dashboard/recent-activity'),
};

// ==================== ADMIN ====================
export const adminService = {
  getUsers: () => api.get('/admin/users'),
  updateRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getStats: () => api.get('/admin/stats'),
};

// ==================== EXPORT ====================
export const exportService = {
  rentabiliteCSV: () => api.get('/export/rentabilite-csv', { responseType: 'blob' }),
  interventionsCSV: () => api.get('/export/interventions-csv', { responseType: 'blob' }),
};

export default api;
