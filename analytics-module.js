/**
 * AnalyticsModule — Suivi des notes par UE, simulateur de moyenne & Matrice des lacunes QCM
 * API publique (window.AnalyticsModule) :
 *   - initSilent()
 *   - mount(target, options)
 *   - unmount()
 *   - getSummary()
 *   - getPayload()
 *   - loadPayload(data, options)
 */
(function (global) {
  'use strict';

  const STYLE_ID = 'analytics-module-styles';
  const DB_NAME = 'centralstud_analytics_db';
  const UE_COLORS = ['#38bdf8', '#34d399', '#a78bfa', '#fb7185', '#fbbf24', '#f97316', '#2dd4bf', '#818cf8'];

  const MODULE_CSS = `
    .an-mod {
      --an-surface: rgba(15, 23, 42, 0.78);
      --an-surface-alt: rgba(10, 17, 30, 0.78);
      --an-border: rgba(148, 179, 214, 0.16);
      --an-border-glow: rgba(56, 189, 248, 0.45);
      --an-text: #f1f5f9;
      --an-text-sec: #cbd5e1;
      --an-muted: #8ca0bc;
      --an-primary: #38bdf8;
      --an-primary-soft: rgba(56, 189, 248, 0.14);
      --an-grad: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
      color: var(--an-text);
      font-family: inherit;
    }
    .an-mod * { box-sizing: border-box; }
    .an-card {
      background: var(--an-surface); backdrop-filter: blur(16px);
      border: 1px solid var(--an-border); border-radius: 16px;
      padding: 1.05rem 1.2rem; margin-bottom: 1rem;
    }
    .an-row { display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; }
    .an-between { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; }

    .an-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.85rem; margin-bottom: 1rem; }
    .an-kpi { background: var(--an-surface); border: 1px solid var(--an-border); border-radius: 14px; padding: 0.95rem 1.05rem; }
    .an-kpi-lbl { font-size: 0.73rem; font-weight: 700; color: var(--an-muted); text-transform: uppercase; letter-spacing: 0.05em; }
    .an-kpi-val { font-size: 1.48rem; font-weight: 800; margin-top: 0.25rem; line-height: 1.15; }
    .an-kpi-sub { font-size: 0.76rem; color: var(--an-text-sec); margin-top: 0.28rem; }

    .an-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 0.38rem;
      min-height: 36px; padding: 0.38rem 0.82rem; border-radius: 10px;
      border: 1px solid var(--an-border); background: var(--an-surface-alt);
      color: var(--an-text); font-family: inherit; font-size: 0.83rem; font-weight: 600;
      cursor: pointer; transition: all 0.14s;
    }
    .an-btn:hover:not(:disabled) { border-color: var(--an-border-glow); background: var(--an-primary-soft); }
    .an-btn-primary { background: var(--an-grad); border-color: rgba(147,197,253,0.38); color: #fff; }
    .an-btn-danger { background: rgba(244, 63, 94, 0.15); border-color: rgba(251,113,133,0.4); color: #fda4af; }
    .an-btn-sm { min-height: 30px; padding: 0.22rem 0.62rem; font-size: 0.78rem; }

    .an-seg {
      display: inline-flex; background: rgba(7, 13, 25, 0.75);
      border: 1px solid var(--an-border); border-radius: 11px; padding: 3px; gap: 2px;
    }
    .an-seg button {
      border: none; background: transparent; color: var(--an-muted);
      padding: 0.34rem 0.8rem; border-radius: 8px; font-family: inherit;
      font-size: 0.82rem; font-weight: 600; cursor: pointer;
    }
    .an-seg button.active { background: var(--an-grad); color: #fff; }

    .an-badge {
      display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.18rem 0.58rem;
      border-radius: 999px; font-size: 0.73rem; font-weight: 700; border: 1px solid transparent;
    }
    .an-badge-ok { background: rgba(16, 185, 129, 0.16); color: #6ee7b7; border-color: rgba(52,211,153,0.35); }
    .an-badge-warn { background: rgba(245, 158, 11, 0.16); color: #fcd34d; border-color: rgba(251,191,36,0.35); }
    .an-badge-err { background: rgba(244, 63, 94, 0.16); color: #fda4af; border-color: rgba(251,113,133,0.35); }
    .an-badge-info { background: var(--an-primary-soft); color: #7dd3fc; border-color: var(--an-border-glow); }
    .an-badge-neutral { background: var(--an-surface-alt); color: var(--an-text-sec); border-color: var(--an-border); }

    .an-input, .an-select {
      width: 100%; min-height: 36px; padding: 0.44rem 0.7rem;
      border-radius: 10px; border: 1px solid var(--an-border);
      background: rgba(7, 13, 25, 0.82); color: var(--an-text);
      font-family: inherit; font-size: 0.86rem;
    }
    .an-input:focus, .an-select:focus { outline: none; border-color: var(--an-primary); }
    .an-label { display: block; font-size: 0.78rem; font-weight: 600; color: var(--an-text-sec); margin-bottom: 0.3rem; }
    .an-muted { color: var(--an-muted); font-size: 0.82rem; }

    .an-ue-card {
      background: var(--an-surface); border: 1px solid var(--an-border);
      border-left-width: 4px; border-radius: 15px; padding: 1rem 1.15rem; margin-bottom: 0.9rem;
    }
    .an-bar-track { height: 7px; border-radius: 999px; background: rgba(148,179,214,0.14); overflow: hidden; margin-top: 0.55rem; }
    .an-bar-fill { height: 100%; border-radius: 999px; transition: width 0.25s; }

    .an-grade-list { margin-top: 0.8rem; display: flex; flex-direction: column; gap: 0.45rem; }
    .an-grade-row {
      display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap;
      padding: 0.58rem 0.8rem; border-radius: 11px;
      background: var(--an-surface-alt); border: 1px solid var(--an-border);
    }
    .an-grade-row.sim { border-style: dashed; border-color: rgba(251, 191, 36, 0.45); background: rgba(245, 158, 11, 0.06); }
    .an-score-pill {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.9rem; font-weight: 800; padding: 0.2rem 0.58rem; border-radius: 8px;
      background: rgba(56, 189, 248, 0.14); color: #fff;
    }

    .an-sim-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.7rem; margin-top: 0.75rem; }
    .an-sim-box { background: var(--an-surface-alt); border: 1px solid var(--an-border); border-radius: 12px; padding: 0.75rem; text-align: center; }

    .an-wm-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(255px, 1fr)); gap: 0.85rem; }
    .an-wm-cell { border-radius: 13px; padding: 0.9rem 1rem; border: 1px solid var(--an-border); background: var(--an-surface-alt); }
    .an-wm-cell.lvl-ok { border-left: 4px solid #34d399; }
    .an-wm-cell.lvl-warn { border-left: 4px solid #fbbf24; }
    .an-wm-cell.lvl-err { border-left: 4px solid #fb7185; background: rgba(136, 19, 55, 0.16); }
    .an-wm-cell.lvl-none { border-left: 4px solid #64748b; }

    .an-modal-bg {
      position: fixed; inset: 0; z-index: 9999;
      background: rgba(4, 9, 18, 0.78); backdrop-filter: blur(6px);
      display: flex; align-items: center; justify-content: center; padding: 1rem;
    }
    .an-modal {
      width: min(490px, 95vw); background: #0f172a;
      border: 1px solid var(--an-border-glow); border-radius: 16px;
      padding: 1.25rem 1.35rem; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
    }
    .an-form-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }

    @media (max-width: 960px) {
      .an-kpi-grid, .an-sim-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 560px) {
      .an-kpi-grid, .an-sim-grid, .an-form-2 { grid-template-columns: 1fr; }
    }
  `;

  const State = {
    semesters: ['Semestre 1', 'Semestre 2'],
    ues: [],    // { id, semester, code, name, coef, ects, color }
    grades: []  // { id, ueId, title, type, score, outOf, coef, date, simulated }
  };

  const UIState = {
    tab: 'grades', // 'grades' | 'weakness'
    semester: 'ALL',
    includeSim: true,
    simUeId: '',
    simNextCoef: 2,
    dialog: null, // { type: 'new-ue' | 'new-grade', ueId?, color? }
    qcmStats: null
  };

  const Host = {
    container: null,
    rootEl: null,
    mounted: false,
    initialized: false,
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

  function fmt20(v) {
    return (v == null || isNaN(v)) ? '—' : `${v.toFixed(2).replace('.', ',')} / 20`;
  }

  function barColor(avg) {
    if (avg == null) return '#64748b';
    if (avg >= 14) return '#34d399';
    if (avg >= 10) return '#38bdf8';
    if (avg >= 8) return '#fbbf24';
    return '#fb7185';
  }

  function getMention(avg) {
    if (avg == null || isNaN(avg)) return { label: 'Aucune note', cls: 'an-badge-neutral' };
    if (avg >= 16) return { label: 'Très Bien', cls: 'an-badge-ok' };
    if (avg >= 14) return { label: 'Bien', cls: 'an-badge-ok' };
    if (avg >= 12) return { label: 'Assez Bien', cls: 'an-badge-info' };
    if (avg >= 10) return { label: 'Validé', cls: 'an-badge-ok' };
    if (avg >= 8) return { label: 'Compensable / Fragile', cls: 'an-badge-warn' };
    return { label: 'Ajourné (< 10)', cls: 'an-badge-err' };
  }

  const Storage = {
    db: null,
    async init() {
      if (this.db) return;
      this.db = await new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('store')) db.createObjectStore('store', { keyPath: 'id' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const saved = await new Promise((resolve) => {
        const tx = this.db.transaction('store', 'readonly');
        const req = tx.objectStore('store').get('analytics_state');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
      if (saved) {
        if (Array.isArray(saved.semesters) && saved.semesters.length) State.semesters = saved.semesters;
        State.ues = Array.isArray(saved.ues) ? saved.ues : [];
        State.grades = Array.isArray(saved.grades) ? saved.grades : [];
      }
    },
    async save() {
      if (!this.db) await this.init();
      return new Promise((resolve) => {
        const tx = this.db.transaction('store', 'readwrite');
        tx.objectStore('store').put({
          id: 'analytics_state',
          semesters: State.semesters,
          ues: State.ues,
          grades: State.grades
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
  };

  function computeUeAverage(ueId, includeSim = true) {
    const list = State.grades.filter(g => g.ueId === ueId && (includeSim || !g.simulated));
    let num = 0, den = 0;
    for (const g of list) {
      const outOf = Number(g.outOf) > 0 ? Number(g.outOf) : 20;
      const coef = Number(g.coef) > 0 ? Number(g.coef) : 1;
      const on20 = (Number(g.score) / outOf) * 20;
      if (!isNaN(on20)) { num += on20 * coef; den += coef; }
    }
    return den > 0 ? { avg: num / den, count: list.length, totalCoef: den } : { avg: null, count: 0, totalCoef: 0 };
  }

  function computeGlobalStats(semester = 'ALL', includeSim = true) {
    const ues = semester === 'ALL' ? State.ues : State.ues.filter(u => u.semester === semester);
    let num = 0, den = 0, ectsTotal = 0, ectsValidated = 0, gradedUes = 0;
    for (const u of ues) {
      const ects = Number(u.ects) || 0;
      const coef = Number(u.coef) > 0 ? Number(u.coef) : (ects || 1);
      ectsTotal += ects;
      const res = computeUeAverage(u.id, includeSim);
      if (res.avg !== null) {
        num += res.avg * coef;
        den += coef;
        gradedUes++;
        if (res.avg >= 10) ectsValidated += ects;
      }
    }
    return { avg: den > 0 ? num / den : null, ectsTotal, ectsValidated, uesCount: ues.length, gradedUes };
  }

  // Lecture des statistiques QCM pour la Matrice des lacunes
  async function loadQcmAnalytics() {
    let payload = null;
    try {
      if (window.QCMModule && typeof window.QCMModule.getPayload === 'function') {
        payload = window.QCMModule.getPayload();
      }
    } catch {}

    if (!payload) {
      try {
        payload = await new Promise((resolve) => {
          const req = indexedDB.open('centralstud_qcm_db');
          req.onsuccess = () => {
            const db = req.result;
            const stores = Array.from(db.objectStoreNames || []);
            if (stores.length === 0) { resolve(null); return; }
            const tx = db.transaction(stores[0], 'readonly');
            const g = tx.objectStore(stores[0]).getAll();
            g.onsuccess = () => resolve({ rawRecords: g.result || [] });
            g.onerror = () => resolve(null);
          };
          req.onerror = () => resolve(null);
        });
      } catch { payload = null; }
    }

    const groups = [];
    const hardQuestions = [];
    let totalSeen = 0, totalOk = 0, totalErr = 0;

    if (payload) {
      const banks = Array.isArray(payload.banks)
        ? payload.banks
        : (payload.rawRecords || []).filter(r => r && Array.isArray(r.questions));
      const statsMap = payload.stats || {};

      for (const b of banks) {
        const byChap = new Map();
        for (const q of (b.questions || [])) {
          const st = statsMap[q.id] || q.stats || {};
          const ok = Number(st.successes ?? st.correct ?? 0) || 0;
          const err = Number(st.errors ?? st.wrong ?? 0) || 0;
          const seen = Number(st.seen ?? (ok + err)) || 0;
          const subject = b.matiere || b.subject || 'QCM';
          const chap = q.chapitre || q.chapter || b.titre || b.title || 'Général';
          const key = `${subject} — ${chap}`;

          if (!byChap.has(key)) byChap.set(key, { label: key, subject, chap, seen: 0, ok: 0, err: 0, totalQ: 0 });
          const g = byChap.get(key);
          g.totalQ++; g.seen += seen; g.ok += ok; g.err += err;
          totalSeen += seen; totalOk += ok; totalErr += err;

          if (err > 0) {
            hardQuestions.push({
              enonce: q.enonce || q.question || 'Question',
              subject, chap, err, seen,
              rate: seen > 0 ? Math.round((ok / seen) * 100) : 0
            });
          }
        }
        for (const g of byChap.values()) groups.push(g);
      }
    }

    groups.sort((a, b) => (a.seen > 0 ? a.ok / a.seen : 2) - (b.seen > 0 ? b.ok / b.seen : 2));
    hardQuestions.sort((a, b) => b.err - a.err || a.rate - b.rate);

    UIState.qcmStats = {
      totalSeen, totalOk, totalErr,
      globalRate: totalSeen > 0 ? Math.round((totalOk / totalSeen) * 100) : null,
      groups,
      hardQuestions: hardQuestions.slice(0, 10)
    };
  }

  function exportCsv() {
    const lines = ['Semestre;Code UE;UE;Coef UE;ECTS;Épreuve;Type;Note;Sur;Note/20;Coef Note;Simulée;Date'];
    for (const g of State.grades) {
      const u = State.ues.find(x => x.id === g.ueId);
      const outOf = Number(g.outOf) || 20;
      const on20 = ((Number(g.score) / outOf) * 20).toFixed(2);
      lines.push([
        u?.semester || '', u?.code || '', (u?.name || '').replace(/;/g, ','), u?.coef || 1, u?.ects || 0,
        (g.title || '').replace(/;/g, ','), g.type || '', g.score, outOf, on20, g.coef || 1,
        g.simulated ? 'Oui' : 'Non', g.date || ''
      ].join(';'));
    }
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `centralstud-notes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    Host.options.onToast?.('Relevé CSV téléchargé.', 'ok');
  }

  async function loadDemoGrades() {
    const u1 = { id: uid('ue'), semester: 'Semestre 1', code: 'UE1', name: 'Microéconomie & Marchés', coef: 5, ects: 6, color: '#38bdf8' };
    const u2 = { id: uid('ue'), semester: 'Semestre 1', code: 'UE2', name: 'Mathématiques & Statistiques', coef: 4, ects: 6, color: '#34d399' };
    const u3 = { id: uid('ue'), semester: 'Semestre 1', code: 'UE3', name: 'Droit Constitutionnel', coef: 3, ects: 4, color: '#a78bfa' };
    State.ues.push(u1, u2, u3);
    State.grades.push(
      { id: uid('g'), ueId: u1.id, title: 'Contrôle continu 1', type: 'CC', score: 13.5, outOf: 20, coef: 1, date: '2026-10-18', simulated: false },
      { id: uid('g'), ueId: u1.id, title: 'Partiel final (simulation)', type: 'Partiel', score: 14, outOf: 20, coef: 2, date: '2027-01-12', simulated: true },
      { id: uid('g'), ueId: u2.id, title: 'Interrogation TD', type: 'TD', score: 9.5, outOf: 20, coef: 1, date: '2026-11-05', simulated: false },
      { id: uid('g'), ueId: u2.id, title: 'DS Algèbre', type: 'CC', score: 12, outOf: 20, coef: 1.5, date: '2026-11-28', simulated: false },
      { id: uid('g'), ueId: u3.id, title: 'Dissertation TD', type: 'TD', score: 15, outOf: 20, coef: 1, date: '2026-11-19', simulated: false }
    );
    await Storage.save();
    Host.options.onUpdate?.(AnalyticsModule.getSummary());
    Host.options.onToast?.('Semestre de démonstration chargé.', 'ok');
    render();
  }

  function renderGradesTab() {
    const ues = UIState.semester === 'ALL' ? State.ues : State.ues.filter(u => u.semester === UIState.semester);
    const stats = computeGlobalStats(UIState.semester, UIState.includeSim);
    const realStats = computeGlobalStats(UIState.semester, false);
    const mention = getMention(stats.avg);
    const simUe = ues.find(u => u.id === UIState.simUeId) || ues[0] || null;
    const simUeAvg = simUe ? computeUeAverage(simUe.id, UIState.includeSim) : null;
    const qcm = UIState.qcmStats;

    let html = `
      <div class="an-kpi-grid">
        <div class="an-kpi">
          <div class="an-kpi-lbl">Moyenne générale</div>
          <div class="an-kpi-val" style="color:${barColor(stats.avg)};">${fmt20(stats.avg)}</div>
          <div class="an-kpi-sub">
            <span class="an-badge ${mention.cls}">${esc(mention.label)}</span>
            ${UIState.includeSim && realStats.avg !== null && stats.avg !== null && Math.abs(realStats.avg - stats.avg) > 0.005
              ? `<span class="an-muted" style="margin-left:4px;">Réelle : ${realStats.avg.toFixed(2).replace('.', ',')}</span>` : ''}
          </div>
        </div>
        <div class="an-kpi">
          <div class="an-kpi-lbl">Crédits ECTS validés</div>
          <div class="an-kpi-val">${stats.ectsValidated} <span style="font-size:0.95rem;color:var(--an-muted);">/ ${stats.ectsTotal}</span></div>
          <div class="an-kpi-sub">UEs avec moyenne ≥ 10/20</div>
        </div>
        <div class="an-kpi">
          <div class="an-kpi-lbl">UEs suivies</div>
          <div class="an-kpi-val">${stats.gradedUes} <span style="font-size:0.95rem;color:var(--an-muted);">/ ${stats.uesCount}</span></div>
          <div class="an-kpi-sub">${State.grades.length} note${State.grades.length > 1 ? 's' : ''} enregistrée${State.grades.length > 1 ? 's' : ''}</div>
        </div>
        <div class="an-kpi" style="cursor:pointer;" id="an-kpi-qcm">
          <div class="an-kpi-lbl">Réussite QCM</div>
          <div class="an-kpi-val" style="color:${qcm?.globalRate != null ? (qcm.globalRate >= 80 ? '#34d399' : qcm.globalRate >= 50 ? '#fbbf24' : '#fb7185') : 'var(--an-muted)'};">
            ${qcm?.globalRate != null ? `${qcm.globalRate} %` : '—'}
          </div>
          <div class="an-kpi-sub">${qcm?.totalSeen ? `${qcm.totalSeen} réponses • Voir matrice →` : 'Aucun QCM encore fait'}</div>
        </div>
      </div>
    `;

    if (simUe) {
      const nextCoef = Math.max(0.5, Number(UIState.simNextCoef) || 1);
      const targets = [
        { score: 10, label: 'Valider (10)' },
        { score: 12, label: 'Assez Bien (12)' },
        { score: 14, label: 'Bien (14)' },
        { score: 16, label: 'Très Bien (16)' }
      ];
      html += `
        <div class="an-card">
          <div class="an-between">
            <div>
              <strong style="font-size:0.94rem;">Calculateur d'objectif — Quelle note viser au prochain partiel ?</strong>
              <div class="an-muted">Calcule la note nécessaire dans une UE selon le coefficient de la prochaine épreuve.</div>
            </div>
            <div class="an-row">
              <select class="an-select" id="an-sim-ue" style="width:auto;min-width:210px;">
                ${ues.map(u => `<option value="${esc(u.id)}" ${u.id === simUe.id ? 'selected' : ''}>${esc(u.code ? `${u.code} — ${u.name}` : u.name)}</option>`).join('')}
              </select>
              <div class="an-row" style="gap:0.35rem;">
                <span class="an-muted">Coef épreuve :</span>
                <input type="number" step="0.5" min="0.5" class="an-input" id="an-sim-coef" value="${nextCoef}" style="width:74px;">
              </div>
            </div>
          </div>
          <div class="an-sim-grid">
            ${targets.map(t => {
              let needed = t.score;
              if (simUeAvg && simUeAvg.avg !== null) {
                needed = ((t.score * (simUeAvg.totalCoef + nextCoef)) - (simUeAvg.avg * simUeAvg.totalCoef)) / nextCoef;
              }
              const txt = needed <= 0 ? 'Déjà acquis ✓' : needed > 20 ? `Impossible (${needed.toFixed(1)})` : `${needed.toFixed(2).replace('.', ',')} / 20`;
              const col = needed <= 0 ? '#34d399' : needed > 20 ? '#fb7185' : needed <= 12 ? '#7dd3fc' : '#fbbf24';
              return `
                <div class="an-sim-box">
                  <div class="an-muted" style="font-size:0.75rem;">${t.label}</div>
                  <div style="font-size:1.12rem;font-weight:800;margin-top:0.25rem;color:${col};">${txt}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (ues.length === 0) {
      html += `
        <div class="an-card" style="text-align:center;padding:2.6rem 1.2rem;">
          <div style="font-size:2rem;margin-bottom:0.5rem;">📊</div>
          <div style="font-weight:700;font-size:1.02rem;margin-bottom:0.35rem;">Aucune UE enregistrée</div>
          <p class="an-muted" style="margin:0 0 1rem;">Crée tes matières/UE avec leurs coefficients et ECTS pour suivre ta moyenne et simuler tes partiels.</p>
          <div class="an-row" style="justify-content:center;">
            <button type="button" class="an-btn an-btn-primary" id="an-empty-add-ue">+ Ajouter ma première UE</button>
            <button type="button" class="an-btn" id="an-empty-demo">Charger un semestre démo</button>
          </div>
        </div>
      `;
      return html;
    }

    for (const u of ues) {
      const ueGrades = State.grades
        .filter(g => g.ueId === u.id && (UIState.includeSim || !g.simulated))
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
      const avgRes = computeUeAverage(u.id, UIState.includeSim);
      const pct = avgRes.avg !== null ? Math.min(100, Math.max(0, (avgRes.avg / 20) * 100)) : 0;
      const m = getMention(avgRes.avg);

      html += `
        <div class="an-ue-card" style="border-left-color:${esc(u.color || '#38bdf8')};">
          <div class="an-between">
            <div>
              <div class="an-row" style="gap:0.45rem;">
                ${u.code ? `<span class="an-badge an-badge-info">${esc(u.code)}</span>` : ''}
                <strong style="font-size:1rem;">${esc(u.name)}</strong>
                <span class="an-badge an-badge-neutral">${esc(u.semester)}</span>
              </div>
              <div class="an-muted" style="margin-top:0.25rem;">
                Coef UE : <strong>${u.coef}</strong> • <strong>${u.ects} ECTS</strong> • ${avgRes.count} note${avgRes.count > 1 ? 's' : ''}
              </div>
            </div>
            <div class="an-row">
              <div style="text-align:right;margin-right:0.3rem;">
                <div style="font-size:1.18rem;font-weight:800;color:${barColor(avgRes.avg)};">${fmt20(avgRes.avg)}</div>
                <span class="an-badge ${m.cls}">${esc(m.label)}</span>
              </div>
              <button type="button" class="an-btn an-btn-primary an-btn-sm" data-add-grade="${esc(u.id)}">+ Note</button>
              <button type="button" class="an-btn an-btn-danger an-btn-sm" data-del-ue="${esc(u.id)}" title="Supprimer cette UE">✕</button>
            </div>
          </div>

          <div class="an-bar-track"><div class="an-bar-fill" style="width:${pct}%;background:${barColor(avgRes.avg)};"></div></div>

          ${ueGrades.length > 0 ? `
            <div class="an-grade-list">
              ${ueGrades.map(g => {
                const outOf = Number(g.outOf) || 20;
                const on20 = (Number(g.score) / outOf) * 20;
                return `
                  <div class="an-grade-row ${g.simulated ? 'sim' : ''}">
                    <div>
                      <div class="an-row" style="gap:0.4rem;">
                        <span style="font-weight:700;font-size:0.88rem;">${esc(g.title)}</span>
                        <span class="an-badge an-badge-neutral">${esc(g.type || 'Note')}</span>
                        ${g.simulated ? `<span class="an-badge an-badge-warn" data-toggle-sim="${esc(g.id)}" style="cursor:pointer;" title="Cliquer pour passer en note réelle">Simulée ⇄</span>` : ''}
                      </div>
                      <div class="an-muted" style="font-size:0.75rem;margin-top:2px;">
                        Coef ${g.coef}${g.date ? ` • ${esc(g.date)}` : ''}${outOf !== 20 ? ` • Ramenée à ${on20.toFixed(2).replace('.', ',')} / 20` : ''}
                      </div>
                    </div>
                    <div class="an-row" style="gap:0.45rem;">
                      <span class="an-score-pill" style="color:${barColor(on20)};">${g.score} / ${outOf}</span>
                      <button type="button" class="an-btn an-btn-sm" data-del-grade="${esc(g.id)}" title="Supprimer la note">✕</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : `<div class="an-muted" style="margin-top:0.65rem;font-size:0.79rem;">Aucune note dans cette UE pour le moment.</div>`}
        </div>
      `;
    }
    return html;
  }

  function renderWeaknessTab() {
    const q = UIState.qcmStats;
    if (!q || (q.groups.length === 0 && q.totalSeen === 0)) {
      return `
        <div class="an-card" style="text-align:center;padding:2.6rem 1.2rem;">
          <div style="font-size:2rem;margin-bottom:0.5rem;">🎯</div>
          <div style="font-weight:700;font-size:1.02rem;margin-bottom:0.35rem;">Matrice des lacunes en attente de données</div>
          <p class="an-muted" style="margin:0 0 1rem;">Fais au moins une session dans <strong>QCM & Examens</strong> pour voir tes chapitres fragiles et tes erreurs récurrentes ici.</p>
          <button type="button" class="an-btn an-btn-primary an-btn-sm" id="an-refresh-qcm">↻ Actualiser les stats QCM</button>
        </div>
      `;
    }

    const fragileCnt = q.groups.filter(g => g.seen > 0 && (g.ok / g.seen) < 0.7).length;

    let html = `
      <div class="an-kpi-grid">
        <div class="an-kpi">
          <div class="an-kpi-lbl">Réussite globale QCM</div>
          <div class="an-kpi-val" style="color:${q.globalRate >= 80 ? '#34d399' : q.globalRate >= 50 ? '#fbbf24' : '#fb7185'};">${q.globalRate ?? '—'} %</div>
          <div class="an-kpi-sub">${q.totalOk} bonnes réponses</div>
        </div>
        <div class="an-kpi">
          <div class="an-kpi-lbl">Questions répondues</div>
          <div class="an-kpi-val">${q.totalSeen}</div>
          <div class="an-kpi-sub">Cumul toutes banques</div>
        </div>
        <div class="an-kpi">
          <div class="an-kpi-lbl">Erreurs enregistrées</div>
          <div class="an-kpi-val" style="color:#fb7185;">${q.totalErr}</div>
          <div class="an-kpi-sub">À retravailler en priorité</div>
        </div>
        <div class="an-kpi">
          <div class="an-kpi-lbl">Chapitres fragiles</div>
          <div class="an-kpi-val" style="color:${fragileCnt > 0 ? '#fbbf24' : '#34d399'};">${fragileCnt}</div>
          <div class="an-kpi-sub">Maîtrise inférieure à 70 %</div>
        </div>
      </div>

      <div class="an-card">
        <div class="an-between" style="margin-bottom:0.85rem;">
          <div>
            <strong style="font-size:0.96rem;">Weakness Matrix — Carte de maîtrise par chapitre</strong>
            <div class="an-muted">Classée du chapitre le plus fragile au mieux maîtrisé.</div>
          </div>
          <button type="button" class="an-btn an-btn-sm" id="an-refresh-qcm">↻ Actualiser</button>
        </div>
        <div class="an-wm-grid">
          ${q.groups.map(g => {
            const rate = g.seen > 0 ? Math.round((g.ok / g.seen) * 100) : null;
            const lvl = rate === null ? 'lvl-none' : rate >= 80 ? 'lvl-ok' : rate >= 50 ? 'lvl-warn' : 'lvl-err';
            const col = rate === null ? '#64748b' : rate >= 80 ? '#34d399' : rate >= 50 ? '#fbbf24' : '#fb7185';
            return `
              <div class="an-wm-cell ${lvl}">
                <div class="an-between" style="margin-bottom:0.3rem;">
                  <span class="an-badge an-badge-neutral">${esc(g.subject)}</span>
                  <strong style="font-size:0.95rem;color:${col};">${rate !== null ? `${rate} %` : 'Non vu'}</strong>
                </div>
                <div style="font-weight:700;font-size:0.89rem;margin-bottom:0.35rem;">${esc(g.chap)}</div>
                <div class="an-muted" style="font-size:0.76rem;">${g.seen} essais • ${g.err} erreur${g.err > 1 ? 's' : ''} • ${g.totalQ} questions</div>
                <div class="an-bar-track"><div class="an-bar-fill" style="width:${rate ?? 0}%;background:${col};"></div></div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    if (q.hardQuestions.length > 0) {
      html += `
        <div class="an-card">
          <strong style="font-size:0.96rem;display:block;margin-bottom:0.75rem;">Questions à revoir en priorité</strong>
          <div class="an-grade-list" style="margin-top:0;">
            ${q.hardQuestions.map(hq => `
              <div class="an-grade-row">
                <div style="flex:1;min-width:220px;">
                  <div style="font-weight:600;font-size:0.86rem;">${esc(hq.enonce)}</div>
                  <div class="an-muted" style="font-size:0.75rem;margin-top:2px;">${esc(hq.subject)} › ${esc(hq.chap)}</div>
                </div>
                <div class="an-row" style="gap:0.4rem;">
                  <span class="an-badge an-badge-err">${hq.err} erreur${hq.err > 1 ? 's' : ''}</span>
                  <span class="an-badge an-badge-neutral">${hq.rate} % réussite</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }
    return html;
  }

  function renderDialog() {
    const dlg = UIState.dialog;
    if (!dlg) return '';

    if (dlg.type === 'new-ue') {
      return `
        <div class="an-modal-bg" id="an-dlg-bg">
          <div class="an-modal">
            <h3 style="margin:0 0 0.9rem;">Ajouter une UE / Matière</h3>
            <div class="an-form-2" style="margin-bottom:0.7rem;">
              <div>
                <label class="an-label">Semestre</label>
                <select class="an-select" id="an-ue-sem">
                  ${State.semesters.map(s => `<option value="${esc(s)}" ${s === (UIState.semester !== 'ALL' ? UIState.semester : State.semesters[0]) ? 'selected' : ''}>${esc(s)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="an-label">Code (optionnel)</label>
                <input type="text" class="an-input" id="an-ue-code" placeholder="Ex : UE1">
              </div>
            </div>
            <div style="margin-bottom:0.7rem;">
              <label class="an-label">Nom de la matière / UE</label>
              <input type="text" class="an-input" id="an-ue-name" placeholder="Ex : Macroéconomie, Droit civil…" autofocus>
            </div>
            <div class="an-form-2" style="margin-bottom:0.8rem;">
              <div>
                <label class="an-label">Coefficient UE</label>
                <input type="number" step="0.5" min="0.5" class="an-input" id="an-ue-coef" value="3">
              </div>
              <div>
                <label class="an-label">Crédits ECTS</label>
                <input type="number" step="1" min="0" class="an-input" id="an-ue-ects" value="5">
              </div>
            </div>
            <div style="margin-bottom:1rem;">
              <label class="an-label">Couleur</label>
              <div class="an-row">
                ${UE_COLORS.map(c => `<button type="button" data-pick-col="${c}" style="width:24px;height:24px;border-radius:50%;background:${c};border:2px solid ${(dlg.color || UE_COLORS[0]) === c ? '#fff' : 'transparent'};cursor:pointer;"></button>`).join('')}
              </div>
            </div>
            <div class="an-row" style="justify-content:flex-end;">
              <button type="button" class="an-btn an-btn-sm" id="an-dlg-cancel">Annuler</button>
              <button type="button" class="an-btn an-btn-primary an-btn-sm" id="an-dlg-save">Créer l'UE</button>
            </div>
          </div>
        </div>
      `;
    }

    if (dlg.type === 'new-grade') {
      const today = new Date().toISOString().slice(0, 10);
      return `
        <div class="an-modal-bg" id="an-dlg-bg">
          <div class="an-modal">
            <h3 style="margin:0 0 0.9rem;">Ajouter une note</h3>
            <div style="margin-bottom:0.7rem;">
              <label class="an-label">UE / Matière</label>
              <select class="an-select" id="an-g-ue">
                ${State.ues.map(u => `<option value="${esc(u.id)}" ${u.id === dlg.ueId ? 'selected' : ''}>${esc(u.code ? `${u.code} — ${u.name}` : u.name)}</option>`).join('')}
              </select>
            </div>
            <div class="an-form-2" style="margin-bottom:0.7rem;">
              <div>
                <label class="an-label">Intitulé de l'épreuve</label>
                <input type="text" class="an-input" id="an-g-title" placeholder="Ex : Partiel S1, CC2…">
              </div>
              <div>
                <label class="an-label">Type</label>
                <select class="an-select" id="an-g-type">
                  <option value="Partiel">Partiel / Examen</option>
                  <option value="CC">Contrôle continu</option>
                  <option value="TD">TD / TP</option>
                  <option value="Oral">Oral / Exposé</option>
                </select>
              </div>
            </div>
            <div class="an-form-2" style="margin-bottom:0.7rem;">
              <div>
                <label class="an-label">Note obtenue</label>
                <input type="number" step="0.25" min="0" class="an-input" id="an-g-score" placeholder="14.5">
              </div>
              <div>
                <label class="an-label">Barème (sur)</label>
                <input type="number" step="1" min="1" class="an-input" id="an-g-outof" value="20">
              </div>
            </div>
            <div class="an-form-2" style="margin-bottom:0.85rem;">
              <div>
                <label class="an-label">Coefficient dans l'UE</label>
                <input type="number" step="0.25" min="0.25" class="an-input" id="an-g-coef" value="1">
              </div>
              <div>
                <label class="an-label">Date</label>
                <input type="date" class="an-input" id="an-g-date" value="${today}">
              </div>
            </div>
            <label style="display:flex;align-items:center;gap:0.5rem;font-size:0.84rem;color:#fcd34d;margin-bottom:1rem;cursor:pointer;">
              <input type="checkbox" id="an-g-sim"> Note simulée (pour estimer ma moyenne avant les résultats)
            </label>
            <div class="an-row" style="justify-content:flex-end;">
              <button type="button" class="an-btn an-btn-sm" id="an-dlg-cancel">Annuler</button>
              <button type="button" class="an-btn an-btn-primary an-btn-sm" id="an-dlg-save">Enregistrer la note</button>
            </div>
          </div>
        </div>
      `;
    }
    return '';
  }

  function render() {
    if (!Host.mounted || !Host.rootEl) return;

    let html = `
      <div class="an-card" style="padding:0.85rem 1.05rem;">
        <div class="an-between">
          <div class="an-row">
            <div class="an-seg">
              <button type="button" class="${UIState.tab === 'grades' ? 'active' : ''}" id="an-tab-grades">Notes & Moyennes</button>
              <button type="button" class="${UIState.tab === 'weakness' ? 'active' : ''}" id="an-tab-weak">Matrice des lacunes (QCM)</button>
            </div>
            ${UIState.tab === 'grades' ? `
              <select class="an-select" id="an-sem-filter" style="width:auto;min-height:32px;">
                <option value="ALL" ${UIState.semester === 'ALL' ? 'selected' : ''}>Tous les semestres</option>
                ${State.semesters.map(s => `<option value="${esc(s)}" ${UIState.semester === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
              </select>
              <button type="button" class="an-btn an-btn-sm" id="an-toggle-sim" title="Inclure ou masquer les notes simulées">
                ${UIState.includeSim ? '✦ Simulations incluses' : 'Notes réelles seules'}
              </button>
            ` : ''}
          </div>
          ${UIState.tab === 'grades' ? `
            <div class="an-row">
              <button type="button" class="an-btn an-btn-primary an-btn-sm" id="an-btn-add-ue">+ UE</button>
              ${State.ues.length > 0 ? `<button type="button" class="an-btn an-btn-sm" id="an-btn-add-grade">+ Note</button>` : ''}
              ${State.grades.length > 0 ? `<button type="button" class="an-btn an-btn-sm" id="an-btn-csv">⬇ CSV</button>` : ''}
              ${State.ues.length === 0 ? `<button type="button" class="an-btn an-btn-sm" id="an-btn-demo">Démo</button>` : ''}
            </div>
          ` : ''}
        </div>
      </div>
    `;

    html += UIState.tab === 'grades' ? renderGradesTab() : renderWeaknessTab();
    html += renderDialog();

    Host.rootEl.innerHTML = html;
    bindEvents();
  }

  function bindEvents() {
    const r = Host.rootEl;
    if (!r) return;

    r.querySelector('#an-tab-grades')?.addEventListener('click', () => { UIState.tab = 'grades'; render(); });
    r.querySelector('#an-tab-weak')?.addEventListener('click', async () => { UIState.tab = 'weakness'; await loadQcmAnalytics(); render(); });
    r.querySelector('#an-kpi-qcm')?.addEventListener('click', async () => { UIState.tab = 'weakness'; await loadQcmAnalytics(); render(); });
    r.querySelector('#an-refresh-qcm')?.addEventListener('click', async () => { await loadQcmAnalytics(); render(); });

    r.querySelector('#an-sem-filter')?.addEventListener('change', (e) => { UIState.semester = e.target.value; render(); });
    r.querySelector('#an-toggle-sim')?.addEventListener('click', () => { UIState.includeSim = !UIState.includeSim; render(); });
    r.querySelector('#an-btn-csv')?.addEventListener('click', exportCsv);
    r.querySelector('#an-btn-demo')?.addEventListener('click', loadDemoGrades);
    r.querySelector('#an-empty-demo')?.addEventListener('click', loadDemoGrades);

    const openUeDlg = () => {
      UIState.dialog = { type: 'new-ue', color: UE_COLORS[State.ues.length % UE_COLORS.length] };
      render();
    };
    r.querySelector('#an-btn-add-ue')?.addEventListener('click', openUeDlg);
    r.querySelector('#an-empty-add-ue')?.addEventListener('click', openUeDlg);

    r.querySelector('#an-btn-add-grade')?.addEventListener('click', () => {
      UIState.dialog = { type: 'new-grade', ueId: State.ues[0]?.id };
      render();
    });
    r.querySelectorAll('[data-add-grade]').forEach(btn => {
      btn.addEventListener('click', () => { UIState.dialog = { type: 'new-grade', ueId: btn.dataset.addGrade }; render(); });
    });

    r.querySelector('#an-sim-ue')?.addEventListener('change', (e) => { UIState.simUeId = e.target.value; render(); });
    r.querySelector('#an-sim-coef')?.addEventListener('change', (e) => { UIState.simNextCoef = Math.max(0.5, Number(e.target.value) || 1); render(); });

    r.querySelectorAll('[data-del-ue]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.delUe;
        const u = State.ues.find(x => x.id === id);
        if (!u || !confirm(`Supprimer l'UE « ${u.name} » et toutes ses notes ?`)) return;
        State.ues = State.ues.filter(x => x.id !== id);
        State.grades = State.grades.filter(g => g.ueId !== id);
        await Storage.save();
        Host.options.onUpdate?.(AnalyticsModule.getSummary());
        render();
      });
    });

    r.querySelectorAll('[data-del-grade]').forEach(btn => {
      btn.addEventListener('click', async () => {
        State.grades = State.grades.filter(g => g.id !== btn.dataset.delGrade);
        await Storage.save();
        Host.options.onUpdate?.(AnalyticsModule.getSummary());
        render();
      });
    });

    r.querySelectorAll('[data-toggle-sim]').forEach(el => {
      el.addEventListener('click', async () => {
        const g = State.grades.find(x => x.id === el.dataset.toggleSim);
        if (!g) return;
        g.simulated = !g.simulated;
        await Storage.save();
        Host.options.onUpdate?.(AnalyticsModule.getSummary());
        Host.options.onToast?.('Note passée en note réelle.', 'ok');
        render();
      });
    });

    // Modales
    r.querySelector('#an-dlg-cancel')?.addEventListener('click', () => { UIState.dialog = null; render(); });
    r.querySelector('#an-dlg-bg')?.addEventListener('click', (e) => { if (e.target.id === 'an-dlg-bg') { UIState.dialog = null; render(); } });
    r.querySelectorAll('[data-pick-col]').forEach(btn => {
      btn.addEventListener('click', () => { if (UIState.dialog) { UIState.dialog.color = btn.dataset.pickCol; render(); } });
    });

    r.querySelector('#an-dlg-save')?.addEventListener('click', async () => {
      const dlg = UIState.dialog;
      if (!dlg) return;
      if (dlg.type === 'new-ue') {
        const name = (r.querySelector('#an-ue-name')?.value || '').trim();
        if (!name) return;
        State.ues.push({
          id: uid('ue'),
          semester: r.querySelector('#an-ue-sem')?.value || 'Semestre 1',
          code: (r.querySelector('#an-ue-code')?.value || '').trim(),
          name,
          coef: Math.max(0.5, Number(r.querySelector('#an-ue-coef')?.value) || 1),
          ects: Math.max(0, Number(r.querySelector('#an-ue-ects')?.value) || 0),
          color: dlg.color || UE_COLORS[0]
        });
      } else if (dlg.type === 'new-grade') {
        const ueId = r.querySelector('#an-g-ue')?.value;
        const score = Number(r.querySelector('#an-g-score')?.value);
        const outOf = Math.max(1, Number(r.querySelector('#an-g-outof')?.value) || 20);
        if (!ueId || isNaN(score) || score < 0) {
          Host.options.onToast?.('Entre une note valide.', 'error');
          return;
        }
        State.grades.push({
          id: uid('g'),
          ueId,
          title: (r.querySelector('#an-g-title')?.value || '').trim() || 'Épreuve',
          type: r.querySelector('#an-g-type')?.value || 'Partiel',
          score,
          outOf,
          coef: Math.max(0.25, Number(r.querySelector('#an-g-coef')?.value) || 1),
          date: r.querySelector('#an-g-date')?.value || '',
          simulated: Boolean(r.querySelector('#an-g-sim')?.checked)
        });
      }
      UIState.dialog = null;
      await Storage.save();
      Host.options.onUpdate?.(AnalyticsModule.getSummary());
      render();
    });
  }

  function onKeyDown(e) {
    if (e.key === 'Escape' && UIState.dialog) { UIState.dialog = null; render(); }
  }

  const AnalyticsModule = {
    async initSilent() {
      if (!Host.initialized) { await Storage.init(); Host.initialized = true; }
      return this.getSummary();
    },

    async mount(target, options = {}) {
      const container = typeof target === 'string' ? document.querySelector(target) : target;
      if (!container) throw new Error('AnalyticsModule.mount : conteneur introuvable.');
      injectStyles();
      Host.options = { ...Host.options, ...options };
      Host.container = container;
      if (!Host.initialized) { await Storage.init(); Host.initialized = true; }
      await loadQcmAnalytics();

      container.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'an-mod';
      container.appendChild(wrap);
      Host.rootEl = wrap;
      Host.mounted = true;

      window.addEventListener('keydown', onKeyDown);
      render();
      return this;
    },

    unmount() {
      window.removeEventListener('keydown', onKeyDown);
      if (Host.container) Host.container.innerHTML = '';
      Host.rootEl = null;
      Host.mounted = false;
    },

    getSummary() {
      const s = computeGlobalStats('ALL', true);
      return { avg: s.avg, ectsValidated: s.ectsValidated, ectsTotal: s.ectsTotal, uesCount: s.uesCount, gradesCount: State.grades.length };
    },

    getPayload() {
      return { semesters: State.semesters, ues: State.ues, grades: State.grades };
    },

    async loadPayload(data, { merge = true } = {}) {
      if (!data) return;
      if (!Host.initialized) { await Storage.init(); Host.initialized = true; }
      if (!merge) {
        State.semesters = Array.isArray(data.semesters) && data.semesters.length ? data.semesters : ['Semestre 1', 'Semestre 2'];
        State.ues = Array.isArray(data.ues) ? data.ues : [];
        State.grades = Array.isArray(data.grades) ? data.grades : [];
      } else {
        const mergeById = (cur, inc) => {
          const map = new Map(cur.map(x => [x.id, x]));
          for (const it of (inc || [])) map.set(it.id, { ...(map.get(it.id) || {}), ...it });
          return Array.from(map.values());
        };
        if (Array.isArray(data.semesters)) State.semesters = Array.from(new Set([...State.semesters, ...data.semesters]));
        State.ues = mergeById(State.ues, data.ues);
        State.grades = mergeById(State.grades, data.grades);
      }
      await Storage.save();
      if (Host.mounted) render();
    }
  };

  global.AnalyticsModule = AnalyticsModule;
})(window);
