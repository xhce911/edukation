import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Button, { IconButton } from '@atlaskit/button/new';
import Textfield from '@atlaskit/textfield';
import TextArea from '@atlaskit/textarea';
import Field from '@atlaskit/form/Field';
import DynamicTable from '@atlaskit/dynamic-table';
import Pagination from '@atlaskit/pagination';
import Modal, { ModalBody, ModalHeader, ModalTitle, ModalFooter, ModalTransition } from '@atlaskit/modal-dialog';
import Lozenge from '@atlaskit/lozenge';
import Avatar from '@atlaskit/avatar';
import Spinner from '@atlaskit/spinner';
import SectionMessage from '@atlaskit/section-message';
import TrashIcon from '@atlaskit/icon/glyph/trash';
import EditIcon from '@atlaskit/icon/glyph/edit';
import BacklogIcon from '@atlaskit/icon/glyph/backlog';
import CloseIcon from '@atlaskit/icon/glyph/cross';
import { subscribeResources, addResource, updateResource, removeResource } from '../lib/store';
import { uploadFile, deleteFile, fileFormat } from '../lib/files';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { THEME_IDS } from '../theme/themes';
import { isFirebaseConfigured } from '../lib/firebase';
import { useLandingContent, saveLanding } from '../lib/landingStore';
import MaterialForm from '../components/MaterialForm';
import { DIFFICULTY_LEVELS, GRADE_GROUPS, levelAppearance } from '../data/levels';
import ActivitiesAdminView from '../activities/admin/ActivitiesAdminView';

const emptyForm = {
  title: '',
  level: 'Principiante',
  grades: [],
  multigrade: true,
  category: 'Matemáticas',
  desc: '',
  img: '',
  contentUrl: '',
  publisher: '',
  status: 'Activo',
};

const TABLE_PAGE_SIZE = 8;

const navItem = {
  display: 'flex',
  alignItems: 'center',
  padding: '12px 16px',
  borderRadius: 8,
  textDecoration: 'none',
  transition: 'background .2s',
  marginBottom: 4,
  fontSize: 14,
  fontWeight: 500,
  width: '100%',
  textAlign: 'left',
  border: 'none',
  cursor: 'pointer',
  background: 'transparent',
  font: 'inherit',
};

export default function CRMAdminPage() {
  const { user, loading: authLoading, logout, demoMode } = useAuth();
  const { themeId, setTheme, themes } = useTheme();
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [fLevel, setFLevel] = useState('todos');
  const [fGroup, setFGroup] = useState('todos');
  const [fStatus, setFStatus] = useState('todos');
  const [fFormat, setFFormat] = useState('todos');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState(null);
  const [modal, setModal] = useState(null);
  const [attached, setAttached] = useState(null);
  const [pickedFile, setPickedFile] = useState(null);
  const [removeExisting, setRemoveExisting] = useState(false);
  const [fileBusy, setFileBusy] = useState(false);
  const [fileError, setFileError] = useState(null);

  const view = pathname.startsWith('/panel-crm/config')
    ? 'config'
    : pathname.startsWith('/panel-crm/landing')
      ? 'landing'
      : pathname.startsWith('/panel-crm/actividades')
        ? 'actividades'
        : 'materiales';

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

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    setPage(1);
  }, [search, fLevel, fGroup, fStatus, fFormat]);

  const drawerOpen = Boolean(modal?.creating || modal?.editing);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !saving && !fileBusy) setModal(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen, saving, fileBusy]);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const resetEditor = () => {
    setForm(emptyForm);
    setAttached(null);
    setPickedFile(null);
    setRemoveExisting(false);
    setFileError(null);
  };

  const openEdit = (m) => {
    setForm({
      title: m.title || '',
      level: m.level || 'Principiante',
      grades: Array.isArray(m.grades) ? m.grades : [],
      multigrade: m.multigrade ?? true,
      category: m.category || 'Matemáticas',
      desc: m.desc || '',
      img: m.img || '',
      contentUrl: m.contentUrl || '',
      publisher: m.publisher || '',
      status: m.status || 'Activo',
    });
    const file = buildFileMeta(m);
    setAttached(file);
    setPickedFile(null);
    setRemoveExisting(false);
    setFileError(null);
    setModal({ editing: m });
  };

  const openNew = () => {
    resetEditor();
    setModal({ creating: true });
  };

  const handleFileChange = async (payload) => {
    setFileError(null);
    if (payload?.error) {
      setFileError(payload.error);
      return;
    }
    if (payload?.file) {
      setPickedFile(payload.file);
    }
    if (payload?.remove) {
      setPickedFile(null);
      if (attached) setRemoveExisting(true);
    }
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) {
      setNotice({ tone: 'error', text: 'El título es obligatorio.' });
      return;
    }
    if (!form.multigrade && (!form.grades || form.grades.length === 0)) {
      setNotice({ tone: 'error', text: 'Selecciona al menos un grado o marca Multigrado.' });
      return;
    }
    setSaving(true);
    try {
      const patch = { ...form };
      if (pickedFile) {
        setFileBusy(true);
        const meta = await uploadFile(pickedFile);
        Object.assign(patch, meta);
        setFileBusy(false);
        if (modal?.editing && attached) {
          await deleteFile(attached.fileUrl);
        }
      } else if (removeExisting && attached) {
        await deleteFile(attached.fileUrl);
        Object.assign(patch, { fileName: null, fileUrl: null, fileSize: null, format: null });
        setRemoveExisting(false);
      }

      if (modal?.editing) {
        await updateResource(modal.editing.id, patch);
        setNotice({ tone: 'success', text: 'Material actualizado correctamente.' });
      } else {
        await addResource({
          ...patch,
          verified: true,
          createdAt: Date.now(),
        });
        setNotice({ tone: 'success', text: 'Material publicado correctamente.' });
      }
      resetEditor();
      setModal(null);
    } catch (err) {
      setFileBusy(false);
      setNotice({ tone: 'error', text: `Error: ${err.message}` });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!modal?.deleting) return;
    const m = modal.deleting;
    setDeleting(true);
    try {
      await deleteFile(m.fileUrl);
      await removeResource(m.id);
      setNotice({ tone: 'success', text: 'Material eliminado.' });
      setModal(null);
    } catch (err) {
      setNotice({ tone: 'error', text: `No se pudo eliminar: ${err.message || 'error desconocido'}` });
    } finally {
      setDeleting(false);
    }
  };

  const availableFormats = useMemo(() => {
    const set = new Set(['PDF', 'DOCX', 'DOC', 'XLS', 'XLSX', 'PPT', 'PPTX']);
    materials.forEach((m) => {
      const f = formatLabel(m.format) || (m.fileName || '').split('.').pop()?.toUpperCase();
      if (f) set.add(f);
    });
    return [...set].sort();
  }, [materials]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return materials.filter((m) => {
      if (q) {
        const hit =
          (m.title || '').toLowerCase().includes(q) ||
          (m.level || '').toLowerCase().includes(q) ||
          (m.category || '').toLowerCase().includes(q) ||
          (m.desc || '').toLowerCase().includes(q) ||
          (m.publisher || '').toLowerCase().includes(q) ||
          (m.contentUrl || '').toLowerCase().includes(q) ||
          (Array.isArray(m.grades) && m.grades.some((g) => g.toLowerCase().includes(q))) ||
          (m.multigrade && 'multigrado'.includes(q)) ||
          (m.publisher || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (fLevel !== 'todos' && m.level !== fLevel) return false;
      if (fGroup !== 'todos') {
        const group = GRADE_GROUPS.find((g) => g.id === fGroup);
        if (!group) return false;
        const inGroup = m.multigrade || (Array.isArray(m.grades) && m.grades.some((g) => group.grades.includes(g)));
        if (!inGroup) return false;
      }
      if (fStatus !== 'todos' && (m.status || 'Activo') !== fStatus) return false;
      if (fFormat !== 'todos') {
        const f = formatLabel(m.format) || (m.fileName || '').split('.').pop()?.toUpperCase();
        if (f !== fFormat) return false;
      }
      return true;
    });
  }, [materials, search, fLevel, fGroup, fStatus, fFormat]);

  const hasFilters = fLevel !== 'todos' || fGroup !== 'todos' || fStatus !== 'todos' || fFormat !== 'todos';

  const stats = useMemo(
    () => ({
      total: materials.length,
      activos: materials.filter((m) => m.status !== 'Borrador').length,
      borradores: materials.filter((m) => m.status === 'Borrador').length,
      conArchivo: materials.filter((m) => Boolean(m.fileUrl)).length,
    }),
    [materials],
  );

  const rows = filtered.map((m) => ({
    cells: [
      {
        key: 'title',
        content: <TitleCell material={m} />,
      },
      {
        key: 'level',
        content: (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
            <Lozenge appearance={levelAppearance(m.level)}>{m.level}</Lozenge>
            {m.multigrade ? (
              <span style={{ fontSize: 12, color: 'var(--on-surface-variant)' }}>Todos los grados</span>
            ) : (
              <span className="clamp-1" style={{ display: 'inline-block', maxWidth: 180, fontSize: 12, color: 'var(--on-surface-variant)' }}>
                {Array.isArray(m.grades) && m.grades.length ? m.grades.join(', ') : '—'}
              </span>
            )}
          </div>
        ),
      },
      { key: 'category', content: m.category },
      {
        key: 'file',
        content: m.fileUrl ? (
          <Lozenge>{formatLabel(m.format) || (m.fileName || '').split('.').pop()?.toUpperCase()}</Lozenge>
        ) : (
          <span style={{ color: 'var(--outline)' }}>—</span>
        ),
      },
      {
        key: 'status',
        content: (
          <Lozenge appearance={m.status === 'Activo' ? 'success' : 'default'}>
            {m.status || 'Activo'}
          </Lozenge>
        ),
      },
      {
        key: 'actions',
        content: (
          <div style={{ display: 'flex', gap: 4 }}>
            <IconButton
              icon={EditIcon}
              label="Editar"
              appearance="subtle"
              onClick={() => openEdit(m)}
            />
            <IconButton
              icon={TrashIcon}
              label="Eliminar"
              appearance="danger"
              onClick={() => setModal({ deleting: m })}
            />
          </div>
        ),
      },
    ],
  }));

  const tableHead = {
    cells: [
      { key: 'title', content: 'Material', isSortable: true, width: 30 },
      { key: 'level', content: 'Nivel · Grados', width: 20 },
      { key: 'category', content: 'Categoría', width: 18 },
      { key: 'file', content: 'Formato', width: 10 },
      { key: 'status', content: 'Estado', width: 12 },
      { key: 'actions', content: 'Acciones', width: 10 },
    ],
  };

  const pageCount = Math.max(1, Math.ceil(filtered.length / TABLE_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleRows = rows.slice((currentPage - 1) * TABLE_PAGE_SIZE, currentPage * TABLE_PAGE_SIZE);
  const pageStart = filtered.length === 0 ? 0 : (currentPage - 1) * TABLE_PAGE_SIZE + 1;
  const pageEnd = Math.min(currentPage * TABLE_PAGE_SIZE, filtered.length);

  const displayFile = pickedFile
    ? { fileName: pickedFile.name, format: fileFormat(pickedFile.name) }
    : attached;

  if (authLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Spinner size="large" />
      </div>
    );
  }

  if (!user) {
    return <AuthGate demoMode={demoMode} />;
  }

  return (
    <div className="crm-layout">
      {sidebarOpen ? <div className="crm-backdrop" onClick={() => setSidebarOpen(false)} /> : null}

      <aside className={`crm-sidebar${sidebarOpen ? ' is-open' : ''}`}>
        <div style={{ padding: '28px 32px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="headline-md" style={{ fontSize: 20, color: 'var(--on-surface)' }}>
            CRM Admin
          </span>
        </div>
        <nav className="crm-nav">
          <SidebarLink
            to="/panel-crm"
            active={view === 'materiales'}
            icon="inventory_2"
            label="Materiales"
          />
          <SidebarLink
            to="/panel-crm/actividades"
            active={view === 'actividades'}
            icon="playing_cards"
            label="Actividades"
          />
          <SidebarLink
            to="/panel-crm/config"
            active={view === 'config'}
            icon="settings"
            label="Configuración"
          />
          <SidebarLink
            to="/panel-crm/landing"
            active={view === 'landing'}
            icon="edit_note"
            label="Editor de Landing"
          />
        </nav>
        <div className="crm-sidebar-footer">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <Link to="/" className="crm-logout">
              <span className="material-symbols-outlined" style={{ marginRight: 12 }}>logout</span>
              Volver al Sitio
            </Link>
            <button
              type="button"
              onClick={logout}
              className="crm-logout"
              style={{ border: 'none', background: 'none', cursor: 'pointer' }}
            >
              <span className="material-symbols-outlined" style={{ marginRight: 12 }}>exit_to_app</span>
              Cerrar sesión ({user.email})
            </button>
          </div>
        </div>
      </aside>

      <div className="crm-main">
        <header className="crm-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="crm-menu-toggle">
              <IconButton
                icon={MenuIcon}
                label="Abrir menú"
                appearance="subtle"
                onClick={() => setSidebarOpen((o) => !o)}
              />
            </div>
            <span className="headline-md" style={{ fontSize: 18, color: 'var(--on-surface)' }}>
              {view === 'config' ? 'Configuración' : view === 'landing' ? 'Editor de Landing' : view === 'actividades' ? 'Actividades lúdicas' : 'Administrador'}
            </span>
          </div>
          <Avatar name="Administrador" size="medium" />
        </header>

        <main className="container crm-content-enter" style={{ paddingTop: 96, paddingBottom: 48 }}>
          {view === 'config' ? (
            <ConfigView
              user={user}
              demoMode={demoMode}
              themeId={themeId}
              setTheme={setTheme}
              themes={themes}
            />
          ) : view === 'landing' ? (
            <LandingView />
          ) : view === 'actividades' ? (
            <ActivitiesAdminView />
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
                <div>
                  <span className="label-lg" style={{ color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.15em' }}>
                    Gestión de Repositorio
                  </span>
                  <h1 className="display-lg" style={{ fontSize: 40 }}>Subir Contenido</h1>
                  <p className="body-lg" style={{ color: 'var(--on-surface-variant)', margin: 0 }}>
                    Añade recursos educativos, incluye archivos PDF, Word, Excel y PowerPoint.
                  </p>
                </div>
                <Button appearance="primary" iconBefore={BacklogIcon} onClick={openNew}>
                  Nuevo material
                </Button>
              </div>

              <div className="crm-stats">
                <StatCard icon="inventory_2" value={formatNumber(stats.total)} label="Materiales" color="var(--primary)" bg="var(--primary-container)" />
                <StatCard icon="check_circle" value={formatNumber(stats.activos)} label="Activos" color="var(--secondary)" bg="var(--secondary-container)" />
                <StatCard icon="drafts" value={formatNumber(stats.borradores)} label="Borradores" color="var(--tertiary)" bg="var(--tertiary-container)" />
                <StatCard icon="attach_file" value={formatNumber(stats.conArchivo)} label="Con archivo" color="var(--inverse-on-surface)" bg="var(--inverse-surface)" />
              </div>

              {notice ? (
                <div style={{ marginBottom: 16 }}>
                  <SectionMessage
                    appearance={notice.tone === 'error' ? 'error' : 'success'}
                    title={notice.text}
                    action={
                      <Button appearance="subtle" spacing="none" onClick={() => setNotice(null)}>
                        Cerrar
                      </Button>
                    }
                  />
                </div>
              ) : null}

              <div className="crm-table-card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 16,
                    padding: '16px 16px 0',
                    flexWrap: 'wrap',
                  }}
                >
                  <h3 className="headline-md" style={{ fontSize: 20 }}>Materiales Publicados</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <span
                      style={{ color: 'var(--on-surface-variant)', fontSize: 13, whiteSpace: 'nowrap' }}
                      aria-hidden="true"
                    >
                      {filtered.length === materials.length
                        ? `${materials.length} ${materials.length === 1 ? 'material' : 'materiales'}`
                        : `${filtered.length} de ${materials.length}`}
                    </span>
                    <div style={{ width: 220, maxWidth: '100%' }}>
                      <Textfield
                        isCompact
                        placeholder="Buscar..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div
                  className="hide-scrollbar crm-filters"
                  style={{ display: 'flex', alignItems: 'center', gap: 8, overflowX: 'auto', padding: '14px 16px 4px' }}
                >
                  <span className="label-lg" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em', marginRight: 4, whiteSpace: 'nowrap' }}>
                    Nivel
                  </span>
                  <FilterChip active={fLevel === 'todos'} onClick={() => setFLevel('todos')}>Todos</FilterChip>
                  {DIFFICULTY_LEVELS.map((l) => (
                    <FilterChip key={l} active={fLevel === l} onClick={() => setFLevel(l)}>{l}</FilterChip>
                  ))}

                  <FilterDivider />

                  <span className="label-lg" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em', marginRight: 4, whiteSpace: 'nowrap' }}>
                    Ciclo
                  </span>
                  <FilterChip active={fGroup === 'todos'} onClick={() => setFGroup('todos')}>Todos</FilterChip>
                  {GRADE_GROUPS.map((g) => (
                    <FilterChip key={g.id} active={fGroup === g.id} onClick={() => setFGroup(g.id)}>{g.label}</FilterChip>
                  ))}

                  <FilterDivider />

                  <span className="label-lg" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em', marginRight: 4, whiteSpace: 'nowrap' }}>
                    Estado
                  </span>
                  <FilterChip active={fStatus === 'todos'} onClick={() => setFStatus('todos')}>Todos</FilterChip>
                  <FilterChip active={fStatus === 'Activo'} onClick={() => setFStatus('Activo')}>Activo</FilterChip>
                  <FilterChip active={fStatus === 'Borrador'} onClick={() => setFStatus('Borrador')}>Borrador</FilterChip>

                  <FilterDivider />

                  <span className="label-lg" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em', marginRight: 4, whiteSpace: 'nowrap' }}>
                    Formato
                  </span>
                  <FilterChip active={fFormat === 'todos'} onClick={() => setFFormat('todos')}>Todos</FilterChip>
                  {availableFormats.map((f) => (
                    <FilterChip key={f} active={fFormat === f} onClick={() => setFFormat(f)}>{f}</FilterChip>
                  ))}
                </div>

                {(fLevel !== 'todos' || fGroup !== 'todos' || fStatus !== 'todos' || fFormat !== 'todos') ? (
                  <div style={{ padding: '0 16px 4px', display: 'flex', justifyContent: 'flex-end' }}>
                    <Button
                      appearance="subtle"
                      spacing="compact"
                      onClick={() => {
                        setFLevel('todos');
                        setFGroup('todos');
                        setFStatus('todos');
                        setFFormat('todos');
                      }}
                    >
                      Limpiar filtros
                    </Button>
                  </div>
                ) : null}
                {loading ? (
                  <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
                    <Spinner size="large" />
                  </div>
                ) : (
                  <div className="crm-table-scroll">
                    <DynamicTable
                      head={tableHead}
                      rows={visibleRows}
                      emptyView={
                        <div style={{ textAlign: 'center', padding: '40px 24px' }}>
                          <span
                            className="material-symbols-outlined"
                            style={{ fontSize: 40, color: 'var(--outline)', display: 'block', marginBottom: 12 }}
                          >
                            {search || hasFilters ? 'search_off' : 'inventory_2'}
                          </span>
                          <p style={{ margin: '0 0 4px', fontWeight: 600, color: 'var(--on-surface)' }}>
                            {search || hasFilters ? 'Sin coincidencias' : 'Aún no hay materiales'}
                          </p>
                          <p style={{ margin: '0 0 16px', color: 'var(--on-surface-variant)', fontSize: 14 }}>
                            {search || hasFilters
                              ? 'Prueba con otra búsqueda o quita algún filtro.'
                              : 'Crea tu primer recurso para empezar a publicar.'}
                          </p>
                          {search || hasFilters ? (
                            <Button
                              appearance="subtle"
                              onClick={() => {
                                setSearch('');
                                setFLevel('todos');
                                setFGroup('todos');
                                setFStatus('todos');
                                setFFormat('todos');
                              }}
                            >
                              Limpiar filtros
                            </Button>
                          ) : (
                            <Button appearance="primary" iconBefore={BacklogIcon} onClick={openNew}>
                              Nuevo material
                            </Button>
                          )}
                        </div>
                      }
                      loadingSpinnerSize="large"
                    />

                    {filtered.length > TABLE_PAGE_SIZE ? (
                      <div
                        className="crm-table-pagination"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 16,
                          flexWrap: 'wrap',
                          padding: '16px 0 0',
                          borderTop: '1px solid var(--surface-container-low)',
                        }}
                      >
                        <span style={{ color: 'var(--on-surface-variant)', fontSize: 13, whiteSpace: 'nowrap' }}>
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
                  </div>
                )}
              </div>

              <div style={{ marginTop: 24 }}>
                <SectionMessage appearance={isFirebaseConfigured ? 'success' : 'warning'}>
                  {isFirebaseConfigured
                    ? 'Conectado a Firebase Firestore. Los cambios se sincronizan en tiempo real.'
                    : 'Modo demo: los datos y archivos se guardan localmente. Configura las variables VITE_FIREBASE_* para conectar Firestore y Storage.'}
                </SectionMessage>
              </div>
            </>
          )}
        </main>
      </div>

      {/* New / Edit material drawer (right side panel) */}
      <div className={`crm-drawer${drawerOpen ? ' is-open' : ''}`}>
        <div
          className="crm-drawer-scrim"
          onClick={() => {
            if (!saving && !fileBusy) setModal(null);
          }}
        />
        <aside className="crm-drawer-panel" role="dialog" aria-modal="true" aria-label={modal?.creating ? 'Nuevo material' : 'Editar material'}>
          <div className="crm-drawer-head">
            <div>
              <span className="label-lg" style={{ color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.15em' }}>
                {modal?.creating ? 'Crear recurso' : 'Editar recurso'}
              </span>
              <h2 className="headline-md" style={{ fontSize: 24, marginTop: 4 }}>
                {modal?.creating ? 'Nuevo material' : 'Editar material'}
              </h2>
            </div>
            <IconButton
              icon={CloseIcon}
              label="Cerrar panel"
              appearance="subtle"
              onClick={() => {
                if (!saving && !fileBusy) setModal(null);
              }}
            />
          </div>

          <div className="crm-drawer-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <MaterialForm
                form={form}
                onChange={set}
                file={displayFile}
                onFile={handleFileChange}
                fileBusy={fileBusy}
                fileError={fileError}
              />
            </div>
          </div>

          <div className="crm-drawer-foot">
            <Button
              appearance="subtle"
              onClick={() => {
                if (!saving && !fileBusy) setModal(null);
              }}
            >
              Cancelar
            </Button>
            <Button appearance="primary" isLoading={saving} onClick={handleSubmit}>
              {modal?.creating ? 'Publicar' : 'Guardar cambios'}
            </Button>
          </div>
        </aside>
      </div>

      {/* Delete material modal */}
      <ModalTransition>
        {modal?.deleting ? (
          <Modal onClose={() => setModal(null)}>
            <ModalHeader>
              <ModalTitle>¿Eliminar "{modal.deleting.title}"?</ModalTitle>
            </ModalHeader>
            <ModalBody>
              <p>Esta acción no se puede deshacer. El recurso y su archivo se quitarán del repositorio.</p>
            </ModalBody>
            <ModalFooter>
              <Button appearance="subtle" onClick={() => setModal(null)}>
                Cancelar
              </Button>
              <Button appearance="danger" isLoading={deleting} onClick={handleDelete}>
                Eliminar
              </Button>
            </ModalFooter>
          </Modal>
        ) : null}
      </ModalTransition>
    </div>
  );
}

function SidebarLink({ to, active, icon, label }) {
  return (
    <Link
      to={to}
      className="crm-nav-item"
      style={{
        ...navItem,
        background: active ? 'var(--primary-container)' : 'transparent',
        color: active ? 'var(--on-primary-container)' : 'var(--on-surface-variant)',
      }}
    >
      <span className="material-symbols-outlined" style={{ marginRight: 12 }}>{icon}</span>
      {label}
    </Link>
  );
}

function TitleCell({ material }) {
  const hasImg = Boolean(material.img);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 220, maxWidth: 320 }}>
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 8,
          overflow: 'hidden',
          flexShrink: 0,
          background: 'var(--surface-container)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {hasImg ? (
          <img src={material.img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} loading="lazy" />
        ) : (
          <span className="material-symbols-outlined" style={{ fontSize: 22, color: 'var(--on-surface-variant)' }}>menu_book</span>
        )}
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 600, color: 'var(--on-surface)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {material.title}
        </div>
        {material.publisher ? (
          <div style={{ color: 'var(--primary)', fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {material.publisher}
          </div>
        ) : null}
        {material.desc ? (
          <div
            className="clamp-1"
            style={{ color: 'var(--on-surface-variant)', fontSize: 12, lineHeight: 1.4 }}
          >
            {material.desc}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function StatCard({ icon, value, label, color, bg }) {
  return (
    <div className="crm-stat-card">
      <div className="crm-stat-icon" style={{ background: bg, color }}>
        <span className="material-symbols-outlined">{icon}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <span className="crm-stat-value">{value}</span>
        <span className="crm-stat-label">{label}</span>
      </div>
    </div>
  );
}

function buildFileMeta(m) {
  if (!m || !m.fileUrl) return null;
  return {
    fileName: m.fileName || 'archivo',
    fileUrl: m.fileUrl,
    format: m.format || fileFormat(m.fileName || '') || 'archivo',
    fileSize: m.fileSize,
  };
}

function formatLabel(format) {
  return (format || '').toUpperCase();
}

function formatNumber(n) {
  if (!n && n !== 0) return '0';
  return Number(n).toLocaleString('es');
}

function MenuIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function LandingView() {
  const content = useLandingContent();
  const [form, setForm] = useState(content);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const set = (path, value) => {
    setForm((f) => {
      const next = { ...f };
      const parts = path.split('.');
      let node = next;
      while (parts.length > 1) {
        const k = parts.shift();
        node[k] = { ...(node[k] || {}) };
        node = node[k];
      }
      node[parts[0]] = value;
      return next;
    });
  };

  const setIndex = (section, index, key, value) => {
    setForm((f) => {
      const next = { ...f };
      const arr = next[section]?.map((item, i) =>
        i === index ? { ...item, [key]: value } : item,
      );
      next[section] = arr;
      return next;
    });
  };

  const setDeep = (segs, value) => {
    setForm((f) => {
      const next = JSON.parse(JSON.stringify(f));
      let node = next;
      for (let i = 0; i < segs.length - 1; i += 1) node = node[segs[i]];
      node[segs[segs.length - 1]] = value;
      return next;
    });
  };

  const removeDeep = (segs) => {
    setForm((f) => {
      const next = JSON.parse(JSON.stringify(f));
      let node = next;
      for (let i = 0; i < segs.length - 1; i += 1) node = node[segs[i]];
      node.splice(segs[segs.length - 1], 1);
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveLanding(form);
      setNotice({ tone: 'success', text: 'Contenido del landing actualizado. Ya es visible en el sitio.' });
    } catch (err) {
      setNotice({ tone: 'error', text: `Error: ${err.message}` });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <span className="label-lg" style={{ color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.15em' }}>
            Contenido del sitio
          </span>
          <h1 className="display-lg" style={{ fontSize: 40 }}>Editor de Landing</h1>
          <p className="body-lg" style={{ color: 'var(--on-surface-variant)', margin: 0 }}>
            Edita el hero, las estadísticas, categorías, pasos, testimonios, formatos y el CTA de la página principal.
          </p>
        </div>
        <Button appearance="primary" isLoading={saving} onClick={handleSave}>
          Guardar cambios
        </Button>
      </div>

      {notice ? (
        <SectionMessage
          appearance={notice.tone === 'error' ? 'error' : 'success'}
          title={notice.text}
          action={
            <Button appearance="subtle" spacing="none" onClick={() => setNotice(null)}>
              Cerrar
            </Button>
          }
        />
      ) : null}

      <div className="crm-form-card" style={{ padding: 32 }}>
        <h2 className="headline-md" style={{ marginBottom: 16 }}>Hero</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 16 }}>
          <Field label="Eyebrow (insignia)">
            {({ fieldProps }) => <Textfield {...fieldProps} value={form.hero?.eyebrow || ''} onChange={(e) => set('hero.eyebrow', e.target.value)} />}
          </Field>
          <Field label="Título">
            {({ fieldProps }) => <Textfield {...fieldProps} value={form.hero?.title || ''} onChange={(e) => set('hero.title', e.target.value)} />}
          </Field>
          <Field label="Palabra destacada (va en itálica)">
            {({ fieldProps }) => <Textfield {...fieldProps} value={form.hero?.accent || ''} onChange={(e) => set('hero.accent', e.target.value)} />}
          </Field>
          <Field label="Subtítulo">
            {({ fieldProps }) => <TextArea {...fieldProps} minimumRows={2} value={form.hero?.subtitle || ''} onChange={(e) => set('hero.subtitle', e.target.value)} />}
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <Field label="CTA principal">
              {({ fieldProps }) => <Textfield {...fieldProps} value={form.hero?.ctaPrimary || ''} onChange={(e) => set('hero.ctaPrimary', e.target.value)} />}
            </Field>
            <Field label="CTA secundario">
              {({ fieldProps }) => <Textfield {...fieldProps} value={form.hero?.ctaSecondary || ''} onChange={(e) => set('hero.ctaSecondary', e.target.value)} />}
            </Field>
          </div>
        </div>
      </div>

      <div className="crm-form-card" style={{ padding: 32 }}>
        <h2 className="headline-md" style={{ marginBottom: 16 }}>Estadísticas</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 16 }}>
          <StatField label="Recursos" value={form.stats?.resources || ''} onChange={(v) => set('stats.resources', v)} />
          <StatField label="Docentes" value={form.stats?.teachers || ''} onChange={(v) => set('stats.teachers', v)} />
          <StatField label="Valoración" value={form.stats?.rating || ''} onChange={(v) => set('stats.rating', v)} />
        </div>
      </div>

      <div className="crm-form-card" style={{ padding: 32 }}>
        <h2 className="headline-md" style={{ marginBottom: 16 }}>Categorías ({form.categories?.length || 0})</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {(form.categories || []).map((c, i) => (
            <div key={i} style={{ border: '1px solid var(--outline-variant)', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Field label={`Categoría ${i + 1} · Nombre`}>
                {({ fieldProps }) => <Textfield {...fieldProps} value={c.name || ''} onChange={(e) => setIndex('categories', i, 'name', e.target.value)} />}
              </Field>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <Field label="Icono (Material Symbol)">
                  {({ fieldProps }) => <Textfield {...fieldProps} value={c.icon || ''} onChange={(e) => setIndex('categories', i, 'icon', e.target.value)} />}
                </Field>
                <Field label="Conteo">
                  {({ fieldProps }) => <Textfield {...fieldProps} value={c.count || ''} onChange={(e) => setIndex('categories', i, 'count', e.target.value)} />}
                </Field>
              </div>
              <Field label="Descripción">
                {({ fieldProps }) => <TextArea {...fieldProps} minimumRows={2} value={c.desc || ''} onChange={(e) => setIndex('categories', i, 'desc', e.target.value)} />}
              </Field>
            </div>
          ))}
        </div>
      </div>

      <div className="crm-form-card" style={{ padding: 32 }}>
        <h2 className="headline-md" style={{ marginBottom: 16 }}>Cómo funciona ({form.steps?.length || 0})</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {(form.steps || []).map((s, i) => (
            <div key={i} style={{ border: '1px solid var(--outline-variant)', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <Field label="Paso">
                  {({ fieldProps }) => <Textfield {...fieldProps} value={s.n || ''} onChange={(e) => setIndex('steps', i, 'n', e.target.value)} />}
                </Field>
                <Field label="Icono">
                  {({ fieldProps }) => <Textfield {...fieldProps} value={s.icon || ''} onChange={(e) => setIndex('steps', i, 'icon', e.target.value)} />}
                </Field>
              </div>
              <Field label="Título">
                {({ fieldProps }) => <Textfield {...fieldProps} value={s.title || ''} onChange={(e) => setIndex('steps', i, 'title', e.target.value)} />}
              </Field>
              <Field label="Descripción">
                {({ fieldProps }) => <TextArea {...fieldProps} minimumRows={2} value={s.desc || ''} onChange={(e) => setIndex('steps', i, 'desc', e.target.value)} />}
              </Field>
            </div>
          ))}
        </div>
      </div>

      <div className="crm-form-card" style={{ padding: 32 }}>
        <h2 className="headline-md" style={{ marginBottom: 16 }}>Testimonios ({form.testimonials?.length || 0})</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {(form.testimonials || []).map((t, i) => (
            <div key={i} style={{ border: '1px solid var(--outline-variant)', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <Field label="Nombre">
                  {({ fieldProps }) => <Textfield {...fieldProps} value={t.name || ''} onChange={(e) => setIndex('testimonials', i, 'name', e.target.value)} />}
                </Field>
                <Field label="Iniciales del avatar">
                  {({ fieldProps }) => <Textfield {...fieldProps} value={t.avatar || ''} onChange={(e) => setIndex('testimonials', i, 'avatar', e.target.value)} />}
                </Field>
              </div>
              <Field label="Rol">
                {({ fieldProps }) => <Textfield {...fieldProps} value={t.role || ''} onChange={(e) => setIndex('testimonials', i, 'role', e.target.value)} />}
              </Field>
              <Field label="Testimonio">
                {({ fieldProps }) => <TextArea {...fieldProps} minimumRows={2} value={t.quote || ''} onChange={(e) => setIndex('testimonials', i, 'quote', e.target.value)} />}
              </Field>
            </div>
          ))}
        </div>
      </div>

      <div className="crm-form-card" style={{ padding: 32 }}>
        <h2 className="headline-md" style={{ marginBottom: 16 }}>Formatos ({form.formats?.length || 0})</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {(form.formats || []).map((g, i) => (
            <div key={i} style={{ border: '1px solid var(--outline-variant)', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Field label="Extensión">
                {({ fieldProps }) => <Textfield {...fieldProps} value={g.ext || ''} onChange={(e) => setIndex('formats', i, 'ext', e.target.value)} />}
              </Field>
              <Field label="Descripción">
                {({ fieldProps }) => <TextArea {...fieldProps} minimumRows={2} value={g.desc || ''} onChange={(e) => setIndex('formats', i, 'desc', e.target.value)} />}
              </Field>
            </div>
          ))}
        </div>
      </div>

      <div className="crm-form-card" style={{ padding: 32 }}>
        <h2 className="headline-md" style={{ marginBottom: 16 }}>Llamado a la acción</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Field label="Título">
            {({ fieldProps }) => <Textfield {...fieldProps} value={form.cta?.title || ''} onChange={(e) => set('cta.title', e.target.value)} />}
          </Field>
          <Field label="Descripción">
            {({ fieldProps }) => <TextArea {...fieldProps} minimumRows={2} value={form.cta?.desc || ''} onChange={(e) => set('cta.desc', e.target.value)} />}
          </Field>
          <Field label="Botón">
            {({ fieldProps }) => <Textfield {...fieldProps} value={form.cta?.button || ''} onChange={(e) => set('cta.button', e.target.value)} />}
          </Field>
        </div>
      </div>

      <div className="crm-form-card" style={{ padding: 32 }}>
        <h2 className="headline-md" style={{ marginBottom: 16 }}>Footer</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <EditorBlock title="Marca">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 16 }}>
              <Field label="Título">
                {({ fieldProps }) => <Textfield {...fieldProps} value={form.footer?.brandTitle || ''} onChange={(e) => set('footer.brandTitle', e.target.value)} />}
              </Field>
              <Field label="Descripción">
                {({ fieldProps }) => <TextArea {...fieldProps} minimumRows={2} value={form.footer?.brandDesc || ''} onChange={(e) => set('footer.brandDesc', e.target.value)} />}
              </Field>
            </div>
          </EditorBlock>

          <EditorBlock title={`Redes sociales (${form.footer?.social?.length || 0})`}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {(form.footer?.social || []).map((s, i) => (
                <div key={i} style={editorItemStyle}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, flex: 1 }}>
                    <Field label="Ícono">
                      {({ fieldProps }) => (
                        <Textfield {...fieldProps} value={s.icon || ''} onChange={(e) => setDeep(['footer', 'social', i, 'icon'], e.target.value)} />
                      )}
                    </Field>
                    <Field label="Etiqueta">
                      {({ fieldProps }) => (
                        <Textfield {...fieldProps} value={s.label || ''} onChange={(e) => setDeep(['footer', 'social', i, 'label'], e.target.value)} />
                      )}
                    </Field>
                  </div>
                  <IconButton icon={TrashIcon} label="Quitar" appearance="subtle" onClick={() => removeDeep(['footer', 'social', i])} />
                </div>
              ))}
            </div>
          </EditorBlock>

          <EditorBlock title={`Columnas de enlaces (${form.footer?.columns?.length || 0})`}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {(form.footer?.columns || []).map((col, ci) => (
                <div key={ci} style={{ border: '1px solid var(--outline-variant)', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
                    <div style={{ flex: 1 }}>
                      <Field label={`Columna ${ci + 1} · Título`}>
                        {({ fieldProps }) => (
                          <Textfield {...fieldProps} value={col.title || ''} onChange={(e) => setDeep(['footer', 'columns', ci, 'title'], e.target.value)} />
                        )}
                      </Field>
                    </div>
                    <IconButton icon={TrashIcon} label="Quitar columna" appearance="subtle" onClick={() => removeDeep(['footer', 'columns', ci])} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {(col.links || []).map((ln, li) => (
                      <div key={li} style={editorItemStyle}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, flex: 1 }}>
                          <Field label="Etiqueta">
                            {({ fieldProps }) => (
                              <Textfield {...fieldProps} value={ln.label || ''} onChange={(e) => setDeep(['footer', 'columns', ci, 'links', li, 'label'], e.target.value)} />
                            )}
                          </Field>
                          <Field label="Destino (ruta)">
                            {({ fieldProps }) => (
                              <Textfield {...fieldProps} value={ln.to || ''} onChange={(e) => setDeep(['footer', 'columns', ci, 'links', li, 'to'], e.target.value)} />
                            )}
                          </Field>
                        </div>
                        <IconButton icon={TrashIcon} label="Quitar enlace" appearance="subtle" onClick={() => removeDeep(['footer', 'columns', ci, 'links', li])} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </EditorBlock>

          <EditorBlock title={`Contacto (${form.footer?.contact?.length || 0})`}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {(form.footer?.contact || []).map((c, i) => (
                <div key={i} style={editorItemStyle}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, flex: 1 }}>
                    <Field label="Ícono">
                      {({ fieldProps }) => (
                        <Textfield {...fieldProps} value={c.icon || ''} onChange={(e) => setDeep(['footer', 'contact', i, 'icon'], e.target.value)} />
                      )}
                    </Field>
                    <Field label="Texto">
                      {({ fieldProps }) => (
                        <Textfield {...fieldProps} value={c.text || ''} onChange={(e) => setDeep(['footer', 'contact', i, 'text'], e.target.value)} />
                      )}
                    </Field>
                  </div>
                  <IconButton icon={TrashIcon} label="Quitar contacto" appearance="subtle" onClick={() => removeDeep(['footer', 'contact', i])} />
                </div>
              ))}
            </div>
          </EditorBlock>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <Field label="Texto de copyright">
              {({ fieldProps }) => <Textfield {...fieldProps} value={form.footer?.copyright || ''} onChange={(e) => set('footer.copyright', e.target.value)} />}
            </Field>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span className="label-lg" style={{ fontWeight: 600 }}>Enlaces legales</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {(form.footer?.legal || []).map((lg, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                    <div style={{ flex: 1 }}>
                      <Field label={`Legal ${i + 1}`}>
                        {({ fieldProps }) => (
                          <Textfield {...fieldProps} value={lg.label || ''} onChange={(e) => setDeep(['footer', 'legal', i, 'label'], e.target.value)} />
                        )}
                      </Field>
                    </div>
                    <IconButton icon={TrashIcon} label="Quitar enlace legal" appearance="subtle" onClick={() => removeDeep(['footer', 'legal', i])} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <Button appearance="primary" isLoading={saving} onClick={handleSave}>
          Guardar cambios
        </Button>
      </div>
    </div>
  );
}

const editorItemStyle = {
  display: 'flex',
  alignItems: 'flex-end',
  gap: 12,
  border: '1px solid var(--outline-variant)',
  borderRadius: 12,
  padding: 16,
};

function EditorBlock({ title, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <span className="label-lg" style={{ fontWeight: 600, color: 'var(--on-surface)' }}>{title}</span>
      {children}
    </div>
  );
}

function StatField({ label, value, onChange }) {
  return (
    <Field label={label}>
      {({ fieldProps }) => <Textfield {...fieldProps} value={value} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  );
}

function ConfigView({ user, demoMode, themeId, setTheme, themes }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <span className="label-lg" style={{ color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.15em' }}>
          Ajustes del portal
        </span>
        <h1 className="display-lg" style={{ fontSize: 40 }}>Configuración</h1>
        <p className="body-lg" style={{ color: 'var(--on-surface-variant)', margin: 0 }}>
          Personaliza los colores del sitio y revisa el estado de tu cuenta.
        </p>
      </div>

      <div className="crm-form-card" style={{ padding: 32 }}>
        <h2 className="headline-md" style={{ marginBottom: 16 }}>Temas de color</h2>
        <p style={{ color: 'var(--on-surface-variant)', margin: '0 0 24px' }}>
          El tema se guarda en este dispositivo y se aplica en todo el portal.
        </p>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
            gap: 12,
          }}
        >
          {THEME_IDS.map((id) => {
            const t = themes[id];
            const active = themeId === id;
            return (
              <button
                type="button"
                key={id}
                onClick={() => setTheme(id)}
                style={{
                  border: active ? `2px solid var(--primary)` : `1px solid var(--outline-variant)`,
                  borderRadius: 12,
                  padding: 16,
                  background: 'var(--surface-container-lowest)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 8,
                  textAlign: 'left',
                  font: 'inherit',
                }}
              >
                <span style={{ fontSize: 20 }}>{t.icon}</span>
                <span style={{ fontWeight: 600, color: 'var(--on-surface)' }}>{t.label}</span>
                <span
                  style={{
                    height: 8,
                    borderRadius: 999,
                    alignSelf: 'stretch',
                    background: `linear-gradient(90deg, ${t.tokens.primary}, ${t.tokens.secondary}, ${t.tokens.tertiary})`,
                  }}
                />
                {active ? (
                  <span className="label-sm" style={{ color: 'var(--primary)', textTransform: 'uppercase' }}>
                    Activo
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="crm-form-card" style={{ padding: 32 }}>
        <h2 className="headline-md" style={{ marginBottom: 16 }}>Cuenta</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Avatar name="Administrador" size="large" appearance="primary" />
          <div>
            <strong style={{ color: 'var(--on-surface)' }}>{user?.email}</strong>
            <p style={{ margin: 0, color: 'var(--on-surface-variant)' }}>Rol: Administrador</p>
          </div>
        </div>
        <div style={{ marginTop: 24 }}>
          <SectionMessage appearance={demoMode ? 'warning' : 'success'}>
            {demoMode
              ? 'Modo demo: los datos se guardan localmente.'
              : 'Conectado a Firebase (Auth, Firestore y Storage).'}
          </SectionMessage>
        </div>
      </div>
    </div>
  );
}

function AuthGate({ demoMode }) {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        background: 'var(--background)',
      }}
    >
      <div style={{ maxWidth: 460, textAlign: 'center' }}>
        <span className="material-symbols-outlined" style={{ fontSize: 48, color: 'var(--primary)' }}>
          lock
        </span>
        <h1 className="headline-md" style={{ fontSize: 28, margin: '16px 0 8px' }}>
          Acceso restringido
        </h1>
        <p className="body-lg" style={{ color: 'var(--on-surface-variant)', margin: '0 0 24px' }}>
          El panel CRM es exclusivo para administradores. Inicia sesión para continuar.
        </p>
        {demoMode ? (
          <p className="label-lg" style={{ color: 'var(--secondary)', marginBottom: 24 }}>
            Modo demo: puedes registrarte desde la página de acceso.
          </p>
        ) : null}
        <Button appearance="primary" onClick={() => (window.location.href = '/acceder')}>
          Ir a iniciar sesión
        </Button>
      </div>
    </div>
  );
}

function FilterChip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        border: 'none',
        cursor: 'pointer',
        padding: '6px 14px',
        borderRadius: 999,
        font: 'inherit',
        fontSize: 13,
        fontWeight: 500,
        whiteSpace: 'nowrap',
        background: active ? 'var(--primary)' : 'var(--surface-container)',
        color: active ? 'var(--on-primary)' : 'var(--on-surface)',
        transition: 'background .2s, color .2s',
      }}
    >
      {children}
    </button>
  );
}

function FilterDivider() {
  return <div style={{ height: 24, width: 1, background: 'var(--outline-variant)', margin: '0 8px', flexShrink: 0 }} />;
}