import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Pencil, ArrowLeft } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import type { Employee } from '../types';

export default function EmployeeProfile() {
  const { id } = useParams();
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [reportees, setReportees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const isSelf = user?._id === id;
  const canManage = user?.role === 'SUPER_ADMIN' || user?.role === 'HR_MANAGER';

  useEffect(() => {
    setLoading(true);
    Promise.all([api.get(`/employees/${id}`), api.get(`/employees/${id}/reportees`)])
      .then(([empRes, repRes]) => {
        setEmployee(empRes.data.data);
        setReportees(repRes.data.data);
        setName(empRes.data.data.name);
        setPhone(empRes.data.data.phone);
      })
      .catch(() => setError('Could not load this profile.'))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSelfSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      const payload: Record<string, string> = { name, phone };
      if (password) payload.password = password;
      const res = await api.put(`/employees/${id}`, payload);
      setEmployee(res.data.data);
      setEditing(false);
      setPassword('');
      if (isSelf) await refreshUser();
    } catch (err: any) {
      setSaveError(err.response?.data?.message || 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="text-sm text-slate-500">Loading profile…</div>;
  if (error || !employee) return <div className="text-sm text-danger-500">{error}</div>;

  const manager = typeof employee.reportingManager === 'object' ? employee.reportingManager : null;

  return (
    <div className="max-w-3xl space-y-6">
      {canManage && (
        <button
          onClick={() => navigate('/employees')}
          className="flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-600"
        >
          <ArrowLeft size={15} /> Back to employees
        </button>
      )}

      <div className="rounded-xl2 border border-slate-100 bg-white p-6 shadow-card dark:border-white/5 dark:bg-[#151B24]">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-500 font-display text-lg font-semibold text-white">
              {employee.name
                .split(' ')
                .map((p) => p[0])
                .slice(0, 2)
                .join('')}
            </div>
            <div>
              <h1 className="font-display text-xl font-semibold tracking-tight">{employee.name}</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {employee.designation} · {employee.department}
              </p>
              <p className="font-mono text-xs text-slate-400">{employee.employeeId}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                employee.status === 'ACTIVE' ? 'bg-accent-500/10 text-accent-500' : 'bg-danger-500/10 text-danger-500'
              }`}
            >
              {employee.status === 'ACTIVE' ? 'Active' : 'Inactive'}
            </span>
            {canManage && (
              <Link
                to={`/employees/${employee._id}/edit`}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300"
              >
                <Pencil size={14} /> Full edit
              </Link>
            )}
            {isSelf && !editing && (
              <button
                onClick={() => setEditing(true)}
                className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-600"
              >
                <Pencil size={14} /> Edit my info
              </button>
            )}
          </div>
        </div>

        {editing ? (
          <form onSubmit={handleSelfSave} className="mt-6 space-y-4 border-t border-slate-100 pt-6 dark:border-white/5">
            {saveError && <div className="rounded-lg bg-danger-500/10 px-3 py-2 text-sm text-danger-500">{saveError}</div>}
            <div className="grid grid-cols-2 gap-4">
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium">Full name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} className="input" />
              </label>
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium">Phone</span>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input" />
              </label>
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium">New password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Leave blank to keep current"
                  className="input"
                />
              </label>
            </div>
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save changes'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-white/10 dark:text-slate-300"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-slate-100 pt-6 text-sm dark:border-white/5">
            <Detail label="Email" value={employee.email} />
            <Detail label="Phone" value={employee.phone} />
            <Detail label="Salary" value={`$${employee.salary.toLocaleString()}`} />
            <Detail label="Joining date" value={new Date(employee.joiningDate).toLocaleDateString()} />
            <Detail label="Role" value={employee.role.replace('_', ' ')} />
            <Detail label="Reporting manager" value={manager ? `${manager.name} (${manager.designation})` : 'None'} />
          </dl>
        )}
      </div>

      <div className="rounded-xl2 border border-slate-100 bg-white p-6 shadow-card dark:border-white/5 dark:bg-[#151B24]">
        <h2 className="font-display text-base font-semibold">Direct reports ({reportees.length})</h2>
        {reportees.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">No one reports to this person.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100 dark:divide-white/5">
            {reportees.map((r) => (
              <li key={r._id} className="flex items-center justify-between py-2.5 text-sm">
                <Link to={`/employees/${r._id}`} className="font-medium hover:text-brand-600">
                  {r.name}
                </Link>
                <span className="text-slate-500 dark:text-slate-400">{r.designation}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-0.5 font-medium text-ink dark:text-slate-100">{value}</dd>
    </div>
  );
}
