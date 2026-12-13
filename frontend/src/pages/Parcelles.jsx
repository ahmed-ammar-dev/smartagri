import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  LuPlus,
  LuSearch,
  LuMapPin,
  LuSprout,
  LuPencil,
  LuTrash2,
  LuArrowRight,
  LuMap,
  LuX,
} from 'react-icons/lu';
import { parcelleService } from '../services/api';
import toast from 'react-hot-toast';

export default function Parcelles() {
  const [parcelles, setParcelles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [filterSol, setFilterSol] = useState('');
  const [form, setForm] = useState({
    nom: '',
    surface_ha: '',
    latitude: '',
    longitude: '',
    type_sol: '',
    description: '',
  });

  const typesSol = ['Argileux', 'Sableux', 'Limoneux', 'Calcaire', 'Humifère'];

  useEffect(() => {
    loadParcelles();
  }, []);

  const loadParcelles = async () => {
    try {
      const res = await parcelleService.getAll();
      setParcelles(res.data);
    } catch {
      toast.error('Erreur lors du chargement des parcelles');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({
      nom: '',
      surface_ha: '',
      latitude: '',
      longitude: '',
      type_sol: '',
      description: '',
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await parcelleService.update(editingId, form);
        toast.success('Parcelle mise à jour !');
      } else {
        await parcelleService.create(form);
        toast.success('Parcelle créée !');
      }
      resetForm();
      loadParcelles();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur');
    }
  };

  const handleEdit = (p) => {
    setForm({
      nom: p.nom,
      surface_ha: p.surface_ha,
      latitude: p.latitude || '',
      longitude: p.longitude || '',
      type_sol: p.type_sol || '',
      description: p.description || '',
    });
    setEditingId(p.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer cette parcelle et toutes ses données ?')) return;
    try {
      await parcelleService.delete(id);
      toast.success('Parcelle supprimée');
      loadParcelles();
    } catch {
      toast.error('Erreur de suppression');
    }
  };

  const filtered = parcelles.filter((p) => {
    const matchSearch = p.nom.toLowerCase().includes(search.toLowerCase());
    const matchSol = !filterSol || p.type_sol === filterSol;
    return matchSearch && matchSol;
  });

  const totalSurface = parcelles.reduce((acc, p) => acc + parseFloat(p.surface_ha || 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-slate-200 border-t-[#166534]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Mes Parcelles
          </h1>
          <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
            {parcelles.length} parcelle{parcelles.length > 1 ? 's' : ''} •{' '}
            {totalSurface.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} ha au total
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#166534] hover:bg-[#15803D] text-white text-sm font-semibold rounded-lg shadow-xs transition-all w-fit"
        >
          <LuPlus className="w-4 h-4" />
          <span>Nouvelle Parcelle</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-3 flex flex-col sm:flex-row gap-3 shadow-xs">
        <div className="relative flex-1">
          <LuSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Rechercher une parcelle par nom..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 bg-[#F7F8F5]/60 focus:bg-white focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15 outline-none text-sm transition-all"
          />
        </div>
        <select
          value={filterSol}
          onChange={(e) => setFilterSol(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white focus:border-[#166534] outline-none text-sm text-slate-700 font-medium"
        >
          <option value="">Tous les types de sol</option>
          {typesSol.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4"
          onClick={() => resetForm()}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {editingId ? 'Modifier la parcelle' : 'Nouvelle parcelle'}
              </h2>
              <button
                type="button"
                onClick={resetForm}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <LuX className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nom *</label>
                <input
                  type="text"
                  value={form.nom}
                  onChange={(e) => setForm({ ...form, nom: e.target.value })}
                  required
                  placeholder="Ex: Oliveraie Nord"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15 outline-none text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Surface (ha) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.surface_ha}
                    onChange={(e) => setForm({ ...form, surface_ha: e.target.value })}
                    required
                    placeholder="3.5"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Type de sol
                  </label>
                  <select
                    value={form.type_sol}
                    onChange={(e) => setForm({ ...form, type_sol: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] outline-none text-sm bg-white"
                  >
                    <option value="">Sélectionner</option>
                    {typesSol.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.0000001"
                    value={form.latitude}
                    onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                    placeholder="34.7406"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.0000001"
                    value={form.longitude}
                    onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                    placeholder="10.7600"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15 outline-none text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={2}
                  placeholder="Notes sur la parcelle..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15 outline-none text-sm resize-none"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#166534] hover:bg-[#15803D] text-white font-semibold rounded-lg transition-all text-sm"
                >
                  {editingId ? 'Enregistrer' : 'Créer la parcelle'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg transition-all text-sm"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Parcelles Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 text-center py-16 px-4">
          <div className="w-14 h-14 rounded-2xl bg-[#DCFCE7] text-[#166534] flex items-center justify-center mx-auto mb-4">
            <LuMap className="w-7 h-7" />
          </div>
          <h3 className="font-display text-lg font-bold text-slate-900 mb-1.5">
            {parcelles.length === 0 ? 'Aucune parcelle enregistrée' : 'Aucun résultat'}
          </h3>
          <p className="text-slate-500 text-sm">
            {parcelles.length === 0
              ? 'Commencez par créer votre première parcelle agricole.'
              : 'Essayez de modifier votre recherche ou vos filtres.'}
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((p) => {
            const rentabilite =
              parseFloat(p.total_revenus || 0) - parseFloat(p.total_depenses || 0);
            return (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-[#166534]/30 transition-all duration-200 flex flex-col justify-between overflow-hidden"
              >
                <Link to={`/parcelles/${p.id}`} className="block p-5 flex-1">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold text-slate-900 truncate">
                        {p.nom}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5">
                        <span className="text-xs font-semibold text-slate-700 tabular-nums">
                          {p.surface_ha} ha
                        </span>
                        {p.type_sol && (
                          <span className="px-2 py-0.5 rounded-full bg-[#F7F8F5] border border-slate-200 text-slate-600 text-[11px] font-medium">
                            {p.type_sol}
                          </span>
                        )}
                      </div>
                    </div>
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 tabular-nums ${
                        rentabilite >= 0
                          ? 'bg-[#ECFDF5] text-[#065F46]'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {rentabilite >= 0 ? '+' : ''}
                      {rentabilite.toLocaleString('fr-FR')} TND
                    </span>
                  </div>

                  {p.description && (
                    <p className="text-xs text-slate-500 line-clamp-2 mb-3">{p.description}</p>
                  )}

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <LuSprout className="w-3.5 h-3.5 text-[#059669]" />
                        {p.nb_cultures || 0} culture{(p.nb_cultures || 0) > 1 ? 's' : ''}
                      </span>
                      {p.latitude && (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <LuMapPin className="w-3.5 h-3.5 text-[#166534]" />
                          GPS
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#166534]">
                      Détails <LuArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>

                <div className="flex border-t border-slate-100 bg-[#FAFAF8]">
                  <button
                    onClick={() => handleEdit(p)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                  >
                    <LuPencil className="w-3.5 h-3.5" />
                    <span>Modifier</span>
                  </button>
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors border-l border-slate-100"
                  >
                    <LuTrash2 className="w-3.5 h-3.5" />
                    <span>Supprimer</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
