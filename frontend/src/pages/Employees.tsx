import { useEffect, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Plus,
  Upload,
  Download,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Pencil,
  SlidersHorizontal,
  Users as UsersIcon,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';
import { useConfirm } from '../components/ConfirmContext';
import { useDebounce } from '../hooks/useDebounce';
import { SkeletonRow } from '../components/Skeleton';
import { EmptyState } from '../components/EmptyState';
import type { Employee, EmployeeListResponse } from '../types';

const PAGE_SIZES = [10, 25, 50];

function initialsOf(name: string) {
  return name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function Employees() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const [params, setParams] = useSearchParams();
  const [result, setResult] = useState<EmployeeListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [departments, setDepartments] = useState<string[]>([]);
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const search = params.get('search') || '';
  const department = params.get('department') || '';
  const status = params.get('status') || '';
  const designation = params.get('designation') || '';
  const minSalary = params.get('minSalary') || '';
  const maxSalary = params.get('maxSalary') || '';
  const joiningFrom = params.get('joiningFrom') || '';
  const joiningTo = params.get('joiningTo') || '';
  const sortBy = params.get('sortBy') || 'createdAt';
  const sortOrder = params.get('sortOrder') || 'desc';
  const page = Number(params.get('page') || 1);
  const limit = Number(params.get('limit') || 10);

  const [searchInput, setSearchInput] = useState(search);
  const debouncedSearch = useDebounce(searchInput, 350);

  const filterQuery = {
    search,
    department,
    status,
    designation,
    minSalary,
    maxSalary,
    joiningFrom,
    joiningTo,
    sortBy,
    sortOrder,
  };

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setParams(next);
  }

  useEffect(() => {
    if (debouncedSearch !== search) updateParam('search', debouncedSearch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  useEffect(() => {
    api
      .get('/employees/stats/dashboard')
      .then((res) => setDepartments(res.data.data.departments || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .get('/employees', { params: { ...filterQuery, page, limit } })
      .then((res) => setResult(res.data))
      .catch(() => setError('Could not load employees.'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, department, status, designation, minSalary, maxSalary, joiningFrom, joiningTo, sortBy, sortOrder, page, limit]);

  async function handleDelete(id: string, name: string) {
    const ok = await confirm({
      title: `Remove ${name}?`,
      description: 'This can be reversed by an administrator.',
      confirmLabel: 'Remove',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/employees/${id}`);
      setResult((prev) => (prev ? { ...prev, data: prev.data.filter((e) => e._id !== id) } : prev));
      toast(`${name} was removed.`, 'success');
    } catch (err: any) {
      toast(err.response?.data?.message || 'Delete failed', 'error');
    }
  }

  async function handleImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await api.post('/employees/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast(
        `Imported ${res.data.created} employees${res.data.failed.length ? `, ${res.data.failed.length} failed` : ''}.`,
        res.data.failed.length ? 'info' : 'success',
      );
      updateParam('page', '1');
    } catch (err: any) {
      toast(err.response?.data?.message || 'Import failed', 'error');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      const res = await api.get('/employees/export', { params: filterQuery, responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = `employees-${Date.now()}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast('Export failed', 'error');
    } finally {
      setExporting(false);
    }
  }

  const canManage = user?.role === 'SUPER_ADMIN' || user?.role === 'HR_MANAGER';
  const hasMoreFiltersActive = Boolean(designation || minSalary || maxSalary || joiningFrom || joiningTo);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Employees</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {result ? `${result.pagination.total} people across your organization` : 'Loading…'}
          </p>
        </div>
        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExport}
              disabled={exporting}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-60 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
            >
              <Download size={16} />
              {exporting ? 'Exporting…' : 'Export CSV'}
            </button>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5">
              <Upload size={16} />
              {importing ? 'Importing…' : 'Import CSV'}
              <input type="file" accept=".csv" className="hidden" onChange={handleImport} disabled={importing} />
            </label>
            <button
              onClick={() => navigate('/employees/new')}
              className="flex items-center gap-2 rounded-lg bg-brand-500 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-600"
            >
              <Plus size={16} />
              Add employee
            </button>
          </div>
        )}
      </div>

      <div className="space-y-3 rounded-xl2 border border-slate-100 bg-white p-4 shadow-card dark:border-white/5 dark:bg-[#151B24]">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name or email…"
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus-ring dark:border-white/10 dark:bg-transparent"
            />
          </div>
          <select
            value={department}
            onChange={(e) => updateParam('department', e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring dark:border-white/10 dark:bg-[#10151C]"
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => updateParam('status', e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring dark:border-white/10 dark:bg-[#10151C]"
          >
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
          <select
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [sb, so] = e.target.value.split(':');
              const next = new URLSearchParams(params);
              next.set('sortBy', sb);
              next.set('sortOrder', so);
              next.set('page', '1');
              setParams(next);
            }}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus-ring dark:border-white/10 dark:bg-[#10151C]"
          >
            <option value="createdAt:desc">Newest first</option>
            <option value="name:asc">Name A–Z</option>
            <option value="name:desc">Name Z–A</option>
            <option value="joiningDate:asc">Joining date (oldest)</option>
            <option value="joiningDate:desc">Joining date (newest)</option>
            <option value="salary:desc">Salary (highest)</option>
            <option value="salary:asc">Salary (lowest)</option>
          </select>
          <button
            onClick={() => setShowMoreFilters((v) => !v)}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium ${
              hasMoreFiltersActive
                ? 'border-brand-500/30 bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-500'
                : 'border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5'
            }`}
          >
            <SlidersHorizontal size={16} />
            More filters
          </button>
        </div>

        {showMoreFilters && (
          <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 dark:border-white/5 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Designation
              <input
                value={designation}
                onChange={(e) => updateParam('designation', e.target.value)}
                placeholder="e.g. Engineer"
                className="input mt-1"
              />
            </label>
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Min salary
              <input
                type="number"
                min={0}
                value={minSalary}
                onChange={(e) => updateParam('minSalary', e.target.value)}
                className="input mt-1"
              />
            </label>
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Max salary
              <input
                type="number"
                min={0}
                value={maxSalary}
                onChange={(e) => updateParam('maxSalary', e.target.value)}
                className="input mt-1"
              />
            </label>
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Joined between
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="date"
                  value={joiningFrom}
                  onChange={(e) => updateParam('joiningFrom', e.target.value)}
                  className="input"
                />
                <input
                  type="date"
                  value={joiningTo}
                  onChange={(e) => updateParam('joiningTo', e.target.value)}
                  className="input"
                />
              </div>
            </label>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-xl2 border border-slate-100 bg-white shadow-card dark:border-white/5 dark:bg-[#151B24]">
        <div className="max-h-[65vh] overflow-y-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-slate-100 bg-slate-50/95 text-xs uppercase tracking-wide text-slate-500 backdrop-blur dark:border-white/5 dark:bg-[#151B24]/95 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">Employee</th>
                <th className="px-5 py-3 font-medium">Department</th>
                <th className="px-5 py-3 font-medium">Designation</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Manager</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
              ) : error ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-danger-500">
                    {error}
                  </td>
                </tr>
              ) : result?.data.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState icon={UsersIcon} title="No employees match your filters" description="Try adjusting or clearing some filters." />
                  </td>
                </tr>
              ) : (
                result?.data.map((emp) => (
                  <tr key={emp._id} className="hover:bg-slate-50/70 dark:hover:bg-white/5">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500/10 font-display text-xs font-semibold text-brand-600 dark:bg-brand-500/15 dark:text-brand-500">
                          {initialsOf(emp.name)}
                        </div>
                        <div>
                          <Link to={`/employees/${emp._id}`} className="font-medium text-ink hover:text-brand-600 dark:text-slate-100">
                            {emp.name}
                          </Link>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{emp.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{emp.department}</td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{emp.designation}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                          emp.status === 'ACTIVE'
                            ? 'bg-accent-500/10 text-accent-500'
                            : 'bg-danger-500/10 text-danger-500'
                        }`}
                      >
                        {emp.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                      {typeof emp.reportingManager === 'object' && emp.reportingManager ? emp.reportingManager.name : '—'}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <Link
                          to={`/employees/${emp._id}/edit`}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-white/10"
                          title="Edit"
                        >
                          <Pencil size={15} />
                        </Link>
                        {user?.role === 'SUPER_ADMIN' && (
                          <button
                            onClick={() => handleDelete(emp._id, emp.name)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-danger-500/10 hover:text-danger-500"
                            title="Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {result && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span>
              Page {result.pagination.page} of {result.pagination.totalPages} · {result.pagination.total} total
            </span>
            <select
              value={limit}
              onChange={(e) => updateParam('limit', e.target.value)}
              className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-white/10 dark:bg-[#10151C]"
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>
          </div>
          {result.pagination.totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button
                disabled={page <= 1}
                onClick={() => updateParam('page', String(page - 1))}
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40 dark:border-white/10"
              >
                <ChevronLeft size={14} /> Prev
              </button>
              {Array.from({ length: result.pagination.totalPages }, (_, i) => i + 1)
                .filter((p) => p === 1 || p === result.pagination.totalPages || Math.abs(p - page) <= 1)
                .reduce<(number | 'ellipsis')[]>((acc, p, i, arr) => {
                  if (i > 0 && p - (arr[i - 1] as number) > 1) acc.push('ellipsis');
                  acc.push(p);
                  return acc;
                }, [])
                .map((p, i) =>
                  p === 'ellipsis' ? (
                    <span key={`e${i}`} className="px-1.5 text-slate-400">
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => updateParam('page', String(p))}
                      className={`rounded-lg border px-3 py-1.5 ${
                        p === page
                          ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-500'
                          : 'border-slate-200 dark:border-white/10'
                      }`}
                    >
                      {p}
                    </button>
                  ),
                )}
              <button
                disabled={page >= result.pagination.totalPages}
                onClick={() => updateParam('page', String(page + 1))}
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40 dark:border-white/10"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
