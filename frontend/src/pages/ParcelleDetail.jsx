import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  LuArrowLeft,
  LuMapPin,
  LuCloudSun,
  LuDroplets,
  LuWind,
  LuWallet,
  LuPlus,
  LuPencil,
  LuTrash2,
  LuWrench,
  LuX,
  LuRuler,
  LuLayers,
} from 'react-icons/lu';
import {
  parcelleService,
  cultureService,
  interventionService,
  recolteService,
  depenseService,
  meteoService,
} from '../services/api';
import toast from 'react-hot-toast';

const tabs = ['Cultures', 'Interventions', 'Récoltes', 'Dépenses', 'Rentabilité'];
const interventionTypes = [
  'Arrosage',
  'Taille',
  'Labour',
  'Traitement phytosanitaire',
  'Fertilisation',
  'Désherbage',
  'Réparation',
];
const depenseCategories = ['Intrants', "Main d'œuvre", 'Matériel', 'Transport', 'Énergie', 'Autre'];

export default function ParcelleDetail() {
  const { id } = useParams();
  const [parcelle, setParcelle] = useState(null);
  const [activeTab, setActiveTab] = useState('Cultures');
  const [cultures, setCultures] = useState([]);
  const [interventions, setInterventions] = useState([]);
  const [recoltes, setRecoltes] = useState([]);
  const [depenses, setDepenses] = useState([]);
  const [rentabilite, setRentabilite] = useState(null);
  const [meteo, setMeteo] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({});
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    loadAll();
  }, [id]);

  const loadAll = async () => {
    try {
      const [pRes, cRes, iRes, rRes, dRes, rentRes] = await Promise.allSettled([
        parcelleService.getById(id),
        cultureService.getAll(id),
        interventionService.getAll(id),
        recolteService.getAll(id),
        depenseService.getAll(id),
        parcelleService.getRentabilite(id),
      ]);
      if (pRes.status === 'fulfilled') setParcelle(pRes.value.data);
      if (cRes.status === 'fulfilled') setCultures(cRes.value.data);
      if (iRes.status === 'fulfilled') setInterventions(iRes.value.data);
      if (rRes.status === 'fulfilled') setRecoltes(rRes.value.data);
      if (dRes.status === 'fulfilled') setDepenses(dRes.value.data);
      if (rentRes.status === 'fulfilled') setRentabilite(rentRes.value.data);
      try {
        const [mRes, fRes] = await Promise.allSettled([
          meteoService.getCurrent(id),
          meteoService.getForecast(id),
        ]);
        if (mRes.status === 'fulfilled') setMeteo(mRes.value.data);
        if (fRes.status === 'fulfilled') setForecast(fRes.value.data.forecasts || []);
      } catch {
        /* Weather API may not be configured */
      }
    } catch {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = (type) => {
    const defaults = {
      Cultures: {
        nom_culture: '',
        date_semis: '',
        date_recolte_prevue: '',
        statut: 'en_cours',
        notes: '',
      },
      Interventions: {
        type: 'Arrosage',
        description: '',
        date: new Date().toISOString().split('T')[0],
        produit_utilise: '',
        dose: '',
      },
      Récoltes: {
        quantite_kg: '',
        date_recolte: new Date().toISOString().split('T')[0],
        qualite: 'Bonne',
        prix_vente_unitaire: '',
      },
      Dépenses: {
        categorie: 'Intrants',
        description: '',
        montant: '',
        date: new Date().toISOString().split('T')[0],
      },
    };
    setEditingId(null);
    setFormData(defaults[type] || {});
    setShowForm(type);
  };

  const handleEdit = (type, item) => {
    const fmtDate = (d) => (d ? new Date(d).toISOString().split('T')[0] : '');
    let data = {};
    if (type === 'Cultures') {
      data = {
        nom_culture: item.nom_culture,
        date_semis: fmtDate(item.date_semis),
        date_recolte_prevue: fmtDate(item.date_recolte_prevue),
        statut: item.statut || 'en_cours',
        notes: item.notes || '',
      };
    } else if (type === 'Interventions') {
      data = {
        type: item.type,
        description: item.description || '',
        date: fmtDate(item.date),
        produit_utilise: item.produit_utilise || '',
        dose: item.dose || '',
      };
    } else if (type === 'Récoltes') {
      data = {
        quantite_kg: item.quantite_kg,
        date_recolte: fmtDate(item.date_recolte),
        qualite: item.qualite || 'Bonne',
        prix_vente_unitaire: item.prix_vente_unitaire || '',
      };
    } else if (type === 'Dépenses') {
      data = {
        categorie: item.categorie,
        description: item.description || '',
        montant: item.montant,
        date: fmtDate(item.date),
      };
    }
    setEditingId(item.id);
    setFormData(data);
    setShowForm(type);
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    try {
      const services = {
        Cultures: cultureService,
        Interventions: interventionService,
        Récoltes: recolteService,
        Dépenses: depenseService,
      };
      if (editingId) {
        await services[showForm].update(id, editingId, formData);
        toast.success('Modifié avec succès !');
      } else {
        await services[showForm].create(id, formData);
        toast.success('Ajouté avec succès !');
      }
      setShowForm(false);
      setEditingId(null);
      loadAll();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur');
    }
  };

  const handleDelete = async (type, itemId) => {
    if (!window.confirm('Supprimer cet élément ?')) return;
    try {
      const services = {
        Cultures: cultureService,
        Interventions: interventionService,
        Récoltes: recolteService,
        Dépenses: depenseService,
      };
      await services[type].delete(id, itemId);
      toast.success('Supprimé !');
      loadAll();
    } catch {
      toast.error('Erreur de suppression');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-slate-200 border-t-[#166534]" />
      </div>
    );
  }

  if (!parcelle) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 text-center py-16 px-4">
        <p className="text-slate-500 font-medium">Parcelle non trouvée</p>
        <Link
          to="/parcelles"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#166534] hover:underline mt-3"
        >
          <LuArrowLeft className="w-4 h-4" />
          <span>Retour aux parcelles</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link
          to="/parcelles"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#166534] mb-3 transition-colors"
        >
          <LuArrowLeft className="w-3.5 h-3.5" />
          <span>Mes Parcelles</span>
        </Link>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {parcelle.nom}
        </h1>
        <div className="flex flex-wrap items-center gap-2.5 mt-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700 tabular-nums">
            <LuRuler className="w-3.5 h-3.5 text-[#166534]" />
            {parcelle.surface_ha} ha
          </span>
          {parcelle.type_sol && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700">
              <LuLayers className="w-3.5 h-3.5 text-[#059669]" />
              Sol {parcelle.type_sol}
            </span>
          )}
          {parcelle.latitude && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-medium text-slate-600 tabular-nums">
              <LuMapPin className="w-3.5 h-3.5 text-[#166534]" />
              {parseFloat(parcelle.latitude).toFixed(4)}, {parseFloat(parcelle.longitude).toFixed(4)}
            </span>
          )}
        </div>
      </div>

      {/* Météo + Rentabilité Summary */}
      <div className="grid md:grid-cols-2 gap-5">
        {/* Météo widget */}
        <div className="bg-gradient-to-br from-[#0F4C81] to-[#1D4ED8] rounded-2xl p-6 text-white shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-100">
              <LuCloudSun className="w-4 h-4" />
              Météo actuelle
            </span>
          </div>
          {meteo ? (
            <div className="flex items-center gap-5">
              <div className="font-display text-4xl font-bold tabular-nums">
                {Math.round(meteo.temperature)}°C
              </div>
              <div className="text-sm text-sky-100 space-y-1">
                <p className="capitalize font-medium text-white">{meteo.description}</p>
                <div className="flex items-center gap-4 text-xs">
                  <span className="inline-flex items-center gap-1">
                    <LuDroplets className="w-3.5 h-3.5" /> {meteo.humidity}%
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <LuWind className="w-3.5 h-3.5" /> {meteo.wind_speed} m/s
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-sky-100/80">
              Configurez la clé API OpenWeatherMap pour afficher la météo locale.
            </p>
          )}
          {forecast.length > 0 && (
            <div className="flex gap-2.5 mt-5 overflow-x-auto pb-1">
              {forecast.slice(0, 5).map((f, i) => (
                <div
                  key={i}
                  className="text-center bg-white/10 backdrop-blur-xs rounded-xl px-3 py-2 min-w-[64px]"
                >
                  <div className="text-[11px] text-sky-100 capitalize">
                    {new Date(f.date).toLocaleDateString('fr-FR', { weekday: 'short' })}
                  </div>
                  <div className="text-sm font-bold mt-1 tabular-nums">{Math.round(f.temp_max)}°</div>
                  <div className="text-xs text-sky-200 tabular-nums">{Math.round(f.temp_min)}°</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Rentabilité summary */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Rentabilité de la parcelle
            </span>
            <div className="w-9 h-9 rounded-lg bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <LuWallet className="w-4 h-4" />
            </div>
          </div>
          {rentabilite ? (
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Revenus</span>
                <span className="font-semibold text-[#15803D] tabular-nums">
                  +{parseFloat(rentabilite.total_revenus).toLocaleString('fr-FR')} TND
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Dépenses</span>
                <span className="font-semibold text-red-600 tabular-nums">
                  -{parseFloat(rentabilite.total_depenses).toLocaleString('fr-FR')} TND
                </span>
              </div>
              <div className="border-t border-slate-100 pt-3 flex justify-between items-baseline">
                <span className="text-sm font-semibold text-slate-900">Marge nette</span>
                <span
                  className={`font-display text-xl font-bold tabular-nums ${
                    rentabilite.marge_nette >= 0 ? 'text-[#065F46]' : 'text-red-600'
                  }`}
                >
                  {rentabilite.marge_nette >= 0 ? '+' : ''}
                  {parseFloat(rentabilite.marge_nette).toLocaleString('fr-FR')} TND
                </span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-400">Aucune donnée financière</p>
          )}
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="inline-flex gap-1 bg-white border border-slate-200/80 rounded-xl p-1 overflow-x-auto max-w-full shadow-xs">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-all ${
              activeTab === tab
                ? 'bg-[#DCFCE7] text-[#15803D] font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6">
        {activeTab !== 'Rentabilité' && (
          <div className="flex justify-between items-center mb-5">
            <h3 className="font-display text-lg font-bold text-slate-900">{activeTab}</h3>
            <button
              onClick={() => handleAdd(activeTab)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#166534] hover:bg-[#15803D] text-white text-xs sm:text-sm font-semibold rounded-lg shadow-xs transition-all"
            >
              <LuPlus className="w-4 h-4" />
              <span>Ajouter</span>
            </button>
          </div>
        )}

        {/* Cultures Tab */}
        {activeTab === 'Cultures' &&
          (cultures.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <th className="text-left py-3 px-2 font-semibold">Culture</th>
                    <th className="text-left py-3 px-2 font-semibold">Semis</th>
                    <th className="text-left py-3 px-2 font-semibold">Récolte prévue</th>
                    <th className="text-left py-3 px-2 font-semibold">Statut</th>
                    <th className="text-right py-3 px-2 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {cultures.map((c) => (
                    <tr key={c.id} className="border-b border-slate-100 hover:bg-[#F7F8F5]">
                      <td className="py-3 px-2 font-semibold text-slate-900">{c.nom_culture}</td>
                      <td className="py-3 px-2 text-slate-600 tabular-nums">
                        {c.date_semis ? new Date(c.date_semis).toLocaleDateString('fr-FR') : '-'}
                      </td>
                      <td className="py-3 px-2 text-slate-600 tabular-nums">
                        {c.date_recolte_prevue
                          ? new Date(c.date_recolte_prevue).toLocaleDateString('fr-FR')
                          : '-'}
                      </td>
                      <td className="py-3 px-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            c.statut === 'en_cours'
                              ? 'bg-[#ECFDF5] text-[#065F46]'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {c.statut === 'en_cours' ? 'En cours' : 'Terminé'}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right space-x-1">
                        <button
                          onClick={() => handleEdit('Cultures', c)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#166534]"
                          title="Modifier"
                        >
                          <LuPencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete('Cultures', c.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                          title="Supprimer"
                        >
                          <LuTrash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-slate-400 text-sm text-center py-8">Aucune culture enregistrée</p>
          ))}

        {/* Interventions Tab */}
        {activeTab === 'Interventions' &&
          (interventions.length > 0 ? (
            <div className="space-y-2.5">
              {interventions.map((i) => (
                <div
                  key={i.id}
                  className="flex items-center gap-4 p-3.5 rounded-xl bg-[#F7F8F5] hover:bg-slate-100/80 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
                    <LuWrench className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{i.type}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {i.description}
                      {i.produit_utilise ? ` — ${i.produit_utilise} (${i.dose})` : ''}
                    </p>
                  </div>
                  <span className="text-xs text-slate-500 font-medium tabular-nums">
                    {new Date(i.date).toLocaleDateString('fr-FR')}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleEdit('Interventions', i)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-[#166534]"
                      title="Modifier"
                    >
                      <LuPencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete('Interventions', i.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                      title="Supprimer"
                    >
                      <LuTrash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-sm text-center py-8">Aucune intervention enregistrée</p>
          ))}

        {/* Récoltes Tab */}
        {activeTab === 'Récoltes' &&
          (recoltes.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <th className="text-left py-3 px-2 font-semibold">Date</th>
                    <th className="text-left py-3 px-2 font-semibold">Quantité</th>
                    <th className="text-left py-3 px-2 font-semibold">Qualité</th>
                    <th className="text-left py-3 px-2 font-semibold">Prix unitaire</th>
                    <th className="text-left py-3 px-2 font-semibold">Total</th>
                    <th className="text-right py-3 px-2 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recoltes.map((r) => (
                    <tr key={r.id} className="border-b border-slate-100 hover:bg-[#F7F8F5]">
                      <td className="py-3 px-2 text-slate-600 tabular-nums">
                        {new Date(r.date_recolte).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="py-3 px-2 font-semibold text-slate-900 tabular-nums">
                        {r.quantite_kg} kg
                      </td>
                      <td className="py-3 px-2 text-slate-600">{r.qualite || '-'}</td>
                      <td className="py-3 px-2 text-slate-600 tabular-nums">
                        {r.prix_vente_unitaire} TND/kg
                      </td>
                      <td className="py-3 px-2 font-semibold text-[#15803D] tabular-nums">
                        {(r.quantite_kg * r.prix_vente_unitaire).toLocaleString('fr-FR')} TND
                      </td>
                      <td className="py-3 px-2 text-right space-x-1">
                        <button
                          onClick={() => handleEdit('Récoltes', r)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#166534]"
                          title="Modifier"
                        >
                          <LuPencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete('Récoltes', r.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                          title="Supprimer"
                        >
                          <LuTrash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-slate-400 text-sm text-center py-8">Aucune récolte enregistrée</p>
          ))}

        {/* Dépenses Tab */}
        {activeTab === 'Dépenses' &&
          (depenses.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <th className="text-left py-3 px-2 font-semibold">Date</th>
                    <th className="text-left py-3 px-2 font-semibold">Catégorie</th>
                    <th className="text-left py-3 px-2 font-semibold">Description</th>
                    <th className="text-left py-3 px-2 font-semibold">Montant</th>
                    <th className="text-right py-3 px-2 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {depenses.map((d) => (
                    <tr key={d.id} className="border-b border-slate-100 hover:bg-[#F7F8F5]">
                      <td className="py-3 px-2 text-slate-600 tabular-nums">
                        {new Date(d.date).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="py-3 px-2">
                        <span className="px-2.5 py-0.5 bg-slate-100 text-slate-700 rounded-full text-xs font-semibold">
                          {d.categorie}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-slate-600">{d.description || '-'}</td>
                      <td className="py-3 px-2 font-semibold text-red-600 tabular-nums">
                        -{parseFloat(d.montant).toLocaleString('fr-FR')} TND
                      </td>
                      <td className="py-3 px-2 text-right space-x-1">
                        <button
                          onClick={() => handleEdit('Dépenses', d)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#166534]"
                          title="Modifier"
                        >
                          <LuPencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete('Dépenses', d.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                          title="Supprimer"
                        >
                          <LuTrash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-slate-400 text-sm text-center py-8">Aucune dépense enregistrée</p>
          ))}

        {/* Rentabilité Tab */}
        {activeTab === 'Rentabilité' && rentabilite && (
          <div className="space-y-5">
            <h3 className="font-display text-lg font-bold text-slate-900">Analyse de Rentabilité</h3>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-5 text-center">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#065F46] mb-1">
                  Total Revenus
                </div>
                <div className="font-display text-2xl font-bold text-[#15803D] tabular-nums">
                  {parseFloat(rentabilite.total_revenus).toLocaleString('fr-FR')} TND
                </div>
              </div>
              <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-center">
                <div className="text-xs font-semibold uppercase tracking-wider text-red-700 mb-1">
                  Total Dépenses
                </div>
                <div className="font-display text-2xl font-bold text-red-700 tabular-nums">
                  {parseFloat(rentabilite.total_depenses).toLocaleString('fr-FR')} TND
                </div>
              </div>
              <div
                className={`rounded-xl p-5 text-center border ${
                  rentabilite.marge_nette >= 0
                    ? 'bg-[#DCFCE7] border-[#86EFAC]'
                    : 'bg-red-50 border-red-200'
                }`}
              >
                <div
                  className={`text-xs font-semibold uppercase tracking-wider mb-1 ${
                    rentabilite.marge_nette >= 0 ? 'text-[#166534]' : 'text-red-700'
                  }`}
                >
                  Marge Nette
                </div>
                <div
                  className={`font-display text-2xl font-bold tabular-nums ${
                    rentabilite.marge_nette >= 0 ? 'text-[#166534]' : 'text-red-700'
                  }`}
                >
                  {rentabilite.marge_nette >= 0 ? '+' : ''}
                  {parseFloat(rentabilite.marge_nette).toLocaleString('fr-FR')} TND
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Form Modal */}
      {showForm && showForm !== false && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4"
          onClick={() => {
            setShowForm(false);
            setEditingId(null);
          }}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {editingId ? 'Modifier' : 'Ajouter'} — {showForm}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <LuX className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-4">
              {showForm === 'Cultures' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Nom de la culture *
                    </label>
                    <input
                      type="text"
                      value={formData.nom_culture}
                      onChange={(e) => setFormData({ ...formData, nom_culture: e.target.value })}
                      required
                      placeholder="Ex: Olivier, Blé, Tomate"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15 outline-none text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Date semis
                      </label>
                      <input
                        type="date"
                        value={formData.date_semis}
                        onChange={(e) => setFormData({ ...formData, date_semis: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Récolte prévue
                      </label>
                      <input
                        type="date"
                        value={formData.date_recolte_prevue}
                        onChange={(e) =>
                          setFormData({ ...formData, date_recolte_prevue: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Statut</label>
                    <select
                      value={formData.statut}
                      onChange={(e) => setFormData({ ...formData, statut: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm bg-white"
                    >
                      <option value="en_cours">En cours</option>
                      <option value="termine">Terminé</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                    <textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      rows={2}
                      placeholder="Notes..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm resize-none"
                    />
                  </div>
                </>
              )}

              {showForm === 'Interventions' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Type *</label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm bg-white"
                    >
                      {interventionTypes.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Date *</label>
                    <input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      required
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Description
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={2}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm resize-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Produit utilisé
                      </label>
                      <input
                        type="text"
                        value={formData.produit_utilise}
                        onChange={(e) =>
                          setFormData({ ...formData, produit_utilise: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Dose</label>
                      <input
                        type="text"
                        value={formData.dose}
                        onChange={(e) => setFormData({ ...formData, dose: e.target.value })}
                        placeholder="Ex: 2L/ha"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm"
                      />
                    </div>
                  </div>
                </>
              )}

              {showForm === 'Récoltes' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Quantité (kg) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={formData.quantite_kg}
                        onChange={(e) => setFormData({ ...formData, quantite_kg: e.target.value })}
                        required
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Date *
                      </label>
                      <input
                        type="date"
                        value={formData.date_recolte}
                        onChange={(e) => setFormData({ ...formData, date_recolte: e.target.value })}
                        required
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Qualité
                      </label>
                      <select
                        value={formData.qualite}
                        onChange={(e) => setFormData({ ...formData, qualite: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm bg-white"
                      >
                        <option value="Excellente">Excellente</option>
                        <option value="Bonne">Bonne</option>
                        <option value="Moyenne">Moyenne</option>
                        <option value="Faible">Faible</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Prix unitaire (TND/kg)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={formData.prix_vente_unitaire}
                        onChange={(e) =>
                          setFormData({ ...formData, prix_vente_unitaire: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm"
                      />
                    </div>
                  </div>
                </>
              )}

              {showForm === 'Dépenses' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Catégorie *
                    </label>
                    <select
                      value={formData.categorie}
                      onChange={(e) => setFormData({ ...formData, categorie: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm bg-white"
                    >
                      {depenseCategories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Montant (TND) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={formData.montant}
                        onChange={(e) => setFormData({ ...formData, montant: e.target.value })}
                        required
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Date *
                      </label>
                      <input
                        type="date"
                        value={formData.date}
                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                        required
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Description
                    </label>
                    <input
                      type="text"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Ex: Achat engrais"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm"
                    />
                  </div>
                </>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#166534] hover:bg-[#15803D] text-white font-semibold rounded-lg transition-all text-sm"
                >
                  {editingId ? 'Enregistrer' : 'Ajouter'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                  }}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg transition-all text-sm"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
