import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ChevronDown, ChevronRight as ChevronRightIcon, ZoomIn, ZoomOut, Network } from 'lucide-react';
import api from '../api/axios';
import { SkeletonCard } from '../components/Skeleton';
import { EmptyState } from '../components/EmptyState';
import type { OrgNode } from '../types';

function matchesSearch(node: OrgNode, term: string) {
  const t = term.toLowerCase();
  return (
    node.name.toLowerCase().includes(t) ||
    node.designation.toLowerCase().includes(t) ||
    node.employeeId.toLowerCase().includes(t)
  );
}

function subtreeMatches(node: OrgNode, term: string): boolean {
  if (matchesSearch(node, term)) return true;
  return node.children?.some((c) => subtreeMatches(c, term)) ?? false;
}

function NodeCard({
  node,
  highlighted,
  collapsed,
  onToggleCollapse,
  registerRef,
}: {
  node: OrgNode;
  highlighted: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  registerRef: (id: string, el: HTMLDivElement | null) => void;
}) {
  const hasChildren = node.children && node.children.length > 0;

  return (
    <div ref={(el) => registerRef(node._id, el)} className="relative w-52 shrink-0">
      <Link
        to={`/employees/${node._id}`}
        className={`block rounded-xl2 border bg-white px-4 py-3 text-left shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lg dark:bg-[#151B24] ${
          highlighted
            ? 'border-brand-500 ring-2 ring-brand-500/40'
            : 'border-slate-100 dark:border-white/5'
        }`}
      >
        <p className="truncate text-sm font-semibold text-ink dark:text-slate-100">{node.name}</p>
        <p className="truncate text-xs text-slate-500 dark:text-slate-400">{node.designation}</p>
        <div className="mt-2 flex items-center justify-between">
          <span className="font-mono text-[10px] text-slate-400">{node.employeeId}</span>
          <span
            className={`inline-flex h-1.5 w-1.5 rounded-full ${
              node.status === 'ACTIVE' ? 'bg-accent-500' : 'bg-danger-500'
            }`}
          />
        </div>
      </Link>
      {hasChildren && (
        <button
          onClick={onToggleCollapse}
          title={collapsed ? 'Expand' : 'Collapse'}
          className="absolute -bottom-3 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-card hover:text-brand-600 dark:border-white/10 dark:bg-[#151B24] dark:text-slate-400"
        >
          {collapsed ? <ChevronRightIcon size={13} /> : <ChevronDown size={13} />}
        </button>
      )}
    </div>
  );
}

function TreeBranch({
  node,
  searchTerm,
  collapsedIds,
  onToggleCollapse,
  registerRef,
}: {
  node: OrgNode;
  searchTerm: string;
  collapsedIds: Set<string>;
  onToggleCollapse: (id: string) => void;
  registerRef: (id: string, el: HTMLDivElement | null) => void;
}) {
  const hasChildren = node.children && node.children.length > 0;
  const searching = searchTerm.trim().length > 0;
  // While searching, force-expand any branch that contains a match so results stay visible.
  const isCollapsed = searching ? false : collapsedIds.has(node._id);
  const highlighted = searching && matchesSearch(node, searchTerm);
  const visibleChildren = searching ? node.children.filter((c) => subtreeMatches(c, searchTerm)) : node.children;

  return (
    <div className="flex flex-col items-center">
      <NodeCard
        node={node}
        highlighted={highlighted}
        collapsed={isCollapsed}
        onToggleCollapse={() => onToggleCollapse(node._id)}
        registerRef={registerRef}
      />
      {hasChildren && !isCollapsed && visibleChildren.length > 0 && (
        <>
          <div className="h-6 w-px bg-slate-200 dark:bg-white/10" />
          <div className="flex items-start">
            {visibleChildren.map((child) => (
              <div key={child._id} className="flex flex-col items-center px-4">
                <div className="h-px w-full bg-slate-200 dark:bg-white/10" />
                <div className="h-6 w-px bg-slate-200 dark:bg-white/10" />
                <TreeBranch
                  node={child}
                  searchTerm={searchTerm}
                  collapsedIds={collapsedIds}
                  onToggleCollapse={onToggleCollapse}
                  registerRef={registerRef}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function OrgChart() {
  const [roots, setRoots] = useState<OrgNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [zoom, setZoom] = useState(1);
  const nodeRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const scrolledForTerm = useRef('');

  useEffect(() => {
    api
      .get('/organization/tree')
      .then((res) => setRoots(res.data.data))
      .catch(() => setError('Could not load the organization tree.'))
      .finally(() => setLoading(false));
  }, []);

  function registerRef(id: string, el: HTMLDivElement | null) {
    if (el) nodeRefs.current.set(id, el);
    else nodeRefs.current.delete(id);
  }

  function toggleCollapse(id: string) {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const visibleRoots = useMemo(() => {
    if (!searchTerm.trim()) return roots;
    return roots.filter((r) => subtreeMatches(r, searchTerm));
  }, [roots, searchTerm]);

  useEffect(() => {
    if (!searchTerm.trim() || scrolledForTerm.current === searchTerm) return;
    const term = searchTerm.toLowerCase();
    for (const root of roots) {
      const stack = [root];
      while (stack.length) {
        const n = stack.pop()!;
        if (matchesSearch(n, term)) {
          nodeRefs.current.get(n._id)?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
          scrolledForTerm.current = searchTerm;
          return;
        }
        stack.push(...n.children);
      }
    }
  }, [searchTerm, roots]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Organization chart</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Reporting lines across the company, top to bottom.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Find a person…"
              className="w-56 rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus-ring dark:border-white/10 dark:bg-transparent"
            />
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 px-1.5 py-1 dark:border-white/10">
            <button
              onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.1).toFixed(2)))}
              className="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
              aria-label="Zoom out"
            >
              <ZoomOut size={16} />
            </button>
            <span className="w-10 text-center text-xs text-slate-500 dark:text-slate-400">{Math.round(zoom * 100)}%</span>
            <button
              onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(2)))}
              className="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
              aria-label="Zoom in"
            >
              <ZoomIn size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-auto rounded-xl2 border border-slate-100 bg-slate-50/60 p-8 dark:border-white/5 dark:bg-white/[0.02]">
        {loading ? (
          <div className="flex justify-center gap-16">
            <SkeletonCard className="h-24 w-52" />
            <SkeletonCard className="h-24 w-52" />
            <SkeletonCard className="h-24 w-52" />
          </div>
        ) : error ? (
          <p className="text-sm text-danger-500">{error}</p>
        ) : visibleRoots.length === 0 ? (
          <EmptyState icon={Network} title="No matches" description="No one in the org chart matches that search." />
        ) : (
          <div className="flex min-w-max justify-center gap-16" style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}>
            {visibleRoots.map((root) => (
              <TreeBranch
                key={root._id}
                node={root}
                searchTerm={searchTerm}
                collapsedIds={collapsedIds}
                onToggleCollapse={toggleCollapse}
                registerRef={registerRef}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
