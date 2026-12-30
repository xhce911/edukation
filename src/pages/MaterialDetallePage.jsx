import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Button from '@atlaskit/button/new';
import Lozenge from '@atlaskit/lozenge';
import Spinner from '@atlaskit/spinner';
import ArrowLeftIcon from '@atlaskit/icon/glyph/arrow-left';
import ExternalLinkIcon from '@atlaskit/icon/glyph/link';
import BookmarkIcon from '@atlaskit/icon/glyph/star';
import DownloadIcon from '@atlaskit/icon/glyph/download';
import { getResource } from '../lib/store';
import { downloadFile, formatLabel, formatBytes } from '../lib/files';
import { gradesLabel } from '../data/levels';

export default function MaterialDetallePage() {
  const { id } = useParams();
  const [material, setMaterial] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getResource(id).then((data) => {
      if (!cancelled) setMaterial(data);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (!material) {
    return (
      <div className="container" style={{ paddingTop: 120, display: 'flex', justifyContent: 'center' }}>
        <Spinner size="large" />
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: '104px', paddingBottom: 48 }}>
      <div className="crumb" style={{ marginBottom: 16 }}>
        <Link to="/">Inicio</Link>
        <span className="material-symbols-outlined" style={{ fontSize: 16 }}>chevron_right</span>
        <Link to="/#repositorio">Repositorio</Link>
        <span className="material-symbols-outlined" style={{ fontSize: 16 }}>chevron_right</span>
        <span className="current">{material.title}</span>
      </div>

      <Link
        to="/#repositorio"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          marginBottom: 24,
          marginLeft: -8,
          padding: '8px 12px',
          borderRadius: 8,
          color: 'var(--on-surface-variant)',
          textDecoration: 'none',
          fontSize: 14,
          fontWeight: 500,
          transition: 'color .2s, background .2s',
        }}
      >
        <ArrowLeftIcon size="small" label="" />
        Volver al repositorio
      </Link>

      <div className="detail-grid">
        {/* Cover */}
        <div
          style={{
            borderRadius: 12,
            overflow: 'hidden',
            boxShadow: 'var(--shadow-md)',
            background: 'var(--surface-container)',
            height: 'fit-content',
          }}
        >
          {material.img ? (
            <img src={material.img} alt={material.title} style={{ width: '100%', display: 'block' }} />
          ) : (
            <div
              style={{
                aspectRatio: '4 / 3',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, var(--primary-container), var(--surface-container))',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 48, color: 'var(--on-surface-variant)' }}>
                menu_book
              </span>
            </div>
          )}
        </div>

        {/* Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Lozenge appearance="inprogress">{material.level || 'Sin nivel'}</Lozenge>
              {material.multigrade ? (
                <Lozenge appearance="moved">Multigrado</Lozenge>
              ) : null}
              <Lozenge appearance="success">Verificado</Lozenge>
            </div>
            <h1 className="display-lg" style={{ fontSize: 38, lineHeight: 1.15 }}>
              {material.title}
            </h1>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', color: 'var(--on-surface-variant)' }}>
              <Meta icon="calendar_month" text={`Actualizado: ${formatDate(material.createdAt)}`} />
              <Meta icon="person" text={`Autor: ${material.publisher || 'Equipo Horizonte'}`} />
            </div>
          </div>

          <p className="body-lg" style={{ color: 'var(--on-surface-variant)', lineHeight: 1.6 }}>
            {material.desc}
          </p>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {material.fileUrl && material.fileName ? (
              <Button
                appearance="primary"
                iconBefore={DownloadIcon}
                onClick={() => downloadFile(material.fileUrl, material.fileName)}
              >
                Descargar · {formatLabel(material.format) || material.fileName.split('.').pop().toUpperCase()}
              </Button>
            ) : material.contentUrl ? (
              <Button appearance="primary" iconBefore={ExternalLinkIcon} onClick={() => window.open(material.contentUrl, '_blank', 'noopener,noreferrer')}>
                Abrir recurso en línea
              </Button>
            ) : (
              <Button appearance="primary" iconBefore={ExternalLinkIcon} onClick={() => {}}>
                Acceder al Material
              </Button>
            )}
            {material.contentUrl && material.fileUrl ? (
              <Button
                appearance="subtle"
                iconBefore={ExternalLinkIcon}
                onClick={() => window.open(material.contentUrl, '_blank', 'noopener,noreferrer')}
              >
                Abrir en línea
              </Button>
            ) : null}
            <Button
              appearance={saved ? 'primary' : 'subtle'}
              iconBefore={BookmarkIcon}
              onClick={() => setSaved((s) => !s)}
            >
              {saved ? 'Guardado' : 'Guardar'}
            </Button>
          </div>
        </div>
      </div>

      <div className="detail-lower">
        <div
          style={{
            background: 'var(--surface-container-lowest)',
            borderRadius: 16,
            padding: 32,
            boxShadow: 'var(--shadow-soft)',
          }}
        >
          <h2 className="headline-md" style={{ marginBottom: 24 }}>
            Detalles Técnicos
          </h2>
          <div className="detail-facts">
            <Fact
              label="Formato"
              value={material.format ? formatLabel(material.format).toUpperCase() : 'En línea'}
            />
            <Fact label="Archivo" value={material.fileName || 'No adjunto'} />
            <Fact label="Tamaño" value={material.fileSize ? formatBytes(material.fileSize) : '—'} />
            <Fact label="Categoría" value={material.category || 'General'} />
            <Fact label="Nivel" value={material.level} />
            <Fact
              label="Grados"
              value={gradesLabel(material) || 'Todos'}
            />
            <Fact label="Publicador" value={material.publisher || 'Equipo Horizonte'} />
            {material.contentUrl ? (
              <Fact
                label="Acceso"
                value={
                  <a
                    href={material.contentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: 'var(--primary)', textDecoration: 'none' }}
                  >
                    Recurso en línea ↗
                  </a>
                }
              />
            ) : null}
          </div>
        </div>

        <div
          style={{
            background: 'var(--surface-container)',
            borderRadius: 16,
            padding: 32,
            boxShadow: 'var(--shadow-soft)',
          }}
        >
          <h2 className="headline-md" style={{ marginBottom: 20 }}>Información</h2>
          <InfoLine icon="person" label="Autor" value={material.publisher || 'Equipo Horizonte'} />
          <InfoLine icon="verified" label="Estado" value={material.verified ? 'Contenido verificado' : material.status || 'Activo'} />
          <InfoLine icon="event" label="Publicado" value={formatDate(material.createdAt)} />
          {material.fileName ? (
            <InfoLine icon="description" label="Archivo" value={material.fileName} />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Meta({ icon, text }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{icon}</span>
      <span>{text}</span>
    </div>
  );
}

function Fact({ label, value }) {
  return (
    <div>
      <span style={{ display: 'block', color: 'var(--outline)', fontSize: 14 }}>{label}</span>
      <span style={{ color: 'var(--on-surface)' }}>{value}</span>
    </div>
  );
}

function InfoLine({ icon, label, value }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 0',
        borderBottom: '1px solid var(--outline-variant)',
      }}
    >
      <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--primary)' }}>{icon}</span>
      <span style={{ fontSize: 13, color: 'var(--on-surface-variant)', minWidth: 70 }}>{label}</span>
      <strong className="clamp-1" style={{ fontSize: 14, color: 'var(--on-surface)' }}>{value}</strong>
    </div>
  );
}

function formatDate(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}