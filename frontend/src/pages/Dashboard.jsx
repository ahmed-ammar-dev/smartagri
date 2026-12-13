import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  LuMap,
  LuSprout,
  LuPackage,
  LuWallet,
  LuTriangleAlert,
  LuX,
  LuArrowRight,
  LuWrench,
  LuPlus,
  LuTrendingUp,
} from 'react-icons/lu';
import { dashboardService, meteoService } from '../services/api';
import toast from 'react-hot-toast';

const COLORS = ['#15803D', '#10B981', '#F59E0B', '#EA580C', '#0284C7', '#64748B'];

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recoltesEvolution, setRecoltesEvolution] = useState([]);
  const [depensesRepartition, setDepensesRepartition] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [dismissedAlerts, setDismissedAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [statsRes, evolutionRes, repartitionRes, activityRes] = await Promise.allSettled([
        dashboardService.getStats(),
        dashboardService.getRecoltesEvolution(),
        dashboardService.getDepensesRepartition(),
        dashboardService.getRecentActivity(),
      ]);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);
      if (evolutionRes.status === 'fulfilled') setRecoltesEvolution(evolutionRes.value.data);
      if (repartitionRes.status === 'fulfilled') setDepensesRepartition(repartitionRes.value.data);
      if (activityRes.status === 'fulfilled') setRecentActivity(activityRes.value.data);

      try {
        const alertsRes = await meteoService.getAlerts();
        setAlerts(alertsRes.data.alerts || []);
      } catch {
        /* Weather API key may not be configured */
      }
    } catch {
      toast.error('Erreur lors du chargement du tableau de bord');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-slate-200 border-t-[#166534]" />
      </div>
    );
  }

  const visibleAlerts = alerts
    .map((a, i) => ({ ...a, _idx: i }))
    .filter((a) => !dismissedAlerts.includes(a._idx))
    .slice(0, 3);

  const totalDepensesChart = depensesRepartition.reduce(
    (acc, item) => acc + parseFloat(item.total || 0),
    0
  );

  const statCards = [
    {
      label: 'Total Parcelles',
      value: stats?.total_parcelles || 0,
      sub: 'Parcelles enregistrées',
      icon: LuMap,
      iconClass: 'bg-[#DCFCE7] text-[#15803D]',
      badge: 'Exploitation active',
      badgeClass: 'bg-[#ECFDF5] text-[#065F46]',
    },
    {
      label: 'Cultures Actives',
      value: stats?.cultures_actives || 0,
      sub: 'Cycles en cours',
      icon: LuSprout,
      iconClass: 'bg-[#ECFDF5] text-[#059669]',
      badge: 'Suivi agronomique',
      badgeClass: 'bg-[#ECFDF5] text-[#065F46]',
    },
    {
      label: 'Récoltes ce mois',
      value: stats?.recoltes_ce_mois || 0,
      sub: 'Entrées enregistrées',
      icon: LuPackage,
      iconClass: 'bg-amber-50 text-amber-700',
      badge: 'Production',
      badgeClass: 'bg-amber-50 text-amber-800',
    },
    {
      label: 'Rentabilité Globale',
      value: `${(stats?.rentabilite_globale || 0).toLocaleString('fr-FR')} TND`,
      sub: 'Marge nette cumulée',
      icon: LuWallet,
      iconClass: 'bg-[#ECFDF5] text-[#065F46]',
      badge: (stats?.rentabilite_globale || 0) >= 0 ? 'Bénéficiaire' : 'Déficitaire',
      badgeClass:
        (stats?.rentabilite_globale || 0) >= 0
          ? 'bg-[#ECFDF5] text-[#065F46]'
          : 'bg-red-50 text-red-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Tableau de bord
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Vue d’ensemble agronomique et financière de votre exploitation
          </p>
        </div>
        <Link
          to="/parcelles"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#166534] hover:bg-[#15803D] text-white text-sm font-semibold rounded-lg shadow-xs transition-all w-fit"
        >
          <LuPlus className="w-4 h-4" />
          <span>Nouvelle Parcelle</span>
        </Link>
      </div>

      {/* Dismissible Weather Alerts */}
      {visibleAlerts.length > 0 && (
        <div className="space-y-2.5">
          {visibleAlerts.map((alert) => {
            const isDanger = alert.severity === 'danger';
            const isWarning = alert.severity === 'warning';
            return (
              <div
                key={alert._idx}
                role="alert"
                className={`relative overflow-hidden rounded-xl border p-4 flex items-start justify-between gap-4 shadow-xs ${
                  isDanger
                    ? 'bg-red-50 border-red-200 text-red-900'
                    : isWarning
                    ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#78350F]'
                    : 'bg-sky-50 border-sky-200 text-sky-900'
                }`}
              >
                <div
                  className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                    isDanger ? 'bg-red-600' : isWarning ? 'bg-[#D97706]' : 'bg-sky-600'
                  }`}
                />
                <div className="flex items-start gap-3 pl-2">
                  <div
                    className={`p-2 rounded-lg shrink-0 ${
                      isDanger
                        ? 'bg-red-100 text-red-700'
                        : isWarning
                        ? 'bg-[#FEF3C7] text-[#D97706]'
                        : 'bg-sky-100 text-sky-700'
                    }`}
                  >
                    <LuTriangleAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-0.5">
                      <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/70">
                        {isDanger ? 'Alerte Critique' : isWarning ? 'Vigilance Météo' : 'Information'}
                      </span>
                    </div>
                    <p className="text-sm font-medium">{alert.message}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDismissedAlerts((prev) => [...prev, alert._idx])}
                  className="p-1.5 rounded-lg hover:bg-black/5 transition-colors shrink-0"
                  aria-label="Fermer l'alerte"
                >
                  <LuX className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div
              key={i}
              className="flex flex-col justify-between p-5 rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    {card.label}
                  </span>
                  <div className={`w-10 h-10 rounded-xl ${card.iconClass} flex items-center justify-center`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
                <div className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight tabular-nums">
                  {card.value}
                </div>
              </div>
              <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${card.badgeClass}`}>
                  {card.badge}
                </span>
                <span className="text-xs text-slate-400 truncate">{card.sub}</span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Two-Column Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Évolution des récoltes */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Évolution des récoltes
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Quantités récoltées sur les 6 derniers mois (kg)
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <LuTrendingUp className="w-4 h-4" />
            </div>
          </div>

          {recoltesEvolution.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={recoltesEvolution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="mois" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '0.75rem',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="total_kg" fill="#15803D" radius={[6, 6, 0, 0]} name="Quantité (kg)" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] flex flex-col items-center justify-center text-slate-400 text-sm bg-[#F7F8F5]/60 rounded-xl border border-dashed border-slate-200">
              Aucune donnée de récolte pour le moment
            </div>
          )}
        </div>

        {/* Répartition des dépenses */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Répartition des dépenses
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Total engagé :{' '}
              <span className="font-semibold text-slate-700 tabular-nums">
                {totalDepensesChart.toLocaleString('fr-FR')} TND
              </span>
            </p>
          </div>

          {depensesRepartition.length > 0 ? (
            <>
              <div className="my-2">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={depensesRepartition}
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                      dataKey="total"
                      nameKey="categorie"
                    >
                      {depensesRepartition.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => `${parseFloat(value).toLocaleString('fr-FR')} TND`}
                      contentStyle={{
                        borderRadius: '0.75rem',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 pt-2 border-t border-slate-100">
                {depensesRepartition.map((d, i) => {
                  const pct =
                    totalDepensesChart > 0
                      ? ((parseFloat(d.total) / totalDepensesChart) * 100).toFixed(0)
                      : 0;
                  return (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: COLORS[i % COLORS.length] }}
                        />
                        <span className="text-slate-700 font-medium truncate">{d.categorie}</span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 tabular-nums">
                        <span className="text-slate-400 font-semibold">{pct}%</span>
                        <span className="text-slate-900 font-semibold">
                          {parseFloat(d.total).toLocaleString('fr-FR')} TND
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="h-[260px] flex items-center justify-center text-slate-400 text-sm bg-[#F7F8F5]/60 rounded-xl border border-dashed border-slate-200 mt-4">
              Aucune dépense enregistrée
            </div>
          )}
        </div>
      </section>

      {/* Activité récente */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Activité récente du domaine
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Dernières interventions culturales et récoltes enregistrées
            </p>
          </div>
          <Link
            to="/parcelles"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534] hover:text-[#15803D]"
          >
            <span>Voir les parcelles</span>
            <LuArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentActivity.length > 0 ? (
          <div className="space-y-2">
            {recentActivity.map((activity, i) => {
              const isRecolte = activity.type === 'recolte';
              return (
                <div
                  key={i}
                  className="flex items-center justify-between gap-4 p-3 rounded-xl hover:bg-[#F7F8F5] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        isRecolte
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-[#ECFDF5] text-[#065F46]'
                      }`}
                    >
                      {isRecolte ? <LuPackage className="w-4 h-4" /> : <LuWrench className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {activity.label}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            isRecolte
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-[#DCFCE7] text-[#15803D]'
                          }`}
                        >
                          {isRecolte ? 'Récolte' : 'Intervention'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {activity.parcelle} — {activity.description}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-slate-400 whitespace-nowrap tabular-nums">
                    {new Date(activity.date).toLocaleDateString('fr-FR')}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-slate-400 text-sm py-8 text-center">
            Aucune activité récente. Commencez par créer une parcelle !
          </p>
        )}
      </section>
    </div>
  );
}
