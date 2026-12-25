/**
 * CoursesModule — Hub central de cours (Local-First IndexedDB) avec gestion complète des Années & Semestres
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
  const META_KEY = 'library_state';
  const COLORS = ['#38bdf8', '#34d399', '#a78bfa', '#fb7185', '#fbbf24', '#f97316', '#2dd4bf', '#818cf8'];

  const MODULE_CSS = `
    .cr-mod {
      --cr-surf: rgba(15, 23, 42, 0.78);
      --cr-alt: rgba(10, 17, 30, 0.82);
      --cr-bd: rgba(148, 179, 214, 0.16);
      --cr-bd-hi: rgba(56, 189, 248, 0.45);
      --cr-txt: #f1f5f9;
      --cr-sec: #cbd5e1;
      --cr-mut: #8ca0bc;
      --cr-pri: #38bdf8;
      --cr-pri-bg: rgba(56, 189, 248, 0.14);
      --cr-grad: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
      color: var(--cr-txt);
      font-family: inherit;
      position: relative;
    }
    .cr-mod * { box-sizing: border-box; }
    .cr-hide { display: none !important; }
    .cr-row { display: flex; align-items: center; gap: 0.48rem; flex-wrap: wrap; }
    .cr-btw { display: flex; align-items: center; justify-content: space-between; gap: 0.7rem; flex-wrap: wrap; }
    .cr-card {
      background: var(--cr-surf); backdrop-filter: blur(16px);
      border: 1px solid var(--cr-bd); border-radius: 16px; padding: 0.9rem 1.05rem; margin-bottom: 0.95rem;
    }
    .cr-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 0.34rem;
      min-height: 34px; padding: 0.34rem 0.78rem; border-radius: 10px;
      border: 1px solid var(--cr-bd); background: var(--cr-alt);
      color: var(--cr-txt); font-family: inherit; font-size: 0.82rem; font-weight: 600;
      cursor: pointer; text-decoration: none; transition: all 0.14s; white-space: nowrap;
    }
    .cr-btn:hover:not(:disabled) { border-color: var(--cr-bd-hi); background: var(--cr-pri-bg); }
    .cr-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .cr-btn-pri { background: var(--cr-grad); border-color: rgba(147,197,253,0.4); color: #fff; }
    .cr-btn-ok { background: rgba(16,185,129,0.16); border-color: rgba(52,211,153,0.4); color: #6ee7b7; }
    .cr-btn-err { background: rgba(244,63,94,0.15); border-color: rgba(251,113,133,0.4); color: #fda4af; }
    .cr-btn-sm { min-height: 28px; padding: 0.2rem 0.56rem; font-size: 0.76rem; border-radius: 8px; }
    .cr-icon-btn {
      min-height: 24px; width: 24px; padding: 0; border-radius: 6px;
      border: 1px solid transparent; background: transparent; color: var(--cr-mut);
      cursor: pointer; display: inline-flex; align-items: center; justify-content: center; font-size: 0.76rem;
    }
    .cr-icon-btn:hover { color: #fff; border-color: var(--cr-bd-hi); background: var(--cr-pri-bg); }
    .cr-in, .cr-sel, .cr-ta {
      width: 100%; min-height: 34px; padding: 0.4rem 0.68rem; border-radius: 9px;
      border: 1px solid var(--cr-bd); background: rgba(7, 13, 25, 0.86);
      color: var(--cr-txt); font-family: inherit; font-size: 0.84rem;
    }
    .cr-in:focus, .cr-sel:focus, .cr-ta:focus { outline: none; border-color: var(--cr-pri); }
    .cr-ta { resize: vertical; line-height: 1.5; }
    .cr-lbl { display: block; font-size: 0.76rem; font-weight: 600; color: var(--cr-sec); margin-bottom: 0.26rem; }
    .cr-mut { color: var(--cr-mut); font-size: 0.8rem; }
    .cr-badge {
      display: inline-flex; align-items: center; gap: 0.28rem; padding: 0.16rem 0.52rem;
      border-radius: 999px; font-size: 0.71rem; font-weight: 700;
      background: var(--cr-alt); color: var(--cr-sec); border: 1px solid var(--cr-bd);
    }
    .cr-b-info { background: var(--cr-pri-bg); color: #7dd3fc; border-color: var(--cr-bd-hi); cursor: pointer; }
    .cr-b-warn { background: rgba(245,158,11,0.14); color: #fcd34d; border-color: rgba(251,191,36,0.35); }
    .cr-b-ok { background: rgba(16,185,129,0.15); color: #6ee7b7; border-color: rgba(52,211,153,0.35); }

    .cr-layout { display: grid; grid-template-columns: 270px minmax(0, 1fr); gap: 0.95rem; align-items: start; }
    .cr-side, .cr-main {
      background: var(--cr-surf); border: 1px solid var(--cr-bd); border-radius: 16px;
      padding: 0.85rem; backdrop-filter: blur(16px);
    }
    .cr-side { position: sticky; top: 76px; max-height: calc(100vh - 96px); overflow-y: auto; }
    .cr-nav-item {
      display: flex; align-items: center; justify-content: space-between; gap: 0.4rem;
      padding: 0.46rem 0.62rem; border-radius: 10px; border: 1px solid transparent;
      cursor: pointer; font-size: 0.83rem; font-weight: 600; color: var(--cr-sec); margin-bottom: 0.2rem;
      transition: all 0.12s;
    }
    .cr-nav-item:hover { background: rgba(56,189,248,0.08); color: #fff; }
    .cr-nav-item.active { background: var(--cr-pri-bg); border-color: var(--cr-bd-hi); color: #fff; }
    .cr-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
    .cr-sub-meta { font-size: 0.68rem; color: var(--cr-mut); font-weight: 600; display: block; margin-top: 1px; }
    .cr-sub-acts { display: flex; align-items: center; gap: 2px; opacity: 0.72; }
    .cr-nav-item:hover .cr-sub-acts, .cr-nav-item.active .cr-sub-acts { opacity: 1; }
    .cr-ch-list { margin: 0.12rem 0 0.38rem 0.95rem; padding-left: 0.55rem; border-left: 1px solid var(--cr-bd); }
    .cr-ch-item {
      display: flex; align-items: center; justify-content: space-between; gap: 0.35rem;
      padding: 0.3rem 0.5rem; border-radius: 7px; font-size: 0.79rem; color: var(--cr-mut); cursor: pointer; margin-bottom: 0.1rem;
    }
    .cr-ch-item:hover { background: rgba(56,189,248,0.07); color: var(--cr-txt); }
    .cr-ch-item.active { background: rgba(56,189,248,0.14); color: #7dd3fc; font-weight: 700; }

    .cr-drop {
      border: 1.5px dashed rgba(148,189,230,0.3); border-radius: 13px; padding: 1.15rem;
      text-align: center; background: rgba(7,13,25,0.45); margin-bottom: 0.9rem; transition: all 0.15s;
    }
    .cr-drop.drag { border-color: var(--cr-pri); background: rgba(56,189,248,0.12); }

    .cr-files { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 0.75rem; }
    .cr-file {
      background: var(--cr-alt); border: 1px solid var(--cr-bd); border-radius: 13px;
      padding: 0.8rem; cursor: pointer; transition: all 0.14s; display: flex; flex-direction: column; gap: 0.42rem;
    }
    .cr-file:hover { border-color: var(--cr-bd-hi); transform: translateY(-1px); }
    .cr-file-name { font-weight: 700; font-size: 0.86rem; word-break: break-word; line-height: 1.32; }
    .cr-ext {
      font-family: ui-monospace, monospace; font-size: 0.68rem; font-weight: 800; text-transform: uppercase;
      padding: 0.14rem 0.42rem; border-radius: 6px; background: var(--cr-pri-bg); color: #7dd3fc;
    }

    /* Lecteur */
    .cr-viewer-grid { display: grid; grid-template-columns: minmax(0, 1fr) 290px; gap: 0.9rem; align-items: start; }
    .cr-stage {
      background: rgba(6, 11, 22, 0.9); border: 1px solid var(--cr-bd); border-radius: 13px;
      min-height: 460px; overflow: hidden; display: flex; flex-direction: column;
    }
    .cr-iframe { width: 100%; height: 68vh; min-height: 460px; border: none; background: #1e293b; }
    .cr-doc { padding: 1.2rem 1.35rem; max-height: 70vh; overflow-y: auto; line-height: 1.62; font-size: 0.91rem; color: #e2e8f0; }
    .cr-doc h1, .cr-doc h2, .cr-doc h3 { color: #fff; margin: 1em 0 0.4em; }
    .cr-doc h1 { font-size: 1.32rem; border-bottom: 1px solid var(--cr-bd); padding-bottom: 0.25rem; margin-top: 0; }
    .cr-doc h2 { font-size: 1.1rem; color: #7dd3fc; }
    .cr-doc blockquote { border-left: 3px solid var(--cr-pri); background: rgba(56,189,248,0.08); padding: 0.5rem 0.85rem; margin: 0.7em 0; border-radius: 0 8px 8px 0; }
    .cr-doc code { background: rgba(56,189,248,0.14); color: #7dd3fc; padding: 1px 5px; border-radius: 5px; font-family: ui-monospace, monospace; font-size: 0.85em; }
    .cr-doc pre { background: #040812; border: 1px solid var(--cr-bd); border-radius: 10px; padding: 0.8rem; overflow-x: auto; }
    .cr-doc pre code { background: none; padding: 0; color: #e2e8f0; }
    .cr-doc table, .cr-table { width: 100%; border-collapse: collapse; font-size: 0.81rem; margin: 0.6rem 0; }
    .cr-doc th, .cr-doc td, .cr-table th, .cr-table td { border: 1px solid var(--cr-bd); padding: 0.4rem 0.6rem; text-align: left; }
    .cr-doc th, .cr-table th { background: rgba(56,189,248,0.14); color: #fff; position: sticky; top: 0; }

    .cr-slide {
      margin: 1rem; padding: 1.6rem 1.8rem; border-radius: 14px; min-height: 320px;
      background: linear-gradient(155deg, #13223b 0%, #0b1426 100%); border: 1px solid var(--cr-bd-hi);
      white-space: pre-wrap; line-height: 1.62; font-size: 0.96rem;
    }
    .cr-thumbs { display: flex; gap: 0.4rem; overflow-x: auto; padding: 0.65rem 1rem; border-top: 1px solid var(--cr-bd); }
    .cr-thumb {
      padding: 0.28rem 0.62rem; border-radius: 8px; border: 1px solid var(--cr-bd);
      background: var(--cr-alt); color: var(--cr-sec); font-size: 0.76rem; font-weight: 700; cursor: pointer; flex-shrink: 0;
    }
    .cr-thumb.active { background: var(--cr-pri-bg); border-color: var(--cr-bd-hi); color: #7dd3fc; }

    .cr-panel { background: var(--cr-alt); border: 1px solid var(--cr-bd); border-radius: 13px; padding: 0.85rem; display: flex; flex-direction: column; gap: 0.7rem; }

    /* Modale */
    .cr-modal-bg {
      position: fixed; inset: 0; z-index: 9999; background: rgba(4, 9, 18, 0.78); backdrop-filter: blur(6px);
      display: flex; align-items: center; justify-content: center; padding: 1rem;
    }
    .cr-modal {
      width: min(540px, 96vw); max-height: 88vh; overflow-y: auto;
      background: #0f172a; border: 1px solid var(--cr-bd-hi); border-radius: 16px;
      padding: 1.2rem 1.35rem; box-shadow: 0 24px 60px rgba(0,0,0,0.62);
    }
    .cr-g2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.7rem; }
    .cr-mgr-row { display: flex; align-items: center; gap: 0.45rem; margin-bottom: 0.45rem; }
    .cr-toast-in {
      position: fixed; bottom: 1.2rem; right: 1.2rem; z-index: 10005;
      padding: 0.58rem 0.95rem; border-radius: 11px; background: #0f172a;
      border: 1px solid var(--cr-bd-hi); color: #e0f2fe; font-size: 0.83rem; font-weight: 600;
      box-shadow: 0 12px 28px rgba(0,0,0,0.5);
    }

    @media (max-width: 980px) {
      .cr-layout, .cr-viewer-grid { grid-template-columns: 1fr; }
      .cr-side { position: static; max-height: none; }
    }
    @media (max-width: 560px) { .cr-g2 { grid-template-columns: 1fr; } }
  `;

  function detectDefaultYear() {
    const now = new Date();
    const y = now.getFullYear();
    const start = now.getMonth() >= 7 ? y : y - 1;
    return `${start}-${start + 1}`;
  }

  function defaultYearsList(cur) {
    const start = parseInt(String(cur).slice(0, 4), 10) || new Date().getFullYear();
    return [`${start - 1}-${start}`, `${start}-${start + 1}`, `${start + 1}-${start + 2}`];
  }

  const State = {
    years: defaultYearsList(detectDefaultYear()),
    semesters: ['Semestre 1', 'Semestre 2'],
    currentYear: detectDefaultYear(),
    currentSemester: 'Semestre 1',
    subjects: [], // { id, name, color, year, semester }
    chapters: [], // { id, subjectId, name }
    files: []     // { id, subjectId, chapterId, name, ext, mime, size, category, tags, notes, starred, addedAt, lastOpenedAt }
  };

  const UIState = {
    filterYear: 'ALL',
    filterSemester: 'ALL',
    selectedSubjectId: 'ALL',
    selectedChapterId: 'ALL',
    onlyStarred: false,
    search: '',
    selectedFileId: null,
    editMode: false,
    editDraft: '',
    slideIdx: 0,
    xlsxSheetIdx: 0,
    imgZoom: 100,
    dialog: null, // { type: 'new-subject'|'edit-subject'|'new-chapter'|'new-note'|'manage-periods', ... }
    localToast: ''
  };

  const Host = {
    container: null,
    rootEl: null,
    mounted: false,
    initialized: false,
    objectUrl: null,
    previewCache: { fileId: null, size: -1, data: null },
    notesTimer: null,
    options: { onUpdate: null, onToast: null }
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

  function uid(p) {
    return `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  }

  function fmtSize(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return `${b} o`;
    if (b < 1048576) return `${(b / 1024).toFixed(1)} Ko`;
    return `${(b / 1048576).toFixed(1)} Mo`;
  }

  function shortSem(s) {
    const m = String(s || '').match(/semestre\s*(\d+)/i);
    if (m) return `S${m[1]}`;
    const t = String(s || '').match(/trimestre\s*(\d+)/i);
    if (t) return `T${t[1]}`;
    return String(s || '').length > 10 ? String(s).slice(0, 9) + '…' : String(s || '');
  }

  function notify(msg, type = 'info') {
    if (typeof Host.options.onToast === 'function') {
      Host.options.onToast(msg, type);
      return;
    }
    UIState.localToast = msg;
    const existing = Host.rootEl?.querySelector('#cr-local-toast');
    if (existing) existing.textContent = msg;
    else if (Host.rootEl) {
      const el = document.createElement('div');
      el.id = 'cr-local-toast';
      el.className = 'cr-toast-in';
      el.textContent = msg;
      Host.rootEl.appendChild(el);
    }
    clearTimeout(notify._t);
    notify._t = setTimeout(() => {
      UIState.localToast = '';
      Host.rootEl?.querySelector('#cr-local-toast')?.remove();
    }, 2800);
  }

  function detectCategory(ext, mime) {
    const e = (ext || '').toLowerCase();
    const m = (mime || '').toLowerCase();
    if (e === 'pdf' || m === 'application/pdf') return 'pdf';
    if (['pptx', 'odp'].includes(e)) return 'slides';
    if (['docx', 'odt'].includes(e)) return 'word';
    if (['xlsx'].includes(e)) return 'xlsx';
    if (['csv', 'tsv'].includes(e)) return 'csv';
    if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'bmp', 'ico'].includes(e) || m.startsWith('image/')) return 'image';
    if (['mp3', 'm4a', 'wav', 'ogg', 'flac', 'aac'].includes(e) || m.startsWith('audio/')) return 'audio';
    if (['mp4', 'webm', 'mov', 'ogv'].includes(e) || m.startsWith('video/')) return 'video';
    if (e === 'zip') return 'zip';
    if (['txt', 'md', 'markdown', 'json', 'py', 'js', 'ts', 'html', 'css', 'sql', 'tex', 'xml', 'yaml', 'yml', 'log', 'sh', 'c', 'cpp', 'java', 'php', 'r'].includes(e) || m.startsWith('text/')) return 'text';
    return 'other';
  }

  function normalizeState() {
    if (!Array.isArray(State.years) || State.years.length === 0) State.years = defaultYearsList(detectDefaultYear());
    State.years = Array.from(new Set(State.years.map(x => String(x || '').trim()).filter(Boolean)));
    if (!State.years.length) State.years = [detectDefaultYear()];

    if (!Array.isArray(State.semesters) || State.semesters.length === 0) State.semesters = ['Semestre 1', 'Semestre 2'];
    State.semesters = Array.from(new Set(State.semesters.map(x => String(x || '').trim()).filter(Boolean)));
    if (!State.semesters.length) State.semesters = ['Semestre 1'];

    if (!State.currentYear || !State.years.includes(State.currentYear)) State.currentYear = State.years[0];
    if (!State.currentSemester || !State.semesters.includes(State.currentSemester)) State.currentSemester = State.semesters[0];

    State.subjects = (Array.isArray(State.subjects) ? State.subjects : []).map((s, idx) => {
      const yr = String(s.year || '').trim() || State.currentYear;
      const sem = String(s.semester || '').trim() || State.currentSemester;
      if (!State.years.includes(yr)) State.years.push(yr);
      if (!State.semesters.includes(sem)) State.semesters.push(sem);
      return {
        ...s,
        color: s.color || COLORS[idx % COLORS.length],
        year: yr,
        semester: sem
      };
    });
    if (!Array.isArray(State.chapters)) State.chapters = [];
    if (!Array.isArray(State.files)) State.files = [];

    if (UIState.filterYear !== 'ALL' && !State.years.includes(UIState.filterYear)) UIState.filterYear = 'ALL';
    if (UIState.filterSemester !== 'ALL' && !State.semesters.includes(UIState.filterSemester)) UIState.filterSemester = 'ALL';
  }

  // --- STOCKAGE INDEXEDDB ---
  const Storage = {
    db: null,
    async init() {
      if (this.db) return;
      this.db = await new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = (e) => {
          const d = e.target.result;
          if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'id' });
          if (!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs', { keyPath: 'id' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const saved = await new Promise((resolve) => {
        const tx = this.db.transaction('meta', 'readonly');
        const r = tx.objectStore('meta').get(META_KEY);
        r.onsuccess = () => resolve(r.result || null);
        r.onerror = () => resolve(null);
      });
      if (saved) {
        if (Array.isArray(saved.years)) State.years = saved.years;
        if (Array.isArray(saved.semesters)) State.semesters = saved.semesters;
        if (saved.currentYear) State.currentYear = saved.currentYear;
        if (saved.currentSemester) State.currentSemester = saved.currentSemester;
        if (Array.isArray(saved.subjects)) State.subjects = saved.subjects;
        if (Array.isArray(saved.chapters)) State.chapters = saved.chapters;
        if (Array.isArray(saved.files)) State.files = saved.files;
      }
      normalizeState();
    },
    async saveMeta() {
      if (!this.db) await this.init();
      normalizeState();
      await new Promise((resolve, reject) => {
        const tx = this.db.transaction('meta', 'readwrite');
        tx.objectStore('meta').put({
          id: META_KEY,
          years: State.years,
          semesters: State.semesters,
          currentYear: State.currentYear,
          currentSemester: State.currentSemester,
          subjects: State.subjects,
          chapters: State.chapters,
          files: State.files
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      Host.options.onUpdate?.(CoursesModule.getSummary());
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
        const r = tx.objectStore('blobs').get(id);
        r.onsuccess = () => resolve(r.result?.blob || null);
        r.onerror = () => resolve(null);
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

  // --- LECTEURS NATIFS (ZIP / DOCX / ODT / PPTX / ODP / XLSX / CSV / MD) ---
  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') throw new Error('Décompression ZIP non supportée par ce navigateur.');
    const s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }

  async function readZipEntries(blob, filterFn) {
    const buf = await blob.arrayBuffer();
    const view = new DataView(buf);
    const len = buf.byteLength;
    let eocd = -1;
    for (let i = len - 22; i >= Math.max(0, len - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd === -1) throw new Error('Fichier ZIP / Office invalide.');
    const count = view.getUint16(eocd + 10, true);
    let pos = view.getUint32(eocd + 16, true);
    const dec = new TextDecoder('utf-8');
    const items = [];
    for (let i = 0; i < count && pos + 46 <= len; i++) {
      if (view.getUint32(pos, true) !== 0x02014b50) break;
      const method = view.getUint16(pos + 10, true);
      const compSize = view.getUint32(pos + 20, true);
      const uncompSize = view.getUint32(pos + 24, true);
      const nameLen = view.getUint16(pos + 28, true);
      const extraLen = view.getUint16(pos + 30, true);
      const commentLen = view.getUint16(pos + 32, true);
      const lhOffset = view.getUint32(pos + 42, true);
      const name = dec.decode(new Uint8Array(buf, pos + 46, nameLen));
      pos += 46 + nameLen + extraLen + commentLen;
      if (!filterFn || filterFn(name)) items.push({ name, method, compSize, uncompSize, lhOffset });
    }
    return {
      list: items,
      async readText(entry) {
        const lhNameLen = view.getUint16(entry.lhOffset + 26, true);
        const lhExtraLen = view.getUint16(entry.lhOffset + 28, true);
        const raw = new Uint8Array(buf, entry.lhOffset + 30 + lhNameLen + lhExtraLen, entry.compSize);
        const bytes = entry.method === 0 ? raw : (entry.method === 8 ? await inflateRaw(raw) : null);
        return bytes ? dec.decode(bytes) : '';
      }
    };
  }

  function renderMarkdown(md) {
    const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    let html = '', inCode = false, listType = '', tableRows = [];
    const flushList = () => { if (listType) { html += `</${listType}>`; listType = ''; } };
    const flushTbl = () => {
      if (!tableRows.length) return;
      const rows = tableRows.filter((r, i) => !(i === 1 && r.every(c => /^:?-{2,}:?$/.test(c.trim()))));
      html += '<table><thead><tr>' + rows[0].map(c => `<th>${inl(c)}</th>`).join('') + '</tr></thead><tbody>';
      for (const r of rows.slice(1)) html += '<tr>' + r.map(c => `<td>${inl(c)}</td>`).join('') + '</tr>';
      html += '</tbody></table>';
      tableRows = [];
    };
    const inl = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
    for (const line of lines) {
      if (line.trim().startsWith('```')) { flushList(); flushTbl(); html += inCode ? '</code></pre>' : '<pre><code>'; inCode = !inCode; continue; }
      if (inCode) { html += esc(line) + '\n'; continue; }
      if (/^\s*\|.+\|\s*$/.test(line)) { flushList(); tableRows.push(line.trim().slice(1, -1).split('|').map(c => c.trim())); continue; }
      else flushTbl();
      if (!line.trim()) { flushList(); continue; }
      const hm = line.match(/^(#{1,3})\s+(.*)$/);
      if (hm) { flushList(); html += `<h${hm[1].length}>${inl(hm[2])}</h${hm[1].length}>`; continue; }
      if (line.trim().startsWith('> ')) { flushList(); html += `<blockquote>${inl(line.trim().slice(2))}</blockquote>`; continue; }
      const ul = line.match(/^\s*[-*•]\s+(.*)$/);
      if (ul) { if (listType !== 'ul') { flushList(); html += '<ul>'; listType = 'ul'; } html += `<li>${inl(ul[1])}</li>`; continue; }
      const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
      if (ol) { if (listType !== 'ol') { flushList(); html += '<ol>'; listType = 'ol'; } html += `<li>${inl(ol[1])}</li>`; continue; }
      flushList();
      html += `<p>${inl(line)}</p>`;
    }
    flushList(); flushTbl();
    if (inCode) html += '</code></pre>';
    return html || '<p class="cr-mut">Document vide.</p>';
  }

  function parseCsvRows(text) {
    const first = (text.split('\n')[0] || '');
    const sep = first.includes(';') ? ';' : first.includes('\t') ? '\t' : ',';
    return text.replace(/\r\n/g, '\n').split('\n').filter(l => l.trim().length > 0).slice(0, 300).map(row => {
      const cells = []; let cur = '', q = false;
      for (let i = 0; i < row.length; i++) {
        const ch = row[i];
        if (ch === '"') { if (q && row[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
        else if (ch === sep && !q) { cells.push(cur); cur = ''; }
        else cur += ch;
      }
      cells.push(cur);
      return cells;
    });
  }

  function xmlParagraphs(xml) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    return Array.from(doc.getElementsByTagName('*')).filter(el => el.localName === 'p' || el.localName === 'h').map(el => (el.textContent || '').trim()).filter(Boolean);
  }

  function colToIndex(ref) {
    const m = String(ref || '').match(/^([A-Z]+)/i);
    if (!m) return 0;
    let idx = 0;
    for (const ch of m[1].toUpperCase()) idx = idx * 26 + (ch.charCodeAt(0) - 64);
    return idx - 1;
  }

  async function buildPreviewData(file, blob) {
    const cat = file.category;
    if (['pdf', 'image', 'audio', 'video'].includes(cat)) {
      if (Host.objectUrl) URL.revokeObjectURL(Host.objectUrl);
      Host.objectUrl = URL.createObjectURL(blob);
      return { kind: cat, url: Host.objectUrl };
    }
    if (cat === 'text') {
      return { kind: 'text', text: await blob.text() };
    }
    if (cat === 'csv') {
      const raw = await blob.text();
      return { kind: 'csv', raw, rows: parseCsvRows(raw) };
    }
    if (cat === 'slides' && file.ext === 'pptx') {
      const zip = await readZipEntries(blob, n => /^ppt\/(slides\/slide|notesSlides\/notesSlide)\d+\.xml$/i.test(n));
      const slides = zip.list.filter(e => /slides\/slide\d+\.xml$/i.test(e.name)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      const notesMap = new Map();
      for (const n of zip.list.filter(e => /notesSlides\/notesSlide\d+\.xml$/i.test(e.name))) {
        const num = (n.name.match(/(\d+)\.xml$/) || [])[1];
        if (num) notesMap.set(num, xmlParagraphs(await zip.readText(n)).join('\n'));
      }
      const deck = [];
      for (const sl of slides) {
        const num = (sl.name.match(/(\d+)\.xml$/) || [])[1];
        deck.push({ text: xmlParagraphs(await zip.readText(sl)).join('\n\n') || '(Diapositive vide)', note: notesMap.get(num) || '' });
      }
      return { kind: 'slides', deck };
    }
    if (cat === 'slides' && file.ext === 'odp') {
      const zip = await readZipEntries(blob, n => n === 'content.xml');
      const xml = zip.list[0] ? await zip.readText(zip.list[0]) : '';
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      const pages = Array.from(doc.getElementsByTagName('*')).filter(el => el.localName === 'page');
      const deck = pages.map(pg => ({
        text: Array.from(pg.getElementsByTagName('*')).filter(e => e.localName === 'p').map(e => (e.textContent || '').trim()).filter(Boolean).join('\n\n') || '(Diapositive vide)',
        note: ''
      }));
      return { kind: 'slides', deck };
    }
    if (cat === 'word') {
      const target = file.ext === 'odt' ? 'content.xml' : 'word/document.xml';
      const zip = await readZipEntries(blob, n => n === target);
      if (!zip.list[0]) return { kind: 'error', msg: 'Contenu Word introuvable.' };
      const doc = new DOMParser().parseFromString(await zip.readText(zip.list[0]), 'application/xml');
      const body = Array.from(doc.getElementsByTagName('*')).find(el => el.localName === 'body' || el.localName === 'text') || doc.documentElement;
      let html = '';
      for (const child of Array.from(body.children || [])) {
        const ln = child.localName;
        if (ln === 'p' || ln === 'h') {
          const txt = (child.textContent || '').trim();
          if (!txt) continue;
          const pStyle = Array.from(child.getElementsByTagName('*')).find(e => e.localName === 'pStyle');
          const sv = pStyle ? (pStyle.getAttribute('w:val') || pStyle.getAttribute('val') || '') : '';
          if (ln === 'h' || /heading\s*1|titre\s*1/i.test(sv)) html += `<h1>${esc(txt)}</h1>`;
          else if (/heading\s*2|titre\s*2/i.test(sv)) html += `<h2>${esc(txt)}</h2>`;
          else if (/heading|titre/i.test(sv)) html += `<h3>${esc(txt)}</h3>`;
          else html += `<p>${esc(txt)}</p>`;
        } else if (ln === 'tbl' || ln === 'table') {
          const trs = Array.from(child.children || []).filter(e => e.localName === 'tr' || e.localName === 'table-row');
          if (trs.length) {
            html += '<table>' + trs.map(tr => '<tr>' + Array.from(tr.children || []).filter(c => c.localName === 'tc' || c.localName === 'table-cell').map(tc => `<td>${esc((tc.textContent || '').trim())}</td>`).join('') + '</tr>').join('') + '</table>';
          }
        }
      }
      return { kind: 'html', html: html || '<p class="cr-mut">Document vide.</p>' };
    }
    if (cat === 'xlsx') {
      const zip = await readZipEntries(blob, n => /^xl\/(sharedStrings\.xml|workbook\.xml|worksheets\/sheet\d+\.xml)$/i.test(n));
      const ssEntry = zip.list.find(e => /sharedStrings\.xml$/i.test(e.name));
      const shared = [];
      if (ssEntry) {
        const ssDoc = new DOMParser().parseFromString(await zip.readText(ssEntry), 'application/xml');
        for (const si of Array.from(ssDoc.getElementsByTagName('*')).filter(e => e.localName === 'si')) {
          shared.push(Array.from(si.getElementsByTagName('*')).filter(e => e.localName === 't').map(t => t.textContent || '').join(''));
        }
      }
      const wbEntry = zip.list.find(e => /workbook\.xml$/i.test(e.name));
      const sheetNames = wbEntry
        ? Array.from(new DOMParser().parseFromString(await zip.readText(wbEntry), 'application/xml').getElementsByTagName('*')).filter(e => e.localName === 'sheet').map(e => e.getAttribute('name') || 'Feuille')
        : [];
      const sheetEntries = zip.list.filter(e => /worksheets\/sheet\d+\.xml$/i.test(e.name)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      const sheets = [];
      for (let i = 0; i < sheetEntries.length; i++) {
        const sDoc = new DOMParser().parseFromString(await zip.readText(sheetEntries[i]), 'application/xml');
        const rows = Array.from(sDoc.getElementsByTagName('*')).filter(e => e.localName === 'row').slice(0, 200).map(row => {
          const out = [];
          for (const c of Array.from(row.getElementsByTagName('*')).filter(e => e.localName === 'c')) {
            const idx = colToIndex(c.getAttribute('r'));
            const t = c.getAttribute('t');
            const vEl = Array.from(c.getElementsByTagName('*')).find(e => e.localName === 'v');
            const tEl = Array.from(c.getElementsByTagName('*')).find(e => e.localName === 't');
            out[idx] = t === 's' && vEl ? (shared[Number(vEl.textContent)] ?? '') : (t === 'inlineStr' && tEl ? tEl.textContent : (vEl?.textContent ?? ''));
          }
          return out;
        });
        sheets.push({ name: sheetNames[i] || `Feuille ${i + 1}`, rows });
      }
      return { kind: 'xlsx', sheets };
    }
    if (cat === 'zip') {
      const zip = await readZipEntries(blob);
      return { kind: 'zip', entries: zip.list.map(e => ({ name: e.name, size: e.uncompSize })) };
    }
    return { kind: 'other' };
  }

  // --- ACTIONS ---
  function visibleSubjects() {
    return State.subjects.filter(s => {
      if (UIState.filterYear !== 'ALL' && s.year !== UIState.filterYear) return false;
      if (UIState.filterSemester !== 'ALL' && s.semester !== UIState.filterSemester) return false;
      return true;
    });
  }

  function filteredFiles() {
    const allowedSubIds = new Set(visibleSubjects().map(s => s.id));
    const q = UIState.search.trim().toLowerCase();
    return State.files.filter(f => {
      if (UIState.selectedSubjectId !== 'ALL') {
        if (UIState.selectedSubjectId === 'UNSORTED') { if (f.subjectId) return false; }
        else if (f.subjectId !== UIState.selectedSubjectId) return false;
      } else if (UIState.filterYear !== 'ALL' || UIState.filterSemester !== 'ALL') {
        if (!f.subjectId || !allowedSubIds.has(f.subjectId)) return false;
      }
      if (UIState.selectedChapterId !== 'ALL' && f.chapterId !== UIState.selectedChapterId) return false;
      if (UIState.onlyStarred && !f.starred) return false;
      if (!q) return true;
      return `${f.name} ${(f.tags || []).join(' ')} ${f.notes || ''}`.toLowerCase().includes(q);
    }).sort((a, b) => String(b.addedAt || '').localeCompare(String(a.addedAt || '')));
  }

  async function importFileList(fileList) {
    const arr = Array.from(fileList || []);
    if (!arr.length) return;
    const subId = (UIState.selectedSubjectId !== 'ALL' && UIState.selectedSubjectId !== 'UNSORTED') ? UIState.selectedSubjectId : null;
    const chId = UIState.selectedChapterId !== 'ALL' ? UIState.selectedChapterId : null;
    for (const file of arr) {
      const ext = (file.name.includes('.') ? file.name.split('.').pop() : '').toLowerCase();
      const id = uid('f');
      await Storage.putBlob(id, file);
      State.files.unshift({
        id, subjectId: subId, chapterId: chId, name: file.name, ext,
        mime: file.type || 'application/octet-stream', size: file.size,
        category: detectCategory(ext, file.type), tags: [], notes: '',
        starred: false, addedAt: new Date().toISOString(), lastOpenedAt: null
      });
    }
    await Storage.saveMeta();
    notify(`${arr.length} fichier${arr.length > 1 ? 's' : ''} ajouté${arr.length > 1 ? 's' : ''}.`, 'ok');
    render();
  }

  async function openFile(fileId) {
    UIState.selectedFileId = fileId;
    UIState.editMode = false;
    UIState.slideIdx = 0;
    UIState.xlsxSheetIdx = 0;
    UIState.imgZoom = 100;
    const f = State.files.find(x => x.id === fileId);
    if (!f) { render(); return; }
    f.lastOpenedAt = new Date().toISOString();
    const blob = await Storage.getBlob(fileId);
    if (blob) {
      try {
        Host.previewCache = { fileId, size: f.size, data: await buildPreviewData(f, blob) };
      } catch (err) {
        Host.previewCache = { fileId, size: f.size, data: { kind: 'error', msg: err.message } };
      }
    } else {
      Host.previewCache = { fileId, size: f.size, data: { kind: 'error', msg: 'Fichier binaire absent de ce navigateur (synchronise ou réimporte le fichier).' } };
    }
    await Storage.saveMeta();
    render();
  }

  async function downloadFile(file) {
    const blob = await Storage.getBlob(file.id);
    if (!blob) { notify('Contenu introuvable en local.', 'error'); return; }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function loadDemo() {
    const s1 = { id: uid('sub'), name: 'Microéconomie', color: '#38bdf8', year: State.currentYear, semester: State.semesters[0] };
    const s2 = { id: uid('sub'), name: 'Statistiques', color: '#34d399', year: State.currentYear, semester: State.semesters[1] || State.semesters[0] };
    const c1 = { id: uid('ch'), subjectId: s1.id, name: 'Chapitre 1 — Équilibre' };
    State.subjects.push(s1, s2);
    State.chapters.push(c1);

    const mdId = uid('f');
    const mdBlob = new Blob([`# Équilibre du marché\n\nLe prix d'équilibre égalise **l'offre** et **la demande**.\n\n> **Astuce examen** : vérifier les déplacements de courbe vs le long de la courbe.\n\n- Élasticité-prix : sensibilité de la demande\n- Surplus total = surplus conso + surplus prod`], { type: 'text/markdown' });
    await Storage.putBlob(mdId, mdBlob);
    State.files.unshift({ id: mdId, subjectId: s1.id, chapterId: c1.id, name: 'Fiche_Equilibre.md', ext: 'md', mime: 'text/markdown', size: mdBlob.size, category: 'text', tags: ['démo', 'cours'], notes: 'Revoir les graphiques pour le TD.', starred: true, addedAt: new Date().toISOString(), lastOpenedAt: null });

    const csvId = uid('f');
    const csvBlob = new Blob([`Observation;X;Y\n1;10;24\n2;15;31\n3;20;42\n4;25;50`], { type: 'text/csv' });
    await Storage.putBlob(csvId, csvBlob);
    State.files.unshift({ id: csvId, subjectId: s2.id, chapterId: null, name: 'Donnees_TD1.csv', ext: 'csv', mime: 'text/csv', size: csvBlob.size, category: 'csv', tags: ['TD'], notes: '', starred: false, addedAt: new Date().toISOString(), lastOpenedAt: null });

    await Storage.saveMeta();
    notify('Données de démo chargées !', 'ok');
    render();
  }

  // --- RENDU ---
  function renderViewer(file) {
    const sub = State.subjects.find(s => s.id === file.subjectId);
    const ch = State.chapters.find(c => c.id === file.chapterId);
    const pv = (Host.previewCache.fileId === file.id ? Host.previewCache.data : null) || { kind: 'other' };

    let stageHtml = '';
    if (pv.kind === 'error') {
      stageHtml = `<div style="padding:2.5rem;text-align:center;" class="cr-mut">⚠ ${esc(pv.msg)}</div>`;
    } else if (pv.kind === 'pdf') {
      stageHtml = `<iframe class="cr-iframe" src="${pv.url}" title="${esc(file.name)}"></iframe>`;
    } else if (pv.kind === 'image') {
      stageHtml = `
        <div class="cr-btw" style="padding:0.5rem 0.85rem;border-bottom:1px solid var(--cr-bd);">
          <span class="cr-mut">Zoom : ${UIState.imgZoom} %</span>
          <div class="cr-row">
            <button type="button" class="cr-btn cr-btn-sm" id="cr-z-out">−</button>
            <button type="button" class="cr-btn cr-btn-sm" id="cr-z-rst">100%</button>
            <button type="button" class="cr-btn cr-btn-sm" id="cr-z-in">+</button>
          </div>
        </div>
        <div style="overflow:auto;padding:1rem;text-align:center;flex:1;">
          <img src="${pv.url}" alt="${esc(file.name)}" style="max-width:${UIState.imgZoom === 100 ? '100%' : 'none'};width:${UIState.imgZoom}%;border-radius:8px;">
        </div>`;
    } else if (pv.kind === 'audio') {
      stageHtml = `<div style="padding:3rem 1.5rem;text-align:center;"><div style="font-size:2.4rem;margin-bottom:0.8rem;">🎧</div><audio controls src="${pv.url}" style="width:min(480px,100%);"></audio></div>`;
    } else if (pv.kind === 'video') {
      stageHtml = `<video controls src="${pv.url}" style="width:100%;max-height:66vh;background:#000;"></video>`;
    } else if (pv.kind === 'text') {
      if (UIState.editMode) {
        stageHtml = `
          <div class="cr-btw" style="padding:0.55rem 0.85rem;border-bottom:1px solid var(--cr-bd);">
            <strong style="font-size:0.84rem;">Édition directe</strong>
            <div class="cr-row">
              <button type="button" class="cr-btn cr-btn-sm" id="cr-ed-cancel">Annuler</button>
              <button type="button" class="cr-btn cr-btn-ok cr-btn-sm" id="cr-ed-save">💾 Enregistrer</button>
            </div>
          </div>
          <textarea class="cr-ta" id="cr-ed-ta" style="flex:1;min-height:460px;border:none;border-radius:0;font-family:ui-monospace,monospace;">${esc(UIState.editDraft)}</textarea>`;
      } else {
        stageHtml = file.ext === 'md' || file.ext === 'markdown'
          ? `<div class="cr-doc">${renderMarkdown(pv.text)}</div>`
          : `<pre class="cr-doc" style="margin:0;white-space:pre-wrap;font-family:ui-monospace,monospace;font-size:0.84rem;">${esc(pv.text)}</pre>`;
      }
    } else if (pv.kind === 'csv') {
      const rows = pv.rows || [];
      stageHtml = `<div class="cr-doc" style="padding:0.6rem;">${rows.length ? `<table class="cr-table"><thead><tr>${rows[0].map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p class="cr-mut">CSV vide.</p>'}</div>`;
    } else if (pv.kind === 'html') {
      stageHtml = `<div class="cr-doc">${pv.html}</div>`;
    } else if (pv.kind === 'slides') {
      const deck = pv.deck || [];
      const i = Math.max(0, Math.min(deck.length - 1, UIState.slideIdx));
      const cur = deck[i];
      stageHtml = deck.length ? `
        <div class="cr-btw" style="padding:0.6rem 1rem;border-bottom:1px solid var(--cr-bd);">
          <strong>Diapositive ${i + 1} / ${deck.length}</strong>
          <div class="cr-row">
            <button type="button" class="cr-btn cr-btn-sm" id="cr-sl-prev" ${i <= 0 ? 'disabled' : ''}>←</button>
            <button type="button" class="cr-btn cr-btn-sm" id="cr-sl-next" ${i >= deck.length - 1 ? 'disabled' : ''}>→</button>
          </div>
        </div>
        <div class="cr-slide">${esc(cur.text)}</div>
        ${cur.note ? `<div style="margin:0 1rem 0.7rem;padding:0.6rem 0.85rem;border-radius:10px;background:rgba(245,158,11,0.1);border:1px solid rgba(251,191,36,0.3);font-size:0.82rem;color:#fde68a;"><strong>Notes :</strong> ${esc(cur.note)}</div>` : ''}
        <div class="cr-thumbs">${deck.map((_, idx) => `<button type="button" class="cr-thumb ${idx === i ? 'active' : ''}" data-sl="${idx}">${idx + 1}</button>`).join('')}</div>
      ` : `<div style="padding:2rem;text-align:center;" class="cr-mut">Aucune diapositive lisible.</div>`;
    } else if (pv.kind === 'xlsx') {
      const sheets = pv.sheets || [];
      const idx = Math.max(0, Math.min(sheets.length - 1, UIState.xlsxSheetIdx));
      const sh = sheets[idx];
      stageHtml = `
        <div class="cr-thumbs" style="border-top:none;border-bottom:1px solid var(--cr-bd);">${sheets.map((s, i) => `<button type="button" class="cr-thumb ${i === idx ? 'active' : ''}" data-sh="${i}">${esc(s.name)}</button>`).join('')}</div>
        <div class="cr-doc" style="padding:0.6rem;">${sh?.rows?.length ? `<table class="cr-table"><tbody>${sh.rows.map(r => `<tr>${r.map(c => `<td>${esc(c ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p class="cr-mut">Feuille vide.</p>'}</div>`;
    } else if (pv.kind === 'zip') {
      stageHtml = `<div class="cr-doc"><h3 style="margin-top:0;">Contenu de l'archive (${pv.entries.length})</h3><table class="cr-table"><thead><tr><th>Fichier</th><th>Taille</th></tr></thead><tbody>${pv.entries.slice(0, 150).map(e => `<tr><td>${esc(e.name)}</td><td>${fmtSize(e.size)}</td></tr>`).join('')}</tbody></table></div>`;
    } else {
      stageHtml = `<div style="padding:3rem 1.5rem;text-align:center;"><div style="font-size:2.4rem;margin-bottom:0.6rem;">📦</div><div style="font-weight:700;margin-bottom:0.35rem;">Aperçu non disponible pour .${esc(file.ext || 'fichier')}</div><div class="cr-mut" style="margin-bottom:1rem;">Le fichier est sauvegardé en local. Télécharge-le pour l'ouvrir avec ton application habituelle.</div><button type="button" class="cr-btn cr-btn-pri" id="cr-dl-center">⬇ Télécharger</button></div>`;
    }

    const subChapters = State.chapters.filter(c => c.subjectId === file.subjectId);
    return `
      <div class="cr-btw" style="margin-bottom:0.8rem;">
        <div class="cr-row">
          <button type="button" class="cr-btn cr-btn-sm" id="cr-back">← Retour</button>
          <span class="cr-ext">${esc(file.ext || 'doc')}</span>
          <strong style="font-size:0.98rem;">${esc(file.name)}</strong>
          ${sub ? `<span class="cr-badge cr-b-info" data-edit-sub="${esc(sub.id)}" title="Modifier l'année ou le semestre de cette matière">${esc(sub.year)} • ${esc(shortSem(sub.semester))}</span>` : ''}
          ${ch ? `<span class="cr-badge">${esc(ch.name)}</span>` : ''}
        </div>
        <div class="cr-row">
          ${pv.kind === 'text' && !UIState.editMode ? `<button type="button" class="cr-btn cr-btn-sm" id="cr-ed-start">✎ Modifier</button>` : ''}
          ${pv.url ? `<a class="cr-btn cr-btn-sm" href="${pv.url}" target="_blank" rel="noopener noreferrer">Ouvrir ↗</a>` : ''}
          <button type="button" class="cr-btn cr-btn-sm" id="cr-star">${file.starred ? '★ Favori' : '☆ Favori'}</button>
          <button type="button" class="cr-btn cr-btn-pri cr-btn-sm" id="cr-dl">⬇</button>
          <button type="button" class="cr-btn cr-btn-err cr-btn-sm" id="cr-del-file">Supprimer</button>
        </div>
      </div>
      <div class="cr-viewer-grid">
        <div class="cr-stage">${stageHtml}</div>
        <div class="cr-panel">
          <strong style="font-size:0.86rem;">Classement & Notes</strong>
          <div>
            <label class="cr-lbl">Matière (Année / Semestre)</label>
            <select class="cr-sel" id="cr-move-sub">
              <option value="">Non classé</option>
              ${State.subjects.map(s => `<option value="${esc(s.id)}" ${s.id === file.subjectId ? 'selected' : ''}>${esc(s.name)} (${esc(s.year)} • ${esc(shortSem(s.semester))})</option>`).join('')}
            </select>
          </div>
          ${file.subjectId ? `
            <div>
              <label class="cr-lbl">Chapitre</label>
              <select class="cr-sel" id="cr-move-ch">
                <option value="">Racine matière</option>
                ${subChapters.map(c => `<option value="${esc(c.id)}" ${c.id === file.chapterId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
              </select>
            </div>
          ` : ''}
          <div>
            <label class="cr-lbl">Tags (séparés par des virgules)</label>
            <input type="text" class="cr-in" id="cr-tags" value="${esc((file.tags || []).join(', '))}" placeholder="cours, TD, important…">
          </div>
          <div>
            <label class="cr-lbl">Notes personnelles</label>
            <textarea class="cr-ta" id="cr-notes" style="min-height:150px;" placeholder="Points clés, questions à poser au prof…">${esc(file.notes || '')}</textarea>
          </div>
          <div class="cr-mut" style="font-size:0.74rem;">Taille : ${fmtSize(file.size)} • Ajouté le ${file.addedAt ? new Date(file.addedAt).toLocaleDateString('fr-FR') : '—'}</div>
        </div>
      </div>`;
  }

  function renderDialog() {
    const d = UIState.dialog;
    if (!d) return '';

    if (d.type === 'new-subject' || d.type === 'edit-subject') {
      const isEdit = d.type === 'edit-subject';
      const curYear = d.year || State.currentYear;
      const curSem = d.semester || State.currentSemester;
      return `
        <div class="cr-modal-bg" id="cr-m-bg">
          <div class="cr-modal">
            <h3 style="margin:0 0 0.9rem;">${isEdit ? 'Modifier la matière' : 'Nouvelle matière'}</h3>
            <div style="margin-bottom:0.75rem;">
              <label class="cr-lbl">Nom de la matière</label>
              <input type="text" class="cr-in" id="cr-sub-name" value="${esc(d.name || '')}" placeholder="Ex : Microéconomie, Droit civil…" autofocus>
            </div>
            <div class="cr-g2" style="margin-bottom:0.75rem;">
              <div>
                <label class="cr-lbl">Année universitaire</label>
                <select class="cr-sel" id="cr-sub-year">
                  ${State.years.map(y => `<option value="${esc(y)}" ${y === curYear ? 'selected' : ''}>${esc(y)}</option>`).join('')}
                  <option value="__new__">+ Nouvelle année…</option>
                </select>
                <input type="text" class="cr-in cr-hide" id="cr-sub-year-new" placeholder="Ex : 2027-2028 ou L2" style="margin-top:0.4rem;">
              </div>
              <div>
                <label class="cr-lbl">Semestre / Période</label>
                <select class="cr-sel" id="cr-sub-sem">
                  ${State.semesters.map(s => `<option value="${esc(s)}" ${s === curSem ? 'selected' : ''}>${esc(s)}</option>`).join('')}
                  <option value="__new__">+ Nouveau semestre…</option>
                </select>
                <input type="text" class="cr-in cr-hide" id="cr-sub-sem-new" placeholder="Ex : Semestre 3 ou Annuel" style="margin-top:0.4rem;">
              </div>
            </div>
            <div style="margin-bottom:1rem;">
              <label class="cr-lbl">Couleur</label>
              <div class="cr-row">${COLORS.map(c => `<button type="button" data-col="${c}" style="width:24px;height:24px;border-radius:50%;background:${c};border:2px solid ${(d.color || COLORS[0]) === c ? '#fff' : 'transparent'};cursor:pointer;"></button>`).join('')}</div>
            </div>
            <div class="cr-btw">
              ${isEdit ? `<button type="button" class="cr-btn cr-btn-err cr-btn-sm" id="cr-sub-del">Supprimer</button>` : '<span></span>'}
              <div class="cr-row">
                <button type="button" class="cr-btn cr-btn-sm" id="cr-m-cancel">Annuler</button>
                <button type="button" class="cr-btn cr-btn-pri cr-btn-sm" id="cr-sub-save">${isEdit ? 'Enregistrer' : 'Créer'}</button>
              </div>
            </div>
          </div>
        </div>`;
    }

    if (d.type === 'manage-periods') {
      return `
        <div class="cr-modal-bg" id="cr-m-bg">
          <div class="cr-modal">
            <h3 style="margin:0 0 0.35rem;">Gérer les années & semestres</h3>
            <p class="cr-mut" style="margin:0 0 0.95rem;">Renommer une année ou un semestre met automatiquement à jour toutes les matières associées.</p>

            <div style="padding:0.7rem 0.85rem;border-radius:11px;background:var(--cr-alt);border:1px solid var(--cr-bd);margin-bottom:1rem;">
              <strong style="font-size:0.84rem;display:block;margin-bottom:0.5rem;">Période active par défaut (nouvelles matières)</strong>
              <div class="cr-g2">
                <div>
                  <label class="cr-lbl">Année active</label>
                  <select class="cr-sel" id="cr-def-year">${State.years.map(y => `<option value="${esc(y)}" ${y === State.currentYear ? 'selected' : ''}>${esc(y)}</option>`).join('')}</select>
                </div>
                <div>
                  <label class="cr-lbl">Semestre actif</label>
                  <select class="cr-sel" id="cr-def-sem">${State.semesters.map(s => `<option value="${esc(s)}" ${s === State.currentSemester ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
                </div>
              </div>
            </div>

            <div style="margin-bottom:1rem;">
              <strong style="font-size:0.85rem;display:block;margin-bottom:0.5rem;">Années universitaires</strong>
              ${State.years.map((y, idx) => {
                const cnt = State.subjects.filter(s => s.year === y).length;
                return `
                  <div class="cr-mgr-row">
                    <input type="text" class="cr-in" data-y-in="${idx}" value="${esc(y)}">
                    <span class="cr-badge" title="Matières rattachées">${cnt}</span>
                    <button type="button" class="cr-btn cr-btn-sm" data-y-ren="${idx}">Renommer</button>
                    <button type="button" class="cr-btn cr-btn-err cr-btn-sm" data-y-del="${idx}" ${State.years.length <= 1 ? 'disabled' : ''}>✕</button>
                  </div>`;
              }).join('')}
              <div class="cr-mgr-row" style="margin-top:0.55rem;">
                <input type="text" class="cr-in" id="cr-add-year-in" placeholder="Ajouter une année (ex : 2027-2028, L2…)">
                <button type="button" class="cr-btn cr-btn-ok cr-btn-sm" id="cr-add-year-btn">+ Ajouter</button>
              </div>
            </div>

            <div style="margin-bottom:1rem;">
              <strong style="font-size:0.85rem;display:block;margin-bottom:0.5rem;">Semestres / Périodes</strong>
              ${State.semesters.map((s, idx) => {
                const cnt = State.subjects.filter(x => x.semester === s).length;
                return `
                  <div class="cr-mgr-row">
                    <input type="text" class="cr-in" data-s-in="${idx}" value="${esc(s)}">
                    <span class="cr-badge" title="Matières rattachées">${cnt}</span>
                    <button type="button" class="cr-btn cr-btn-sm" data-s-ren="${idx}">Renommer</button>
                    <button type="button" class="cr-btn cr-btn-err cr-btn-sm" data-s-del="${idx}" ${State.semesters.length <= 1 ? 'disabled' : ''}>✕</button>
                  </div>`;
              }).join('')}
              <div class="cr-mgr-row" style="margin-top:0.55rem;">
                <input type="text" class="cr-in" id="cr-add-sem-in" placeholder="Ajouter un semestre (ex : Semestre 3, Annuel…)">
                <button type="button" class="cr-btn cr-btn-ok cr-btn-sm" id="cr-add-sem-btn">+ Ajouter</button>
              </div>
            </div>

            <div class="cr-row" style="justify-content:flex-end;">
              <button type="button" class="cr-btn cr-btn-pri btn-sm" id="cr-m-cancel">Fermer</button>
            </div>
          </div>
        </div>`;
    }

    if (d.type === 'new-chapter') {
      return `
        <div class="cr-modal-bg" id="cr-m-bg">
          <div class="cr-modal">
            <h3 style="margin:0 0 0.85rem;">Nouveau chapitre</h3>
            <label class="cr-lbl">Nom du chapitre</label>
            <input type="text" class="cr-in" id="cr-ch-name" placeholder="Ex : Chapitre 2 — Élasticités" autofocus style="margin-bottom:0.9rem;">
            <div class="cr-row" style="justify-content:flex-end;">
              <button type="button" class="cr-btn cr-btn-sm" id="cr-m-cancel">Annuler</button>
              <button type="button" class="cr-btn cr-btn-pri cr-btn-sm" id="cr-ch-save">Créer</button>
            </div>
          </div>
        </div>`;
    }

    if (d.type === 'new-note') {
      return `
        <div class="cr-modal-bg" id="cr-m-bg">
          <div class="cr-modal">
            <h3 style="margin:0 0 0.85rem;">Nouvelle fiche Markdown</h3>
            <label class="cr-lbl">Titre du fichier</label>
            <input type="text" class="cr-in" id="cr-note-name" placeholder="Ex : Fiche_Chapitre1" autofocus style="margin-bottom:0.9rem;">
            <div class="cr-row" style="justify-content:flex-end;">
              <button type="button" class="cr-btn cr-btn-sm" id="cr-m-cancel">Annuler</button>
              <button type="button" class="cr-btn cr-btn-pri cr-btn-sm" id="cr-note-save">Créer et éditer</button>
            </div>
          </div>
        </div>`;
    }
    return '';
  }

  function render() {
    if (!Host.mounted || !Host.rootEl) return;
    const visSubs = visibleSubjects();
    const files = filteredFiles();
    const selFile = UIState.selectedFileId ? State.files.find(f => f.id === UIState.selectedFileId) : null;
    const activeSub = (UIState.selectedSubjectId !== 'ALL' && UIState.selectedSubjectId !== 'UNSORTED')
      ? State.subjects.find(s => s.id === UIState.selectedSubjectId) : null;
    const unsortedCnt = State.files.filter(f => !f.subjectId).length;

    let html = `
      <div class="cr-card">
        <div class="cr-btw">
          <div class="cr-row">
            <select class="cr-sel" id="cr-f-year" style="width:auto;min-height:32px;font-weight:600;" title="Filtrer par année universitaire">
              <option value="ALL" ${UIState.filterYear === 'ALL' ? 'selected' : ''}>Toutes les années</option>
              ${State.years.map(y => `<option value="${esc(y)}" ${UIState.filterYear === y ? 'selected' : ''}>Année ${esc(y)}</option>`).join('')}
            </select>
            <select class="cr-sel" id="cr-f-sem" style="width:auto;min-height:32px;font-weight:600;" title="Filtrer par semestre">
              <option value="ALL" ${UIState.filterSemester === 'ALL' ? 'selected' : ''}>Tous les semestres</option>
              ${State.semesters.map(s => `<option value="${esc(s)}" ${UIState.filterSemester === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
            </select>
            <button type="button" class="cr-btn cr-btn-sm" id="cr-btn-periods">⚙ Années / Semestres</button>
          </div>
          <div class="cr-row">
            <button type="button" class="cr-btn cr-btn-sm" id="cr-btn-new-sub">+ Matière</button>
            <button type="button" class="cr-btn cr-btn-sm" id="cr-btn-new-note">+ Fiche</button>
            <label class="cr-btn cr-btn-pri cr-btn-sm">
              + Importer fichiers
              <input type="file" id="cr-file-in" multiple class="cr-hide">
            </label>
            ${State.subjects.length === 0 && State.files.length === 0 ? `<button type="button" class="cr-btn cr-btn-sm" id="cr-btn-demo">Démo</button>` : ''}
          </div>
        </div>
      </div>

      <div class="cr-layout">
        <aside class="cr-side">
          <div class="cr-nav-item ${UIState.selectedSubjectId === 'ALL' && !UIState.onlyStarred ? 'active' : ''}" data-sel-sub="ALL">
            <span>📁 Tous les cours</span>
            <span class="cr-badge">${State.files.length}</span>
          </div>
          <div class="cr-nav-item ${UIState.onlyStarred ? 'active' : ''}" id="cr-f-star">
            <span>★ Favoris</span>
            <span class="cr-badge">${State.files.filter(f => f.starred).length}</span>
          </div>
          ${unsortedCnt > 0 ? `
            <div class="cr-nav-item ${UIState.selectedSubjectId === 'UNSORTED' ? 'active' : ''}" data-sel-sub="UNSORTED">
              <span>📥 Non classés</span>
              <span class="cr-badge">${unsortedCnt}</span>
            </div>` : ''}

          <div class="cr-btw" style="margin:0.85rem 0 0.35rem;padding:0 0.25rem;">
            <span class="cr-mut" style="font-size:0.7rem;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;">Matières (${visSubs.length})</span>
            <span class="cr-mut" style="font-size:0.69rem;">${esc(UIState.filterYear === 'ALL' ? State.currentYear : UIState.filterYear)}</span>
          </div>

          ${visSubs.length === 0 ? `<div class="cr-mut" style="padding:0.5rem 0.3rem;font-size:0.78rem;">Aucune matière pour cette année / ce semestre.</div>` : ''}
          ${visSubs.map(s => {
            const cnt = State.files.filter(f => f.subjectId === s.id).length;
            const chs = State.chapters.filter(c => c.subjectId === s.id);
            const isSel = UIState.selectedSubjectId === s.id;
            return `
              <div class="cr-nav-item ${isSel && UIState.selectedChapterId === 'ALL' ? 'active' : ''}" data-sel-sub="${esc(s.id)}">
                <div style="display:flex;align-items:center;gap:0.48rem;min-width:0;flex:1;">
                  <span class="cr-dot" style="background:${esc(s.color)};"></span>
                  <div style="min-width:0;">
                    <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(s.name)}</div>
                    <span class="cr-sub-meta">${esc(s.year)} • ${esc(shortSem(s.semester))}</span>
                  </div>
                </div>
                <div class="cr-sub-acts">
                  <span class="cr-badge" style="padding:0.08rem 0.38rem;">${cnt}</span>
                  <button type="button" class="cr-icon-btn" data-edit-sub="${esc(s.id)}" title="Modifier nom, année ou semestre">✎</button>
                  <button type="button" class="cr-icon-btn" data-add-ch="${esc(s.id)}" title="Ajouter un chapitre">+</button>
                </div>
              </div>
              ${isSel || chs.length > 0 ? `
                <div class="cr-ch-list ${chs.length === 0 ? 'cr-hide' : ''}">
                  ${chs.map(c => `
                    <div class="cr-ch-item ${UIState.selectedChapterId === c.id ? 'active' : ''}" data-sel-ch="${esc(c.id)}" data-ch-sub="${esc(s.id)}">
                      <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">› ${esc(c.name)}</span>
                      <button type="button" class="cr-icon-btn" data-del-ch="${esc(c.id)}" title="Supprimer chapitre">✕</button>
                    </div>`).join('')}
                </div>` : ''}
            `;
          }).join('')}
        </aside>

        <section class="cr-main">
          ${selFile ? renderViewer(selFile) : `
            ${activeSub ? `
              <div class="cr-btw" style="margin-bottom:0.8rem;padding-bottom:0.7rem;border-bottom:1px solid var(--cr-bd);">
                <div class="cr-row">
                  <span class="cr-dot" style="background:${esc(activeSub.color)};width:12px;height:12px;"></span>
                  <strong style="font-size:1.05rem;">${esc(activeSub.name)}</strong>
                  <span class="cr-badge cr-b-info" data-edit-sub="${esc(activeSub.id)}" title="Cliquer pour changer l'année">${esc(activeSub.year)} ✎</span>
                  <span class="cr-badge cr-b-info" data-edit-sub="${esc(activeSub.id)}" title="Cliquer pour changer le semestre">${esc(activeSub.semester)} ✎</span>
                </div>
                <div class="cr-row">
                  <button type="button" class="cr-btn cr-btn-sm" data-add-ch="${esc(activeSub.id)}">+ Chapitre</button>
                  <button type="button" class="cr-btn cr-btn-sm" data-edit-sub="${esc(activeSub.id)}">✎ Modifier matière / période</button>
                </div>
              </div>
            ` : ''}

            <div class="cr-btw" style="margin-bottom:0.75rem;">
              <input type="text" class="cr-in" id="cr-search" value="${esc(UIState.search)}" placeholder="Rechercher un fichier, un tag ou une note…" style="max-width:360px;">
              <span class="cr-mut">${files.length} document${files.length > 1 ? 's' : ''}</span>
            </div>

            <div class="cr-drop" id="cr-dz">
              <div style="font-weight:700;font-size:0.88rem;margin-bottom:0.2rem;">Glisse-dépose n'importe quel fichier ici</div>
              <div class="cr-mut">PDF, PowerPoint (.pptx/.odp), Word (.docx/.odt), Excel (.xlsx/.csv), Markdown/Code, Images, Audio, Vidéo, ZIP…</div>
            </div>

            ${files.length === 0 ? `
              <div style="text-align:center;padding:2rem 1rem;" class="cr-mut">
                Aucun document dans cette sélection. Importe un fichier ou clique sur <strong>Démo</strong>.
              </div>
            ` : `
              <div class="cr-files">
                ${files.map(f => {
                  const s = State.subjects.find(x => x.id === f.subjectId);
                  return `
                    <div class="cr-file" data-open-f="${esc(f.id)}">
                      <div class="cr-btw">
                        <span class="cr-ext">${esc(f.ext || 'doc')}</span>
                        <span class="cr-mut" style="font-size:0.72rem;">${f.starred ? '★ ' : ''}${fmtSize(f.size)}</span>
                      </div>
                      <div class="cr-file-name">${esc(f.name)}</div>
                      <div class="cr-row" style="gap:0.3rem;margin-top:auto;">
                        ${s ? `<span class="cr-badge" style="border-color:${esc(s.color)}55;color:${esc(s.color)};">${esc(s.name)}</span><span class="cr-badge">${esc(s.year)} • ${esc(shortSem(s.semester))}</span>` : `<span class="cr-badge">Non classé</span>`}
                      </div>
                    </div>`;
                }).join('')}
              </div>
            `}
          `}
        </section>
      </div>
      ${renderDialog()}
      ${UIState.localToast ? `<div id="cr-local-toast" class="cr-toast-in">${esc(UIState.localToast)}</div>` : ''}
    `;

    Host.rootEl.innerHTML = html;
    bindEvents(selFile);
  }

  function bindEvents(selFile) {
    const r = Host.rootEl;
    if (!r) return;

    // Filtres Année / Semestre
    r.querySelector('#cr-f-year')?.addEventListener('change', (e) => {
      UIState.filterYear = e.target.value;
      if (e.target.value !== 'ALL') { State.currentYear = e.target.value; Storage.saveMeta(); }
      if (UIState.selectedSubjectId !== 'ALL' && UIState.selectedSubjectId !== 'UNSORTED') {
        const s = State.subjects.find(x => x.id === UIState.selectedSubjectId);
        if (s && UIState.filterYear !== 'ALL' && s.year !== UIState.filterYear) {
          UIState.selectedSubjectId = 'ALL'; UIState.selectedChapterId = 'ALL';
        }
      }
      UIState.selectedFileId = null;
      render();
    });

    r.querySelector('#cr-f-sem')?.addEventListener('change', (e) => {
      UIState.filterSemester = e.target.value;
      if (e.target.value !== 'ALL') { State.currentSemester = e.target.value; Storage.saveMeta(); }
      if (UIState.selectedSubjectId !== 'ALL' && UIState.selectedSubjectId !== 'UNSORTED') {
        const s = State.subjects.find(x => x.id === UIState.selectedSubjectId);
        if (s && UIState.filterSemester !== 'ALL' && s.semester !== UIState.filterSemester) {
          UIState.selectedSubjectId = 'ALL'; UIState.selectedChapterId = 'ALL';
        }
      }
      UIState.selectedFileId = null;
      render();
    });

    r.querySelector('#cr-btn-periods')?.addEventListener('click', () => { UIState.dialog = { type: 'manage-periods' }; render(); });
    r.querySelector('#cr-btn-new-sub')?.addEventListener('click', () => {
      UIState.dialog = {
        type: 'new-subject',
        year: UIState.filterYear !== 'ALL' ? UIState.filterYear : State.currentYear,
        semester: UIState.filterSemester !== 'ALL' ? UIState.filterSemester : State.currentSemester,
        color: COLORS[State.subjects.length % COLORS.length]
      };
      render();
    });
    r.querySelector('#cr-btn-new-note')?.addEventListener('click', () => { UIState.dialog = { type: 'new-note' }; render(); });
    r.querySelector('#cr-btn-demo')?.addEventListener('click', loadDemo);
    r.querySelector('#cr-file-in')?.addEventListener('change', (e) => importFileList(e.target.files));

    // Sidebar
    r.querySelector('#cr-f-star')?.addEventListener('click', () => { UIState.onlyStarred = !UIState.onlyStarred; UIState.selectedFileId = null; render(); });
    r.querySelectorAll('[data-sel-sub]').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        UIState.selectedSubjectId = el.dataset.selSub;
        UIState.selectedChapterId = 'ALL';
        UIState.onlyStarred = false;
        UIState.selectedFileId = null;
        render();
      });
    });
    r.querySelectorAll('[data-edit-sub]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const s = State.subjects.find(x => x.id === btn.dataset.editSub);
        if (!s) return;
        UIState.dialog = { type: 'edit-subject', id: s.id, name: s.name, year: s.year, semester: s.semester, color: s.color };
        render();
      });
    });
    r.querySelectorAll('[data-add-ch]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        UIState.dialog = { type: 'new-chapter', subjectId: btn.dataset.addCh };
        render();
      });
    });
    r.querySelectorAll('[data-sel-ch]').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        UIState.selectedSubjectId = el.dataset.chSub;
        UIState.selectedChapterId = el.dataset.selCh;
        UIState.selectedFileId = null;
        render();
      });
    });
    r.querySelectorAll('[data-del-ch]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const cid = btn.dataset.delCh;
        if (!confirm('Supprimer ce chapitre ? (Les fichiers seront déplacés à la racine de la matière.)')) return;
        State.chapters = State.chapters.filter(c => c.id !== cid);
        State.files.forEach(f => { if (f.chapterId === cid) f.chapterId = null; });
        if (UIState.selectedChapterId === cid) UIState.selectedChapterId = 'ALL';
        await Storage.saveMeta();
        render();
      });
    });

    // Search + Dropzone + Fichiers
    const searchEl = r.querySelector('#cr-search');
    searchEl?.addEventListener('input', (e) => {
      const p = e.target.selectionStart;
      UIState.search = e.target.value;
      render();
      const next = Host.rootEl?.querySelector('#cr-search');
      if (next) { next.focus(); try { next.setSelectionRange(p, p); } catch {} }
    });
    const dz = r.querySelector('#cr-dz');
    if (dz) {
      dz.ondragover = (e) => { e.preventDefault(); dz.classList.add('drag'); };
      dz.ondragleave = () => dz.classList.remove('drag');
      dz.ondrop = (e) => { e.preventDefault(); dz.classList.remove('drag'); importFileList(e.dataTransfer?.files); };
    }
    r.querySelectorAll('[data-open-f]').forEach(el => el.addEventListener('click', () => openFile(el.dataset.openF)));

    // Lecteur
    if (selFile) {
      r.querySelector('#cr-back')?.addEventListener('click', () => { UIState.selectedFileId = null; UIState.editMode = false; render(); });
      r.querySelector('#cr-dl')?.addEventListener('click', () => downloadFile(selFile));
      r.querySelector('#cr-dl-center')?.addEventListener('click', () => downloadFile(selFile));
      r.querySelector('#cr-star')?.addEventListener('click', async () => { selFile.starred = !selFile.starred; await Storage.saveMeta(); render(); });
      r.querySelector('#cr-del-file')?.addEventListener('click', async () => {
        if (!confirm(`Supprimer « ${selFile.name} » ?`)) return;
        await Storage.deleteBlob(selFile.id);
        State.files = State.files.filter(f => f.id !== selFile.id);
        UIState.selectedFileId = null;
        await Storage.saveMeta();
        render();
      });
      r.querySelector('#cr-move-sub')?.addEventListener('change', async (e) => { selFile.subjectId = e.target.value || null; selFile.chapterId = null; await Storage.saveMeta(); render(); });
      r.querySelector('#cr-move-ch')?.addEventListener('change', async (e) => { selFile.chapterId = e.target.value || null; await Storage.saveMeta(); render(); });
      r.querySelector('#cr-tags')?.addEventListener('change', async (e) => {
        selFile.tags = e.target.value.split(',').map(t => t.trim()).filter(Boolean);
        await Storage.saveMeta();
      });
      r.querySelector('#cr-notes')?.addEventListener('input', (e) => {
        selFile.notes = e.target.value;
        clearTimeout(Host.notesTimer);
        Host.notesTimer = setTimeout(() => Storage.saveMeta(), 400);
      });

      // Zoom image
      r.querySelector('#cr-z-in')?.addEventListener('click', () => { UIState.imgZoom = Math.min(300, UIState.imgZoom + 25); render(); });
      r.querySelector('#cr-z-out')?.addEventListener('click', () => { UIState.imgZoom = Math.max(40, UIState.imgZoom - 25); render(); });
      r.querySelector('#cr-z-rst')?.addEventListener('click', () => { UIState.imgZoom = 100; render(); });

      // Slides / XLSX
      r.querySelector('#cr-sl-prev')?.addEventListener('click', () => { UIState.slideIdx = Math.max(0, UIState.slideIdx - 1); render(); });
      r.querySelector('#cr-sl-next')?.addEventListener('click', () => { UIState.slideIdx++; render(); });
      r.querySelectorAll('[data-sl]').forEach(b => b.addEventListener('click', () => { UIState.slideIdx = Number(b.dataset.sl); render(); }));
      r.querySelectorAll('[data-sh]').forEach(b => b.addEventListener('click', () => { UIState.xlsxSheetIdx = Number(b.dataset.sh); render(); }));

      // Édition texte / Markdown
      r.querySelector('#cr-ed-start')?.addEventListener('click', () => { UIState.editDraft = Host.previewCache.data?.text || ''; UIState.editMode = true; render(); });
      r.querySelector('#cr-ed-cancel')?.addEventListener('click', () => { UIState.editMode = false; render(); });
      r.querySelector('#cr-ed-ta')?.addEventListener('input', (e) => { UIState.editDraft = e.target.value; });
      r.querySelector('#cr-ed-save')?.addEventListener('click', async () => {
        const blob = new Blob([UIState.editDraft], { type: selFile.mime || 'text/plain;charset=utf-8' });
        await Storage.putBlob(selFile.id, blob);
        selFile.size = blob.size;
        Host.previewCache = { fileId: selFile.id, size: blob.size, data: { kind: 'text', text: UIState.editDraft } };
        UIState.editMode = false;
        await Storage.saveMeta();
        notify('Modifications enregistrées.', 'ok');
        render();
      });
    }

    // Modales
    r.querySelector('#cr-m-cancel')?.addEventListener('click', () => { UIState.dialog = null; render(); });
    r.querySelector('#cr-m-bg')?.addEventListener('click', (e) => { if (e.target.id === 'cr-m-bg') { UIState.dialog = null; render(); } });

    const dlg = UIState.dialog;
    if (dlg && (dlg.type === 'new-subject' || dlg.type === 'edit-subject')) {
      r.querySelectorAll('[data-col]').forEach(b => b.addEventListener('click', () => { dlg.color = b.dataset.col; dlg.name = r.querySelector('#cr-sub-name')?.value || dlg.name; render(); }));
      r.querySelector('#cr-sub-year')?.addEventListener('change', (e) => {
        r.querySelector('#cr-sub-year-new')?.classList.toggle('cr-hide', e.target.value !== '__new__');
      });
      r.querySelector('#cr-sub-sem')?.addEventListener('change', (e) => {
        r.querySelector('#cr-sub-sem-new')?.classList.toggle('cr-hide', e.target.value !== '__new__');
      });
      r.querySelector('#cr-sub-save')?.addEventListener('click', async () => {
        const name = (r.querySelector('#cr-sub-name')?.value || '').trim();
        if (!name) return;
        let year = r.querySelector('#cr-sub-year')?.value || State.currentYear;
        if (year === '__new__') {
          year = (r.querySelector('#cr-sub-year-new')?.value || '').trim();
          if (!year) { notify('Indique le nom de la nouvelle année.', 'error'); return; }
          if (!State.years.includes(year)) State.years.push(year);
        }
        let semester = r.querySelector('#cr-sub-sem')?.value || State.currentSemester;
        if (semester === '__new__') {
          semester = (r.querySelector('#cr-sub-sem-new')?.value || '').trim();
          if (!semester) { notify('Indique le nom du nouveau semestre.', 'error'); return; }
          if (!State.semesters.includes(semester)) State.semesters.push(semester);
        }
        if (dlg.type === 'edit-subject') {
          const s = State.subjects.find(x => x.id === dlg.id);
          if (s) { s.name = name; s.year = year; s.semester = semester; s.color = dlg.color || s.color; }
          if (UIState.filterYear !== 'ALL' && UIState.filterYear !== year) UIState.filterYear = year;
          if (UIState.filterSemester !== 'ALL' && UIState.filterSemester !== semester) UIState.filterSemester = semester;
          notify(`Matière « ${name} » mise à jour (${year} • ${semester}).`, 'ok');
        } else {
          const s = { id: uid('sub'), name, year, semester, color: dlg.color || COLORS[0] };
          State.subjects.push(s);
          UIState.selectedSubjectId = s.id;
          notify(`Matière « ${name} » ajoutée (${year} • ${semester}).`, 'ok');
        }
        UIState.dialog = null;
        await Storage.saveMeta();
        render();
      });
      r.querySelector('#cr-sub-del')?.addEventListener('click', async () => {
        if (!confirm(`Supprimer la matière « ${dlg.name} » ? (Les fichiers deviendront "Non classés".)`)) return;
        State.subjects = State.subjects.filter(s => s.id !== dlg.id);
        State.chapters = State.chapters.filter(c => c.subjectId !== dlg.id);
        State.files.forEach(f => { if (f.subjectId === dlg.id) { f.subjectId = null; f.chapterId = null; } });
        if (UIState.selectedSubjectId === dlg.id) { UIState.selectedSubjectId = 'ALL'; UIState.selectedChapterId = 'ALL'; }
        UIState.dialog = null;
        await Storage.saveMeta();
        render();
      });
    }

    if (dlg && dlg.type === 'manage-periods') {
      r.querySelector('#cr-def-year')?.addEventListener('change', async (e) => { State.currentYear = e.target.value; await Storage.saveMeta(); notify(`Année active : ${State.currentYear}`, 'ok'); });
      r.querySelector('#cr-def-sem')?.addEventListener('change', async (e) => { State.currentSemester = e.target.value; await Storage.saveMeta(); notify(`Semestre actif : ${State.currentSemester}`, 'ok'); });

      r.querySelector('#cr-add-year-btn')?.addEventListener('click', async () => {
        const val = (r.querySelector('#cr-add-year-in')?.value || '').trim();
        if (!val || State.years.includes(val)) return;
        State.years.push(val);
        await Storage.saveMeta();
        notify(`Année « ${val} » ajoutée.`, 'ok');
        render();
      });
      r.querySelectorAll('[data-y-ren]').forEach(btn => btn.addEventListener('click', async () => {
        const idx = Number(btn.dataset.yRen);
        const oldVal = State.years[idx];
        const newVal = (r.querySelector(`[data-y-in="${idx}"]`)?.value || '').trim();
        if (!newVal || newVal === oldVal) return;
        if (State.years.includes(newVal)) { notify('Cette année existe déjà.', 'error'); return; }
        State.years[idx] = newVal;
        State.subjects.forEach(s => { if (s.year === oldVal) s.year = newVal; });
        if (State.currentYear === oldVal) State.currentYear = newVal;
        if (UIState.filterYear === oldVal) UIState.filterYear = newVal;
        await Storage.saveMeta();
        notify(`Année renommée : ${oldVal} → ${newVal}`, 'ok');
        render();
      }));
      r.querySelectorAll('[data-y-del]').forEach(btn => btn.addEventListener('click', async () => {
        if (State.years.length <= 1) return;
        const idx = Number(btn.dataset.yDel);
        const target = State.years[idx];
        const fallback = State.years.find((_, i) => i !== idx);
        const cnt = State.subjects.filter(s => s.year === target).length;
        if (!confirm(`Supprimer l'année « ${target} » ?${cnt ? ` Ses ${cnt} matière(s) seront déplacées vers « ${fallback} ».` : ''}`)) return;
        State.subjects.forEach(s => { if (s.year === target) s.year = fallback; });
        State.years.splice(idx, 1);
        if (State.currentYear === target) State.currentYear = fallback;
        if (UIState.filterYear === target) UIState.filterYear = 'ALL';
        await Storage.saveMeta();
        render();
      }));

      r.querySelector('#cr-add-sem-btn')?.addEventListener('click', async () => {
        const val = (r.querySelector('#cr-add-sem-in')?.value || '').trim();
        if (!val || State.semesters.includes(val)) return;
        State.semesters.push(val);
        await Storage.saveMeta();
        notify(`Semestre « ${val} » ajouté.`, 'ok');
        render();
      });
      r.querySelectorAll('[data-s-ren]').forEach(btn => btn.addEventListener('click', async () => {
        const idx = Number(btn.dataset.sRen);
        const oldVal = State.semesters[idx];
        const newVal = (r.querySelector(`[data-s-in="${idx}"]`)?.value || '').trim();
        if (!newVal || newVal === oldVal) return;
        if (State.semesters.includes(newVal)) { notify('Ce semestre existe déjà.', 'error'); return; }
        State.semesters[idx] = newVal;
        State.subjects.forEach(s => { if (s.semester === oldVal) s.semester = newVal; });
        if (State.currentSemester === oldVal) State.currentSemester = newVal;
        if (UIState.filterSemester === oldVal) UIState.filterSemester = newVal;
        await Storage.saveMeta();
        notify(`Semestre renommé : ${oldVal} → ${newVal}`, 'ok');
        render();
      }));
      r.querySelectorAll('[data-s-del]').forEach(btn => btn.addEventListener('click', async () => {
        if (State.semesters.length <= 1) return;
        const idx = Number(btn.dataset.sDel);
        const target = State.semesters[idx];
        const fallback = State.semesters.find((_, i) => i !== idx);
        const cnt = State.subjects.filter(s => s.semester === target).length;
        if (!confirm(`Supprimer le semestre « ${target} » ?${cnt ? ` Ses ${cnt} matière(s) seront déplacées vers « ${fallback} ».` : ''}`)) return;
        State.subjects.forEach(s => { if (s.semester === target) s.semester = fallback; });
        State.semesters.splice(idx, 1);
        if (State.currentSemester === target) State.currentSemester = fallback;
        if (UIState.filterSemester === target) UIState.filterSemester = 'ALL';
        await Storage.saveMeta();
        render();
      }));
    }

    if (dlg && dlg.type === 'new-chapter') {
      r.querySelector('#cr-ch-save')?.addEventListener('click', async () => {
        const name = (r.querySelector('#cr-ch-name')?.value || '').trim();
        if (!name) return;
        State.chapters.push({ id: uid('ch'), subjectId: dlg.subjectId, name });
        UIState.dialog = null;
        await Storage.saveMeta();
        render();
      });
    }

    if (dlg && dlg.type === 'new-note') {
      r.querySelector('#cr-note-save')?.addEventListener('click', async () => {
        let name = (r.querySelector('#cr-note-name')?.value || '').trim() || 'Nouvelle_fiche';
        if (!name.toLowerCase().endsWith('.md')) name += '.md';
        const id = uid('f');
        const initTxt = `# ${name.replace(/\.md$/i, '').replace(/_/g, ' ')}\n\n`;
        const blob = new Blob([initTxt], { type: 'text/markdown;charset=utf-8' });
        await Storage.putBlob(id, blob);
        const subId = (UIState.selectedSubjectId !== 'ALL' && UIState.selectedSubjectId !== 'UNSORTED') ? UIState.selectedSubjectId : null;
        const chId = UIState.selectedChapterId !== 'ALL' ? UIState.selectedChapterId : null;
        State.files.unshift({ id, subjectId: subId, chapterId: chId, name, ext: 'md', mime: 'text/markdown', size: blob.size, category: 'text', tags: ['fiche'], notes: '', starred: false, addedAt: new Date().toISOString(), lastOpenedAt: null });
        UIState.dialog = null;
        await Storage.saveMeta();
        await openFile(id);
        UIState.editDraft = initTxt;
        UIState.editMode = true;
        render();
      });
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Escape' && UIState.dialog) { UIState.dialog = null; render(); return; }
    if (UIState.selectedFileId && Host.previewCache.data?.kind === 'slides' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      if (e.key === 'ArrowRight') { UIState.slideIdx = Math.min(Host.previewCache.data.deck.length - 1, UIState.slideIdx + 1); render(); }
      if (e.key === 'ArrowLeft') { UIState.slideIdx = Math.max(0, UIState.slideIdx - 1); render(); }
    }
  }

  const CoursesModule = {
    async initSilent() {
      if (!Host.initialized) { await Storage.init(); Host.initialized = true; }
      return this.getSummary();
    },

    async mount(target, options = {}) {
      const container = typeof target === 'string' ? document.querySelector(target) : target;
      if (!container) throw new Error('CoursesModule.mount : conteneur introuvable.');
      injectStyles();
      Host.options = { ...Host.options, ...options };
      Host.container = container;
      if (!Host.initialized) { await Storage.init(); Host.initialized = true; }
      container.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'cr-mod';
      container.appendChild(wrap);
      Host.rootEl = wrap;
      Host.mounted = true;
      window.addEventListener('keydown', onKeyDown);
      render();
      return this;
    },

    unmount() {
      window.removeEventListener('keydown', onKeyDown);
      clearTimeout(Host.notesTimer);
      if (Host.objectUrl) { URL.revokeObjectURL(Host.objectUrl); Host.objectUrl = null; }
      if (Host.container) Host.container.innerHTML = '';
      Host.rootEl = null;
      Host.mounted = false;
    },

    getSummary() {
      const bytes = State.files.reduce((sum, f) => sum + (Number(f.size) || 0), 0);
      return {
        filesCount: State.files.length,
        subjectsCount: State.subjects.length,
        totalSizeLabel: fmtSize(bytes),
        currentYear: State.currentYear,
        currentSemester: State.currentSemester
      };
    },

    getPayload() {
      return {
        years: State.years,
        semesters: State.semesters,
        currentYear: State.currentYear,
        currentSemester: State.currentSemester,
        subjects: State.subjects,
        chapters: State.chapters,
        files: State.files
      };
    },

    async loadPayload(data, { merge = true } = {}) {
      if (!data) return;
      if (!Host.initialized) { await Storage.init(); Host.initialized = true; }
      if (!merge) {
        if (Array.isArray(data.years)) State.years = data.years;
        if (Array.isArray(data.semesters)) State.semesters = data.semesters;
        if (data.currentYear) State.currentYear = data.currentYear;
        if (data.currentSemester) State.currentSemester = data.currentSemester;
        State.subjects = Array.isArray(data.subjects) ? data.subjects : [];
        State.chapters = Array.isArray(data.chapters) ? data.chapters : [];
        State.files = Array.isArray(data.files) ? data.files : [];
      } else {
        const mergeById = (cur, inc) => {
          const map = new Map(cur.map(x => [x.id, x]));
          for (const it of (inc || [])) map.set(it.id, { ...(map.get(it.id) || {}), ...it });
          return Array.from(map.values());
        };
        if (Array.isArray(data.years)) State.years = Array.from(new Set([...State.years, ...data.years]));
        if (Array.isArray(data.semesters)) State.semesters = Array.from(new Set([...State.semesters, ...data.semesters]));
        if (data.currentYear) State.currentYear = data.currentYear;
        if (data.currentSemester) State.currentSemester = data.currentSemester;
        State.subjects = mergeById(State.subjects, data.subjects);
        State.chapters = mergeById(State.chapters, data.chapters);
        State.files = mergeById(State.files, data.files);
      }
      normalizeState();
      await Storage.saveMeta();
      if (Host.mounted) render();
    }
  };

  global.CoursesModule = CoursesModule;
})(window);
