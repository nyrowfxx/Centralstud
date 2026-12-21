/**
 * CoursesModule — Bibliothèque centrale de cours (Tous formats • Local-First IndexedDB)
 * API publique (window.CoursesModule) :
 *   - initSilent()
 *   - mount(target, options)
 *   - unmount()
 *   - getSummary()
 *   - getPayload()
 *   - loadPayload(data, options)
 */
(function (global) {
  'use strict';

  const STYLE_ID = 'courses-module-styles';
  const DB_NAME = 'centralstud_courses_db';
  const DB_VERSION = 1;

  const SUBJECT_COLORS = [
    '#38bdf8', '#34d399', '#a78bfa', '#fb7185',
    '#fbbf24', '#f97316', '#2dd4bf', '#818cf8'
  ];

  const CATEGORY_META = {
    pdf:   { label: 'PDF',       badge: 'PDF',   color: '#fb7185', bg: 'rgba(244, 63, 94, 0.16)' },
    slide: { label: 'Diapos',    badge: 'DIAPO', color: '#f97316', bg: 'rgba(249, 115, 22, 0.16)' },
    doc:   { label: 'Word/Doc',  badge: 'DOC',   color: '#60a5fa', bg: 'rgba(59, 130, 246, 0.18)' },
    sheet: { label: 'Tableur',   badge: 'SHEET', color: '#34d399', bg: 'rgba(16, 185, 129, 0.16)' },
    text:  { label: 'Texte/MD',  badge: 'TXT',   color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.16)' },
    image: { label: 'Images',    badge: 'IMG',   color: '#c084fc', bg: 'rgba(192, 132, 252, 0.16)' },
    media: { label: 'Audio/Vid', badge: 'MEDIA', color: '#fbbf24', bg: 'rgba(251, 191, 36, 0.16)' },
    other: { label: 'Autres',    badge: 'FILE',  color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.16)' }
  };

  const MODULE_CSS = `
    .crs-mod {
      --crs-surface: rgba(15, 23, 42, 0.78);
      --crs-surface-alt: rgba(10, 17, 30, 0.76);
      --crs-panel: #0c1526;
      --crs-border: rgba(148, 179, 214, 0.16);
      --crs-border-strong: rgba(148, 179, 214, 0.28);
      --crs-border-glow: rgba(56, 189, 248, 0.45);
      --crs-text: #f1f5f9;
      --crs-text-sec: #cbd5e1;
      --crs-muted: #8ca0bc;
      --crs-primary: #38bdf8;
      --crs-primary-soft: rgba(56, 189, 248, 0.14);
      --crs-grad: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
      --crs-ok: #34d399;
      --crs-err: #fb7185;
      color: var(--crs-text);
      font-family: inherit;
    }
    .crs-mod * { box-sizing: border-box; }
    .crs-hidden { display: none !important; }

    .crs-layout {
      display: grid;
      grid-template-columns: 270px minmax(0, 1fr);
      gap: 1rem;
      align-items: start;
    }
    .crs-card {
      background: var(--crs-surface);
      backdrop-filter: blur(16px);
      border: 1px solid var(--crs-border);
      border-radius: 16px;
      padding: 1rem 1.1rem;
      margin-bottom: 1rem;
    }
    .crs-row { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
    .crs-between { display: flex; align-items: center; justify-content: space-between; gap: 0.65rem; flex-wrap: wrap; }

    .crs-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 0.38rem;
      min-height: 36px; padding: 0.38rem 0.82rem; border-radius: 10px;
      border: 1px solid var(--crs-border); background: var(--crs-surface-alt);
      color: var(--crs-text); font-family: inherit; font-size: 0.83rem; font-weight: 600;
      cursor: pointer; text-decoration: none; transition: all 0.14s;
    }
    .crs-btn:hover:not(:disabled) { border-color: var(--crs-border-glow); background: var(--crs-primary-soft); }
    .crs-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .crs-btn-primary { background: var(--crs-grad); border-color: rgba(147,197,253,0.38); color: #fff; }
    .crs-btn-primary:hover:not(:disabled) { filter: brightness(1.08); background: var(--crs-grad); }
    .crs-btn-danger { background: rgba(244, 63, 94, 0.15); border-color: rgba(251,113,133,0.4); color: #fda4af; }
    .crs-btn-sm { min-height: 30px; padding: 0.22rem 0.6rem; font-size: 0.78rem; }
    .crs-icon-btn {
      width: 30px; height: 30px; padding: 0; border-radius: 8px;
      border: 1px solid var(--crs-border); background: rgba(8, 14, 25, 0.7);
      color: var(--crs-text-sec); cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
      font-size: 0.85rem; transition: all 0.14s;
    }
    .crs-icon-btn:hover { border-color: var(--crs-border-glow); color: #fff; background: var(--crs-primary-soft); }
    .crs-icon-btn.starred { color: #fbbf24; border-color: rgba(251, 191, 36, 0.45); background: rgba(251, 191, 36, 0.12); }

    .crs-input, .crs-select, .crs-textarea {
      width: 100%; min-height: 36px; padding: 0.45rem 0.72rem;
      border-radius: 10px; border: 1px solid var(--crs-border);
      background: rgba(7, 13, 25, 0.82); color: var(--crs-text);
      font-family: inherit; font-size: 0.86rem;
    }
    .crs-textarea { min-height: 110px; resize: vertical; line-height: 1.5; }
    .crs-input:focus, .crs-select:focus, .crs-textarea:focus {
      outline: none; border-color: var(--crs-primary); box-shadow: 0 0 0 3px rgba(56,189,248,0.14);
    }
    .crs-label { display: block; font-size: 0.78rem; font-weight: 600; color: var(--crs-text-sec); margin-bottom: 0.3rem; }
    .crs-muted { color: var(--crs-muted); font-size: 0.82rem; }

    /* Panneau arborescence Matières / Chapitres */
    .crs-tree-panel {
      position: sticky; top: 76px;
      background: var(--crs-surface); border: 1px solid var(--crs-border);
      border-radius: 16px; padding: 0.9rem;
    }
    .crs-tree-sec {
      font-size: 0.69rem; font-weight: 800; letter-spacing: 0.08em;
      text-transform: uppercase; color: var(--crs-muted);
      padding: 0.65rem 0.45rem 0.35rem; display: flex; align-items: center; justify-content: space-between;
    }
    .crs-tree-btn {
      width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 0.45rem;
      padding: 0.48rem 0.6rem; border-radius: 10px; border: 1px solid transparent;
      background: transparent; color: var(--crs-text-sec); font-family: inherit;
      font-size: 0.84rem; font-weight: 600; cursor: pointer; text-align: left;
      transition: all 0.12s; margin-bottom: 2px;
    }
    .crs-tree-btn:hover { background: rgba(56,189,248,0.08); color: #fff; }
    .crs-tree-btn.active { background: var(--crs-primary-soft); border-color: var(--crs-border-glow); color: #fff; }
    .crs-tree-left { display: flex; align-items: center; gap: 0.5rem; min-width: 0; flex: 1; }
    .crs-tree-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .crs-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
    .crs-cnt {
      font-size: 0.71rem; font-weight: 700; padding: 1px 6px; border-radius: 999px;
      background: rgba(148,179,214,0.12); color: var(--crs-muted); flex-shrink: 0;
    }
    .crs-chap-list { padding-left: 1.15rem; margin: 2px 0 6px; border-left: 1px dashed rgba(148,179,214,0.22); margin-left: 0.8rem; }
    .crs-chap-btn { font-size: 0.79rem; padding: 0.34rem 0.55rem; }

    .crs-storage-box {
      margin-top: 0.85rem; padding-top: 0.75rem; border-top: 1px solid var(--crs-border);
      font-size: 0.76rem; color: var(--crs-muted);
    }
    .crs-bar-track {
      height: 6px; border-radius: 999px; background: rgba(148,179,214,0.14);
      overflow: hidden; margin-top: 0.4rem;
    }
    .crs-bar-fill { height: 100%; background: var(--crs-grad); border-radius: 999px; }

    /* Zone de dépôt universelle */
    .crs-dropzone {
      border: 1.5px dashed rgba(56, 189, 248, 0.38);
      border-radius: 14px;
      padding: 1.15rem 1.25rem;
      background: linear-gradient(135deg, rgba(14, 27, 47, 0.72), rgba(10, 17, 30, 0.78));
      display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
      margin-bottom: 1rem; transition: all 0.15s;
    }
    .crs-dropzone.dragover {
      border-color: #38bdf8;
      background: rgba(56, 189, 248, 0.16);
      box-shadow: 0 0 24px rgba(56, 189, 248, 0.22);
    }

    /* Filtres formats */
    .crs-chips { display: flex; gap: 0.38rem; flex-wrap: wrap; margin-top: 0.7rem; }
    .crs-chip {
      padding: 0.25rem 0.65rem; border-radius: 999px; font-size: 0.76rem; font-weight: 700;
      border: 1px solid var(--crs-border); background: rgba(7, 13, 25, 0.65);
      color: var(--crs-text-sec); cursor: pointer; transition: all 0.12s;
    }
    .crs-chip:hover { border-color: var(--crs-border-glow); color: #fff; }
    .crs-chip.active { background: var(--crs-primary-soft); border-color: var(--crs-border-glow); color: #7dd3fc; }

    /* Grille & Liste de fichiers */
    .crs-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(235px, 1fr));
      gap: 0.85rem;
    }
    .crs-file-card {
      background: var(--crs-surface-alt);
      border: 1px solid var(--crs-border);
      border-radius: 14px;
      padding: 0.9rem;
      display: flex; flex-direction: column; gap: 0.55rem;
      cursor: pointer; transition: all 0.14s; position: relative;
    }
    .crs-file-card:hover {
      border-color: var(--crs-border-glow);
      transform: translateY(-2px);
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.35);
    }
    .crs-ext-badge {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 0.24rem 0.52rem; border-radius: 8px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.72rem; font-weight: 800; letter-spacing: 0.03em;
      border: 1px solid transparent; text-transform: uppercase;
    }
    .crs-file-title {
      font-size: 0.9rem; font-weight: 700; line-height: 1.32; color: #fff;
      word-break: break-word; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    }
    .crs-file-meta { font-size: 0.75rem; color: var(--crs-muted); display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap; }
    .crs-tag {
      font-size: 0.7rem; font-weight: 600; padding: 1px 6px; border-radius: 6px;
      background: rgba(56, 189, 248, 0.12); color: #7dd3fc;
    }

    .crs-list-row {
      display: flex; align-items: center; justify-content: space-between; gap: 0.8rem; flex-wrap: wrap;
      padding: 0.7rem 0.9rem; border-radius: 12px; border: 1px solid var(--crs-border);
      background: var(--crs-surface-alt); margin-bottom: 0.5rem; cursor: pointer; transition: all 0.12s;
    }
    .crs-list-row:hover { border-color: var(--crs-border-glow); background: rgba(18, 30, 52, 0.88); }

    /* Visionneuse plein écran modale */
    .crs-viewer-bg {
      position: fixed; inset: 0; z-index: 9999;
      background: rgba(4, 8, 18, 0.86); backdrop-filter: blur(8px);
      display: flex; align-items: center; justify-content: center; padding: 1rem;
    }
    .crs-viewer {
      width: min(1240px, 98vw); height: min(90vh, 920px);
      background: #0b1324; border: 1px solid var(--crs-border-glow);
      border-radius: 18px; display: flex; flex-direction: column; overflow: hidden;
      box-shadow: 0 28px 70px rgba(0, 0, 0, 0.65);
    }
    .crs-viewer-top {
      padding: 0.75rem 1.05rem; border-bottom: 1px solid var(--crs-border);
      background: rgba(15, 23, 42, 0.95);
      display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap;
    }
    .crs-viewer-body {
      flex: 1; min-height: 0; display: grid;
      grid-template-columns: minmax(0, 1fr) 320px;
    }
    .crs-viewer-body.no-notes { grid-template-columns: minmax(0, 1fr); }
    .crs-stage {
      min-height: 0; overflow: auto; background: #070d19;
      display: flex; flex-direction: column; position: relative;
    }
    .crs-notes-pane {
      border-left: 1px solid var(--crs-border); background: #0e172a;
      padding: 1rem; overflow-y: auto; display: flex; flex-direction: column; gap: 0.85rem;
    }

    /* Styles des rendus internes (PDF, Docx, Slides, Tableur, Markdown, Code) */
    .crs-pdf-frame { width: 100%; height: 100%; border: none; background: #1e293b; flex: 1; min-height: 520px; }
    .crs-doc-paper {
      max-width: 820px; width: 100%; margin: 1.5rem auto; padding: 2rem 2.3rem;
      background: #111c30; border: 1px solid var(--crs-border); border-radius: 14px;
      color: #e2e8f0; line-height: 1.68; font-size: 0.95rem;
    }
    .crs-doc-paper h1, .crs-doc-paper h2, .crs-doc-paper h3 { color: #fff; margin-top: 1.25em; margin-bottom: 0.5em; }
    .crs-doc-paper h1 { font-size: 1.55rem; border-bottom: 1px solid var(--crs-border); padding-bottom: 0.35rem; }
    .crs-doc-paper h2 { font-size: 1.25rem; color: #7dd3fc; }
    .crs-doc-paper h3 { font-size: 1.06rem; }
    .crs-doc-paper p { margin: 0.55em 0; }
    .crs-doc-paper ul, .crs-doc-paper ol { padding-left: 1.4rem; margin: 0.6em 0; }
    .crs-doc-paper blockquote {
      margin: 0.8em 0; padding: 0.6rem 1rem; border-left: 3px solid #38bdf8;
      background: rgba(56, 189, 248, 0.08); border-radius: 0 8px 8px 0;
    }
    .crs-doc-paper pre {
      background: #070d19; border: 1px solid var(--crs-border); border-radius: 10px;
      padding: 0.9rem; overflow-x: auto; font-family: ui-monospace, monospace; font-size: 0.84rem;
    }
    .crs-doc-paper code {
      background: rgba(56, 189, 248, 0.14); color: #7dd3fc; padding: 1px 5px; border-radius: 5px;
      font-family: ui-monospace, monospace; font-size: 0.85em;
    }
    .crs-doc-paper pre code { background: none; padding: 0; color: #e2e8f0; }

    .crs-table-wrap { padding: 1rem; overflow: auto; flex: 1; }
    .crs-data-table { width: 100%; border-collapse: collapse; font-size: 0.84rem; }
    .crs-data-table th, .crs-data-table td {
      border: 1px solid var(--crs-border); padding: 0.5rem 0.7rem; text-align: left; vertical-align: top;
    }
    .crs-data-table tr:first-child th, .crs-data-table thead th {
      background: rgba(56, 189, 248, 0.14); color: #fff; font-weight: 700; position: sticky; top: 0;
    }
    .crs-data-table tr:nth-child(even) td { background: rgba(15, 23, 42, 0.5); }

    /* Lecteur Diaporama (.pptx / .odp) */
    .crs-slide-wrap { flex: 1; display: flex; flex-direction: column; padding: 1.15rem; gap: 0.9rem; }
    .crs-slide-stage {
      flex: 1; max-width: 920px; width: 100%; margin: 0 auto;
      background: linear-gradient(155deg, #13223b 0%, #0d172a 100%);
      border: 1px solid var(--crs-border-glow); border-radius: 16px;
      padding: 2rem 2.4rem; display: flex; flex-direction: column; justify-content: flex-start;
      box-shadow: 0 18px 45px rgba(0, 0, 0, 0.45); overflow-y: auto;
    }
    .crs-slide-num {
      font-family: ui-monospace, monospace; font-size: 0.76rem; font-weight: 700;
      color: #38bdf8; margin-bottom: 0.6rem; text-transform: uppercase; letter-spacing: 0.06em;
    }
    .crs-slide-title { font-size: 1.5rem; font-weight: 800; color: #fff; margin: 0 0 1rem; line-height: 1.3; }
    .crs-slide-bullets { margin: 0; padding-left: 1.35rem; color: #e2e8f0; font-size: 1rem; line-height: 1.65; }
    .crs-slide-bullets li { margin-bottom: 0.5rem; }
    .crs-slide-notes {
      margin-top: auto; padding-top: 1rem; border-top: 1px dashed var(--crs-border-strong);
      font-size: 0.84rem; color: var(--crs-text-sec);
    }
    .crs-slide-nav {
      display: flex; align-items: center; justify-content: center; gap: 0.65rem; flex-wrap: wrap;
    }
    .crs-slide-thumbs {
      display: flex; gap: 0.4rem; overflow-x: auto; padding: 0.25rem 0; justify-content: center;
    }
    .crs-thumb {
      min-width: 36px; height: 28px; border-radius: 7px; border: 1px solid var(--crs-border);
      background: var(--crs-surface-alt); color: var(--crs-text-sec); font-size: 0.76rem; font-weight: 700; cursor: pointer;
    }
    .crs-thumb.active { background: var(--crs-grad); color: #fff; border-color: transparent; }

    /* Petites modales formulaire */
    .crs-modal-sm {
      width: min(490px, 95vw); background: #0f172a;
      border: 1px solid var(--crs-border-glow); border-radius: 16px;
      padding: 1.25rem 1.35rem; box-shadow: 0 24px 60px rgba(0,0,0,0.6);
    }

    .crs-toast {
      position: fixed; bottom: 1.25rem; right: 1.25rem; z-index: 10001;
      padding: 0.65rem 1rem; border-radius: 12px;
      background: #0f172a; border: 1px solid var(--crs-border-glow);
      color: #fff; font-size: 0.84rem; font-weight: 600;
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
    }

    @media (max-width: 960px) {
      .crs-layout { grid-template-columns: 1fr; }
      .crs-tree-panel { position: static; }
      .crs-viewer-body { grid-template-columns: 1fr; }
      .crs-notes-pane { border-left: none; border-top: 1px solid var(--crs-border); max-height: 260px; }
    }
  `;

  const State = {
    subjects: [], // { id, name, code, color, createdAt }
    chapters: [], // { id, subjectId, name, createdAt }
    files: []     // { id, subjectId, chapterId, name, ext, mime, size, category, tags, notes, starred, addedAt, lastOpenedAt }
  };

  const UIState = {
    filterMode: 'all', // 'all' | 'starred' | 'recent' | 'subject' | 'chapter' | 'unclassified'
    activeSubjectId: null,
    activeChapterId: null,
    categoryFilter: 'all',
    search: '',
    sortBy: 'recent', // 'recent' | 'name' | 'size'
    viewMode: 'grid', // 'grid' | 'list'
    // Visionneuse
    viewerFileId: null,
    viewerShowNotes: true,
    viewerContent: null, // { kind, ... }
    viewerLoading: false,
    viewerError: null,
    viewerSlideIdx: 0,
    viewerImgZoom: 100,
    viewerEditingText: false,
    viewerTextDraft: '',
    activeObjectUrl: null,
    // Modales secondaires
    dialog: null, // { type: 'new-subject' | 'new-chapter' | 'new-note' | 'edit-file', data }
    toastMsg: null,
    toastTimer: null
  };

  const Host = {
    container: null,
    rootEl: null,
    mounted: false,
    initialized: false,
    options: { onUpdate: null }
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = MODULE_CSS;
    document.head.appendChild(s);
  }

  function esc(s) {
    return String(s ?? '').replace(/&/g, '&').replace(/</g, '<').replace(/>/g, '>').replace(/"/g, '"');
  }

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function normalizeStr(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  function fmtSize(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return `${b} o`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} Ko`;
    if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} Mo`;
    return `${(b / (1024 * 1024 * 1024)).toFixed(2)} Go`;
  }

  function fmtDate(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch { return ''; }
  }

  function getExt(filename) {
    const idx = String(filename || '').lastIndexOf('.');
    return idx > 0 ? filename.slice(idx + 1).toLowerCase() : '';
  }

  function detectCategory(ext, mime) {
    const e = (ext || '').toLowerCase();
    const m = (mime || '').toLowerCase();
    if (e === 'pdf' || m === 'application/pdf') return 'pdf';
    if (['pptx', 'ppt', 'odp', 'key', 'ppsx'].includes(e)) return 'slide';
    if (['docx', 'doc', 'odt', 'rtf', 'pages'].includes(e)) return 'doc';
    if (['xlsx', 'xls', 'ods', 'csv', 'tsv'].includes(e)) return 'sheet';
    if (['txt', 'md', 'markdown', 'json', 'js', 'ts', 'py', 'html', 'css', 'xml', 'sql', 'tex', 'c', 'cpp', 'java', 'log', 'ini'].includes(e) || m.startsWith('text/')) return 'text';
    if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'avif'].includes(e) || m.startsWith('image/')) return 'image';
    if (['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'mp4', 'webm', 'mov', 'mkv'].includes(e) || m.startsWith('audio/') || m.startsWith('video/')) return 'media';
    return 'other';
  }

  function showToast(msg) {
    UIState.toastMsg = msg;
    if (UIState.toastTimer) clearTimeout(UIState.toastTimer);
    UIState.toastTimer = setTimeout(() => {
      UIState.toastMsg = null;
      if (Host.mounted) render();
    }, 2800);
    if (Host.mounted) render();
  }

  function revokeActiveUrl() {
    if (UIState.activeObjectUrl) {
      try { URL.revokeObjectURL(UIState.activeObjectUrl); } catch {}
      UIState.activeObjectUrl = null;
    }
  }

  // --- STOCKAGE LOCAL INDEXEDDB (Métadonnées + Blobs binaires natifs) ---
  const Storage = {
    db: null,
    async init() {
      if (this.db) return;
      this.db = await new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('blobs')) db.createObjectStore('blobs', { keyPath: 'id' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const saved = await new Promise((resolve) => {
        const tx = this.db.transaction('meta', 'readonly');
        const req = tx.objectStore('meta').get('library_state');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
      if (saved) {
        State.subjects = Array.isArray(saved.subjects) ? saved.subjects : [];
        State.chapters = Array.isArray(saved.chapters) ? saved.chapters : [];
        State.files = Array.isArray(saved.files) ? saved.files : [];
      }
    },
    async saveMeta() {
      if (!this.db) await this.init();
      return new Promise((resolve, reject) => {
        const tx = this.db.transaction('meta', 'readwrite');
        tx.objectStore('meta').put({
          id: 'library_state',
          subjects: State.subjects,
          chapters: State.chapters,
          files: State.files
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    },
    async putBlob(id, blob) {
      if (!this.db) await this.init();
      return new Promise((resolve, reject) => {
        const tx = this.db.transaction('blobs', 'readwrite');
        tx.objectStore('blobs').put({ id, blob });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    },
    async getBlob(id) {
      if (!this.db) await this.init();
      return new Promise((resolve) => {
        const tx = this.db.transaction('blobs', 'readonly');
        const req = tx.objectStore('blobs').get(id);
        req.onsuccess = () => resolve(req.result ? req.result.blob : null);
        req.onerror = () => resolve(null);
      });
    },
    async deleteBlob(id) {
      if (!this.db) await this.init();
      return new Promise((resolve) => {
        const tx = this.db.transaction('blobs', 'readwrite');
        tx.objectStore('blobs').delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
  };

  // --- LECTEUR ZIP NATIF ZERO-DÉPENDANCE (pour .docx, .pptx, .xlsx, .odt, .odp, .zip) ---
  const ZipReader = {
    async inflateRaw(bytes) {
      if (typeof DecompressionStream === 'undefined') {
        throw new Error('Ton navigateur ne supporte pas la décompression native (mets-le à jour ou télécharge le fichier).');
      }
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    },
    async open(blob) {
      const buf = await blob.arrayBuffer();
      const view = new DataView(buf);
      const len = buf.byteLength;
      if (len < 22) throw new Error('Archive trop petite ou corrompue.');

      // Recherche End of Central Directory (0x06054b50)
      let eocd = -1;
      const minOff = Math.max(0, len - 65557);
      for (let i = len - 22; i >= minOff; i--) {
        if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
      }
      if (eocd === -1) throw new Error('Structure ZIP introuvable.');

      const cdCount = view.getUint16(eocd + 10, true);
      const cdOffset = view.getUint32(eocd + 16, true);
      const decoder = new TextDecoder('utf-8');
      const entries = new Map();

      let pos = cdOffset;
      for (let n = 0; n < cdCount && pos + 46 <= len; n++) {
        if (view.getUint32(pos, true) !== 0x02014b50) break;
        const method = view.getUint16(pos + 10, true);
        const compSize = view.getUint32(pos + 20, true);
        const uncompSize = view.getUint32(pos + 24, true);
        const nameLen = view.getUint16(pos + 28, true);
        const extraLen = view.getUint16(pos + 30, true);
        const commentLen = view.getUint16(pos + 32, true);
        const lhOffset = view.getUint32(pos + 42, true);
        const name = decoder.decode(new Uint8Array(buf, pos + 46, nameLen));
        entries.set(name, { name, method, compSize, uncompSize, lhOffset });
        pos += 46 + nameLen + extraLen + commentLen;
      }

      const self = this;
      return {
        list: Array.from(entries.values()),
        has(name) { return entries.has(name); },
        async readBytes(name) {
          const e = entries.get(name);
          if (!e) return null;
          if (e.lhOffset + 30 > len) throw new Error('Entrée ZIP invalide.');
          const lhNameLen = view.getUint16(e.lhOffset + 26, true);
          const lhExtraLen = view.getUint16(e.lhOffset + 28, true);
          const dataStart = e.lhOffset + 30 + lhNameLen + lhExtraLen;
          const raw = new Uint8Array(buf, dataStart, e.compSize);
          if (e.method === 0) return raw;
          if (e.method === 8) return self.inflateRaw(raw);
          throw new Error(`Méthode de compression ZIP non supportée (${e.method}).`);
        },
        async readText(name) {
          const bytes = await this.readBytes(name);
          return bytes ? decoder.decode(bytes) : null;
        }
      };
    }
  };

  // --- PARSEURS DE DOCUMENTS (DOCX, PPTX, XLSX, ODT, ODP, CSV, MARKDOWN) ---
  const DocParsers = {
    getAttr(el, name) {
      if (!el || !el.attributes) return '';
      for (const a of el.attributes) {
        if (a.localName === name || a.name === name) return a.value;
      }
      return '';
    },
    childrenByLocal(el, local) {
      return Array.from(el.childNodes || []).filter(n => n.nodeType === 1 && n.localName === local);
    },
    descendantsByLocal(el, local) {
      return Array.from(el.getElementsByTagName('*')).filter(n => n.localName === local);
    },

    async parseDocx(blob) {
      const zip = await ZipReader.open(blob);
      const xmlStr = await zip.readText('word/document.xml');
      if (!xmlStr) throw new Error('Contenu Word introuvable dans ce fichier .docx.');
      const doc = new DOMParser().parseFromString(xmlStr, 'application/xml');
      const body = this.descendantsByLocal(doc, 'body')[0];
      if (!body) throw new Error('Document Word vide.');

      let html = '';
      for (const child of Array.from(body.childNodes)) {
        if (child.nodeType !== 1) continue;
        if (child.localName === 'p') {
          const pPr = this.childrenByLocal(child, 'pPr')[0];
          const pStyleEl = pPr ? this.childrenByLocal(pPr, 'pStyle')[0] : null;
          const styleVal = (this.getAttr(pStyleEl, 'val') || '').toLowerCase();
          const hasNum = Boolean(pPr && this.childrenByLocal(pPr, 'numPr')[0]);

          let pHtml = '';
          for (const r of this.descendantsByLocal(child, 'r')) {
            const rPr = this.childrenByLocal(r, 'rPr')[0];
            const isBold = Boolean(rPr && this.childrenByLocal(rPr, 'b')[0]);
            const isItalic = Boolean(rPr && this.childrenByLocal(rPr, 'i')[0]);
            let seg = '';
            for (const sub of Array.from(r.childNodes)) {
              if (sub.nodeType !== 1) continue;
              if (sub.localName === 't') seg += esc(sub.textContent || '');
              else if (sub.localName === 'tab') seg += ' ';
              else if (sub.localName === 'br') seg += '<br>';
            }
            if (!seg) continue;
            if (isBold) seg = `<strong>${seg}</strong>`;
            if (isItalic) seg = `<em>${seg}</em>`;
            pHtml += seg;
          }
          if (!pHtml.trim()) continue;

          if (/^(heading1|titre1|title|titre)$/.test(styleVal)) html += `<h1>${pHtml}</h1>`;
          else if (/^(heading2|titre2|subtitle|soustitre)$/.test(styleVal)) html += `<h2>${pHtml}</h2>`;
          else if (/^(heading3|titre3|heading4|titre4)$/.test(styleVal)) html += `<h3>${pHtml}</h3>`;
          else if (hasNum) html += `<p style="padding-left:1.1rem;">• ${pHtml}</p>`;
          else html += `<p>${pHtml}</p>`;
        } else if (child.localName === 'tbl') {
          html += `<div style="overflow-x:auto;margin:1rem 0;"><table class="crs-data-table">`;
          for (const tr of this.childrenByLocal(child, 'tr')) {
            html += `<tr>`;
            for (const tc of this.childrenByLocal(tr, 'tc')) {
              const txt = this.descendantsByLocal(tc, 't').map(t => t.textContent || '').join('');
              html += `<td>${esc(txt)}</td>`;
            }
            html += `</tr>`;
          }
          html += `</table></div>`;
        }
      }
      return html || '<p class="crs-muted">Aucun texte détecté dans ce document Word.</p>';
    },

    async parsePptx(blob) {
      const zip = await ZipReader.open(blob);
      const slideFiles = zip.list
        .map(e => ({ name: e.name, m: e.name.match(/^ppt\/slides\/slide(\d+)\.xml$/i) }))
        .filter(x => x.m)
        .sort((a, b) => Number(a.m[1]) - Number(b.m[1]));

      if (slideFiles.length === 0) throw new Error('Aucune diapositive trouvée dans ce .pptx.');

      const slides = [];
      for (const sf of slideFiles) {
        const num = Number(sf.m[1]);
        const xmlStr = await zip.readText(sf.name);
        const doc = new DOMParser().parseFromString(xmlStr, 'application/xml');

        let title = '';
        const bullets = [];
        const tables = [];

        for (const sp of this.descendantsByLocal(doc, 'sp')) {
          const ph = this.descendantsByLocal(sp, 'ph')[0];
          const phType = (this.getAttr(ph, 'type') || '').toLowerCase();
          const lines = this.descendantsByLocal(sp, 'p')
            .map(p => this.descendantsByLocal(p, 't').map(t => t.textContent || '').join('').trim())
            .filter(Boolean);
          if (lines.length === 0) continue;

          if (!title && (phType === 'title' || phType === 'ctrtitle')) {
            title = lines.join(' — ');
          } else {
            lines.forEach(l => bullets.push(l));
          }
        }

        for (const tbl of this.descendantsByLocal(doc, 'tbl')) {
          const rows = this.childrenByLocal(tbl, 'tr').map(tr =>
            this.childrenByLocal(tr, 'tc').map(tc =>
              this.descendantsByLocal(tc, 't').map(t => t.textContent || '').join(' ').trim()
            )
          );
          if (rows.length > 0) tables.push(rows);
        }

        if (!title && bullets.length > 0) title = bullets.shift();

        // Notes du présentateur si présentes
        let notes = '';
        const notePath = `ppt/notesSlides/notesSlide${num}.xml`;
        if (zip.has(notePath)) {
          const nXml = await zip.readText(notePath);
          const nDoc = new DOMParser().parseFromString(nXml, 'application/xml');
          notes = this.descendantsByLocal(nDoc, 'p')
            .map(p => this.descendantsByLocal(p, 't').map(t => t.textContent || '').join('').trim())
            .filter(t => t && t !== String(num))
            .join('\n');
        }

        slides.push({ num, title: title || `Diapositive ${num}`, bullets, tables, notes });
      }
      return slides;
    },

    async parseOdf(blob, isSlides) {
      const zip = await ZipReader.open(blob);
      const xmlStr = await zip.readText('content.xml');
      if (!xmlStr) throw new Error('Contenu OpenDocument introuvable.');
      const doc = new DOMParser().parseFromString(xmlStr, 'application/xml');

      if (isSlides) {
        const pages = this.descendantsByLocal(doc, 'page');
        if (pages.length === 0) throw new Error('Aucune diapositive trouvée dans ce .odp.');
        return pages.map((pg, i) => {
          const lines = this.descendantsByLocal(pg, 'p').map(p => (p.textContent || '').trim()).filter(Boolean);
          const title = lines.shift() || `Diapositive ${i + 1}`;
          return { num: i + 1, title, bullets: lines, tables: [], notes: '' };
        });
      }

      let html = '';
      for (const el of Array.from(doc.getElementsByTagName('*'))) {
        if (el.localName === 'h' && el.textContent.trim()) {
          html += `<h2>${esc(el.textContent.trim())}</h2>`;
        } else if (el.localName === 'p' && el.textContent.trim()) {
          html += `<p>${esc(el.textContent.trim())}</p>`;
        }
      }
      return html || '<p class="crs-muted">Document vide.</p>';
    },

    async parseXlsx(blob) {
      const zip = await ZipReader.open(blob);
      const shared = [];
      if (zip.has('xl/sharedStrings.xml')) {
        const ssXml = await zip.readText('xl/sharedStrings.xml');
        const ssDoc = new DOMParser().parseFromString(ssXml, 'application/xml');
        for (const si of this.descendantsByLocal(ssDoc, 'si')) {
          shared.push(this.descendantsByLocal(si, 't').map(t => t.textContent || '').join(''));
        }
      }

      const sheetEntry = zip.list.find(e => /^xl\/worksheets\/sheet\d+\.xml$/i.test(e.name));
      if (!sheetEntry) throw new Error('Feuille Excel introuvable dans ce fichier .xlsx.');
      const shXml = await zip.readText(sheetEntry.name);
      const shDoc = new DOMParser().parseFromString(shXml, 'application/xml');
      const rows = [];
      const rowNodes = this.descendantsByLocal(shDoc, 'row').slice(0, 250);

      for (const r of rowNodes) {
        const cells = [];
        for (const c of this.childrenByLocal(r, 'c')) {
          const t = c.getAttribute('t');
          let val = '';
          if (t === 's') {
            const v = this.childrenByLocal(c, 'v')[0];
            val = v ? (shared[Number(v.textContent)] ?? '') : '';
          } else if (t === 'inlineStr') {
            val = this.descendantsByLocal(c, 't').map(n => n.textContent || '').join('');
          } else {
            const v = this.childrenByLocal(c, 'v')[0];
            val = v ? (v.textContent || '') : '';
          }
          cells.push(val);
        }
        if (cells.some(x => x !== '')) rows.push(cells);
      }
      return rows;
    },

    parseCsv(text) {
      const firstLine = (text.split(/\r?\n/)[0] || '');
      const sep = (firstLine.split(';').length > firstLine.split(',').length) ? ';' : ',';
      const rows = [];
      let row = [], cell = '', inQuotes = false;

      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        const next = text[i + 1];
        if (inQuotes) {
          if (ch === '"' && next === '"') { cell += '"'; i++; }
          else if (ch === '"') inQuotes = false;
          else cell += ch;
        } else {
          if (ch === '"') inQuotes = true;
          else if (ch === sep) { row.push(cell.trim()); cell = ''; }
          else if (ch === '\n' || (ch === '\r' && next === '\n')) {
            if (ch === '\r') i++;
            row.push(cell.trim());
            if (row.some(Boolean)) rows.push(row);
            row = []; cell = '';
            if (rows.length >= 300) break;
          } else cell += ch;
        }
      }
      if (cell.length > 0 || row.length > 0) {
        row.push(cell.trim());
        if (row.some(Boolean)) rows.push(row);
      }
      return rows;
    },

    renderMarkdown(md) {
      const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
      let html = '';
      let inCode = false;
      let inList = false;

      const inlineFmt = (s) => esc(s)
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>');

      for (const line of lines) {
        if (line.trim().startsWith('```')) {
          if (inList) { html += '</ul>'; inList = false; }
          html += inCode ? '</code></pre>' : '<pre><code>';
          inCode = !inCode;
          continue;
        }
        if (inCode) { html += esc(line) + '\n'; continue; }
        if (!line.trim()) {
          if (inList) { html += '</ul>'; inList = false; }
          continue;
        }
        const hm = line.match(/^(#{1,3})\s+(.*)$/);
        if (hm) {
          if (inList) { html += '</ul>'; inList = false; }
          const lvl = hm[1].length;
          html += `<h${lvl}>${inlineFmt(hm[2])}</h${lvl}>`;
          continue;
        }
        if (line.trim().startsWith('> ')) {
          if (inList) { html += '</ul>'; inList = false; }
          html += `<blockquote>${inlineFmt(line.trim().slice(2))}</blockquote>`;
          continue;
        }
        const lm = line.match(/^\s*[-*•]\s+(.*)$/);
        if (lm) {
          if (!inList) { html += '<ul>'; inList = true; }
          html += `<li>${inlineFmt(lm[1])}</li>`;
          continue;
        }
        if (inList) { html += '</ul>'; inList = false; }
        html += `<p>${inlineFmt(line)}</p>`;
      }
      if (inList) html += '</ul>';
      if (inCode) html += '</code></pre>';
      return html || '<p class="crs-muted">Fiche vide.</p>';
    }
  };

  // --- ACTIONS MÉTIER ---
  async function importFiles(fileList) {
    const arr = Array.from(fileList || []);
    if (arr.length === 0) return;

    const targetSubjectId = UIState.activeSubjectId || null;
    const targetChapterId = UIState.activeChapterId || null;
    let addedCount = 0;

    for (const file of arr) {
      const id = uid('f');
      const ext = getExt(file.name);
      const category = detectCategory(ext, file.type);
      await Storage.putBlob(id, file);
      State.files.unshift({
        id,
        subjectId: targetSubjectId,
        chapterId: targetChapterId,
        name: file.name,
        ext,
        mime: file.type || 'application/octet-stream',
        size: file.size || 0,
        category,
        tags: [],
        notes: '',
        starred: false,
        addedAt: new Date().toISOString(),
        lastOpenedAt: null
      });
      addedCount++;
    }

    await Storage.saveMeta();
    Host.options.onUpdate?.(CoursesModule.getSummary());
    showToast(`${addedCount} fichier${addedCount > 1 ? 's' : ''} ajouté${addedCount > 1 ? 's' : ''} en local.`);
  }

  async function createTextNote(title, content, subjectId, chapterId) {
    const safeTitle = (title || 'Nouvelle fiche').trim();
    const fileName = /\.(md|txt)$/i.test(safeTitle) ? safeTitle : `${safeTitle}.md`;
    const blob = new Blob([content || ''], { type: 'text/markdown;charset=utf-8' });
    const id = uid('f');
    await Storage.putBlob(id, blob);
    State.files.unshift({
      id,
      subjectId: subjectId || null,
      chapterId: chapterId || null,
      name: fileName,
      ext: getExt(fileName) || 'md',
      mime: 'text/markdown',
      size: blob.size,
      category: 'text',
      tags: ['fiche'],
      notes: '',
      starred: false,
      addedAt: new Date().toISOString(),
      lastOpenedAt: new Date().toISOString()
    });
    await Storage.saveMeta();
    Host.options.onUpdate?.(CoursesModule.getSummary());
    showToast(`Fiche « ${fileName} » créée.`);
    openFileViewer(id);
  }

  async function openFileViewer(fileId) {
    const meta = State.files.find(f => f.id === fileId);
    if (!meta) return;

    revokeActiveUrl();
    meta.lastOpenedAt = new Date().toISOString();
    Storage.saveMeta();

    UIState.viewerFileId = fileId;
    UIState.viewerLoading = true;
    UIState.viewerError = null;
    UIState.viewerContent = null;
    UIState.viewerSlideIdx = 0;
    UIState.viewerImgZoom = 100;
    UIState.viewerEditingText = false;
    render();

    try {
      const blob = await Storage.getBlob(fileId);
      if (!blob) throw new Error('Fichier introuvable dans le stockage local de ce navigateur.');

      const ext = (meta.ext || '').toLowerCase();
      const cat = meta.category;

      if (cat === 'pdf') {
        const pdfBlob = blob.type === 'application/pdf' ? blob : new Blob([blob], { type: 'application/pdf' });
        UIState.activeObjectUrl = URL.createObjectURL(pdfBlob);
        UIState.viewerContent = { kind: 'pdf', url: UIState.activeObjectUrl };
      } else if (cat === 'image') {
        UIState.activeObjectUrl = URL.createObjectURL(blob);
        UIState.viewerContent = { kind: 'image', url: UIState.activeObjectUrl };
      } else if (cat === 'media') {
        UIState.activeObjectUrl = URL.createObjectURL(blob);
        const isVideo = ['mp4', 'webm', 'mov', 'mkv'].includes(ext) || (meta.mime || '').startsWith('video/');
        UIState.viewerContent = { kind: isVideo ? 'video' : 'audio', url: UIState.activeObjectUrl };
      } else if (ext === 'docx') {
        const html = await DocParsers.parseDocx(blob);
        UIState.viewerContent = { kind: 'html', html, formatLabel: 'Document Word (.docx)' };
      } else if (ext === 'pptx') {
        const slides = await DocParsers.parsePptx(blob);
        UIState.viewerContent = { kind: 'slides', slides };
      } else if (ext === 'odt') {
        const html = await DocParsers.parseOdf(blob, false);
        UIState.viewerContent = { kind: 'html', html, formatLabel: 'Document OpenDocument (.odt)' };
      } else if (ext === 'odp') {
        const slides = await DocParsers.parseOdf(blob, true);
        UIState.viewerContent = { kind: 'slides', slides };
      } else if (ext === 'xlsx') {
        const rows = await DocParsers.parseXlsx(blob);
        UIState.viewerContent = { kind: 'table', rows };
      } else if (ext === 'csv' || ext === 'tsv') {
        const text = await blob.text();
        UIState.viewerContent = { kind: 'table', rows: DocParsers.parseCsv(text) };
      } else if (ext === 'md' || ext === 'markdown') {
        const text = await blob.text();
        UIState.viewerTextDraft = text;
        UIState.viewerContent = { kind: 'markdown', text, html: DocParsers.renderMarkdown(text) };
      } else if (cat === 'text') {
        const text = await blob.text();
        UIState.viewerTextDraft = text;
        UIState.viewerContent = { kind: 'text', text };
      } else if (ext === 'zip') {
        const zip = await ZipReader.open(blob);
        UIState.viewerContent = { kind: 'zip', entries: zip.list };
      } else {
        UIState.viewerContent = { kind: 'download-only' };
      }
    } catch (err) {
      UIState.viewerError = err.message || 'Impossible de prévisualiser ce fichier directement.';
      UIState.viewerContent = { kind: 'download-only' };
    }

    UIState.viewerLoading = false;
    render();
  }

  async function downloadFile(fileId) {
    const meta = State.files.find(f => f.id === fileId);
    if (!meta) return;
    const blob = await Storage.getBlob(fileId);
    if (!blob) { showToast('Fichier introuvable en local.'); return; }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = meta.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function deleteFile(fileId) {
    const meta = State.files.find(f => f.id === fileId);
    if (!meta) return;
    if (!confirm(`Supprimer définitivement « ${meta.name} » ?`)) return;
    if (UIState.viewerFileId === fileId) closeViewer();
    State.files = State.files.filter(f => f.id !== fileId);
    await Storage.deleteBlob(fileId);
    await Storage.saveMeta();
    Host.options.onUpdate?.(CoursesModule.getSummary());
    showToast('Fichier supprimé.');
  }

  function closeViewer() {
    revokeActiveUrl();
    UIState.viewerFileId = null;
    UIState.viewerContent = null;
    UIState.viewerError = null;
    UIState.viewerEditingText = false;
    render();
  }

  async function loadDemoCourses() {
    const sub1 = { id: uid('sub'), name: 'Économie Générale', code: 'UE1', color: '#38bdf8', createdAt: new Date().toISOString() };
    const sub2 = { id: uid('sub'), name: 'Droit Constitutionnel', code: 'UE2', color: '#a78bfa', createdAt: new Date().toISOString() };
    const ch1 = { id: uid('ch'), subjectId: sub1.id, name: 'Chapitre 1 — Marché & Prix', createdAt: new Date().toISOString() };
    const ch2 = { id: uid('ch'), subjectId: sub2.id, name: 'Chapitre 1 — La Ve République', createdAt: new Date().toISOString() };
    State.subjects.push(sub1, sub2);
    State.chapters.push(ch1, ch2);

    const demoMd = `# Chapitre 1 — Offre, Demande et Équilibre\n\n## 1. Loi de la demande\nLorsque le prix d'un bien augmente, la quantité demandée diminue (*ceteris paribus*).\n\n- **Effet de substitution** : le consommateur se tourne vers un bien proche moins cher.\n- **Effet de revenu** : le pouvoir d'achat réel baisse.\n\n## 2. Élasticité-prix\n> Formule clé : \`e = (ΔQ / Q) / (ΔP / P)\`\n\n- Si \`|e| > 1\` : demande **élastique**.\n- Si \`|e| < 1\` : demande **inélastique** (biens de première nécessité).`;
    const demoCsv = `Indicateur;2024;2025;2026\nPIB France (Mds €);2820;2875;2930\nInflation (%);2.3;1.8;1.7\nTaux de chômage (%);7.4;7.3;7.1`;
    const demoTxt = `FICHE MÉMO — CONSTITUTION DE 1958\n\nArticle 5 : Le Président veille au respect de la Constitution.\nArticle 11 : Référendum législatif.\nArticle 16 : Pouvoirs exceptionnels en cas de crise grave.\nArticle 49 al. 3 : Engagement de la responsabilité du gouvernement sur un texte.`;

    const demos = [
      { name: 'Cours_Chap1_Equilibre_Marche.md', content: demoMd, mime: 'text/markdown', sub: sub1.id, ch: ch1.id, tags: ['CM', 'partiel'], notes: 'Bien revoir les formules d’élasticité avant le TD.' },
      { name: 'Donnees_Macro_France.csv', content: demoCsv, mime: 'text/csv', sub: sub1.id, ch: ch1.id, tags: ['TD', 'stats'], notes: 'Tableau utilisé pour l’exercice 2.' },
      { name: 'Articles_Cles_Ve_Republique.txt', content: demoTxt, mime: 'text/plain', sub: sub2.id, ch: ch2.id, tags: ['révision', 'constitution'], notes: 'Articles à connaître par cœur.' }
    ];

    for (const d of demos) {
      const id = uid('f');
      const blob = new Blob([d.content], { type: d.mime });
      await Storage.putBlob(id, blob);
      const ext = getExt(d.name);
      State.files.unshift({
        id, subjectId: d.sub, chapterId: d.ch, name: d.name, ext, mime: d.mime,
        size: blob.size, category: detectCategory(ext, d.mime),
        tags: d.tags, notes: d.notes, starred: d.ext === 'md',
        addedAt: new Date().toISOString(), lastOpenedAt: null
      });
    }

    await Storage.saveMeta();
    Host.options.onUpdate?.(CoursesModule.getSummary());
    showToast('Cours de démonstration ajoutés !');
  }

  function getVisibleFiles() {
    let list = [...State.files];
    if (UIState.filterMode === 'starred') list = list.filter(f => f.starred);
    else if (UIState.filterMode === 'recent') list = list.filter(f => f.lastOpenedAt).sort((a, b) => (b.lastOpenedAt || '').localeCompare(a.lastOpenedAt || ''));
    else if (UIState.filterMode === 'unclassified') list = list.filter(f => !f.subjectId);
    else if (UIState.filterMode === 'subject' && UIState.activeSubjectId) list = list.filter(f => f.subjectId === UIState.activeSubjectId);
    else if (UIState.filterMode === 'chapter' && UIState.activeChapterId) list = list.filter(f => f.chapterId === UIState.activeChapterId);

    if (UIState.categoryFilter !== 'all') {
      list = list.filter(f => f.category === UIState.categoryFilter);
    }

    const q = normalizeStr(UIState.search.trim());
    if (q) {
      list = list.filter(f => {
        const sub = State.subjects.find(s => s.id === f.subjectId);
        const ch = State.chapters.find(c => c.id === f.chapterId);
        const hay = `${f.name} ${f.ext} ${(f.tags || []).join(' ')} ${f.notes || ''} ${sub?.name || ''} ${ch?.name || ''}`;
        return normalizeStr(hay).includes(q);
      });
    }

    if (UIState.sortBy === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    else if (UIState.sortBy === 'size') list.sort((a, b) => (b.size || 0) - (a.size || 0));
    else if (UIState.filterMode !== 'recent') list.sort((a, b) => (b.addedAt || '').localeCompare(a.addedAt || ''));

    return list;
  }

  // --- RENDU DE LA VISIONNEUSE ---
  function renderViewer() {
    if (!UIState.viewerFileId) return '';
    const meta = State.files.find(f => f.id === UIState.viewerFileId);
    if (!meta) return '';

    const cat = CATEGORY_META[meta.category] || CATEGORY_META.other;
    const sub = State.subjects.find(s => s.id === meta.subjectId);
    const ch = State.chapters.find(c => c.id === meta.chapterId);
    const c = UIState.viewerContent;

    let stageHtml = '';
    if (UIState.viewerLoading) {
      stageHtml = `<div style="margin:auto;text-align:center;padding:2rem;"><div style="font-weight:700;">Chargement du document…</div><div class="crs-muted">Lecture depuis le stockage local IndexedDB</div></div>`;
    } else if (c && c.kind === 'pdf') {
      stageHtml = `<iframe class="crs-pdf-frame" src="${esc(c.url)}" title="${esc(meta.name)}"></iframe>`;
    } else if (c && c.kind === 'image') {
      stageHtml = `
        <div style="padding:0.55rem 1rem;border-bottom:1px solid var(--crs-border);display:flex;justify-content:center;gap:0.5rem;background:rgba(15,23,42,0.85);">
          <button type="button" class="crs-btn crs-btn-sm" id="crs-zoom-out">−</button>
          <button type="button" class="crs-btn crs-btn-sm" id="crs-zoom-reset">${UIState.viewerImgZoom}%</button>
          <button type="button" class="crs-btn crs-btn-sm" id="crs-zoom-in">+</button>
        </div>
        <div style="flex:1;overflow:auto;display:flex;align-items:center;justify-content:center;padding:1.5rem;">
          <img src="${esc(c.url)}" alt="${esc(meta.name)}" style="max-width:${UIState.viewerImgZoom === 100 ? '100%' : 'none'};width:${UIState.viewerImgZoom === 100 ? 'auto' : UIState.viewerImgZoom + '%'};border-radius:10px;box-shadow:0 12px 32px rgba(0,0,0,0.45);">
        </div>
      `;
    } else if (c && c.kind === 'video') {
      stageHtml = `<div style="margin:auto;width:100%;max-width:900px;padding:1.5rem;"><video controls src="${esc(c.url)}" style="width:100%;max-height:70vh;border-radius:12px;background:#000;"></video></div>`;
    } else if (c && c.kind === 'audio') {
      stageHtml = `
        <div style="margin:auto;width:100%;max-width:560px;padding:2rem;text-align:center;">
          <div style="font-size:2.4rem;margin-bottom:0.75rem;">🎧</div>
          <div style="font-weight:700;font-size:1.05rem;margin-bottom:1rem;">${esc(meta.name)}</div>
          <audio controls src="${esc(c.url)}" style="width:100%;"></audio>
        </div>
      `;
    } else if (c && c.kind === 'html') {
      stageHtml = `
        <div style="padding:0.45rem 1rem;border-bottom:1px solid var(--crs-border);background:rgba(15,23,42,0.75);font-size:0.78rem;color:var(--crs-muted);text-align:center;">
          Aperçu natif • ${esc(c.formatLabel || 'Document')}
        </div>
        <div class="crs-doc-paper">${c.html}</div>
      `;
    } else if (c && c.kind === 'slides') {
      const slides = c.slides || [];
      const idx = Math.max(0, Math.min(slides.length - 1, UIState.viewerSlideIdx));
      const sl = slides[idx];
      stageHtml = `
        <div class="crs-slide-wrap">
          <div class="crs-slide-nav">
            <button type="button" class="crs-btn crs-btn-sm" id="crs-sl-prev" ${idx <= 0 ? 'disabled' : ''}>← Précédente</button>
            <span style="font-weight:700;font-size:0.86rem;">Diapositive ${idx + 1} / ${slides.length}</span>
            <button type="button" class="crs-btn crs-btn-sm" id="crs-sl-next" ${idx >= slides.length - 1 ? 'disabled' : ''}>Suivante →</button>
          </div>
          ${sl ? `
            <div class="crs-slide-stage">
              <div class="crs-slide-num">Diapositive ${sl.num}</div>
              <h2 class="crs-slide-title">${esc(sl.title)}</h2>
              ${sl.bullets.length > 0 ? `<ul class="crs-slide-bullets">${sl.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
              ${sl.tables.map(rows => `
                <div style="overflow-x:auto;margin-top:1rem;"><table class="crs-data-table">${rows.map(r => `<tr>${r.map(cell => `<td>${esc(cell)}</td>`).join('')}</tr>`).join('')}</table></div>
              `).join('')}
              ${sl.bullets.length === 0 && sl.tables.length === 0 ? `<p class="crs-muted">Diapositive visuelle ou sans texte extrait (télécharge le fichier pour voir la mise en page complète).</p>` : ''}
              ${sl.notes ? `<div class="crs-slide-notes"><strong>Notes du présentateur :</strong><br>${esc(sl.notes).replace(/\n/g, '<br>')}</div>` : ''}
            </div>
          ` : ''}
          <div class="crs-slide-thumbs">
            ${slides.map((_, i) => `<button type="button" class="crs-thumb ${i === idx ? 'active' : ''}" data-sl-idx="${i}">${i + 1}</button>`).join('')}
          </div>
        </div>
      `;
    } else if (c && c.kind === 'table') {
      const rows = c.rows || [];
      stageHtml = rows.length === 0
        ? `<div style="margin:auto;padding:2rem;" class="crs-muted">Tableau vide.</div>`
        : `<div class="crs-table-wrap"><table class="crs-data-table">
            <thead><tr>${rows[0].map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
            <tbody>${rows.slice(1).map(r => `<tr>${r.map(cell => `<td>${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
          </table></div>`;
    } else if (c && (c.kind === 'markdown' || c.kind === 'text')) {
      stageHtml = `
        <div style="padding:0.5rem 1rem;border-bottom:1px solid var(--crs-border);background:rgba(15,23,42,0.8);display:flex;justify-content:space-between;align-items:center;">
          <span class="crs-muted">${c.kind === 'markdown' ? 'Fiche Markdown' : 'Fichier texte'}</span>
          <div class="crs-row">
            ${UIState.viewerEditingText
              ? `<button type="button" class="crs-btn crs-btn-primary crs-btn-sm" id="crs-save-text">Enregistrer</button>
                 <button type="button" class="crs-btn crs-btn-sm" id="crs-cancel-text">Annuler</button>`
              : `<button type="button" class="crs-btn crs-btn-sm" id="crs-edit-text">✎ Modifier le contenu</button>`}
          </div>
        </div>
        ${UIState.viewerEditingText
          ? `<div style="padding:1rem;flex:1;display:flex;"><textarea class="crs-textarea" id="crs-text-editor" style="flex:1;min-height:100%;font-family:ui-monospace,monospace;">${esc(UIState.viewerTextDraft)}</textarea></div>`
          : (c.kind === 'markdown'
              ? `<div class="crs-doc-paper">${c.html}</div>`
              : `<div class="crs-doc-paper"><pre style="margin:0;white-space:pre-wrap;border:none;background:transparent;padding:0;">${esc(c.text)}</pre></div>`)}
      `;
    } else if (c && c.kind === 'zip') {
      stageHtml = `
        <div class="crs-doc-paper">
          <h2 style="margin-top:0;">Contenu de l'archive ZIP (${c.entries.length} éléments)</h2>
          <table class="crs-data-table">
            <thead><tr><th>Fichier</th><th>Taille</th></tr></thead>
            <tbody>${c.entries.slice(0, 200).map(e => `<tr><td style="font-family:ui-monospace,monospace;">${esc(e.name)}</td><td>${fmtSize(e.uncompSize)}</td></tr>`).join('')}</tbody>
          </table>
        </div>
      `;
    } else {
      stageHtml = `
        <div style="margin:auto;text-align:center;padding:2.5rem 1.5rem;max-width:460px;">
          <div style="font-size:2.4rem;margin-bottom:0.7rem;">📦</div>
          <div style="font-size:1.05rem;font-weight:700;margin-bottom:0.4rem;">${esc(meta.name)}</div>
          <p class="crs-muted" style="margin:0 0 1rem;">
            ${UIState.viewerError ? esc(UIState.viewerError) : `Le format <strong>.${esc(meta.ext || 'inconnu')}</strong> est bien stocké en local dans Centralstud, mais ne peut pas être affiché directement par le navigateur.`}
          </p>
          <button type="button" class="crs-btn crs-btn-primary" id="crs-stage-dl">⬇ Télécharger / Ouvrir sur l'appareil</button>
        </div>
      `;
    }

    return `
      <div class="crs-viewer-bg" id="crs-viewer-bg">
        <div class="crs-viewer" role="dialog" aria-modal="true">
          <div class="crs-viewer-top">
            <div class="crs-row" style="min-width:0;flex:1;">
              <span class="crs-ext-badge" style="color:${cat.color};background:${cat.bg};border-color:${cat.color}44;">.${esc(meta.ext || cat.badge)}</span>
              <div style="min-width:0;">
                <div style="font-weight:700;font-size:0.95rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:460px;">${esc(meta.name)}</div>
                <div class="crs-muted" style="font-size:0.74rem;">
                  ${sub ? esc(sub.name) : 'Non classé'}${ch ? ` › ${esc(ch.name)}` : ''} • ${fmtSize(meta.size)}
                </div>
              </div>
            </div>
            <div class="crs-row">
              <button type="button" class="crs-icon-btn ${meta.starred ? 'starred' : ''}" id="crs-v-star" title="Favori">${meta.starred ? '★' : '☆'}</button>
              ${UIState.activeObjectUrl ? `<a href="${esc(UIState.activeObjectUrl)}" target="_blank" rel="noopener noreferrer" class="crs-btn crs-btn-sm">Ouvrir ↗</a>` : ''}
              <button type="button" class="crs-btn crs-btn-sm" id="crs-v-dl">⬇ Télécharger</button>
              <button type="button" class="crs-btn crs-btn-sm" id="crs-v-toggle-notes">${UIState.viewerShowNotes ? 'Masquer notes' : 'Notes'}</button>
              <button type="button" class="crs-btn crs-btn-sm" id="crs-v-close">✕ Fermer</button>
            </div>
          </div>

          <div class="crs-viewer-body ${UIState.viewerShowNotes ? '' : 'no-notes'}">
            <div class="crs-stage">${stageHtml}</div>
            ${UIState.viewerShowNotes ? `
              <aside class="crs-notes-pane">
                <div>
                  <div style="font-weight:700;font-size:0.88rem;margin-bottom:0.5rem;">Mes notes sur ce cours</div>
                  <textarea class="crs-textarea" id="crs-v-notes" style="min-height:175px;" placeholder="Points clés à retenir, questions pour le prof, pages importantes…">${esc(meta.notes || '')}</textarea>
                </div>
                <div>
                  <label class="crs-label">Tags (séparés par des virgules)</label>
                  <input type="text" class="crs-input" id="crs-v-tags" placeholder="CM, partiel, important…" value="${esc((meta.tags || []).join(', '))}">
                </div>
                <div>
                  <label class="crs-label">Matière</label>
                  <select class="crs-select" id="crs-v-sub">
                    <option value="">— Non classé —</option>
                    ${State.subjects.map(s => `<option value="${esc(s.id)}" ${s.id === meta.subjectId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="crs-label">Chapitre</label>
                  <select class="crs-select" id="crs-v-ch">
                    <option value="">— Aucun chapitre —</option>
                    ${State.chapters.filter(x => x.subjectId === meta.subjectId).map(x => `<option value="${esc(x.id)}" ${x.id === meta.chapterId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}
                  </select>
                </div>
                <div style="margin-top:auto;padding-top:0.75rem;border-top:1px solid var(--crs-border);" class="crs-between">
                  <span class="crs-muted" style="font-size:0.74rem;">Ajouté le ${fmtDate(meta.addedAt)}</span>
                  <button type="button" class="crs-btn crs-btn-danger crs-btn-sm" id="crs-v-del">Supprimer</button>
                </div>
              </aside>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }

  function renderDialog() {
    const dlg = UIState.dialog;
    if (!dlg) return '';

    if (dlg.type === 'new-subject') {
      return `
        <div class="crs-viewer-bg" id="crs-dlg-bg">
          <div class="crs-modal-sm">
            <h3 style="margin:0 0 0.9rem;">Nouvelle matière</h3>
            <div style="margin-bottom:0.75rem;">
              <label class="crs-label">Nom de la matière</label>
              <input type="text" class="crs-input" id="crs-d-name" placeholder="Ex : Microéconomie, Anatomie, Droit civil…" autofocus>
            </div>
            <div style="margin-bottom:0.75rem;">
              <label class="crs-label">Code UE / Semestre (optionnel)</label>
              <input type="text" class="crs-input" id="crs-d-code" placeholder="Ex : UE1 • S2">
            </div>
            <div style="margin-bottom:1rem;">
              <label class="crs-label">Couleur</label>
              <div class="crs-row">
                ${SUBJECT_COLORS.map((col, i) => `
                  <button type="button" data-pick-col="${col}" style="width:26px;height:26px;border-radius:50%;background:${col};border:2px solid ${(dlg.color || SUBJECT_COLORS[0]) === col ? '#fff' : 'transparent'};cursor:pointer;"></button>
                `).join('')}
              </div>
            </div>
            <div class="crs-row" style="justify-content:flex-end;">
              <button type="button" class="crs-btn crs-btn-sm" id="crs-dlg-cancel">Annuler</button>
              <button type="button" class="crs-btn crs-btn-primary crs-btn-sm" id="crs-dlg-submit">Créer la matière</button>
            </div>
          </div>
        </div>
      `;
    }

    if (dlg.type === 'new-chapter') {
      return `
        <div class="crs-viewer-bg" id="crs-dlg-bg">
          <div class="crs-modal-sm">
            <h3 style="margin:0 0 0.9rem;">Nouveau chapitre</h3>
            <div style="margin-bottom:0.75rem;">
              <label class="crs-label">Matière</label>
              <select class="crs-select" id="crs-d-sub">
                ${State.subjects.map(s => `<option value="${esc(s.id)}" ${s.id === dlg.subjectId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
              </select>
            </div>
            <div style="margin-bottom:1rem;">
              <label class="crs-label">Nom du chapitre / dossier</label>
              <input type="text" class="crs-input" id="crs-d-name" placeholder="Ex : Chapitre 2 — Les contrats, TD, Annales…" autofocus>
            </div>
            <div class="crs-row" style="justify-content:flex-end;">
              <button type="button" class="crs-btn crs-btn-sm" id="crs-dlg-cancel">Annuler</button>
              <button type="button" class="crs-btn crs-btn-primary crs-btn-sm" id="crs-dlg-submit">Créer</button>
            </div>
          </div>
        </div>
      `;
    }

    if (dlg.type === 'new-note') {
      return `
        <div class="crs-viewer-bg" id="crs-dlg-bg">
          <div class="crs-modal-sm" style="width:min(600px,95vw);">
            <h3 style="margin:0 0 0.9rem;">Créer une fiche de cours (Markdown)</h3>
            <div style="margin-bottom:0.7rem;">
              <label class="crs-label">Titre de la fiche</label>
              <input type="text" class="crs-input" id="crs-d-name" placeholder="Ex : Résumé Chapitre 3 — Inflation">
            </div>
            <div style="margin-bottom:0.9rem;">
              <label class="crs-label">Contenu (titres #, gras **texte**, listes - )</label>
              <textarea class="crs-textarea" id="crs-d-body" style="min-height:190px;font-family:ui-monospace,monospace;" placeholder="# Titre du cours

- Point important 1
- Point important 2"></textarea>
            </div>
            <div class="crs-row" style="justify-content:flex-end;">
              <button type="button" class="crs-btn crs-btn-sm" id="crs-dlg-cancel">Annuler</button>
              <button type="button" class="crs-btn crs-btn-primary crs-btn-sm" id="crs-dlg-submit">Enregistrer la fiche</button>
            </div>
          </div>
        </div>
      `;
    }

    return '';
  }

  // --- RENDU PRINCIPAL ---
  function render() {
    if (!Host.mounted || !Host.rootEl) return;

    const visibleFiles = getVisibleFiles();
    const totalBytes = State.files.reduce((acc, f) => acc + (f.size || 0), 0);
    const activeSub = State.subjects.find(s => s.id === UIState.activeSubjectId);
    const activeCh = State.chapters.find(c => c.id === UIState.activeChapterId);

    const scopeTitle = UIState.filterMode === 'starred' ? 'Fichiers favoris'
      : UIState.filterMode === 'recent' ? 'Ouverts récemment'
      : UIState.filterMode === 'unclassified' ? 'Fichiers non classés'
      : UIState.filterMode === 'chapter' && activeCh ? `${activeSub ? activeSub.name + ' › ' : ''}${activeCh.name}`
      : UIState.filterMode === 'subject' && activeSub ? activeSub.name
      : 'Tous mes cours';

    const starredCnt = State.files.filter(f => f.starred).length;
    const unclassCnt = State.files.filter(f => !f.subjectId).length;

    let html = `
      <div class="crs-layout">
        <aside class="crs-tree-panel">
          <div class="crs-between" style="margin-bottom:0.65rem;">
            <strong style="font-size:0.92rem;">Bibliothèque</strong>
            <button type="button" class="crs-btn crs-btn-primary crs-btn-sm" id="crs-add-sub">+ Matière</button>
          </div>

          <button type="button" class="crs-tree-btn ${UIState.filterMode === 'all' ? 'active' : ''}" data-scope="all">
            <span class="crs-tree-left"><span>📚</span><span class="crs-tree-name">Tous les fichiers</span></span>
            <span class="crs-cnt">${State.files.length}</span>
          </button>
          <button type="button" class="crs-tree-btn ${UIState.filterMode === 'starred' ? 'active' : ''}" data-scope="starred">
            <span class="crs-tree-left"><span>★</span><span class="crs-tree-name">Favoris</span></span>
            <span class="crs-cnt">${starredCnt}</span>
          </button>
          <button type="button" class="crs-tree-btn ${UIState.filterMode === 'recent' ? 'active' : ''}" data-scope="recent">
            <span class="crs-tree-left"><span>🕘</span><span class="crs-tree-name">Récents</span></span>
          </button>
          ${unclassCnt > 0 ? `
            <button type="button" class="crs-tree-btn ${UIState.filterMode === 'unclassified' ? 'active' : ''}" data-scope="unclassified">
              <span class="crs-tree-left"><span>📥</span><span class="crs-tree-name">Non classés</span></span>
              <span class="crs-cnt">${unclassCnt}</span>
            </button>
          ` : ''}

          <div class="crs-tree-sec">
            <span>Matières (${State.subjects.length})</span>
            ${State.subjects.length > 0 ? `<button type="button" class="crs-icon-btn" id="crs-add-ch" title="Ajouter un chapitre" style="width:22px;height:22px;font-size:0.78rem;">+</button>` : ''}
          </div>

          ${State.subjects.length === 0
            ? `<div class="crs-muted" style="padding:0.4rem 0.5rem;font-size:0.78rem;">Crée une matière pour ranger tes PDF, diapos et Word par UE.</div>`
            : State.subjects.map(sub => {
                const subFiles = State.files.filter(f => f.subjectId === sub.id).length;
                const chaps = State.chapters.filter(c => c.subjectId === sub.id);
                const isSubActive = UIState.filterMode === 'subject' && UIState.activeSubjectId === sub.id;
                return `
                  <div>
                    <div style="display:flex;align-items:center;gap:2px;">
                      <button type="button" class="crs-tree-btn ${isSubActive ? 'active' : ''}" data-sub-id="${esc(sub.id)}">
                        <span class="crs-tree-left">
                          <span class="crs-dot" style="background:${esc(sub.color)};"></span>
                          <span class="crs-tree-name">${esc(sub.name)}</span>
                        </span>
                        <span class="crs-cnt">${subFiles}</span>
                      </button>
                      <button type="button" class="crs-icon-btn" data-del-sub="${esc(sub.id)}" title="Supprimer la matière" style="width:24px;height:24px;font-size:0.72rem;opacity:0.65;">✕</button>
                    </div>
                    ${chaps.length > 0 ? `
                      <div class="crs-chap-list">
                        ${chaps.map(ch => {
                          const chCnt = State.files.filter(f => f.chapterId === ch.id).length;
                          const isChActive = UIState.filterMode === 'chapter' && UIState.activeChapterId === ch.id;
                          return `
                            <button type="button" class="crs-tree-btn crs-chap-btn ${isChActive ? 'active' : ''}" data-ch-id="${esc(ch.id)}" data-parent-sub="${esc(sub.id)}">
                              <span class="crs-tree-left"><span class="crs-tree-name">${esc(ch.name)}</span></span>
                              <span class="crs-cnt">${chCnt}</span>
                            </button>
                          `;
                        }).join('')}
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}

          <div class="crs-storage-box">
            <div class="crs-between">
              <span>Stockage local</span>
              <strong>${fmtSize(totalBytes)}</strong>
            </div>
            <div class="crs-bar-track"><div class="crs-bar-fill" style="width:${Math.min(100, Math.max(4, (totalBytes / (500 * 1024 * 1024)) * 100))}%;"></div></div>
            <div style="margin-top:0.35rem;font-size:0.72rem;">IndexedDB hors ligne • Tous formats</div>
          </div>
        </aside>

        <div>
          <div class="crs-dropzone" id="crs-dz">
            <div>
              <div style="font-weight:800;font-size:0.96rem;margin-bottom:0.2rem;">
                Dépose tes cours ici — PDF, Diapos (.pptx), Word (.docx), Excel, TXT, Audio, Images…
              </div>
              <div class="crs-muted">
                Destination actuelle : <strong>${esc(scopeTitle)}</strong> • Glisse-dépose un ou plusieurs fichiers à la fois.
              </div>
            </div>
            <div class="crs-row">
              <label class="crs-btn crs-btn-primary">
                + Importer des fichiers
                <input type="file" id="crs-file-in" multiple class="crs-hidden">
              </label>
              <button type="button" class="crs-btn" id="crs-new-note">✎ Nouvelle fiche</button>
              ${State.files.length === 0 ? `<button type="button" class="crs-btn crs-btn-sm" id="crs-demo">Démo</button>` : ''}
            </div>
          </div>

          <div class="crs-card" style="padding:0.9rem 1rem;">
            <div class="crs-between">
              <div>
                <h2 style="margin:0;font-size:1.05rem;">${esc(scopeTitle)}</h2>
                <div class="crs-muted">${visibleFiles.length} document${visibleFiles.length > 1 ? 's' : ''} affiché${visibleFiles.length > 1 ? 's' : ''}</div>
              </div>
              <div class="crs-row">
                <input type="text" class="crs-input" id="crs-search" placeholder="Rechercher fichier, tag, note…" value="${esc(UIState.search)}" style="width:220px;">
                <select class="crs-select" id="crs-sort" style="width:auto;">
                  <option value="recent" ${UIState.sortBy === 'recent' ? 'selected' : ''}>Plus récents</option>
                  <option value="name" ${UIState.sortBy === 'name' ? 'selected' : ''}>Nom (A–Z)</option>
                  <option value="size" ${UIState.sortBy === 'size' ? 'selected' : ''}>Taille</option>
                </select>
                <button type="button" class="crs-btn crs-btn-sm" id="crs-toggle-view" title="Changer d'affichage">
                  ${UIState.viewMode === 'grid' ? '☰ Liste' : '⊞ Grille'}
                </button>
              </div>
            </div>

            <div class="crs-chips">
              <button type="button" class="crs-chip ${UIState.categoryFilter === 'all' ? 'active' : ''}" data-cat="all">Tous</button>
              ${Object.entries(CATEGORY_META).map(([k, m]) => `
                <button type="button" class="crs-chip ${UIState.categoryFilter === k ? 'active' : ''}" data-cat="${k}">${m.label}</button>
              `).join('')}
            </div>
          </div>

          ${visibleFiles.length === 0 ? `
            <div class="crs-card" style="text-align:center;padding:2.6rem 1.2rem;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">📂</div>
              <div style="font-weight:700;font-size:1rem;margin-bottom:0.35rem;">Aucun document dans cette vue</div>
              <p class="crs-muted" style="margin:0 0 1rem;">Glisse tes PDF, PowerPoint, Word, photos de tableau ou enregistrements dans la zone au-dessus.</p>
              ${State.files.length === 0 ? `<button type="button" class="crs-btn crs-btn-primary crs-btn-sm" id="crs-demo-empty">Charger des cours de démonstration</button>` : ''}
            </div>
          ` : UIState.viewMode === 'grid' ? `
            <div class="crs-grid">
              ${visibleFiles.map(f => {
                const cat = CATEGORY_META[f.category] || CATEGORY_META.other;
                const sub = State.subjects.find(s => s.id === f.subjectId);
                return `
                  <div class="crs-file-card" data-open-file="${esc(f.id)}">
                    <div class="crs-between">
                      <span class="crs-ext-badge" style="color:${cat.color};background:${cat.bg};border-color:${cat.color}44;">.${esc(f.ext || cat.badge)}</span>
                      <div class="crs-row" style="gap:0.25rem;">
                        <button type="button" class="crs-icon-btn ${f.starred ? 'starred' : ''}" data-star-file="${esc(f.id)}" title="Favori">${f.starred ? '★' : '☆'}</button>
                        <button type="button" class="crs-icon-btn" data-dl-file="${esc(f.id)}" title="Télécharger">⬇</button>
                        <button type="button" class="crs-icon-btn" data-del-file="${esc(f.id)}" title="Supprimer">✕</button>
                      </div>
                    </div>
                    <div class="crs-file-title" title="${esc(f.name)}">${esc(f.name)}</div>
                    <div class="crs-file-meta">
                      ${sub ? `<span style="display:inline-flex;align-items:center;gap:4px;"><span class="crs-dot" style="background:${esc(sub.color)};width:7px;height:7px;"></span>${esc(sub.name)}</span>` : `<span>Non classé</span>`}
                      <span>• ${fmtSize(f.size)}</span>
                    </div>
                    ${(f.tags && f.tags.length > 0) || f.notes ? `
                      <div class="crs-row" style="gap:0.3rem;margin-top:auto;padding-top:0.2rem;">
                        ${(f.tags || []).slice(0, 3).map(t => `<span class="crs-tag">#${esc(t)}</span>`).join('')}
                        ${f.notes ? `<span class="crs-muted" style="font-size:0.72rem;margin-left:auto;" title="Contient des notes">📝</span>` : ''}
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          ` : `
            <div>
              ${visibleFiles.map(f => {
                const cat = CATEGORY_META[f.category] || CATEGORY_META.other;
                const sub = State.subjects.find(s => s.id === f.subjectId);
                return `
                  <div class="crs-list-row" data-open-file="${esc(f.id)}">
                    <div class="crs-row" style="flex:1;min-width:220px;">
                      <span class="crs-ext-badge" style="color:${cat.color};background:${cat.bg};border-color:${cat.color}44;">.${esc(f.ext || cat.badge)}</span>
                      <div style="min-width:0;">
                        <div style="font-weight:700;font-size:0.89rem;color:#fff;">${esc(f.name)}</div>
                        <div class="crs-muted" style="font-size:0.75rem;">
                          ${sub ? esc(sub.name) : 'Non classé'} • ${fmtSize(f.size)} • ${fmtDate(f.addedAt)}
                        </div>
                      </div>
                    </div>
                    <div class="crs-row" style="gap:0.3rem;">
                      <button type="button" class="crs-icon-btn ${f.starred ? 'starred' : ''}" data-star-file="${esc(f.id)}">${f.starred ? '★' : '☆'}</button>
                      <button type="button" class="crs-icon-btn" data-dl-file="${esc(f.id)}">⬇</button>
                      <button type="button" class="crs-icon-btn" data-del-file="${esc(f.id)}">✕</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      </div>
      ${renderViewer()}
      ${renderDialog()}
      ${UIState.toastMsg ? `<div class="crs-toast">${esc(UIState.toastMsg)}</div>` : ''}
    `;

    Host.rootEl.innerHTML = html;
    bindEvents();
  }

  function bindEvents() {
    const r = Host.rootEl;
    if (!r) return;

    // Navigation arborescence
    r.querySelectorAll('[data-scope]').forEach(btn => {
      btn.addEventListener('click', () => {
        UIState.filterMode = btn.dataset.scope;
        UIState.activeSubjectId = null;
        UIState.activeChapterId = null;
        render();
      });
    });

    r.querySelectorAll('[data-sub-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        UIState.filterMode = 'subject';
        UIState.activeSubjectId = btn.dataset.subId;
        UIState.activeChapterId = null;
        render();
      });
    });

    r.querySelectorAll('[data-ch-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        UIState.filterMode = 'chapter';
        UIState.activeSubjectId = btn.dataset.parentSub;
        UIState.activeChapterId = btn.dataset.chId;
        render();
      });
    });

    r.querySelectorAll('[data-del-sub]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = btn.dataset.delSub;
        const sub = State.subjects.find(s => s.id === id);
        if (!sub || !confirm(`Supprimer la matière « ${sub.name} » ? (Les fichiers seront déplacés dans « Non classés ».)`)) return;
        State.subjects = State.subjects.filter(s => s.id !== id);
        State.chapters = State.chapters.filter(c => c.subjectId !== id);
        State.files.forEach(f => { if (f.subjectId === id) { f.subjectId = null; f.chapterId = null; } });
        if (UIState.activeSubjectId === id) { UIState.filterMode = 'all'; UIState.activeSubjectId = null; UIState.activeChapterId = null; }
        await Storage.saveMeta();
        Host.options.onUpdate?.(CoursesModule.getSummary());
        render();
      });
    });

    // Boutons d'ajout
    r.querySelector('#crs-add-sub')?.addEventListener('click', () => {
      UIState.dialog = { type: 'new-subject', color: SUBJECT_COLORS[State.subjects.length % SUBJECT_COLORS.length] };
      render();
    });
    r.querySelector('#crs-add-ch')?.addEventListener('click', () => {
      UIState.dialog = { type: 'new-chapter', subjectId: UIState.activeSubjectId || State.subjects[0]?.id };
      render();
    });
    r.querySelector('#crs-new-note')?.addEventListener('click', () => {
      UIState.dialog = { type: 'new-note' };
      render();
    });
    r.querySelector('#crs-demo')?.addEventListener('click', loadDemoCourses);
    r.querySelector('#crs-demo-empty')?.addEventListener('click', loadDemoCourses);

    // Import fichiers + Drag & Drop
    r.querySelector('#crs-file-in')?.addEventListener('change', (e) => {
      importFiles(e.target.files);
      e.target.value = '';
    });
    const dz = r.querySelector('#crs-dz');
    if (dz) {
      dz.ondragover = (e) => { e.preventDefault(); dz.classList.add('dragover'); };
      dz.ondragleave = () => dz.classList.remove('dragover');
      dz.ondrop = (e) => {
        e.preventDefault();
        dz.classList.remove('dragover');
        if (e.dataTransfer?.files?.length) importFiles(e.dataTransfer.files);
      };
    }

    // Recherche, tri, vue, filtres format
    const searchEl = r.querySelector('#crs-search');
    searchEl?.addEventListener('input', (e) => {
      const pos = e.target.selectionStart;
      UIState.search = e.target.value;
      render();
      const next = Host.rootEl?.querySelector('#crs-search');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    });

    r.querySelector('#crs-sort')?.addEventListener('change', (e) => { UIState.sortBy = e.target.value; render(); });
    r.querySelector('#crs-toggle-view')?.addEventListener('click', () => { UIState.viewMode = UIState.viewMode === 'grid' ? 'list' : 'grid'; render(); });
    r.querySelectorAll('[data-cat]').forEach(btn => {
      btn.addEventListener('click', () => { UIState.categoryFilter = btn.dataset.cat; render(); });
    });

    // Actions cartes fichiers
    r.querySelectorAll('[data-open-file]').forEach(el => {
      el.addEventListener('click', () => openFileViewer(el.dataset.openFile));
    });
    r.querySelectorAll('[data-star-file]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const f = State.files.find(x => x.id === btn.dataset.starFile);
        if (f) { f.starred = !f.starred; await Storage.saveMeta(); render(); }
      });
    });
    r.querySelectorAll('[data-dl-file]').forEach(btn => {
      btn.addEventListener('click', (e) => { e.stopPropagation(); downloadFile(btn.dataset.dlFile); });
    });
    r.querySelectorAll('[data-del-file]').forEach(btn => {
      btn.addEventListener('click', (e) => { e.stopPropagation(); deleteFile(btn.dataset.delFile); });
    });

    // Visionneuse
    r.querySelector('#crs-v-close')?.addEventListener('click', closeViewer);
    r.querySelector('#crs-viewer-bg')?.addEventListener('click', (e) => { if (e.target.id === 'crs-viewer-bg') closeViewer(); });
    r.querySelector('#crs-v-dl')?.addEventListener('click', () => downloadFile(UIState.viewerFileId));
    r.querySelector('#crs-stage-dl')?.addEventListener('click', () => downloadFile(UIState.viewerFileId));
    r.querySelector('#crs-v-del')?.addEventListener('click', () => deleteFile(UIState.viewerFileId));
    r.querySelector('#crs-v-toggle-notes')?.addEventListener('click', () => { UIState.viewerShowNotes = !UIState.viewerShowNotes; render(); });
    r.querySelector('#crs-v-star')?.addEventListener('click', async () => {
      const f = State.files.find(x => x.id === UIState.viewerFileId);
      if (f) { f.starred = !f.starred; await Storage.saveMeta(); render(); }
    });

    // Zoom image
    r.querySelector('#crs-zoom-out')?.addEventListener('click', () => { UIState.viewerImgZoom = Math.max(40, UIState.viewerImgZoom - 25); render(); });
    r.querySelector('#crs-zoom-reset')?.addEventListener('click', () => { UIState.viewerImgZoom = 100; render(); });
    r.querySelector('#crs-zoom-in')?.addEventListener('click', () => { UIState.viewerImgZoom = Math.min(300, UIState.viewerImgZoom + 25); render(); });

    // Navigation diaporama
    r.querySelector('#crs-sl-prev')?.addEventListener('click', () => { UIState.viewerSlideIdx = Math.max(0, UIState.viewerSlideIdx - 1); render(); });
    r.querySelector('#crs-sl-next')?.addEventListener('click', () => {
      const max = (UIState.viewerContent?.slides?.length || 1) - 1;
      UIState.viewerSlideIdx = Math.min(max, UIState.viewerSlideIdx + 1);
      render();
    });
    r.querySelectorAll('[data-sl-idx]').forEach(btn => {
      btn.addEventListener('click', () => { UIState.viewerSlideIdx = Number(btn.dataset.slIdx); render(); });
    });

    // Édition texte / Markdown en direct
    r.querySelector('#crs-edit-text')?.addEventListener('click', () => { UIState.viewerEditingText = true; render(); });
    r.querySelector('#crs-cancel-text')?.addEventListener('click', () => { UIState.viewerEditingText = false; render(); });
    r.querySelector('#crs-save-text')?.addEventListener('click', async () => {
      const val = r.querySelector('#crs-text-editor')?.value ?? '';
      const meta = State.files.find(f => f.id === UIState.viewerFileId);
      if (!meta) return;
      const newBlob = new Blob([val], { type: meta.mime || 'text/plain;charset=utf-8' });
      await Storage.putBlob(meta.id, newBlob);
      meta.size = newBlob.size;
      await Storage.saveMeta();
      UIState.viewerTextDraft = val;
      UIState.viewerEditingText = false;
      UIState.viewerContent = meta.ext === 'md' || meta.ext === 'markdown'
        ? { kind: 'markdown', text: val, html: DocParsers.renderMarkdown(val) }
        : { kind: 'text', text: val };
      showToast('Modifications enregistrées.');
    });

    // Notes & classement dans le panneau latéral de la visionneuse
    r.querySelector('#crs-v-notes')?.addEventListener('input', (e) => {
      const f = State.files.find(x => x.id === UIState.viewerFileId);
      if (f) { f.notes = e.target.value; Storage.saveMeta(); }
    });
    r.querySelector('#crs-v-tags')?.addEventListener('change', async (e) => {
      const f = State.files.find(x => x.id === UIState.viewerFileId);
      if (f) {
        f.tags = e.target.value.split(',').map(t => t.trim()).filter(Boolean);
        await Storage.saveMeta();
        render();
      }
    });
    r.querySelector('#crs-v-sub')?.addEventListener('change', async (e) => {
      const f = State.files.find(x => x.id === UIState.viewerFileId);
      if (f) {
        f.subjectId = e.target.value || null;
        f.chapterId = null;
        await Storage.saveMeta();
        render();
      }
    });
    r.querySelector('#crs-v-ch')?.addEventListener('change', async (e) => {
      const f = State.files.find(x => x.id === UIState.viewerFileId);
      if (f) { f.chapterId = e.target.value || null; await Storage.saveMeta(); render(); }
    });

    // Modales secondaires
    r.querySelector('#crs-dlg-cancel')?.addEventListener('click', () => { UIState.dialog = null; render(); });
    r.querySelector('#crs-dlg-bg')?.addEventListener('click', (e) => { if (e.target.id === 'crs-dlg-bg') { UIState.dialog = null; render(); } });
    r.querySelectorAll('[data-pick-col]').forEach(btn => {
      btn.addEventListener('click', () => { if (UIState.dialog) { UIState.dialog.color = btn.dataset.pickCol; render(); } });
    });
    r.querySelector('#crs-dlg-submit')?.addEventListener('click', async () => {
      const dlg = UIState.dialog;
      if (!dlg) return;
      const nameVal = (r.querySelector('#crs-d-name')?.value || '').trim();
      if (!nameVal) return;

      if (dlg.type === 'new-subject') {
        const codeVal = (r.querySelector('#crs-d-code')?.value || '').trim();
        const sub = { id: uid('sub'), name: nameVal, code: codeVal, color: dlg.color || SUBJECT_COLORS[0], createdAt: new Date().toISOString() };
        State.subjects.push(sub);
        UIState.filterMode = 'subject';
        UIState.activeSubjectId = sub.id;
        UIState.activeChapterId = null;
        UIState.dialog = null;
        await Storage.saveMeta();
        Host.options.onUpdate?.(CoursesModule.getSummary());
        showToast(`Matière « ${sub.name} » créée.`);
      } else if (dlg.type === 'new-chapter') {
        const subId = r.querySelector('#crs-d-sub')?.value || dlg.subjectId;
        const ch = { id: uid('ch'), subjectId: subId, name: nameVal, createdAt: new Date().toISOString() };
        State.chapters.push(ch);
        UIState.filterMode = 'chapter';
        UIState.activeSubjectId = subId;
        UIState.activeChapterId = ch.id;
        UIState.dialog = null;
        await Storage.saveMeta();
        showToast(`Chapitre « ${ch.name} » créé.`);
      } else if (dlg.type === 'new-note') {
        const body = r.querySelector('#crs-d-body')?.value || '';
        UIState.dialog = null;
        await createTextNote(nameVal, body, UIState.activeSubjectId, UIState.activeChapterId);
      }
    });
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      if (UIState.dialog) { UIState.dialog = null; render(); }
      else if (UIState.viewerFileId) closeViewer();
    } else if (UIState.viewerContent?.kind === 'slides' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
      if (e.key === 'ArrowLeft' && UIState.viewerSlideIdx > 0) { UIState.viewerSlideIdx--; render(); }
      else if (e.key === 'ArrowRight' && UIState.viewerSlideIdx < UIState.viewerContent.slides.length - 1) { UIState.viewerSlideIdx++; render(); }
    }
  }

  const CoursesModule = {
    async initSilent() {
      if (!Host.initialized) {
        await Storage.init();
        Host.initialized = true;
      }
      return this.getSummary();
    },

    async mount(target, options = {}) {
      const container = typeof target === 'string' ? document.querySelector(target) : target;
      if (!container) throw new Error('CoursesModule.mount : conteneur introuvable.');
      injectStyles();
      Host.options = { ...Host.options, ...options };
      Host.container = container;
      if (!Host.initialized) {
        await Storage.init();
        Host.initialized = true;
      }
      container.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'crs-mod';
      container.appendChild(wrap);
      Host.rootEl = wrap;
      Host.mounted = true;

      window.addEventListener('keydown', onKeyDown);
      render();
      return this;
    },

    unmount() {
      revokeActiveUrl();
      window.removeEventListener('keydown', onKeyDown);
      if (Host.container) Host.container.innerHTML = '';
      Host.rootEl = null;
      Host.mounted = false;
    },

    getSummary() {
      const totalBytes = State.files.reduce((acc, f) => acc + (f.size || 0), 0);
      return {
        subjectsCount: State.subjects.length,
        chaptersCount: State.chapters.length,
        filesCount: State.files.length,
        totalSizeLabel: fmtSize(totalBytes)
      };
    },

    // Prêt pour la future synchronisation Supabase centrale (métadonnées + notes)
    getPayload() {
      return {
        subjects: State.subjects,
        chapters: State.chapters,
        files: State.files
      };
    },

    async loadPayload(data, { merge = true } = {}) {
      if (!data) return;
      if (!Host.initialized) { await Storage.init(); Host.initialized = true; }
      if (!merge) {
        State.subjects = Array.isArray(data.subjects) ? data.subjects : [];
        State.chapters = Array.isArray(data.chapters) ? data.chapters : [];
        State.files = Array.isArray(data.files) ? data.files : [];
      } else {
        const mergeById = (cur, inc) => {
          const map = new Map(cur.map(x => [x.id, x]));
          for (const item of (inc || [])) map.set(item.id, { ...(map.get(item.id) || {}), ...item });
          return Array.from(map.values());
        };
        State.subjects = mergeById(State.subjects, data.subjects);
        State.chapters = mergeById(State.chapters, data.chapters);
        State.files = mergeById(State.files, data.files);
      }
      await Storage.saveMeta();
      if (Host.mounted) render();
    }
  };

  global.CoursesModule = CoursesModule;
})(window);
