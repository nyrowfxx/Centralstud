/**
 * EDTModule — Module Emploi du temps ENT (Live .ics + Local-First)
 * API publique (window.EDTModule) :
 *   - mount(target, options)
 *   - unmount()
 *   - refreshNow()
 *   - getSummary()
 */
(function (global) {
  'use strict';

  const STYLE_ID = 'edt-module-styles';
  const MODULE_CSS = `
    .edt-mod {
      --edt-surface: rgba(16, 25, 41, 0.65);
      --edt-surface-alt: rgba(10, 17, 30, 0.62);
      --edt-solid: #111b2c;
      --edt-border: rgba(148, 179, 214, 0.16);
      --edt-border-glow: rgba(56, 189, 248, 0.42);
      --edt-text: #eef4fc;
      --edt-text-sec: #b8c7dc;
      --edt-muted: #7f94b0;
      --edt-primary: #38bdf8;
      --edt-primary-soft: rgba(56, 189, 248, 0.14);
      --edt-grad: linear-gradient(135deg, #4b8bff 0%, #2563eb 100%);
      --edt-ok: #34d399;
      --edt-ok-bg: rgba(16, 185, 129, 0.14);
      --edt-warn: #fbbf24;
      --edt-warn-bg: rgba(245, 158, 11, 0.14);
      --edt-err: #fb7185;
      --edt-err-bg: rgba(244, 63, 94, 0.14);
      color: var(--edt-text);
      font-family: inherit;
    }
    .edt-mod * { box-sizing: border-box; }
    .edt-card {
      background: var(--edt-surface);
      backdrop-filter: blur(16px);
      border: 1px solid var(--edt-border);
      border-radius: 16px;
      padding: 1.15rem 1.25rem;
      margin-bottom: 1rem;
    }
    .edt-row { display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; }
    .edt-between { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; }
    .edt-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem;
      min-height: 38px; padding: 0.42rem 0.9rem; border-radius: 10px;
      border: 1px solid var(--edt-border); background: var(--edt-surface-alt);
      color: var(--edt-text); font-family: inherit; font-size: 0.86rem; font-weight: 600;
      cursor: pointer; transition: all 0.15s;
    }
    .edt-btn:hover:not(:disabled) { border-color: var(--edt-border-glow); background: var(--edt-primary-soft); }
    .edt-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .edt-btn-primary { background: var(--edt-grad); border-color: rgba(147,197,253,0.35); color: #fff; }
    .edt-btn-danger { background: var(--edt-err-bg); border-color: rgba(251,113,133,0.4); color: #fda4af; }
    .edt-btn-sm { min-height: 32px; padding: 0.25rem 0.65rem; font-size: 0.8rem; }
    .edt-badge {
      display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.2rem 0.6rem;
      border-radius: 999px; font-size: 0.74rem; font-weight: 700; border: 1px solid transparent;
    }
    .edt-badge-ok { background: var(--edt-ok-bg); color: #6ee7b7; border-color: rgba(52,211,153,0.35); }
    .edt-badge-warn { background: var(--edt-warn-bg); color: #fcd34d; border-color: rgba(251,191,36,0.35); }
    .edt-badge-err { background: var(--edt-err-bg); color: #fda4af; border-color: rgba(251,113,133,0.35); }
    .edt-badge-info { background: var(--edt-primary-soft); color: var(--edt-primary); border-color: var(--edt-border-glow); }
    .edt-badge-neutral { background: var(--edt-surface-alt); color: var(--edt-text-sec); border-color: var(--edt-border); }

    .edt-input, .edt-select {
      width: 100%; min-height: 40px; padding: 0.5rem 0.75rem;
      border-radius: 10px; border: 1px solid var(--edt-border);
      background: rgba(8, 14, 25, 0.78); color: var(--edt-text);
      font-family: inherit; font-size: 0.9rem;
    }
    .edt-input:focus, .edt-select:focus { outline: none; border-color: var(--edt-primary); }
    .edt-label { display: block; font-size: 0.8rem; font-weight: 600; color: var(--edt-text-sec); margin-bottom: 0.35rem; }
    .edt-muted { color: var(--edt-muted); font-size: 0.84rem; }

    .edt-hero {
      border-left: 4px solid var(--edt-primary);
      background: linear-gradient(135deg, rgba(14, 27, 47, 0.88), rgba(16, 25, 41, 0.68));
    }
    .edt-hero.live-now { border-left-color: var(--edt-ok); }

    .edt-week-grid {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 0.75rem;
      align-items: start;
    }
    .edt-day-col {
      background: var(--edt-surface-alt);
      border: 1px solid var(--edt-border);
      border-radius: 14px;
      padding: 0.7rem;
      min-height: 220px;
    }
    .edt-day-col.today {
      border-color: var(--edt-border-glow);
      box-shadow: 0 0 18px rgba(56, 189, 248, 0.14);
    }
    .edt-day-head {
      padding-bottom: 0.55rem; margin-bottom: 0.65rem;
      border-bottom: 1px solid var(--edt-border);
      display: flex; justify-content: space-between; align-items: baseline;
    }
    .edt-day-name { font-weight: 700; font-size: 0.86rem; text-transform: capitalize; }
    .edt-day-date { font-size: 0.76rem; color: var(--edt-muted); }

    .edt-ev {
      border-radius: 10px; padding: 0.6rem 0.65rem; margin-bottom: 0.55rem;
      border: 1px solid var(--edt-border); border-left-width: 3.5px;
      background: rgba(17, 27, 44, 0.88); font-size: 0.82rem;
    }
    .edt-ev.type-CM { border-left-color: #38bdf8; }
    .edt-ev.type-TD { border-left-color: #34d399; }
    .edt-ev.type-TP { border-left-color: #a78bfa; }
    .edt-ev.type-EXAM { border-left-color: #fb7185; background: rgba(136, 19, 55, 0.22); }
    .edt-ev.type-AUTRE { border-left-color: #94a3b8; }
    .edt-ev.is-now { outline: 1.5px solid var(--edt-ok); box-shadow: 0 0 12px rgba(52, 211, 153, 0.22); }
    .edt-ev-time { font-family: ui-monospace, monospace; font-size: 0.75rem; font-weight: 700; color: var(--edt-primary); margin-bottom: 0.2rem; }
    .edt-ev-title { font-weight: 700; line-height: 1.3; margin-bottom: 0.25rem; word-break: break-word; }
    .edt-ev-loc { font-size: 0.75rem; color: var(--edt-text-sec); }

    .edt-list-item {
      display: flex; justify-content: space-between; align-items: center; gap: 0.8rem; flex-wrap: wrap;
      padding: 0.8rem 0.95rem; border-radius: 12px; border: 1px solid var(--edt-border);
      border-left-width: 4px; background: var(--edt-surface-alt); margin-bottom: 0.6rem;
    }
    .edt-list-item.type-CM { border-left-color: #38bdf8; }
    .edt-list-item.type-TD { border-left-color: #34d399; }
    .edt-list-item.type-TP { border-left-color: #a78bfa; }
    .edt-list-item.type-EXAM { border-left-color: #fb7185; }
    .edt-list-item.type-AUTRE { border-left-color: #94a3b8; }

    .edt-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    .edt-dropzone {
      border: 1.5px dashed rgba(148, 189, 230, 0.35); border-radius: 12px;
      padding: 1.15rem; text-align: center; background: var(--edt-surface-alt);
    }
    .edt-dot-live {
      width: 8px; height: 8px; border-radius: 50%; background: var(--edt-ok);
      display: inline-block; box-shadow: 0 0 8px var(--edt-ok);
    }
    .edt-hidden { display: none !important; }

    @media (max-width: 1180px) { .edt-week-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    @media (max-width: 720px) {
      .edt-week-grid, .edt-grid-2 { grid-template-columns: 1fr; }
      .edt-day-col { min-height: auto; }
    }
  `;

  const DB_NAME = 'centralstud_edt_db';
  const LS_KEY = 'centralstud_edt_fallback_v1';

  const State = {
    config: {
      url: '',
      sourceType: 'none', // 'url' | 'file' | 'demo' | 'none'
      fileName: '',
      autoRefreshMin: 15,
      lastSync: null,
      lastError: null
    },
    events: []
  };

  const UIState = {
    view: 'week', // 'week' | 'list'
    weekOffset: 0,
    search: '',
    showConfig: false,
    syncing: false
  };

  const Host = {
    container: null,
    rootEl: null,
    mounted: false,
    initialized: false,
    intervalId: null,
    options: {
      proxyPath: '/api/ics-proxy',
      onUpdate: null
    }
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

  function fmtTime(iso) {
    const d = new Date(iso);
    return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  function fmtDateShort(d) {
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
  }

  function fmtDateTime(iso) {
    if (!iso) return 'Jamais';
    try {
      return new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    } catch { return iso; }
  }

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function getMonday(offsetWeeks = 0) {
    const now = new Date();
    const day = now.getDay();
    const diff = (day === 0 ? -6 : 1 - day) + offsetWeeks * 7;
    const m = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff, 0, 0, 0, 0);
    return m;
  }

  const Storage = {
    idb: null,
    async init() {
      if (!window.indexedDB) { this.loadLS(); return; }
      try {
        this.idb = await new Promise((resolve, reject) => {
          const req = indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains('store')) db.createObjectStore('store', { keyPath: 'id' });
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        const saved = await new Promise((resolve) => {
          const tx = this.idb.transaction('store', 'readonly');
          const req = tx.objectStore('store').get('edt_state');
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        });
        if (saved) {
          State.config = { ...State.config, ...(saved.config || {}) };
          State.events = Array.isArray(saved.events) ? saved.events : [];
        }
      } catch {
        this.loadLS();
      }
    },
    loadLS() {
      try {
        const raw = localStorage.getItem(LS_KEY);
        if (!raw) return;
        const p = JSON.parse(raw);
        State.config = { ...State.config, ...(p.config || {}) };
        State.events = Array.isArray(p.events) ? p.events : [];
      } catch {}
    },
    async save() {
      const payload = { id: 'edt_state', config: State.config, events: State.events };
      if (!this.idb) {
        try { localStorage.setItem(LS_KEY, JSON.stringify(payload)); } catch {}
        return;
      }
      return new Promise((resolve) => {
        const tx = this.idb.transaction('store', 'readwrite');
        tx.objectStore('store').put(payload);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
  };

  const ICSParser = {
    unescape(v) {
      return String(v || '')
        .replace(/\\n/gi, '\n')
        .replace(/\\,/g, ',')
        .replace(/\\;/g, ';')
        .replace(/\\\\/g, '\\')
        .trim();
    },
    parseDate(rawVal) {
      const val = String(rawVal || '').trim();
      // Date seule YYYYMMDD
      const mDate = val.match(/^(\d{4})(\d{2})(\d{2})$/);
      if (mDate) {
        return { date: new Date(+mDate[1], +mDate[2] - 1, +mDate[3], 8, 0, 0), allDay: true };
      }
      // Date + Heure (UTC avec Z ou locale/TZID)
      const mDT = val.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/);
      if (mDT) {
        const [, y, mo, d, h, mi, s, isZ] = mDT;
        const date = isZ
          ? new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s))
          : new Date(+y, +mo - 1, +d, +h, +mi, +s);
        return { date, allDay: false };
      }
      return null;
    },
    detectType(summary, desc) {
      const txt = `${summary} ${desc}`.toUpperCase();
      if (/\b(EXAM|EXAMEN|PARTIEL|DS|CC|CONTROLE|CONTRÔLE|EVALUATION)\b/.test(txt)) return 'EXAM';
      if (/\b(TP|TRAVAUX PRATIQUES)\b/.test(txt)) return 'TP';
      if (/\b(TD|TRAVAUX DIRIGES|TRAVAUX DIRIGÉS)\b/.test(txt)) return 'TD';
      if (/\b(CM|COURS MAGISTRAL|AMPHI)\b/.test(txt)) return 'CM';
      return 'AUTRE';
    },
    parse(text) {
      if (!text || !text.includes('BEGIN:VCALENDAR')) {
        throw new Error('Fichier .ics invalide (en-tête VCALENDAR introuvable).');
      }
      const unfolded = text.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '');
      const lines = unfolded.split(/\r?\n/);
      const events = [];
      let cur = null;

      for (const line of lines) {
        if (line === 'BEGIN:VEVENT') { cur = {}; continue; }
        if (line === 'END:VEVENT') {
          if (cur && cur.start) {
            const end = cur.end || new Date(cur.start.getTime() + 60 * 60 * 1000);
            const summary = cur.summary || 'Cours sans titre';
            const desc = cur.description || '';
            events.push({
              uid: cur.uid || `ev_${cur.start.getTime()}_${events.length}`,
              summary,
              location: cur.location || '',
              description: desc,
              start: cur.start.toISOString(),
              end: end.toISOString(),
              allDay: Boolean(cur.allDay),
              type: this.detectType(summary, desc)
            });
          }
          cur = null;
          continue;
        }
        if (!cur) continue;
        const colonIdx = line.indexOf(':');
        if (colonIdx === -1) continue;
        const keyPart = line.slice(0, colonIdx).toUpperCase();
        const key = keyPart.split(';')[0];
        const value = line.slice(colonIdx + 1);

        if (key === 'UID') cur.uid = value.trim();
        else if (key === 'SUMMARY') cur.summary = this.unescape(value);
        else if (key === 'LOCATION') cur.location = this.unescape(value);
        else if (key === 'DESCRIPTION') cur.description = this.unescape(value);
        else if (key === 'DTSTART') {
          const p = this.parseDate(value);
          if (p) { cur.start = p.date; cur.allDay = p.allDay; }
        } else if (key === 'DTEND') {
          const p = this.parseDate(value);
          if (p) cur.end = p.date;
        }
      }

      return events.sort((a, b) => a.start.localeCompare(b.start));
    }
  };

  function getLiveStatus() {
    const now = Date.now();
    let currentEvent = null;
    let nextEvent = null;
    for (const ev of State.events) {
      const s = new Date(ev.start).getTime();
      const e = new Date(ev.end).getTime();
      if (now >= s && now < e) { currentEvent = ev; break; }
      if (s > now && !nextEvent) { nextEvent = ev; }
    }
    return { currentEvent, nextEvent };
  }

  async function syncFromUrl(silent = false) {
    if (!State.config.url || UIState.syncing) return false;
    UIState.syncing = true;
    if (Host.mounted) render();

    try {
      const endpoint = `${Host.options.proxyPath}?url=${encodeURIComponent(State.config.url)}`;
      const res = await fetch(endpoint, { cache: 'no-store' });
      const contentType = res.headers.get('content-type') || '';

      if (!res.ok) {
        let errMsg = `Erreur serveur (${res.status})`;
        if (contentType.includes('application/json')) {
          const j = await res.json().catch(() => null);
          if (j && j.error) errMsg = j.error;
        }
        throw new Error(errMsg);
      }

      const icsText = await res.text();
      const parsed = ICSParser.parse(icsText);
      State.events = parsed;
      State.config.sourceType = 'url';
      State.config.lastSync = new Date().toISOString();
      State.config.lastError = null;
      await Storage.save();
      Host.options.onUpdate?.(EDTModule.getSummary());
      UIState.syncing = false;
      if (Host.mounted) render();
      return true;
    } catch (err) {
      State.config.lastError = err.message || 'Échec de synchronisation réseau.';
      await Storage.save();
      UIState.syncing = false;
      if (!silent && Host.mounted) render();
      else if (Host.mounted) render();
      return false;
    }
  }

  function loadDemoSchedule() {
    const mon = getMonday(0);
    const mk = (dayIdx, sh, sm, eh, em, summary, location, type) => {
      const s = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + dayIdx, sh, sm, 0);
      const e = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + dayIdx, eh, em, 0);
      return { uid: `demo_${dayIdx}_${sh}`, summary, location, description: 'Cours de démonstration', start: s.toISOString(), end: e.toISOString(), allDay: false, type };
    };
    State.events = [
      mk(0, 8, 30, 10, 30, 'CM — Droit constitutionnel', 'Amphi A', 'CM'),
      mk(0, 14, 0, 16, 0, 'TD — Méthodologie juridique', 'Salle B204', 'TD'),
      mk(1, 10, 0, 12, 0, 'CM — Introduction à l’économie', 'Amphi C', 'CM'),
      mk(2, 9, 0, 11, 0, 'TP — Statistiques appliquées', 'Labo Info 2', 'TP'),
      mk(3, 13, 30, 15, 30, 'TD — Anglais universitaire', 'Salle L108', 'TD'),
      mk(4, 9, 30, 11, 30, 'EXAM — Contrôle continu', 'Amphi B', 'EXAM')
    ];
    State.config.sourceType = 'demo';
    State.config.fileName = 'Démo semaine en cours';
    State.config.lastSync = new Date().toISOString();
    State.config.lastError = null;
    Storage.save().then(() => {
      UIState.showConfig = false;
      Host.options.onUpdate?.(EDTModule.getSummary());
      render();
    });
  }

  function render() {
    if (!Host.mounted || !Host.rootEl) return;
    const cfg = State.config;
    const hasData = State.events.length > 0;
    const showCfg = UIState.showConfig || !hasData;
    const { currentEvent, nextEvent } = getLiveStatus();
    const now = new Date();

    const statusBadge = UIState.syncing
      ? `<span class="edt-badge edt-badge-info">Actualisation en cours…</span>`
      : cfg.sourceType === 'url'
        ? (cfg.lastError
            ? `<span class="edt-badge edt-badge-warn">Cache local • Erreur réseau</span>`
            : `<span class="edt-badge edt-badge-ok"><span class="edt-dot-live"></span> Live ENT (auto ${cfg.autoRefreshMin} min)</span>`)
        : cfg.sourceType === 'file'
          ? `<span class="edt-badge edt-badge-neutral">Fichier .ics local</span>`
          : cfg.sourceType === 'demo'
            ? `<span class="edt-badge edt-badge-info">Mode démonstration</span>`
            : `<span class="edt-badge edt-badge-neutral">Non configuré</span>`;

    let html = `
      <div class="edt-card">
        <div class="edt-between">
          <div class="edt-row">
            ${statusBadge}
            <span class="edt-muted">Dernière synchro : <strong>${esc(fmtDateTime(cfg.lastSync))}</strong> • ${State.events.length} cours</span>
          </div>
          <div class="edt-row">
            ${cfg.url ? `<button type="button" class="edt-btn edt-btn-primary edt-btn-sm" id="edt-refresh" ${UIState.syncing ? 'disabled' : ''}>↻ Actualiser</button>` : ''}
            <button type="button" class="edt-btn edt-btn-sm" id="edt-toggle-cfg">${showCfg && hasData ? 'Fermer réglages' : '⚙ Configurer ENT'}</button>
          </div>
        </div>
        ${cfg.lastError ? `<div style="margin-top:0.75rem;padding:0.65rem 0.85rem;border-radius:10px;background:var(--edt-err-bg);border:1px solid rgba(251,113,133,0.35);color:#fda4af;font-size:0.84rem;">
          <strong>Info synchro :</strong> ${esc(cfg.lastError)} <span class="edt-muted" style="color:#fecdd3;">(Votre dernier emploi du temps en cache reste affiché.)</span>
        </div>` : ''}
      </div>
    `;

    if (showCfg) {
      html += `
        <div class="edt-card">
          <h3 style="margin:0 0 0.8rem;font-size:0.95rem;">Connecter votre emploi du temps ENT</h3>
          <div class="edt-grid-2">
            <div style="background:var(--edt-surface-alt);border:1px solid var(--edt-border);border-radius:12px;padding:1rem;">
              <div class="edt-between" style="margin-bottom:0.5rem;">
                <strong>1. Lien ENT en direct (Recommandé)</strong>
                <span class="edt-badge edt-badge-ok">Auto-actualisé</span>
              </div>
              <p class="edt-muted" style="margin:0 0 0.75rem;">
                Collez une seule fois votre lien d'abonnement <code>.ics</code> / <code>webcal://</code> (ADE, Celcat, Hyperplanning). L'emploi du temps se mettra à jour tout seul en réseau.
              </p>
              <div style="margin-bottom:0.65rem;">
                <label class="edt-label">URL d'abonnement calendrier ENT</label>
                <input type="url" class="edt-input" id="edt-url-in" placeholder="https://ade.univ-..../jsp/custom/modules/plannings/anonymous_cal.jsp?..." value="${esc(cfg.url)}">
              </div>
              <div class="edt-row" style="margin-bottom:0.8rem;">
                <div style="flex:1;">
                  <label class="edt-label">Fréquence d'actualisation auto</label>
                  <select class="edt-select" id="edt-freq-in">
                    <option value="5" ${cfg.autoRefreshMin === 5 ? 'selected' : ''}>Toutes les 5 min</option>
                    <option value="15" ${cfg.autoRefreshMin === 15 ? 'selected' : ''}>Toutes les 15 min</option>
                    <option value="30" ${cfg.autoRefreshMin === 30 ? 'selected' : ''}>Toutes les 30 min</option>
                    <option value="60" ${cfg.autoRefreshMin === 60 ? 'selected' : ''}>Toutes les heures</option>
                  </select>
                </div>
              </div>
              <div class="edt-row">
                <button type="button" class="edt-btn edt-btn-primary" id="edt-save-url" ${UIState.syncing ? 'disabled' : ''}>Enregistrer & Synchroniser</button>
                ${cfg.url ? `<button type="button" class="edt-btn edt-btn-danger edt-btn-sm" id="edt-clear">Déconnecter</button>` : ''}
              </div>
            </div>

            <div style="background:var(--edt-surface-alt);border:1px solid var(--edt-border);border-radius:12px;padding:1rem;display:flex;flex-direction:column;justify-content:space-between;">
              <div>
                <div class="edt-between" style="margin-bottom:0.5rem;">
                  <strong>2. Secours : Fichier .ics local</strong>
                  <span class="edt-badge edt-badge-neutral">Hors ligne</span>
                </div>
                <p class="edt-muted" style="margin:0 0 0.75rem;">
                  Si votre ENT ne donne pas de lien d'abonnement public, exportez un fichier <code>.ics</code> et déposez-le ici.
                </p>
                <div class="edt-dropzone" id="edt-dz">
                  <label class="edt-btn edt-btn-sm" style="margin-bottom:0.4rem;">
                    Choisir un fichier .ics
                    <input type="file" id="edt-file-in" accept=".ics,text/calendar" class="edt-hidden">
                  </label>
                  <div class="edt-muted">ou glissez-déposez votre fichier ici</div>
                </div>
              </div>
              <div style="margin-top:0.85rem;padding-top:0.75rem;border-top:1px solid var(--edt-border);" class="edt-between">
                <span class="edt-muted">Juste pour tester l'interface ?</span>
                <button type="button" class="edt-btn edt-btn-sm" id="edt-demo-btn">Charger un EDT de démo</button>
              </div>
            </div>
          </div>
          <p class="edt-muted" style="margin:0.8rem 0 0;font-size:0.78rem;">
            💡 <strong>Où trouver le lien sur l'ENT ?</strong> Dans ADE / Celcat / Hyperplanning : cliquez sur <em>Exporter</em> ou l'icône <em>Calendrier / iCal</em> puis copiez le lien (<code>https://...</code> ou <code>webcal://...</code>). Vos identifiants ENT ne sont jamais demandés.
          </p>
        </div>
      `;
    }

    if (hasData) {
      // Bannière cours en cours / prochain cours
      if (currentEvent) {
        html += `
          <div class="edt-card edt-hero live-now">
            <div class="edt-between">
              <div>
                <span class="edt-badge edt-badge-ok" style="margin-bottom:0.35rem;"><span class="edt-dot-live"></span> En cours maintenant</span>
                <div style="font-size:1.05rem;font-weight:700;">${esc(currentEvent.summary)}</div>
                <div class="edt-muted">${fmtTime(currentEvent.start)} – ${fmtTime(currentEvent.end)} ${currentEvent.location ? `• 📍 ${esc(currentEvent.location)}` : ''}</div>
              </div>
              <span class="edt-badge edt-badge-neutral">${esc(currentEvent.type)}</span>
            </div>
          </div>
        `;
      } else if (nextEvent) {
        const dNext = new Date(nextEvent.start);
        const dayLbl = sameDay(dNext, now) ? "Aujourd'hui" : dNext.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' });
        html += `
          <div class="edt-card edt-hero">
            <div class="edt-between">
              <div>
                <span class="edt-badge edt-badge-info" style="margin-bottom:0.35rem;">Prochain cours • ${esc(dayLbl)}</span>
                <div style="font-size:1.05rem;font-weight:700;">${esc(nextEvent.summary)}</div>
                <div class="edt-muted">${fmtTime(nextEvent.start)} – ${fmtTime(nextEvent.end)} ${nextEvent.location ? `• 📍 ${esc(nextEvent.location)}` : ''}</div>
              </div>
              <span class="edt-badge edt-badge-neutral">${esc(nextEvent.type)}</span>
            </div>
          </div>
        `;
      }

      // Barre de navigation calendrier
      const monday = getMonday(UIState.weekOffset);
      const saturday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 5);
      const q = UIState.search.trim().toLowerCase();
      const filtered = q
        ? State.events.filter(e => e.summary.toLowerCase().includes(q) || e.location.toLowerCase().includes(q) || e.description.toLowerCase().includes(q))
        : State.events;

      html += `
        <div class="edt-card">
          <div class="edt-between" style="margin-bottom:1rem;">
            <div class="edt-row">
              <button type="button" class="edt-btn edt-btn-sm ${UIState.view === 'week' ? 'edt-btn-primary' : ''}" id="edt-v-week">Semaine</button>
              <button type="button" class="edt-btn edt-btn-sm ${UIState.view === 'list' ? 'edt-btn-primary' : ''}" id="edt-v-list">À venir</button>
              ${UIState.view === 'week' ? `
                <button type="button" class="edt-btn edt-btn-sm" id="edt-prev-w">←</button>
                <button type="button" class="edt-btn edt-btn-sm" id="edt-today-w">Cette semaine</button>
                <button type="button" class="edt-btn edt-btn-sm" id="edt-next-w">→</button>
                <span class="edt-muted" style="font-weight:600;">${fmtDateShort(monday)} – ${fmtDateShort(saturday)}</span>
              ` : ''}
            </div>
            <input type="text" class="edt-input" id="edt-search" placeholder="Filtrer matière, salle…" value="${esc(UIState.search)}" style="width:220px;min-height:34px;">
          </div>
      `;

      if (UIState.view === 'week') {
        html += `<div class="edt-week-grid">`;
        for (let i = 0; i < 6; i++) {
          const dayDate = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
          const isToday = sameDay(dayDate, now);
          const dayEvs = filtered.filter(ev => sameDay(new Date(ev.start), dayDate));
          const dayName = dayDate.toLocaleDateString('fr-FR', { weekday: 'long' });

          html += `
            <div class="edt-day-col ${isToday ? 'today' : ''}">
              <div class="edt-day-head">
                <span class="edt-day-name">${esc(dayName)}</span>
                <span class="edt-day-date">${fmtDateShort(dayDate)}</span>
              </div>
              ${dayEvs.length === 0 ? `<div class="edt-muted" style="font-size:0.78rem;padding:0.4rem 0;">Aucun cours</div>` :
                dayEvs.map(ev => {
                  const isNow = currentEvent && currentEvent.uid === ev.uid && currentEvent.start === ev.start;
                  return `
                    <div class="edt-ev type-${esc(ev.type)} ${isNow ? 'is-now' : ''}" title="${esc(ev.description)}">
                      <div class="edt-ev-time">${ev.allDay ? 'Journée' : `${fmtTime(ev.start)} – ${fmtTime(ev.end)}`}</div>
                      <div class="edt-ev-title">${esc(ev.summary)}</div>
                      ${ev.location ? `<div class="edt-ev-loc">📍 ${esc(ev.location)}</div>` : ''}
                    </div>
                  `;
                }).join('')}
            </div>
          `;
        }
        html += `</div>`;
      } else {
        const upcoming = filtered.filter(ev => new Date(ev.end).getTime() >= Date.now()).slice(0, 40);
        html += upcoming.length === 0
          ? `<p class="edt-muted">Aucun cours à venir trouvé.</p>`
          : upcoming.map(ev => {
              const d = new Date(ev.start);
              const dStr = d.toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: 'short' });
              return `
                <div class="edt-list-item type-${esc(ev.type)}">
                  <div>
                    <div style="font-weight:700;">${esc(ev.summary)}</div>
                    <div class="edt-muted">${esc(dStr)} • ${ev.allDay ? 'Journée' : `${fmtTime(ev.start)} – ${fmtTime(ev.end)}`} ${ev.location ? `• 📍 ${esc(ev.location)}` : ''}</div>
                  </div>
                  <span class="edt-badge edt-badge-neutral">${esc(ev.type)}</span>
                </div>
              `;
            }).join('');
      }

      html += `</div>`;
    }

    Host.rootEl.innerHTML = html;
    bindEvents();
  }

  function bindEvents() {
    const r = Host.rootEl;
    if (!r) return;

    r.querySelector('#edt-refresh')?.addEventListener('click', () => syncFromUrl(false));
    r.querySelector('#edt-toggle-cfg')?.addEventListener('click', () => { UIState.showConfig = !UIState.showConfig; render(); });
    r.querySelector('#edt-demo-btn')?.addEventListener('click', () => loadDemoSchedule());

    r.querySelector('#edt-save-url')?.addEventListener('click', async () => {
      const urlVal = (r.querySelector('#edt-url-in')?.value || '').trim();
      const freqVal = Number(r.querySelector('#edt-freq-in')?.value) || 15;
      if (!urlVal) return;
      State.config.url = urlVal;
      State.config.autoRefreshMin = freqVal;
      State.config.lastError = null;
      await Storage.save();
      setupAutoRefresh();
      const ok = await syncFromUrl(false);
      if (ok) { UIState.showConfig = false; render(); }
    });

    r.querySelector('#edt-clear')?.addEventListener('click', async () => {
      State.config = { url: '', sourceType: 'none', fileName: '', autoRefreshMin: 15, lastSync: null, lastError: null };
      State.events = [];
      await Storage.save();
      stopAutoRefresh();
      Host.options.onUpdate?.(EDTModule.getSummary());
      render();
    });

    const handleFile = async (file) => {
      if (!file) return;
      try {
        const text = await file.text();
        State.events = ICSParser.parse(text);
        State.config.sourceType = 'file';
        State.config.url = '';
        State.config.fileName = file.name;
        State.config.lastSync = new Date().toISOString();
        State.config.lastError = null;
        await Storage.save();
        UIState.showConfig = false;
        Host.options.onUpdate?.(EDTModule.getSummary());
        render();
      } catch (err) {
        State.config.lastError = err.message;
        render();
      }
    };

    r.querySelector('#edt-file-in')?.addEventListener('change', e => handleFile(e.target.files?.[0]));
    const dz = r.querySelector('#edt-dz');
    if (dz) {
      dz.ondragover = e => { e.preventDefault(); dz.style.borderColor = '#38bdf8'; };
      dz.ondragleave = () => { dz.style.borderColor = ''; };
      dz.ondrop = e => { e.preventDefault(); dz.style.borderColor = ''; handleFile(e.dataTransfer.files?.[0]); };
    }

    r.querySelector('#edt-v-week')?.addEventListener('click', () => { UIState.view = 'week'; render(); });
    r.querySelector('#edt-v-list')?.addEventListener('click', () => { UIState.view = 'list'; render(); });
    r.querySelector('#edt-prev-w')?.addEventListener('click', () => { UIState.weekOffset--; render(); });
    r.querySelector('#edt-today-w')?.addEventListener('click', () => { UIState.weekOffset = 0; render(); });
    r.querySelector('#edt-next-w')?.addEventListener('click', () => { UIState.weekOffset++; render(); });

    const searchEl = r.querySelector('#edt-search');
    searchEl?.addEventListener('input', e => {
      const pos = e.target.selectionStart;
      UIState.search = e.target.value;
      render();
      const next = Host.rootEl?.querySelector('#edt-search');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    });
  }

  function stopAutoRefresh() {
    if (Host.intervalId) { clearInterval(Host.intervalId); Host.intervalId = null; }
  }

  function setupAutoRefresh() {
    stopAutoRefresh();
    if (!State.config.url) return;
    const ms = Math.max(5, Number(State.config.autoRefreshMin) || 15) * 60 * 1000;
    Host.intervalId = setInterval(() => {
      if (navigator.onLine && State.config.url) syncFromUrl(true);
    }, ms);
  }

  function onOnline() {
    if (State.config.url) syncFromUrl(true);
  }

  const EDTModule = {
    async initSilent() {
      if (!Host.initialized) {
        await Storage.init();
        Host.initialized = true;
      }
      if (State.config.url && navigator.onLine) {
        const last = State.config.lastSync ? new Date(State.config.lastSync).getTime() : 0;
        const staleMs = Math.max(5, State.config.autoRefreshMin || 15) * 60 * 1000;
        if (Date.now() - last > staleMs || State.events.length === 0) {
          syncFromUrl(true);
        }
      }
      return this.getSummary();
    },

    async mount(target, options = {}) {
      const container = typeof target === 'string' ? document.querySelector(target) : target;
      if (!container) throw new Error('EDTModule.mount : conteneur introuvable.');
      injectStyles();
      Host.options = { ...Host.options, ...options };
      Host.container = container;
      if (!Host.initialized) {
        await Storage.init();
        Host.initialized = true;
      }
      container.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'edt-mod';
      container.appendChild(wrap);
      Host.rootEl = wrap;
      Host.mounted = true;

      window.addEventListener('online', onOnline);
      setupAutoRefresh();
      render();

      // Actualisation automatique en arrière-plan si les données datent de plus de X min
      if (State.config.url && navigator.onLine) {
        const last = State.config.lastSync ? new Date(State.config.lastSync).getTime() : 0;
        const staleMs = Math.max(5, State.config.autoRefreshMin || 15) * 60 * 1000;
        if (Date.now() - last > staleMs || State.events.length === 0) {
          syncFromUrl(true);
        }
      }
      return this;
    },

    unmount() {
      stopAutoRefresh();
      window.removeEventListener('online', onOnline);
      if (Host.container) Host.container.innerHTML = '';
      Host.rootEl = null;
      Host.mounted = false;
    },

    refreshNow() { return syncFromUrl(false); },

    getSummary() {
      const { currentEvent, nextEvent } = getLiveStatus();
      return {
        configured: State.events.length > 0 || Boolean(State.config.url),
        sourceType: State.config.sourceType,
        eventsCount: State.events.length,
        lastSync: State.config.lastSync,
        currentEvent,
        nextEvent
      };
    }
  };

  global.EDTModule = EDTModule;
})(window);
