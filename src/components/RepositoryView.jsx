import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import TextField from '@atlaskit/textfield';
import Button from '@atlaskit/button/new';
import Pagination from '@atlaskit/pagination';
import { subscribeResources } from '../lib/store';
import MaterialCard from './MaterialCard';
import { GRADE_GROUPS, DIFFICULTY_LEVELS, appliesToGrade } from '../data/levels';

const PAGE_SIZE = 8;

const chipStyle = {
  border: 'none',
  cursor: 'pointer',
  padding: '8px 16px',
  borderRadius: 999,
  font: 'inherit',
  fontSize: 14,
  fontWeight: 500,
  letterSpacing: '0.03em',
  boxShadow: 'var(--shadow-soft)',
  transition: 'background .2s, color .2s',
};

const SORTS = [
  { id: 'recientes', label: 'Más recientes' },
  { id: 'titulo', label: 'Título (A-Z)' },
];

/**
 * Integrated catalog view: search, level filter, sort, paginated grid.
 * State is synced to the URL (?q=, ?nivel=) so browsing through the single
 * integrated home page behaves like a real app (deep links + back/forward).
 */
export default function RepositoryView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('recientes');
  const [page, setPage] = useState(1);

  const rawLevel = searchParams.get('nivel') || 'Todos';
  const levelFilter = DIFFICULTY_LEVELS.includes(rawLevel) ? rawLevel : 'Todos';
  const rawGroup = searchParams.get('grupo') || '';
  const groupFilter = GRADE_GROUPS.find((g) => g.id === rawGroup) || null;
  const query = searchParams.get('q') || '';

  useEffect(() => {
    const unsubscribe = subscribeResources(
      (data) => {
        setMaterials(data);
        setLoading(false);
      },
      () => {
        setLoading(false);
      },
    );
    return unsubscribe;
  }, []);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value && value !== 'Todos') {
      next.set(key, value);
      if (key === 'nivel') next.delete('grupo');
      if (key === 'grupo') next.delete('nivel');
    } else {
      next.delete('nivel');
      next.delete('grupo');
    }
    setSearchParams(next, { replace: true });
    setPage(1);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let items = materials.filter((m) => {
      const matchesQuery =
        !q ||
        (m.title && m.title.toLowerCase().includes(q)) ||
        (m.desc && m.desc.toLowerCase().includes(q)) ||
        (m.category && m.category.toLowerCase().includes(q)) ||
        (m.publisher && m.publisher.toLowerCase().includes(q));
      const matchesLevel = levelFilter === 'Todos' || m.level === levelFilter;
      const matchesGroup = groupFilter
        ? groupFilter.grades.some((g) => appliesToGrade(m, g))
        : true;
      return matchesQuery && matchesLevel && matchesGroup;
    });

    if (sortBy === 'titulo') {
      items = [...items].sort((a, b) => (a.title || '').localeCompare(b.title || '', 'es'));
    } else {
      items = [...items].sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
    }
    return items;
  }, [materials, query, levelFilter, groupFilter, sortBy]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const pageStart = filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const pageEnd = Math.min(currentPage * PAGE_SIZE, filtered.length);

  const hasActiveFilters = Boolean(query.trim()) || levelFilter !== 'Todos' || Boolean(groupFilter);

  const clearAll = () => {
    const next = new URLSearchParams();
    setSearchParams(next, { replace: true });
    setPage(1);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* Search + count + sort */}
      <div className="catalog-toolbar">
        <div className="toolbar-search" style={{ minWidth: 200, maxWidth: 460 }}>
          <TextField
            isCompact
            placeholder="Buscar por título, materia o autor..."
            elemAfterInput={<span className="material-symbols-outlined" style={{ color: 'var(--on-surface-variant)' }}>search</span>}
            value={query}
            onChange={(e) => updateParam('q', e.target.value)}
          />
        </div>
        <div className="toolbar-meta">
          <span className="label-lg num" style={{ color: 'var(--on-surface-variant)', whiteSpace: 'nowrap' }}>
            {loading ? '…' : `${filtered.length} recurso${filtered.length === 1 ? '' : 's'}`}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="label-lg" style={{ color: 'var(--on-surface-variant)' }}>Orden:</span>
            <select
              className="nav-select"
              aria-label="Ordenar resultados"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Level + grade filters */}
      <div className="hide-scrollbar" style={{ overflowX: 'auto', padding: '12px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 'max-content' }}>
          <Chip active={levelFilter === 'Todos' && !groupFilter} onClick={() => updateParam('nivel', 'Todos')}>
            Todos
          </Chip>
          <DividerLine />
          <span className="label-lg" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase', marginRight: 8, letterSpacing: '0.05em' }}>
            Nivel
          </span>
          {DIFFICULTY_LEVELS.map((l) => (
            <Chip key={l} active={!groupFilter && levelFilter === l} onClick={() => updateParam('nivel', l)}>
              {l}
            </Chip>
          ))}
          {GRADE_GROUPS.map((group) => (
            <FragmentLevel
              key={group.id}
              group={group}
              groupActive={groupFilter?.id === group.id}
              onGroupClick={() => updateParam('grupo', group.id)}
            />
          ))}
        </div>
      </div>

      {/* Active filter summary */}
      {hasActiveFilters ? (
        <button
          type="button"
          onClick={clearAll}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 8px 6px 12px',
            borderRadius: 999,
            background: 'transparent',
            color: 'var(--primary)',
            border: '1px solid color-mix(in srgb, var(--primary) 45%, transparent)',
            cursor: 'pointer',
            font: 'inherit',
            fontSize: 13,
            fontWeight: 500,
            alignSelf: 'flex-start',
            marginTop: 4,
          }}
        >
          {levelFilter !== 'Todos' ? `Nivel: ${levelFilter}` : null}
          {groupFilter ? `Ciclo: ${groupFilter.label}` : null}
          {(levelFilter !== 'Todos' || groupFilter) && query.trim() ? ' · ' : ''}
          {query.trim() ? `Busca: "${query.trim()}"` : ''}
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>close</span>
        </button>
      ) : null}

      {/* Grid */}
      {loading ? (
        <div className="material-grid" style={{ gap: 24 }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 340 }} />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState hasActiveFilters={hasActiveFilters} onReset={clearAll} />
      ) : (
        <>
          <div className="material-grid">
            {visible.map((m) => (
              <MaterialCard key={m.id} material={m} />
            ))}
          </div>
          {filtered.length > PAGE_SIZE ? (
            <div className="catalog-pagination">
              <span className="label-lg" style={{ color: 'var(--on-surface-variant)', whiteSpace: 'nowrap' }}>
                Mostrando {pageStart}–{pageEnd} de {filtered.length} recursos
              </span>
              <Pagination
                pages={Array.from({ length: pageCount }, (_, i) => i + 1)}
                currentPage={currentPage}
                onChange={(e, selectedPage) => setPage(selectedPage)}
                max={7}
              />
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      style={{
        ...chipStyle,
        background: active ? 'var(--primary)' : 'var(--surface-container)',
        color: active ? 'var(--on-primary)' : 'var(--on-surface)',
      }}
    >
      {children}
    </button>
  );
}

function FragmentLevel({ group, groupActive, onGroupClick }) {
  return (
    <>
      <DividerLine />
      <button
        type="button"
        className="label-lg grupo-chip"
        aria-pressed={groupActive}
        onClick={onGroupClick}
        style={{
          border: 'none',
          background: 'none',
          cursor: 'pointer',
          font: 'inherit',
          color: 'var(--on-surface-variant)',
          textTransform: 'uppercase',
          marginRight: 8,
          letterSpacing: '0.05em',
          fontWeight: groupActive ? 700 : 500,
        }}
      >
        {group.label}
      </button>
    </>
  );
}

function DividerLine() {
  return <div style={{ height: 24, width: 1, background: 'var(--outline-variant)', margin: '0 8px' }} />;
}

function EmptyState({ hasActiveFilters, onReset }) {
  return (
    <div style={{ textAlign: 'center', padding: 64, background: 'var(--surface-container-lowest)', borderRadius: 12 }}>
      <span className="material-symbols-outlined" style={{ fontSize: 44, color: 'var(--outline)' }}>search_off</span>
      <p className="headline-md" style={{ color: 'var(--on-surface)', marginTop: 12 }}>Sin resultados</p>
      <p style={{ color: 'var(--on-surface-variant)', margin: '8px 0 24px' }}>
        {hasActiveFilters
          ? 'No encontramos materiales que coincidan con tu búsqueda o nivel.'
          : 'Todavía no hay materiales publicados.'}
      </p>
      {hasActiveFilters ? (
        <Button appearance="subtle" onClick={onReset}>
          Limpiar filtros
        </Button>
      ) : null}
    </div>
  );
}