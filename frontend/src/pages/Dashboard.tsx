import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Users, UserCheck, UserX, Building2 } from 'lucide-react';
import api from '../api/axios';
import { SkeletonCard } from '../components/Skeleton';
import type { DashboardStats, Employee } from '../types';

const STATUS_COLORS = ['#0E9F7E', '#DC3545'];

function StatCard({
  label,
  value,
  icon: Icon,
  tint,
}: {
  label: string;
  value: number;
  icon: any;
  tint: string;
}) {
  return (
    <div className="rounded-xl2 border border-slate-100 bg-white p-5 shadow-card dark:border-white/5 dark:bg-[#151B24]">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${tint}`}>
          <Icon size={18} />
        </div>
      </div>
      <p className="mt-3 font-display text-3xl font-semibold tracking-tight">{value}</p>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recent, setRecent] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get('/employees/stats/dashboard'),
      api.get('/employees', { params: { sortBy: 'joiningDate', sortOrder: 'desc', limit: 5 } }),
    ])
      .then(([statsRes, recentRes]) => {
        setStats(statsRes.data.data);
        setRecent(recentRes.data.data);
      })
      .catch(() => setError('Could not load dashboard statistics.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            A snapshot of your organization right now.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <SkeletonCard className="h-72 lg:col-span-2" />
          <SkeletonCard className="h-72" />
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return <div className="text-sm text-danger-500">{error}</div>;
  }

  const statusData = [
    { name: 'Active', value: stats.activeEmployees },
    { name: 'Inactive', value: stats.inactiveEmployees },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          A snapshot of your organization right now.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total employees" value={stats.totalEmployees} icon={Users} tint="bg-brand-50 text-brand-600 dark:bg-brand-500/10" />
        <StatCard label="Active" value={stats.activeEmployees} icon={UserCheck} tint="bg-accent-500/10 text-accent-500" />
        <StatCard label="Inactive" value={stats.inactiveEmployees} icon={UserX} tint="bg-danger-500/10 text-danger-500" />
        <StatCard label="Departments" value={stats.departmentCount} icon={Building2} tint="bg-warn-500/10 text-warn-500" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl2 border border-slate-100 bg-white p-5 shadow-card dark:border-white/5 dark:bg-[#151B24] lg:col-span-2">
          <h2 className="mb-4 font-display text-base font-semibold">Headcount by department</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={stats.departmentBreakdown} margin={{ left: -20 }}>
              <XAxis dataKey="department" tick={{ fontSize: 12 }} interval={0} angle={-15} textAnchor="end" height={50} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip cursor={{ fill: 'rgba(44,93,229,0.06)' }} />
              <Bar dataKey="count" fill="#2C5DE5" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl2 border border-slate-100 bg-white p-5 shadow-card dark:border-white/5 dark:bg-[#151B24]">
          <h2 className="mb-4 font-display text-base font-semibold">Status split</h2>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                {statusData.map((_, i) => (
                  <Cell key={i} fill={STATUS_COLORS[i]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-2 flex justify-center gap-4 text-xs">
            {statusData.map((s, i) => (
              <span key={s.name} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLORS[i] }} />
                {s.name}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl2 border border-slate-100 bg-white p-5 shadow-card dark:border-white/5 dark:bg-[#151B24]">
        <h2 className="mb-4 font-display text-base font-semibold">Recently joined</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No employees yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-white/5">
            {recent.map((emp) => (
              <li key={emp._id}>
                <Link
                  to={`/employees/${emp._id}`}
                  className="flex items-center justify-between gap-3 py-2.5 hover:text-brand-600"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500/10 font-display text-xs font-semibold text-brand-600 dark:bg-brand-500/15 dark:text-brand-500">
                      {emp.name
                        .split(' ')
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join('')
                        .toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-ink dark:text-slate-100">{emp.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {emp.designation} · {emp.department}
                      </p>
                    </div>
                  </div>
                  <span className="whitespace-nowrap text-xs text-slate-400">
                    Joined {new Date(emp.joiningDate).toLocaleDateString()}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
