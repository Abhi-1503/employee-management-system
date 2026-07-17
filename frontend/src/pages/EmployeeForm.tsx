import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import type { Employee } from '../types';

interface FormState {
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  department: string;
  designation: string;
  salary: string;
  joiningDate: string;
  status: 'ACTIVE' | 'INACTIVE';
  role: 'SUPER_ADMIN' | 'HR_MANAGER' | 'EMPLOYEE';
  reportingManager: string;
}

const EMPTY: FormState = {
  employeeId: '',
  name: '',
  email: '',
  phone: '',
  password: '',
  department: '',
  designation: '',
  salary: '',
  joiningDate: '',
  status: 'ACTIVE',
  role: 'EMPLOYEE',
  reportingManager: '',
};

export default function EmployeeForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState<FormState>(EMPTY);
  const [managers, setManagers] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    api
      .get('/employees', { params: { limit: 100 } })
      .then((res) => setManagers(res.data.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/employees/${id}`)
      .then((res) => {
        const e: Employee = res.data.data;
        setForm({
          employeeId: e.employeeId,
          name: e.name,
          email: e.email,
          phone: e.phone,
          password: '',
          department: e.department,
          designation: e.designation,
          salary: String(e.salary),
          joiningDate: e.joiningDate.slice(0, 10),
          status: e.status,
          role: e.role,
          reportingManager: typeof e.reportingManager === 'object' && e.reportingManager ? e.reportingManager._id : '',
        });
      })
      .catch(() => setError('Could not load employee.'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFieldErrors({});

    const payload: Record<string, unknown> = {
      ...form,
      salary: Number(form.salary),
      reportingManager: form.reportingManager || null,
    };
    if (isEdit && !form.password) delete payload.password;

    try {
      if (isEdit) {
        await api.put(`/employees/${id}`, payload);
      } else {
        await api.post('/employees', payload);
      }
      navigate('/employees');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not save employee.');
      const errs: Record<string, string> = {};
      (err.response?.data?.errors || []).forEach((fe: { field: string; message: string }) => {
        errs[fe.field] = fe.message;
      });
      setFieldErrors(errs);
    } finally {
      setSaving(false);
    }
  }

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  if (loading) return <div className="text-sm text-slate-500">Loading…</div>;

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-2xl font-semibold tracking-tight">
        {isEdit ? 'Edit employee' : 'Add employee'}
      </h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        {isEdit ? 'Update employee details and reporting line.' : 'Create a new employee record and login.'}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5 rounded-xl2 border border-slate-100 bg-white p-6 shadow-card dark:border-white/5 dark:bg-[#151B24]">
        {error && <div className="rounded-lg bg-danger-500/10 px-3 py-2 text-sm text-danger-500">{error}</div>}

        <div className="grid grid-cols-2 gap-4">
          <Field label="Employee ID" error={fieldErrors.employeeId}>
            <input
              required
              disabled={isEdit}
              value={form.employeeId}
              onChange={(e) => set('employeeId', e.target.value)}
              className="input"
            />
          </Field>
          <Field label="Full name" error={fieldErrors.name}>
            <input required value={form.name} onChange={(e) => set('name', e.target.value)} className="input" />
          </Field>
          <Field label="Email" error={fieldErrors.email}>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
              className="input"
            />
          </Field>
          <Field label="Phone" error={fieldErrors.phone}>
            <input required value={form.phone} onChange={(e) => set('phone', e.target.value)} className="input" />
          </Field>
          <Field label={isEdit ? 'New password (optional)' : 'Password'} error={fieldErrors.password}>
            <input
              type="password"
              required={!isEdit}
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              placeholder={isEdit ? 'Leave blank to keep current' : ''}
              className="input"
            />
          </Field>
          <Field label="Department" error={fieldErrors.department}>
            <input required value={form.department} onChange={(e) => set('department', e.target.value)} className="input" />
          </Field>
          <Field label="Designation" error={fieldErrors.designation}>
            <input required value={form.designation} onChange={(e) => set('designation', e.target.value)} className="input" />
          </Field>
          <Field label="Salary" error={fieldErrors.salary}>
            <input
              type="number"
              min={0}
              required
              value={form.salary}
              onChange={(e) => set('salary', e.target.value)}
              className="input"
            />
          </Field>
          <Field label="Joining date" error={fieldErrors.joiningDate}>
            <input
              type="date"
              required
              value={form.joiningDate}
              onChange={(e) => set('joiningDate', e.target.value)}
              className="input"
            />
          </Field>
          <Field label="Status">
            <select value={form.status} onChange={(e) => set('status', e.target.value as FormState['status'])} className="input">
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </Field>
          <Field label="Role" error={fieldErrors.role}>
            <select value={form.role} onChange={(e) => set('role', e.target.value as FormState['role'])} className="input">
              <option value="EMPLOYEE">Employee</option>
              <option value="HR_MANAGER">HR Manager</option>
              {isSuperAdmin && <option value="SUPER_ADMIN">Super Admin</option>}
            </select>
          </Field>
          <Field label="Reporting manager">
            <select
              value={form.reportingManager}
              onChange={(e) => set('reportingManager', e.target.value)}
              className="input"
            >
              <option value="">No manager</option>
              {managers
                .filter((m) => m._id !== id)
                .map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} — {m.designation}
                  </option>
                ))}
            </select>
          </Field>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
          >
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create employee'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/employees')}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-white/10 dark:text-slate-300"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-ink dark:text-slate-200">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-danger-500">{error}</span>}
    </label>
  );
}
