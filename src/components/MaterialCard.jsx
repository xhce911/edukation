import { useNavigate } from 'react-router-dom';
import Button from "@atlaskit/button/new";
import ArrowRightIcon from '@atlaskit/icon/glyph/arrow-right';
import DownloadIcon from '@atlaskit/icon/glyph/download';
import ExternalLinkIcon from '@atlaskit/icon/glyph/link';
import { levelAppearance, gradesLabel } from '../data/levels';
import { downloadFile, formatLabel, formatBytes } from '../lib/files';

export default function MaterialCard({ material }) {
  const navigate = useNavigate();
  const { id, title, level, category, desc, img, fileUrl, fileName, format, fileSize, publisher, grades, multigrade, contentUrl } = material;
  const hasFile = Boolean(fileUrl);
  const hasLink = Boolean(contentUrl);
  const gLabel = gradesLabel(material);

  const openLink = (e) => {
    e.stopPropagation();
    window.open(contentUrl, '_blank', 'noopener,noreferrer');
  };

  const handleDownload = (e) => {
    e.stopPropagation();
    if (fileUrl) downloadFile(fileUrl, fileName || 'material');
  };

  return (
    <article
      onClick={() => navigate(`/material/${id}`)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--surface-container-lowest)',
        borderRadius: 12,
        overflow: 'hidden',
        boxShadow: 'var(--shadow-soft)',
        cursor: 'pointer',
        transition: 'transform .3s, box-shadow .3s',
      }}
      className="material-card"
    >
      <div style={{ position: 'relative', aspectRatio: '16 / 9', overflow: 'hidden', background: 'var(--surface-container)' }}>
        {img ? (
          <img
            src={img}
            alt={title}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
            loading="lazy"
          />
        ) : (
          <div
            style={{
              position: 'absolute',
              inset: 0,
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
        {hasFile ? (
          <div style={{ position: 'absolute', top: 12, left: 12 }}>
            <span className="card-chip card-chip--format">
              {formatLabel(format) || (fileName || '').split('.').pop()?.toUpperCase()}
            </span>
          </div>
        ) : null}
        <div style={{ position: 'absolute', top: 12, right: 12 }}>
          <span className={`card-chip card-chip--level ${levelAppearance(level)}`}>{level}</span>
        </div>
      </div>

      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', flex: 1, gap: 10 }}>
        {category ? (
          <span
            className="label-sm card-category"
            style={{ color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700 }}
          >
            {category}
          </span>
        ) : null}

        <h3
          className="clamp-2"
          style={{ margin: 0, fontSize: 19, lineHeight: 1.3, color: 'var(--on-surface)' }}
        >
          {title}
        </h3>

        <p className="clamp-3" style={{ margin: 0, color: 'var(--on-surface-variant)', lineHeight: 1.5, fontSize: 14 }}>
          {desc}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'var(--on-surface-variant)', fontSize: 12, marginTop: 'auto', paddingTop: 10 }}>
          {publisher ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 15 }}>person</span>
              <span className="clamp-1" style={{ maxWidth: 150 }}>{publisher}</span>
            </span>
          ) : null}
          {hasFile ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginLeft: publisher ? 'auto' : 0 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 15 }}>attach_file</span>
              {fileSize ? <span style={{ opacity: 0.75 }}>{formatBytes(fileSize)}</span> : null}
            </span>
          ) : null}
        </div>

        {gLabel ? (
          <div
            className="clamp-1"
            style={{ color: 'var(--on-surface-variant)', fontSize: 12, paddingTop: 2 }}
            title={gLabel}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 15, verticalAlign: -2 }}>
              {multigrade ? 'school' : 'expand_more'}
            </span>{' '}
            {gLabel}
          </div>
        ) : null}

        <div className="material-card-actions">
          <Button
            appearance="primary"
            shouldFitContainer
            iconBefore={hasFile ? DownloadIcon : hasLink ? ExternalLinkIcon : ArrowRightIcon}
            onClick={(e) => {
              e.stopPropagation();
              if (hasFile) handleDownload();
              else if (hasLink) openLink(e);
              else navigate(`/material/${id}`);
            }}
          >
            {hasFile ? 'Descargar' : hasLink ? 'Abrir recurso' : 'Ver Material'}
          </Button>
          {hasLink && !hasFile ? (
            <Button
              appearance="subtle"
              iconBefore={ArrowRightIcon}
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/material/${id}`);
              }}
              aria-label={`Abrir ficha de ${title}`}
            >
              Ficha
            </Button>
          ) : hasFile && hasLink ? (
            <Button appearance="subtle" iconBefore={ExternalLinkIcon} onClick={openLink}>
              En línea
            </Button>
          ) : hasFile ? (
            <Button
              appearance="subtle"
              iconBefore={ArrowRightIcon}
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/material/${id}`);
              }}
              aria-label={`Abrir ficha de ${title}`}
            >
              Ficha
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );
}