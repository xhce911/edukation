import { useRef } from 'react';
import Textfield from '@atlaskit/textfield';
import TextArea from '@atlaskit/textarea';
import Field from '@atlaskit/form/Field';
import Button, { IconButton } from '@atlaskit/button/new';
import Lozenge from '@atlaskit/lozenge';
import AttachmentIcon from "@atlaskit/icon/glyph/attachment";
import CrossCircleIcon from '@atlaskit/icon/glyph/cross-circle';
import TrashIcon from '@atlaskit/icon/glyph/trash';
import Spinner from '@atlaskit/spinner';
import { DIFFICULTY_LEVELS, GRADE_GROUPS, ALL_GRADES } from '../data/levels';
import { isAllowedFile } from '../lib/files';

const fileInputStyle = { display: 'none' };

/**
 * Reusable editor for a material: metadata fields + document attachment.
 *
 * Props:
 *  - form        object { title, level, category, desc, status }
 *  - onChange    (key, value)
 *  - file        existing file meta (fileName, format, fileUrl) or null
 *  - onFile      (payload) with payload.file (new File), payload.remove, or payload.error
 *  - fileBusy    bool (uploading)
 *  - fileError   optional error string
 */
export default function MaterialForm({
  form,
  onChange,
  file,
  onFile,
  fileBusy,
  fileError,
}) {
  const inputRef = useRef(null);

  const pickFile = (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (!isAllowedFile(f.name)) {
      onFile?.({
        error:
          'Formato no permitido. Usa: PDF, DOCX, DOC, XLS, XLSX, PPT o PPTX.',
      });
      return;
    }
    onFile?.({ file: f });
  };

  const showError = fileError || (file && !isAllowedFile(file.fileName || ''))
    ? fileError || 'Formato no permitido.'
    : null;

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 16 }}>
        <Field label="Título" isRequired>
          {({ fieldProps }) => (
            <Textfield
              {...fieldProps}
              placeholder="Ej. Guía de Geometría para Kínder"
              value={form.title}
              onChange={(e) => onChange('title', e.target.value)}
            />
          )}
        </Field>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <Field label="Nivel" isRequired>
            {({ fieldProps }) => (
              <select
                className="crm-select"
                id={fieldProps.id}
                name={fieldProps.name}
                value={form.level}
                onChange={(e) => onChange('level', e.target.value)}
              >
                {DIFFICULTY_LEVELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            )}
          </Field>

          <Field label="Estado">
            {({ fieldProps }) => (
              <select
                className="crm-select"
                id={fieldProps.id}
                name={fieldProps.name}
                value={form.status}
                onChange={(e) => onChange('status', e.target.value)}
              >
                <option value="Activo">Activo (visible)</option>
                <option value="Borrador">Borrador (oculto)</option>
              </select>
            )}
          </Field>
        </div>

        <div
          style={{
            border: '1px solid var(--outline-variant)',
            borderRadius: 12,
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span className="label-lg" style={{ fontWeight: 600 }}>Grados</span>
            <span style={{ fontSize: 13, color: 'var(--on-surface-variant)' }}>
              Indica a qué grados se dirige el recurso. "Multigrado" lo hace utilizable en todos.
            </span>
          </div>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              cursor: 'pointer',
              padding: '8px 12px',
              borderRadius: 8,
              background: form.multigrade ? 'var(--primary-container)' : 'var(--surface-container-low)',
              border: form.multigrade ? '1px solid var(--primary)' : '1px solid var(--outline-variant)',
              fontSize: 14,
              fontWeight: form.multigrade ? 600 : 500,
            }}
          >
            <input
              type="checkbox"
              checked={Boolean(form.multigrade)}
              onChange={(e) => onChange('multigrade', e.target.checked)}
            />
            Multigrado (aplica a todos los grados)
          </label>

          {!form.multigrade ? (
            <div
              className="hide-scrollbar"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                gap: 6,
                maxHeight: 220,
                overflowY: 'auto',
                padding: 4,
              }}
            >
              {GRADE_GROUPS.map((g) => (
                <div key={g.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      color: 'var(--primary)',
                      padding: '2px 4px',
                    }}
                  >
                    {g.label}
                  </span>
                  {g.grades.map((gd) => {
                    const checked = Array.isArray(form.grades) && form.grades.includes(gd);
                    return (
                      <label
                        key={gd}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          cursor: 'pointer',
                          fontSize: 13,
                          padding: '6px 8px',
                          borderRadius: 6,
                          background: checked ? 'var(--surface-container-low)' : 'transparent',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = new Set(form.grades || []);
                            if (e.target.checked) next.add(gd);
                            else next.delete(gd);
                            onChange('grades', [...next]);
                          }}
                        />
                        {gd}
                      </label>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : null}

          {!form.multigrade && (!form.grades || form.grades.length === 0) ? (
            <span style={{ fontSize: 13, color: 'var(--error)' }}>
              Selecciona al menos un grado o marca Multigrado.
            </span>
          ) : null}

          {form.multigrade ? (
            <span style={{ fontSize: 13, color: 'var(--on-surface-variant)' }}>
              Se mostrará a todos los grados desde Kínder hasta Preparatoria ({ALL_GRADES.length} grados).
            </span>
          ) : null}
        </div>

        <Field label="Categoría">
          {({ fieldProps }) => (
            <Textfield
              {...fieldProps}
              placeholder="Matemáticas, Ciencias Naturales..."
              value={form.category}
              onChange={(e) => onChange('category', e.target.value)}
            />
          )}
        </Field>

        <Field label="Descripción">
          {({ fieldProps }) => (
            <TextArea
              {...fieldProps}
              placeholder="Describe el contenido del recurso"
              value={form.desc}
              onChange={(e) => onChange('desc', e.target.value)}
              minimumRows={3}
            />
          )}
        </Field>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <Field label="Autor / Publicador">
            {({ fieldProps }) => (
              <Textfield
                {...fieldProps}
                placeholder="Ej. Equipo Horizonte, María Fernández..."
                value={form.publisher || ''}
                onChange={(e) => onChange('publisher', e.target.value)}
              />
            )}
          </Field>

          <Field label="URL de portada (opcional)">
            {({ fieldProps }) => (
              <Textfield
                {...fieldProps}
                placeholder="https://..."
                value={form.img}
                onChange={(e) => onChange('img', e.target.value)}
              />
            )}
          </Field>
        </div>

        <Field label="URL del recurso en línea (opcional)">
          {({ fieldProps }) => (
            <Textfield
              {...fieldProps}
              type="url"
              placeholder="https://plataforma-ejemplo.com/recurso"
              value={form.contentUrl || ''}
              onChange={(e) => onChange('contentUrl', e.target.value)}
            />
          )}
        </Field>
        <span style={{ fontSize: 13, color: 'var(--on-surface-variant)', marginTop: -8 }}>
          Para portales en línea (sitios, simuladores o cursos). Se mostrará un botón "Abrir recurso" cuando el material no tenga documento adjunto.
        </span>
      </div>

      <div
        style={{
          border: '1px dashed var(--outline-variant)',
          borderRadius: 12,
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <span className="label-lg" style={{ fontWeight: 600 }}>
          Adjuntar documento
        </span>
        <span style={{ fontSize: 13, color: 'var(--on-surface-variant)' }}>
          PDF, Word, Excel o PowerPoint. Se publica como botón de descarga en la ficha del material.
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <Button
            appearance="secondary"
            iconBefore={AttachmentIcon}
            isLoading={fileBusy}
            onClick={() => inputRef.current?.click()}
          >
            {file ? 'Cambiar documento' : 'Adjuntar documento'}
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
            style={fileInputStyle}
            onChange={pickFile}
          />

          {file ? (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: 'var(--surface-container-low)',
                borderRadius: 999,
                padding: '4px 12px 4px 8px',
                fontSize: 14,
              }}
            >
              <Lozenge appearance="success">
                {(file.format || 'archivo').toUpperCase()}
              </Lozenge>
              <strong>{file.fileName}</strong>
              <IconButton
                appearance="subtle"
                icon={TrashIcon}
                label="Quitar archivo"
                spacing="none"
                onClick={() => onFile?.({ remove: true })}
              />
            </span>
          ) : null}
        </div>

        {fileBusy ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--on-surface-variant)' }}>
            <Spinner size="small" /> Subiendo a la nube…
          </span>
        ) : null}

        {showError ? (
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--error)' }}>
            <CrossCircleIcon size="small" label="" /> {showError}
          </span>
        ) : null}
      </div>
    </>
  );
}