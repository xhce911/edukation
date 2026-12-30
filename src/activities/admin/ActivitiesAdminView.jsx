import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Button, { IconButton } from '@atlaskit/button/new';
import Textfield from '@atlaskit/textfield';
import TextArea from '@atlaskit/textarea';
import Field from '@atlaskit/form/Field';
import Lozenge from '@atlaskit/lozenge';
import SectionMessage from '@atlaskit/section-message';
import Spinner from '@atlaskit/spinner';
import Modal, { ModalBody, ModalHeader, ModalTitle, ModalFooter, ModalTransition } from '@atlaskit/modal-dialog';
import TrashIcon from '@atlaskit/icon/glyph/trash';
import EditIcon from '@atlaskit/icon/glyph/edit';
import { ACTIVITY_LEVELS, ACTIVITY_TYPES, EMOJI_QUICK_PICK, getActivityType } from '../registry';
import { addActivity, notifyActivitiesChanged, removeActivity, subscribeActivities, updateActivity } from '../store';

const emptyBase = {
  title: '',
  desc: '',
  level: 'Kínder 2º',
  minutes: 5,
  type: 'memorama',
  status: 'Activo',
  featured: false,
};

export default function ActivitiesAdminView() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [modal, setModal] = useState(null); // {creating} | {editing}
  const [base, setBase] = useState(emptyBase);
  const [config, setConfig] = useState(ACTIVITY_TYPES[0].defaultConfig());
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const unsub = subscribeActivities(
      (data) => {
        setActivities(data);
        setLoading(false);
      },
      () => setLoading(false),
    );
    return unsub;
  }, []);

  // Cerrar el drawer con Escape (sin pisar un guardado en curso).
  useEffect(() => {
    if (!modal) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !saving) setModal(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [modal, saving]);

  // El drawer es `position:fixed` pero vive dentro de `<main class="crm-content-enter">`,
  // que anima con `transform`. Cualquier transform en un ancestro convierte al fixed
  // en relativo a ese ancestro y el panel aparece "a la mitad" del contenedor.
  // Por eso se portalea a `document.body` y se bloquea el scroll de fondo.
  useEffect(() => {
    if (!modal) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [modal]);

  const typeDef = getActivityType(base.type) || ACTIVITY_TYPES[0];

  const openNew = () => {
    setBase({ ...emptyBase });
    setConfig(getActivityType('memorama').defaultConfig());
    setModal({ creating: true });
  };

  const openEdit = (a) => {
    setBase({
      title: a.title || '',
      desc: a.desc || '',
      level: a.level || 'Kínder 2º',
      minutes: a.minutes || 5,
      type: a.type || 'memorama',
      status: a.status || 'Activo',
      featured: Boolean(a.featured),
    });
    const def = getActivityType(a.type) || ACTIVITY_TYPES[0];
    setConfig({ ...def.defaultConfig(), ...(a.config || {}) });
    setModal({ editing: a });
  };

  const switchType = (id) => {
    setBase((b) => ({ ...b, type: id }));
    setConfig(getActivityType(id).defaultConfig());
  };

  const handleSave = async () => {
    if (!base.title.trim()) {
      setNotice({ tone: 'error', text: 'El título es obligatorio.' });
      return;
    }
    const err = typeDef.validate(config);
    if (err) {
      setNotice({ tone: 'error', text: err });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: base.title.trim(),
        desc: base.desc.trim(),
        level: base.level,
        minutes: Number(base.minutes) || 5,
        type: base.type,
        status: base.status,
        featured: Boolean(base.featured),
        color: 'violeta',
        config: JSON.parse(JSON.stringify(config)),
      };
      if (modal?.editing) {
        await updateActivity(modal.editing.id, payload);
        setNotice({ tone: 'success', text: 'Sesión actualizada. Ya está disponible para jugar.' });
      } else {
        await addActivity({ ...payload, createdAt: Date.now() });
        setNotice({ tone: 'success', text: 'Sesión creada. Ya aparece en /actividades.' });
      }
      notifyActivitiesChanged();
      setModal(null);
    } catch (e) {
      setNotice({ tone: 'error', text: `Error: ${e.message}` });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await removeActivity(confirmDelete.id);
      notifyActivitiesChanged();
      setNotice({ tone: 'success', text: 'Sesión eliminada.' });
      setConfirmDelete(null);
    } catch (e) {
      setNotice({ tone: 'error', text: `No se pudo eliminar: ${e.message}` });
    } finally {
      setDeleting(false);
    }
  };

  const stats = useMemo(() => ({
    total: activities.length,
    memorama: activities.filter((a) => a.type === 'memorama').length,
    columnas: activities.filter((a) => a.type === 'columnas').length,
    puzzle: activities.filter((a) => a.type === 'rompecabezas').length,
  }), [activities]);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
        <div>
          <span className="label-lg" style={{ color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.15em' }}>
            Juegos interactivos
          </span>
          <h1 className="display-lg" style={{ fontSize: 40 }}>Actividades</h1>
          <p className="body-lg" style={{ color: 'var(--on-surface-variant)', margin: 0, maxWidth: 640 }}>
            Crea sesiones de Memorama, Relación de columnas y Rompecabezas.
            Todo personalizable: emojis, palabras, parejas y tamaño. Optimizado para touch.
          </p>
        </div>
        <Button appearance="primary" onClick={openNew}>+ Nueva sesión</Button>
      </div>

      <div className="crm-stats">
        <MiniStat icon="grid_view" value={stats.total} label="Sesiones" />
        <MiniStat icon="playing_cards" value={stats.memorama} label="Memorama" />
        <MiniStat icon="compare_arrows" value={stats.columnas} label="Columnas" />
        <MiniStat icon="extension" value={stats.puzzle} label="Puzzles" />
      </div>

      {notice ? (
        <div style={{ marginBottom: 16 }}>
          <SectionMessage
            appearance={notice.tone === 'error' ? 'error' : 'success'}
            title={notice.text}
            actions={<Button appearance="subtle" spacing="compact" onClick={() => setNotice(null)}>Cerrar</Button>}
          />
        </div>
      ) : null}

      <div className="crm-table-card" style={{ padding: 16 }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><Spinner size="large" /></div>
        ) : activities.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <div style={{ fontSize: 48 }}>🎮</div>
            <p><strong>Aún no hay sesiones.</strong></p>
            <Button appearance="primary" onClick={openNew}>Crear la primera</Button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
            {activities.map((a) => (
              <ActivityRow key={a.id} activity={a} onEdit={() => openEdit(a)} onDelete={() => setConfirmDelete(a)} />
            ))}
          </div>
        )}
      </div>

      {/* Drawer builder: porteado a body porque el <main> ancestro anima con
          transform y rompería el position:fixed (el panel quedaba a la mitad). */}
      {typeof document !== 'undefined' ? createPortal(
        <div className={`crm-drawer${modal ? ' is-open' : ''}`} aria-hidden={!modal}>
          <div className="crm-drawer-scrim" onClick={() => { if (!saving) setModal(null); }} />
          <aside className="crm-drawer-panel" role="dialog" aria-modal="true" aria-label="Editor de sesión" style={{ width: 'min(560px, 100vw)' }}>
          <div className="crm-drawer-head">
            <div>
              <span className="label-lg" style={{ color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.15em' }}>
                {modal?.creating ? 'Nueva sesión' : 'Editar sesión'}
              </span>
              <h2 className="headline-md" style={{ fontSize: 24, marginTop: 4 }}>
                {typeDef.name} · personalizable
              </h2>
            </div>
            <IconButton icon={crossIcon} label="Cerrar" appearance="subtle" onClick={() => { if (!saving) setModal(null); }} />
          </div>
          <div className="crm-drawer-body">
            <div className="act-builder-grid">
              <div>
                <span className="label-lg" style={{ fontWeight: 700 }}>1 · Tipo de juego</span>
                <div className="act-type-pick" style={{ marginTop: 8 }}>
                  {ACTIVITY_TYPES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={base.type === t.id ? 'is-active' : ''}
                      onClick={() => switchType(t.id)}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 28 }}>{t.icon}</span>
                      <strong>{t.name}</strong>
                      <small style={{ color: 'var(--on-surface-variant)' }}>{t.summarize(t.defaultConfig())}</small>
                    </button>
                  ))}
                </div>
                <p style={{ color: 'var(--on-surface-variant)', fontSize: 13, margin: '8px 0 0' }}>{typeDef.desc}</p>
              </div>

              <Field label="2 · Título de la sesión (lo ven los niños)">
                {({ fieldProps }) => <Textfield {...fieldProps} value={base.title} onChange={(e) => setBase({ ...base, title: e.target.value })} placeholder="Ej: Parejas de animales" />}
              </Field>
              <Field label="Descripción corta">
                {({ fieldProps }) => <TextArea {...fieldProps} minimumRows={2} value={base.desc} onChange={(e) => setBase({ ...base, desc: e.target.value })} placeholder="Qué practican con este juego" />}
              </Field>
              <div className="act-meta-grid">
                <Field label="Nivel">
                  {({ fieldProps }) => (
                    <select {...fieldProps} className="crm-select" value={base.level} onChange={(e) => setBase({ ...base, level: e.target.value })}>
                      {ACTIVITY_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                  )}
                </Field>
                <Field label="Minutos">
                  {({ fieldProps }) => <Textfield {...fieldProps} type="number" min={1} max={30} value={base.minutes} onChange={(e) => setBase({ ...base, minutes: e.target.value })} />}
                </Field>
                <Field label="Estado">
                  {({ fieldProps }) => (
                    <select {...fieldProps} className="crm-select" value={base.status} onChange={(e) => setBase({ ...base, status: e.target.value })}>
                      <option value="Activo">Activo</option>
                      <option value="Borrador">Borrador</option>
                    </select>
                  )}
                </Field>
              </div>
              <label className="act-check-row">
                <input type="checkbox" checked={base.featured} onChange={(e) => setBase({ ...base, featured: e.target.checked })} />
                Destacar en el hub (máx. 3 recomendadas)
              </label>

              <div style={{ borderTop: '1px solid var(--outline-variant)', paddingTop: 16 }}>
                <span className="label-lg" style={{ fontWeight: 700 }}>3 · Contenido del juego</span>
                <div style={{ marginTop: 12 }}>
                  {base.type === 'memorama' ? (
                    <MemoryEditor config={config} onChange={setConfig} />
                  ) : base.type === 'columnas' ? (
                    <ColumnsEditor config={config} onChange={setConfig} />
                  ) : (
                    <PuzzleEditor config={config} onChange={setConfig} />
                  )}
                </div>
              </div>

              <div className="act-info-box">
                <SectionMessage appearance="information">
                  <p style={{ margin: 0 }}>
                    Vista previa: {typeDef.summarize(config)} · {base.level} · {base.minutes || 5} min.
                    Todo se juega con toques grandes, sonido y celebración.
                  </p>
                </SectionMessage>
              </div>
            </div>
          </div>
          <div className="crm-drawer-foot">
            <Button appearance="subtle" onClick={() => { if (!saving) setModal(null); }}>Cancelar</Button>
            <Button appearance="primary" isLoading={saving} onClick={handleSave}>
              {modal?.creating ? 'Publicar sesión' : 'Guardar cambios'}
            </Button>
          </div>
        </aside>
        </div>,
        document.body,
      ) : null}

      {/* Delete confirm */}
      <ModalTransition>
        {confirmDelete ? (
          <Modal onClose={() => { if (!deleting) setConfirmDelete(null); }}>
            <ModalHeader>
              <ModalTitle>¿Eliminar “{confirmDelete.title}”?</ModalTitle>
            </ModalHeader>
            <ModalBody>
              <p style={{ margin: 0 }}>Se quitará del hub de juegos. Esta acción no se puede deshacer.</p>
            </ModalBody>
            <ModalFooter>
              <Button appearance="subtle" onClick={() => setConfirmDelete(null)}>Cancelar</Button>
              <Button appearance="danger" isLoading={deleting} onClick={handleDelete}>Eliminar</Button>
            </ModalFooter>
          </Modal>
        ) : null}
      </ModalTransition>
    </div>
  );
}

function MiniStat({ icon, value, label }) {
  return (
    <div className="crm-stat-card">
      <div className="crm-stat-icon" style={{ background: 'var(--surface-container)', color: 'var(--primary)' }}>
        <span className="material-symbols-outlined">{icon}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span className="crm-stat-value num">{value}</span>
        <span className="crm-stat-label">{label}</span>
      </div>
    </div>
  );
}

function ActivityRow({ activity, onEdit, onDelete }) {
  const type = getActivityType(activity.type);
  return (
    <div style={{ border: '1px solid var(--outline-variant)', borderRadius: 16, padding: 14, background: '#fff', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <Lozenge appearance="inprogress">{type?.name || activity.type}</Lozenge>
        <div style={{ display: 'flex', gap: 4 }}>
          <IconButton icon={EditIcon} label="Editar" appearance="subtle" onClick={onEdit} />
          <IconButton icon={TrashIcon} label="Eliminar" appearance="subtle" onClick={onDelete} />
        </div>
      </div>
      <strong style={{ fontSize: 17 }}>{activity.title}</strong>
      <span style={{ fontSize: 13, color: 'var(--on-surface-variant)' }}>
        {activity.level} · {activity.minutes || 5} min · {type?.summarize?.(activity.config)}
        {activity.featured ? ' · ⭐ Destacada' : ''} · {activity.status}
      </span>
      <div style={{ display: 'flex', gap: 8 }}>
        <a href={`/actividades/${activity.id}`} target="_blank" rel="noreferrer" style={{ fontSize: 14, fontWeight: 700, color: 'var(--primary)' }}>
          ▶ Probar juego
        </a>
      </div>
    </div>
  );
}

/* ---------- Editores por tipo ---------- */

function MemoryEditor({ config, onChange }) {
  const items = Array.isArray(config?.items) ? config.items : [];
  const setItem = (i, patch) => {
    const next = items.map((it, idx) => (idx === i ? { ...it, ...patch } : it));
    onChange({ ...config, items: next });
  };
  const add = () => {
    if (items.length >= 8) return;
    onChange({ ...config, items: [...items, { emoji: '🌟', label: '' }] });
  };
  const remove = (i) => onChange({ ...config, items: items.filter((_, idx) => idx !== i) });
  return (
    <div className="act-editor-col">
      {items.map((it, i) => (
        <div key={i} className="act-pair-row">
          <EmojiField value={it.emoji} onPick={(e) => setItem(i, { emoji: e })} />
          <input value={it.label || ''} onChange={(e) => setItem(i, { label: e.target.value })} placeholder={`Palabra ${i + 1} (ej: Perro)`} maxLength={20} aria-label={`Palabra ${i + 1}`} />
          <IconButton icon={TrashIcon} label="Quitar" appearance="subtle" onClick={() => remove(i)} />
        </div>
      ))}
      <div className="act-add-row">
        <Button appearance="subtle" onClick={add}>+ Agregar pareja ({items.length}/8)</Button>
      </div>
      <label className="act-check-row">
        <input type="checkbox" checked={config?.showLabels !== false} onChange={(e) => onChange({ ...config, showLabels: e.target.checked })} />
        Mostrar palabra bajo el emoji
      </label>
    </div>
  );
}

function ColumnsEditor({ config, onChange }) {
  const pairs = Array.isArray(config?.pairs) ? config.pairs : [];
  const setPair = (i, patch) => onChange({ ...config, pairs: pairs.map((p, idx) => (idx === i ? { ...p, ...patch } : p)) });
  return (
    <div className="act-editor-col">
      <div className="act-titles-grid">
        <Field label="Título izquierda">
          {({ fieldProps }) => <Textfield {...fieldProps} value={config?.leftTitle || ''} onChange={(e) => onChange({ ...config, leftTitle: e.target.value })} />}
        </Field>
        <Field label="Título derecha">
          {({ fieldProps }) => <Textfield {...fieldProps} value={config?.rightTitle || ''} onChange={(e) => onChange({ ...config, rightTitle: e.target.value })} />}
        </Field>
      </div>
      {pairs.map((p, i) => (
        <div key={i} className="act-pair-row is-columns">
          <input value={p.left || ''} onChange={(e) => setPair(i, { left: e.target.value })} placeholder="Izq: 🐶" maxLength={12} aria-label={`Izquierda ${i + 1}`} />
          <span aria-hidden="true" className="act-pair-arrow">→</span>
          <input value={p.right || ''} onChange={(e) => setPair(i, { right: e.target.value })} placeholder="Der: Perro" maxLength={20} aria-label={`Derecha ${i + 1}`} />
          <IconButton icon={TrashIcon} label="Quitar" appearance="subtle" onClick={() => onChange({ ...config, pairs: pairs.filter((_, idx) => idx !== i) })} />
        </div>
      ))}
      <Button
        appearance="subtle"
        onClick={() => { if (pairs.length < 6) onChange({ ...config, pairs: [...pairs, { left: '🌟', right: '' }] }); }}
      >
        + Agregar relación ({pairs.length}/6)
      </Button>
      <p className="act-hint">
        Tip kínder: izquierda = dibujo/emoji grande, derecha = palabra corta. Se juega tocando, sin arrastrar.
      </p>
    </div>
  );
}

function PuzzleEditor({ config, onChange }) {
  const mode = config?.mode === 'image' ? 'image' : 'emoji';
  return (
    <div className="act-editor-col">
      <Field label="Tamaño (dificultad)">
        {({ fieldProps }) => (
          <select {...fieldProps} className="crm-select" value={config?.size || 3} onChange={(e) => onChange({ ...config, size: Number(e.target.value) })}>
            <option value={2}>2×2 · 4 piezas gigantes (3 años)</option>
            <option value={3}>3×3 · 9 piezas (4-5 años)</option>
          </select>
        )}
      </Field>
      <div className="act-mode-row">
        <Button appearance={mode === 'emoji' ? 'primary' : 'subtle'} onClick={() => onChange({ ...config, mode: 'emoji' })}>Mosaico emoji</Button>
        <Button appearance={mode === 'image' ? 'primary' : 'subtle'} onClick={() => onChange({ ...config, mode: 'image' })}>Con foto (URL)</Button>
      </div>
      {mode === 'emoji' ? (
        <div className="act-emoji-section">
          <span className="label-lg act-emoji-label">Emoji del puzzle</span>
          <div className="act-emoji-preview">{config?.emoji || '🦁'}</div>
          <EmojiGrid value={config?.emoji} onPick={(e) => onChange({ ...config, emoji: e })} />
          <div className="act-emoji-name">
            <Field label="Nombre (ej: El león)">
              {({ fieldProps }) => <Textfield {...fieldProps} value={config?.title || ''} onChange={(e) => onChange({ ...config, title: e.target.value })} />}
            </Field>
          </div>
        </div>
      ) : (
        <>
          <Field label="URL de la imagen">
            {({ fieldProps }) => <Textfield {...fieldProps} value={config?.image || ''} onChange={(e) => onChange({ ...config, image: e.target.value })} placeholder="https://.../foto.jpg" />}
          </Field>
          {config?.image?.trim() ? (
            <div className="act-image-preview">
              <img src={config.image.trim()} alt="Vista previa del puzzle" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function EmojiField({ value, onPick }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open ]);

  return (
    <div ref={wrapRef} className="act-emoji-field">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`act-emoji-btn${open ? ' is-open' : ''}`}
        aria-label="Elegir emoji"
        aria-expanded={open}
      >
        {value || '❓'}
      </button>
      {open ? (
        <div className="act-emoji-pop" role="dialog" aria-label="Elegir emoji">
          <EmojiGrid value={value} onPick={(e) => { onPick(e); setOpen(false); }} />
        </div>
      ) : null}
    </div>
  );
}

function EmojiGrid({ value, onPick }) {
  return (
    <div className="act-emoji-pick">
      {EMOJI_QUICK_PICK.map((e) => (
        <button key={e} type="button" className={value === e ? 'is-on' : ''} onClick={() => onPick(e)}>{e}</button>
      ))}
    </div>
  );
}

function crossIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
