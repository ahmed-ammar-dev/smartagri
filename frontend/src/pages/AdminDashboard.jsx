import { useState, useEffect } from 'react';
import { LuUsers, LuMap, LuSprout, LuWrench, LuTrash2 } from 'react-icons/lu';
import { adminService } from '../services/api';
import toast from 'react-hot-toast';

const roles = ['agriculteur', 'visiteur', 'admin'];

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [usersRes, statsRes] = await Promise.allSettled([
        adminService.getUsers(),
        adminService.getStats(),
      ]);
      if (usersRes.status === 'fulfilled') setUsers(usersRes.value.data);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);
    } catch {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await adminService.updateRole(userId, newRole);
      toast.success('Rôle mis à jour !');
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur');
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`Supprimer l'utilisateur "${userName}" et toutes ses données ?`)) return;
    try {
      await adminService.deleteUser(userId);
      toast.success('Utilisateur supprimé !');
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Erreur');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-slate-200 border-t-[#166534]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
          Administration
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Supervision globale de la plateforme et gestion des comptes
        </p>
      </div>

      {/* Stats globales */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Utilisateurs', value: stats.total_users || 0, icon: LuUsers, tone: 'bg-sky-50 text-sky-700' },
            { label: 'Parcelles', value: stats.total_parcelles || 0, icon: LuMap, tone: 'bg-[#DCFCE7] text-[#15803D]' },
            { label: 'Cultures', value: stats.total_cultures || 0, icon: LuSprout, tone: 'bg-amber-50 text-amber-700' },
            { label: 'Interventions', value: stats.total_interventions || 0, icon: LuWrench, tone: 'bg-purple-50 text-purple-700' },
          ].map((item, i) => {
            const Icon = item.icon;
            return (
              <div
                key={i}
                className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {item.label}
                  </span>
                  <div className={`w-9 h-9 rounded-lg ${item.tone} flex items-center justify-center`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {item.value}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Table des utilisateurs */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6">
        <h3 className="font-display text-lg font-bold text-slate-900 mb-4">
          Gestion des utilisateurs
        </h3>
        {users.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="text-left py-3 px-3 font-semibold">Nom</th>
                  <th className="text-left py-3 px-3 font-semibold">Email</th>
                  <th className="text-left py-3 px-3 font-semibold">Rôle</th>
                  <th className="text-left py-3 px-3 font-semibold">Inscrit le</th>
                  <th className="text-left py-3 px-3 font-semibold">Parcelles</th>
                  <th className="text-right py-3 px-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-slate-100 hover:bg-[#F7F8F5]">
                    <td className="py-3.5 px-3 font-semibold text-slate-900">{u.nom}</td>
                    <td className="py-3.5 px-3 text-slate-600">{u.email}</td>
                    <td className="py-3.5 px-3">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold bg-white focus:border-[#166534] outline-none"
                      >
                        {roles.map((r) => (
                          <option key={r} value={r}>
                            {r.charAt(0).toUpperCase() + r.slice(1)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-3 text-slate-500 text-xs tabular-nums">
                      {u.created_at ? new Date(u.created_at).toLocaleDateString('fr-FR') : '-'}
                    </td>
                    <td className="py-3.5 px-3 text-slate-700 font-medium tabular-nums">
                      {u.parcelles_count || 0}
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <button
                        onClick={() => handleDeleteUser(u.id, u.nom)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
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
          <p className="text-slate-400 text-sm text-center py-8">Aucun utilisateur</p>
        )}
      </div>
    </div>
  );
}
