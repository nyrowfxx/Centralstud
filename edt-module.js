/**
 * EDTModule v2 — Emploi du temps ENT (Live .ics + Grille horaire pro + Annuaire facs FR)
 * API publique (window.EDTModule) :
 *   - initSilent()
 *   - mount(target, options)
 *   - unmount()
 *   - refreshNow()
 *   - getSummary()
 */
(function (global) {
  'use strict';

  const STYLE_ID = 'edt-module-styles-v2';
  const HOUR_PX = 64; // Hauteur d'une heure dans la grille semaine

  const MODULE_CSS = `
    .edt-mod {
      --edt-surface: rgba(15, 23, 42, 0.78);
      --edt-surface-alt: rgba(10, 17, 30, 0.72);
      --edt-panel: #0d1627;
      --edt-border: rgba(148, 179, 214, 0.16);
      --edt-border-strong: rgba(148, 179, 214, 0.28);
      --edt-border-glow: rgba(56, 189, 248, 0.45);
      --edt-text: #f1f5f9;
      --edt-text-sec: #cbd5e1;
      --edt-muted: #8ca0bc;
      --edt-primary: #38bdf8;
      --edt-primary-soft: rgba(56, 189, 248, 0.15);
      --edt-grad: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
      --edt-ok: #34d399;
      --edt-ok-bg: rgba(16, 185, 129, 0.16);
      --edt-warn: #fbbf24;
      --edt-warn-bg: rgba(245, 158, 11, 0.16);
      --edt-err: #fb7185;
      --edt-err-bg: rgba(244, 63, 94, 0.16);
      color: var(--edt-text);
      font-family: inherit;
    }
    .edt-mod * { box-sizing: border-box; }
    .edt-hidden { display: none !important; }

    .edt-card {
      background: var(--edt-surface);
      backdrop-filter: blur(16px);
      border: 1px solid var(--edt-border);
      border-radius: 16px;
      padding: 1.05rem 1.2rem;
      margin-bottom: 1rem;
    }
    .edt-row { display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; }
    .edt-between { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; }
    .edt-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }

    .edt-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem;
      min-height: 36px; padding: 0.4rem 0.85rem; border-radius: 10px;
      border: 1px solid var(--edt-border); background: var(--edt-surface-alt);
      color: var(--edt-text); font-family: inherit; font-size: 0.84rem; font-weight: 600;
      cursor: pointer; text-decoration: none; transition: all 0.15s;
    }
    .edt-btn:hover:not(:disabled) { border-color: var(--edt-border-glow); background: var(--edt-primary-soft); }
    .edt-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .edt-btn-primary { background: var(--edt-grad); border-color: rgba(147,197,253,0.38); color: #fff; }
    .edt-btn-primary:hover:not(:disabled) { filter: brightness(1.08); background: var(--edt-grad); }
    .edt-btn-danger { background: var(--edt-err-bg); border-color: rgba(251,113,133,0.42); color: #fda4af; }
    .edt-btn-sm { min-height: 31px; padding: 0.24rem 0.65rem; font-size: 0.79rem; }

    .edt-seg {
      display: inline-flex; background: rgba(7, 13, 25, 0.75);
      border: 1px solid var(--edt-border); border-radius: 11px; padding: 3px; gap: 2px;
    }
    .edt-seg button {
      border: none; background: transparent; color: var(--edt-muted);
      padding: 0.34rem 0.78rem; border-radius: 8px; font-family: inherit;
      font-size: 0.82rem; font-weight: 600; cursor: pointer; transition: all 0.15s;
    }
    .edt-seg button:hover { color: var(--edt-text); }
    .edt-seg button.active { background: var(--edt-grad); color: #fff; box-shadow: 0 2px 10px rgba(37,99,235,0.35); }

    .edt-badge {
      display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.2rem 0.62rem;
      border-radius: 999px; font-size: 0.74rem; font-weight: 700; border: 1px solid transparent;
    }
    .edt-badge-ok { background: var(--edt-ok-bg); color: #6ee7b7; border-color: rgba(52,211,153,0.35); }
    .edt-badge-warn { background: var(--edt-warn-bg); color: #fcd34d; border-color: rgba(251,191,36,0.35); }
    .edt-badge-err { background: var(--edt-err-bg); color: #fda4af; border-color: rgba(251,113,133,0.35); }
    .edt-badge-info { background: var(--edt-primary-soft); color: #7dd3fc; border-color: var(--edt-border-glow); }
    .edt-badge-neutral { background: var(--edt-surface-alt); color: var(--edt-text-sec); border-color: var(--edt-border); }

    .edt-input, .edt-select {
      width: 100%; min-height: 38px; padding: 0.48rem 0.75rem;
      border-radius: 10px; border: 1px solid var(--edt-border);
      background: rgba(7, 13, 25, 0.82); color: var(--edt-text);
      font-family: inherit; font-size: 0.88rem;
    }
    .edt-input:focus, .edt-select:focus { outline: none; border-color: var(--edt-primary); box-shadow: 0 0 0 3px rgba(56,189,248,0.14); }
    .edt-label { display: block; font-size: 0.79rem; font-weight: 600; color: var(--edt-text-sec); margin-bottom: 0.35rem; }
    .edt-muted { color: var(--edt-muted); font-size: 0.83rem; }
    .edt-dot-live {
      width: 8px; height: 8px; border-radius: 50%; background: var(--edt-ok);
      display: inline-block; box-shadow: 0 0 8px var(--edt-ok);
    }

    /* --- Sélecteur Universités Françaises --- */
    .edt-guide-box {
      background: linear-gradient(135deg, rgba(14, 27, 47, 0.82), rgba(10, 17, 30, 0.78));
      border: 1px solid var(--edt-border-glow);
      border-radius: 14px; padding: 1.05rem 1.15rem; margin-bottom: 1rem;
    }
    .edt-uni-list {
      max-height: 215px; overflow-y: auto; margin-top: 0.55rem;
      border: 1px solid var(--edt-border); border-radius: 11px;
      background: rgba(7, 13, 25, 0.78);
    }
    .edt-uni-item {
      width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 0.65rem;
      padding: 0.55rem 0.8rem; border: none; border-bottom: 1px solid rgba(148,179,214,0.09);
      background: transparent; color: var(--edt-text); font-family: inherit; text-align: left;
      cursor: pointer; transition: background 0.12s;
    }
    .edt-uni-item:last-child { border-bottom: none; }
    .edt-uni-item:hover { background: rgba(56, 189, 248, 0.1); }
    .edt-uni-item.selected { background: rgba(56, 189, 248, 0.2); }
    .edt-uni-name { font-size: 0.86rem; font-weight: 600; color: var(--edt-text); }
    .edt-uni-sub { font-size: 0.75rem; color: var(--edt-muted); margin-top: 1px; }
    .edt-uni-selected-bar {
      margin-top: 0.75rem; padding: 0.75rem 0.9rem; border-radius: 11px;
      background: rgba(56, 189, 248, 0.1); border: 1px solid var(--edt-border-glow);
      display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap;
    }

    .edt-tab-bar { display: flex; gap: 0.45rem; flex-wrap: wrap; margin-top: 0.65rem; }
    .edt-tab {
      padding: 0.3rem 0.72rem; border-radius: 8px; border: 1px solid var(--edt-border);
      background: rgba(8, 14, 25, 0.65); color: var(--edt-text-sec);
      font-size: 0.79rem; font-weight: 600; cursor: pointer;
    }
    .edt-tab.active { background: var(--edt-primary-soft); border-color: var(--edt-border-glow); color: #7dd3fc; }
    .edt-steps { margin: 0.65rem 0 0; padding-left: 1.2rem; color: var(--edt-text-sec); font-size: 0.84rem; line-height: 1.55; }
    .edt-steps li { margin-bottom: 0.32rem; }
    .edt-steps strong { color: var(--edt-text); }
    .edt-steps code { background: rgba(56, 189, 248, 0.14); color: #7dd3fc; padding: 0.06rem 0.34rem; border-radius: 5px; font-size: 0.79rem; }

    .edt-dropzone {
      border: 1.5px dashed rgba(148, 189, 230, 0.35); border-radius: 12px;
      padding: 1.1rem; text-align: center; background: rgba(7, 13, 25, 0.48);
    }

    /* --- Bannière cours en cours / prochain --- */
    .edt-hero {
      border-left: 4px solid var(--edt-primary);
      background: linear-gradient(135deg, rgba(14, 30, 56, 0.9), rgba(15, 23, 42, 0.75));
      padding: 0.95rem 1.2rem;
    }
    .edt-hero.live-now { border-left-color: var(--edt-ok); }

    /* --- Filtres types / légende --- */
    .edt-chip {
      display: inline-flex; align-items: center; gap: 0.35rem;
      padding: 0.24rem 0.62rem; border-radius: 999px; font-size: 0.75rem; font-weight: 700;
      border: 1px solid var(--edt-border); background: rgba(7, 13, 25, 0.65);
      color: var(--edt-text-sec); cursor: pointer; transition: all 0.14s;
    }
    .edt-chip.inactive { opacity: 0.38; text-decoration: line-through; }
    .edt-chip-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }

    /* --- VRAIE GRILLE HORAIRE PROPORTIONNELLE (Vue Semaine) --- */
    .edt-cal-scroll {
      overflow-x: auto;
      border: 1px solid var(--edt-border);
      border-radius: 14px;
      background: #0a1220;
    }
    .edt-cal-inner { min-width: 720px; }

    .edt-cal-header {
      display: grid;
      grid-template-columns: 58px repeat(var(--edt-cols, 5), minmax(0, 1fr));
      background: rgba(15, 23, 42, 0.95);
      border-bottom: 1px solid var(--edt-border-strong);
      position: sticky; top: 0; z-index: 5;
    }
    .edt-cal-corner {
      border-right: 1px solid var(--edt-border);
      display: flex; align-items: center; justify-content: center;
      font-size: 0.7rem; font-weight: 700; color: var(--edt-muted);
    }
    .edt-cal-day-hd {
      padding: 0.62rem 0.5rem; text-align: center;
      border-right: 1px solid var(--edt-border);
    }
    .edt-cal-day-hd:last-child { border-right: none; }
    .edt-cal-day-hd.today { background: rgba(56, 189, 248, 0.12); }
    .edt-cal-day-lbl { font-size: 0.74rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--edt-muted); }
    .edt-cal-day-num {
      display: inline-flex; align-items: center; justify-content: center;
      margin-top: 0.2rem; font-size: 0.98rem; font-weight: 800; color: var(--edt-text);
      min-width: 28px; height: 28px; padding: 0 6px; border-radius: 999px;
    }
    .edt-cal-day-hd.today .edt-cal-day-lbl { color: #7dd3fc; }
    .edt-cal-day-hd.today .edt-cal-day-num { background: var(--edt-primary); color: #06101f; }

    .edt-allday-row {
      display: grid;
      grid-template-columns: 58px repeat(var(--edt-cols, 5), minmax(0, 1fr));
      border-bottom: 1px solid var(--edt-border-strong);
      background: rgba(13, 22, 39, 0.75);
    }
    .edt-allday-cell {
      padding: 0.3rem; border-right: 1px solid var(--edt-border);
      display: flex; flex-direction: column; gap: 3px;
    }
    .edt-allday-cell:last-child { border-right: none; }
    .edt-allday-pill {
      font-size: 0.72rem; font-weight: 700; padding: 0.2rem 0.45rem; border-radius: 6px;
      background: rgba(56, 189, 248, 0.18); border-left: 3px solid #38bdf8; color: #e0f2fe;
      cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }

    .edt-cal-body {
      display: grid;
      grid-template-columns: 58px repeat(var(--edt-cols, 5), minmax(0, 1fr));
      position: relative;
    }
    .edt-time-col {
      position: relative;
      border-right: 1px solid var(--edt-border);
      background: rgba(9, 15, 28, 0.65);
    }
    .edt-time-lbl {
      position: absolute; right: 8px; transform: translateY(-50%);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.72rem; font-weight: 600; color: var(--edt-muted);
      user-select: none;
    }
    .edt-day-track {
      position: relative;
      border-right: 1px solid var(--edt-border);
    }
    .edt-day-track:last-child { border-right: none; }
    .edt-day-track.today { background: rgba(56, 189, 248, 0.035); }

    .edt-hour-line {
      position: absolute; left: 0; right: 0; height: 1px;
      background: rgba(148, 179, 214, 0.13); pointer-events: none;
    }
    .edt-half-line {
      position: absolute; left: 0; right: 0; height: 1px;
      border-top: 1px dashed rgba(148, 179, 214, 0.06); pointer-events: none;
    }

    .edt-now-line {
      position: absolute; left: 0; right: 0; height: 2px;
      background: #38bdf8; z-index: 6; pointer-events: none;
      box-shadow: 0 0 8px rgba(56, 189, 248, 0.8);
    }
    .edt-now-line::before {
      content: ''; position: absolute; left: -4px; top: -4px;
      width: 10px; height: 10px; border-radius: 50%; background: #38bdf8;
    }

    /* Blocs de cours dans la grille */
    .edt-slot {
      position: absolute;
      border-radius: 10px;
      padding: 0.36rem 0.5rem;
      overflow: hidden;
      cursor: pointer;
      display: flex; flex-direction: column; gap: 0.16rem;
      border: 1px solid rgba(255,255,255,0.1);
      border-left-width: 4px;
      transition: transform 0.12s, box-shadow 0.12s, filter 0.12s;
      z-index: 2;
    }
    .edt-slot:hover {
      transform: translateY(-1px);
      z-index: 8;
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.45);
      filter: brightness(1.08);
    }
    .edt-slot.is-now { outline: 2px solid var(--edt-ok); z-index: 4; }

    /* Palette lisible & contrastée par type */
    .edt-slot.type-CM, .edt-day-card.type-CM, .edt-list-item.type-CM {
      background: rgba(14, 58, 99, 0.76); border-left-color: #38bdf8; border-color: rgba(56, 189, 248, 0.35); border-left-width: 4px;
    }
    .edt-slot.type-TD, .edt-day-card.type-TD, .edt-list-item.type-TD {
      background: rgba(6, 78, 59, 0.72); border-left-color: #34d399; border-color: rgba(52, 211, 153, 0.35); border-left-width: 4px;
    }
    .edt-slot.type-TP, .edt-day-card.type-TP, .edt-list-item.type-TP {
      background: rgba(76, 29, 149, 0.72); border-left-color: #a78bfa; border-color: rgba(167, 139, 250, 0.38); border-left-width: 4px;
    }
    .edt-slot.type-EXAM, .edt-day-card.type-EXAM, .edt-list-item.type-EXAM {
      background: rgba(136, 19, 55, 0.8); border-left-color: #fb7185; border-color: rgba(251, 113, 133, 0.48); border-left-width: 4px;
    }
    .edt-slot.type-AUTRE, .edt-day-card.type-AUTRE, .edt-list-item.type-AUTRE {
      background: rgba(30, 41, 59, 0.86); border-left-color: #94a3b8; border-color: rgba(148, 163, 184, 0.32); border-left-width: 4px;
    }

    .edt-slot-top {
      display: flex; align-items: center; justify-content: space-between; gap: 4px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.71rem; font-weight: 700; color: rgba(241, 245, 249, 0.92);
      flex-shrink: 0;
    }
    .edt-slot-tag {
      font-family: inherit; font-size: 0.63rem; font-weight: 800; letter-spacing: 0.03em;
      padding: 1px 5px; border-radius: 4px; background: rgba(0, 0, 0, 0.32); color: #fff;
    }
    .edt-slot-title {
      font-size: 0.8rem; font-weight: 700; line-height: 1.24; color: #ffffff;
      display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden;
      word-break: break-word;
    }
    .edt-slot-loc {
      margin-top: auto; padding-top: 2px;
      font-size: 0.71rem; font-weight: 600; color: rgba(226, 232, 240, 0.92);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }

    /* --- VUE JOUR (Focus / Mobile) --- */
    .edt-day-pills { display: flex; gap: 0.45rem; overflow-x: auto; padding-bottom: 0.4rem; margin-bottom: 0.9rem; }
    .edt-day-pill {
      flex: 1; min-width: 82px; padding: 0.55rem 0.65rem; border-radius: 12px;
      border: 1px solid var(--edt-border); background: var(--edt-surface-alt);
      color: var(--edt-text-sec); cursor: pointer; text-align: center; transition: all 0.14s;
    }
    .edt-day-pill:hover { border-color: var(--edt-border-glow); color: var(--edt-text); }
    .edt-day-pill.active { background: var(--edt-grad); border-color: transparent; color: #fff; }
    .edt-day-pill .p-name { font-size: 0.74rem; font-weight: 700; text-transform: uppercase; opacity: 0.85; }
    .edt-day-pill .p-date { font-size: 0.98rem; font-weight: 800; margin-top: 2px; }
    .edt-day-pill .p-cnt { font-size: 0.7rem; opacity: 0.85; margin-top: 2px; }

    .edt-day-card {
      border-radius: 13px; padding: 0.95rem 1.1rem; margin-bottom: 0.65rem;
      display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: 0.9rem;
      align-items: start; cursor: pointer; transition: filter 0.14s;
    }
    .edt-day-card:hover { filter: brightness(1.08); }
    .edt-day-time {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.9rem; font-weight: 800; color: #fff;
    }
    .edt-day-dur { font-size: 0.75rem; color: rgba(226,232,240,0.78); margin-top: 3px; }
    .edt-gap-bar {
      display: flex; align-items: center; gap: 0.65rem; margin: 0.35rem 0 0.7rem;
      color: var(--edt-muted); font-size: 0.76rem; font-weight: 600;
    }
    .edt-gap-bar::before, .edt-gap-bar::after {
      content: ''; flex: 1; height: 1px; border-top: 1px dashed rgba(148,179,214,0.2);
    }

    /* --- VUE À VENIR (Groupée par jour) --- */
    .edt-list-day-hd {
      font-size: 0.82rem; font-weight: 800; text-transform: capitalize;
      color: #7dd3fc; letter-spacing: 0.02em;
      padding: 0.55rem 0.2rem 0.35rem; margin-top: 0.4rem;
      border-bottom: 1px solid var(--edt-border); margin-bottom: 0.55rem;
    }
    .edt-list-item {
      display: flex; justify-content: space-between; align-items: center; gap: 0.85rem; flex-wrap: wrap;
      padding: 0.78rem 1rem; border-radius: 12px; margin-bottom: 0.5rem; cursor: pointer;
    }
    .edt-list-item:hover { filter: brightness(1.08); }

    /* --- MODALE DÉTAIL D'UN COURS --- */
    .edt-modal-backdrop {
      position: fixed; inset: 0; z-index: 9999;
      background: rgba(4, 9, 18, 0.76); backdrop-filter: blur(6px);
      display: flex; align-items: center; justify-content: center; padding: 1rem;
    }
    .edt-modal {
      width: 100%; max-width: 520px; background: #0f172a;
      border: 1px solid var(--edt-border-glow); border-radius: 18px;
      padding: 1.35rem 1.45rem; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
      color: var(--edt-text);
    }
    .edt-modal-row {
      display: flex; gap: 0.65rem; padding: 0.5rem 0;
      border-bottom: 1px solid rgba(148,179,214,0.12); font-size: 0.88rem;
    }
    .edt-modal-row:last-of-type { border-bottom: none; }
    .edt-modal-k { width: 96px; flex-shrink: 0; color: var(--edt-muted); font-weight: 600; font-size: 0.82rem; }
    .edt-modal-v { flex: 1; color: var(--edt-text); word-break: break-word; white-space: pre-line; line-height: 1.45; }

    @media (max-width: 820px) {
      .edt-grid-2 { grid-template-columns: 1fr; }
      .edt-day-card { grid-template-columns: 1fr; gap: 0.45rem; }
    }
  `;

  // Annuaire complet des 74 universités publiques françaises (Métropole + Outre-mer)
  const FRENCH_UNIVERSITIES = [
    { id: 'amu', name: "Aix-Marseille Université", city: "Aix-en-Provence / Marseille", tags: "AMU", tool: "ade", url: "https://ent.univ-amu.fr/", hpUrl: "" },
    { id: 'angers', name: "Université d'Angers", city: "Angers", tags: "UA", tool: "celcat", url: "https://ent.univ-angers.fr/", hpUrl: "" },
    { id: 'antilles', name: "Université des Antilles", city: "Guadeloupe / Martinique", tags: "UA Pointe-à-Pitre Schoelcher", tool: "ade", url: "https://ent.univ-antilles.fr/", hpUrl: "" },
    { id: 'artois', name: "Université d'Artois", city: "Arras / Lens / Béthune / Douai", tags: "Artois", tool: "hyperplanning", url: "https://ent.univ-artois.fr/", hpUrl: "https://edt.univ-artois.fr/" },
    { id: 'avignon', name: "Avignon Université", city: "Avignon", tags: "AU", tool: "hyperplanning", url: "https://ent.univ-avignon.fr/", hpUrl: "https://edt.univ-avignon.fr/" },
    { id: 'besancon', name: "Université Marie et Louis Pasteur (ex Franche-Comté)", city: "Besançon / Belfort / Montbéliard", tags: "UFC UMLP Franche-Comté", tool: "ade", url: "https://ent.univ-fcomte.fr/", hpUrl: "" },
    { id: 'bordeaux', name: "Université de Bordeaux", city: "Bordeaux / Talence / Pessac", tags: "UB", tool: "celcat", url: "https://ent.u-bordeaux.fr/", hpUrl: "" },
    { id: 'bordeaux3', name: "Université Bordeaux Montaigne", city: "Pessac / Bordeaux", tags: "UBM Bordeaux 3", tool: "hyperplanning", url: "https://ent.u-bordeaux-montaigne.fr/", hpUrl: "https://hyperplanning.u-bordeaux-montaigne.fr/" },
    { id: 'bourgogne', name: "Université Bourgogne Europe", city: "Dijon / Auxerre / Chalon / Nevers", tags: "UB UBE Dijon", tool: "ade", url: "https://ent.u-bourgogne.fr/", hpUrl: "" },
    { id: 'brest', name: "Université de Bretagne Occidentale (UBO)", city: "Brest / Quimper / Morlaix", tags: "UBO Brest", tool: "hyperplanning", url: "https://ent.univ-brest.fr/", hpUrl: "https://edt.univ-brest.fr/" },
    { id: 'ubs', name: "Université Bretagne Sud (UBS)", city: "Lorient / Vannes", tags: "UBS", tool: "ade", url: "https://ent.univ-ubs.fr/", hpUrl: "" },
    { id: 'caen', name: "Université de Caen Normandie", city: "Caen / Cherbourg / Alençon", tags: "Unicaen", tool: "ade", url: "https://ent.unicaen.fr/", hpUrl: "" },
    { id: 'cergy', name: "CY Cergy Paris Université", city: "Cergy-Pontoise / Neuville", tags: "CYU UCP", tool: "celcat", url: "https://moncy.cyu.fr/", hpUrl: "" },
    { id: 'clermont', name: "Université Clermont Auvergne (UCA)", city: "Clermont-Ferrand", tags: "UCA", tool: "ade", url: "https://ent.uca.fr/", hpUrl: "" },
    { id: 'corse', name: "Université de Corse Pasquale Paoli", city: "Corte", tags: "UCPP Corse", tool: "hyperplanning", url: "https://campus.universita.corsica/", hpUrl: "" },
    { id: 'cotedazur', name: "Université Côte d'Azur", city: "Nice / Sophia Antipolis / Cannes", tags: "UCA Nice", tool: "hyperplanning", url: "https://ent.univ-cotedazur.fr/", hpUrl: "" },
    { id: 'evry', name: "Université d'Évry Paris-Saclay", city: "Évry-Courcouronnes", tags: "UEVE", tool: "celcat", url: "https://ent.univ-evry.fr/", hpUrl: "" },
    { id: 'grenoble', name: "Université Grenoble Alpes (UGA)", city: "Grenoble / Valence", tags: "UGA", tool: "ade", url: "https://leo.univ-grenoble-alpes.fr/", hpUrl: "" },
    { id: 'gustaveeiffel', name: "Université Gustave Eiffel", city: "Champs-sur-Marne / Marne-la-Vallée", tags: "UGE UPEM", tool: "ade", url: "https://ent.univ-gustave-eiffel.fr/", hpUrl: "" },
    { id: 'guyane', name: "Université de Guyane", city: "Cayenne / Kourou", tags: "UG", tool: "ade", url: "https://ent.univ-guyane.fr/", hpUrl: "" },
    { id: 'uha', name: "Université de Haute-Alsace (UHA)", city: "Mulhouse / Colmar", tags: "UHA", tool: "ade", url: "https://e-services.uha.fr/", hpUrl: "" },
    { id: 'champollion', name: "INU Champollion", city: "Albi / Castres / Rodez", tags: "INUC", tool: "ade", url: "https://ent.univ-jfc.fr/", hpUrl: "" },
    { id: 'reunion', name: "Université de La Réunion", city: "Saint-Denis / Le Tampon", tags: "UR", tool: "ade", url: "https://ent.univ-reunion.fr/", hpUrl: "" },
    { id: 'larochelle', name: "La Rochelle Université", city: "La Rochelle", tags: "LRU", tool: "ade", url: "https://ent.univ-lr.fr/", hpUrl: "" },
    { id: 'lehavre', name: "Université Le Havre Normandie", city: "Le Havre", tags: "ULHN", tool: "ade", url: "https://ent.univ-lehavre.fr/", hpUrl: "" },
    { id: 'lemans', name: "Le Mans Université", city: "Le Mans / Laval", tags: "LMU", tool: "ade", url: "https://ent.univ-lemans.fr/", hpUrl: "" },
    { id: 'lille', name: "Université de Lille", city: "Lille / Villeneuve-d'Ascq", tags: "ULille", tool: "celcat", url: "https://ent.univ-lille.fr/", hpUrl: "" },
    { id: 'limoges', name: "Université de Limoges", city: "Limoges / Brive / Guéret", tags: "Unilim", tool: "ade", url: "https://ent.unilim.fr/", hpUrl: "" },
    { id: 'ulco', name: "Université du Littoral Côte d'Opale (ULCO)", city: "Dunkerque / Calais / Boulogne / Saint-Omer", tags: "ULCO", tool: "ade", url: "https://ent.univ-littoral.fr/", hpUrl: "" },
    { id: 'lorraine', name: "Université de Lorraine", city: "Nancy / Metz / Épinal", tags: "UL", tool: "ade", url: "https://ent.univ-lorraine.fr/", hpUrl: "" },
    { id: 'lyon1', name: "Université Claude Bernard Lyon 1", city: "Lyon / Villeurbanne", tags: "UCBL Lyon 1", tool: "ade", url: "https://edt.univ-lyon1.fr/", hpUrl: "" },
    { id: 'lyon2', name: "Université Lumière Lyon 2", city: "Lyon / Bron", tags: "Lyon 2", tool: "ade", url: "https://ent.univ-lyon2.fr/", hpUrl: "" },
    { id: 'lyon3', name: "Université Jean Moulin Lyon 3", city: "Lyon / Bourg-en-Bresse", tags: "Lyon 3", tool: "ade", url: "https://ent.univ-lyon3.fr/", hpUrl: "" },
    { id: 'mayotte', name: "Université de Mayotte", city: "Dembéni", tags: "CUFR Mayotte", tool: "ade", url: "https://ent.univ-mayotte.fr/", hpUrl: "" },
    { id: 'montpellier', name: "Université de Montpellier", city: "Montpellier / Nîmes / Béziers", tags: "UM", tool: "ade", url: "https://ent.umontpellier.fr/", hpUrl: "" },
    { id: 'montpellier3', name: "Université de Montpellier Paul-Valéry", city: "Montpellier", tags: "UPVM Montpellier 3", tool: "ade", url: "https://ent.univ-montp3.fr/", hpUrl: "" },
    { id: 'nantes', name: "Nantes Université", city: "Nantes / Saint-Nazaire / La Roche-sur-Yon", tags: "NU UN", tool: "celcat", url: "https://ent.univ-nantes.fr/", hpUrl: "" },
    { id: 'nimes', name: "Nîmes Université", city: "Nîmes", tags: "Unimes", tool: "ade", url: "https://ent.unimes.fr/", hpUrl: "" },
    { id: 'unc', name: "Université de la Nouvelle-Calédonie", city: "Nouméa", tags: "UNC", tool: "ade", url: "https://ent.unc.nc/", hpUrl: "" },
    { id: 'orleans', name: "Université d'Orléans", city: "Orléans / Bourges / Chartres / Châteauroux", tags: "UO", tool: "celcat", url: "https://ent.univ-orleans.fr/", hpUrl: "" },
    { id: 'paris1', name: "Université Paris 1 Panthéon-Sorbonne", city: "Paris", tags: "Paris 1 Panthéon Sorbonne", tool: "hyperplanning", url: "https://ent.pantheonsorbonne.fr/", hpUrl: "https://ent.pantheonsorbonne.fr/" },
    { id: 'assas', name: "Université Paris-Panthéon-Assas", city: "Paris / Melun", tags: "Paris 2 Assas", tool: "hyperplanning", url: "https://ent.u-paris2.fr/", hpUrl: "" },
    { id: 'paris3', name: "Université Sorbonne Nouvelle", city: "Paris", tags: "Paris 3 USN", tool: "hyperplanning", url: "https://ent.sorbonne-nouvelle.fr/", hpUrl: "" },
    { id: 'sorbonne', name: "Sorbonne Université", city: "Paris", tags: "SU Paris 4 Paris 6 UPMC", tool: "ade", url: "https://ent.sorbonne-universite.fr/", hpUrl: "" },
    { id: 'uparis', name: "Université Paris Cité", city: "Paris", tags: "UPC Paris 5 Paris 7 Descartes Diderot", tool: "hyperplanning", url: "https://ent.u-paris.fr/", hpUrl: "https://edt.u-paris.fr/" },
    { id: 'paris8', name: "Université Paris 8 Vincennes-Saint-Denis", city: "Saint-Denis", tags: "Paris 8 P8", tool: "hyperplanning", url: "https://ent.univ-paris8.fr/", hpUrl: "" },
    { id: 'dauphine', name: "Université Paris Dauphine - PSL", city: "Paris", tags: "Paris 9 Dauphine PSL", tool: "hyperplanning", url: "https://my.dauphine.fr/", hpUrl: "" },
    { id: 'nanterre', name: "Université Paris Nanterre", city: "Nanterre / Saint-Cloud", tags: "Paris 10 UPN", tool: "ade", url: "https://ent.parisnanterre.fr/", hpUrl: "" },
    { id: 'saclay', name: "Université Paris-Saclay", city: "Orsay / Gif-sur-Yvette / Sceaux", tags: "UPSaclay Paris 11", tool: "ade", url: "https://edt.universite-paris-saclay.fr/", hpUrl: "" },
    { id: 'upec', name: "Université Paris-Est Créteil (UPEC)", city: "Créteil / Sénart / Fontainebleau", tags: "UPEC Paris 12", tool: "hyperplanning", url: "https://eprel.u-pec.fr/", hpUrl: "https://edt.u-pec.fr/" },
    { id: 'uspn', name: "Université Sorbonne Paris Nord", city: "Villetaneuse / Bobigny / Saint-Denis", tags: "USPN Paris 13 P13", tool: "hyperplanning", url: "https://etd.univ-spn.fr/emploi-du-temps/", hpUrl: "https://hyperplanning.univ-paris13.fr/2026-2027/etudiant" },
    { id: 'uvsq', name: "Université de Versailles Saint-Quentin (UVSQ)", city: "Versailles / Guyancourt / Vélizy", tags: "UVSQ Paris-Saclay", tool: "celcat", url: "https://ent.uvsq.fr/", hpUrl: "" },
    { id: 'uppa', name: "Université de Pau et des Pays de l'Adour (UPPA)", city: "Pau / Bayonne / Anglet / Tarbes", tags: "UPPA", tool: "ade", url: "https://ent.univ-pau.fr/", hpUrl: "" },
    { id: 'perpignan', name: "Université de Perpignan Via Domitia (UPVD)", city: "Perpignan / Narbonne / Carcassonne", tags: "UPVD", tool: "ade", url: "https://ent.univ-perp.fr/", hpUrl: "" },
    { id: 'upjv', name: "Université de Picardie Jules Verne (UPJV)", city: "Amiens / Beauvais / Saint-Quentin", tags: "UPJV Amiens", tool: "ade", url: "https://ent.u-picardie.fr/", hpUrl: "" },
    { id: 'poitiers', name: "Université de Poitiers", city: "Poitiers / Angoulême / Niort", tags: "UP", tool: "ade", url: "https://ent.univ-poitiers.fr/", hpUrl: "" },
    { id: 'upf', name: "Université de la Polynésie française (UPF)", city: "Punaauia / Tahiti", tags: "UPF", tool: "ade", url: "https://ent.upf.pf/", hpUrl: "" },
    { id: 'reims', name: "Université de Reims Champagne-Ardenne (URCA)", city: "Reims / Troyes / Charleville", tags: "URCA", tool: "ade", url: "https://ebureau.univ-reims.fr/", hpUrl: "" },
    { id: 'rennes', name: "Université de Rennes", city: "Rennes / Lannion / Saint-Malo", tags: "Rennes 1 UR", tool: "ade", url: "https://ent.univ-rennes.fr/", hpUrl: "" },
    { id: 'rennes2', name: "Université Rennes 2", city: "Rennes / Saint-Brieuc", tags: "UR2", tool: "ade", url: "https://ent.univ-rennes2.fr/", hpUrl: "" },
    { id: 'rouen', name: "Université de Rouen Normandie", city: "Rouen / Mont-Saint-Aignan / Évreux", tags: "URN", tool: "ade", url: "https://ent.univ-rouen.fr/", hpUrl: "" },
    { id: 'stetienne', name: "Université Jean Monnet Saint-Étienne", city: "Saint-Étienne / Roanne", tags: "UJM", tool: "ade", url: "https://myujm.univ-st-etienne.fr/", hpUrl: "" },
    { id: 'usmb', name: "Université Savoie Mont Blanc (USMB)", city: "Chambéry / Annecy / Le Bourget-du-Lac", tags: "USMB", tool: "ade", url: "https://ent.univ-smb.fr/", hpUrl: "" },
    { id: 'strasbourg', name: "Université de Strasbourg (Unistra)", city: "Strasbourg / Haguenau / Illkirch", tags: "Unistra", tool: "ade", url: "https://ernest.unistra.fr/", hpUrl: "" },
    { id: 'toulon', name: "Université de Toulon", city: "Toulon / La Garde / Draguignan", tags: "UTLN", tool: "hyperplanning", url: "https://ent.univ-tln.fr/", hpUrl: "https://edt.univ-tln.fr/" },
    { id: 'ut1', name: "Université Toulouse Capitole", city: "Toulouse", tags: "UT1 UT Capitole", tool: "ade", url: "https://ent.ut-capitole.fr/", hpUrl: "" },
    { id: 'ut2j', name: "Université Toulouse - Jean Jaurès", city: "Toulouse / Mirail", tags: "UT2J UT2", tool: "celcat", url: "https://ent.univ-tlse2.fr/", hpUrl: "" },
    { id: 'ut3', name: "Université de Toulouse (ex Paul Sabatier)", city: "Toulouse / Rangueil / Castres", tags: "UT3 UPS Paul Sabatier", tool: "celcat", url: "https://ent.univ-tlse3.fr/", hpUrl: "" },
    { id: 'tours', name: "Université de Tours", city: "Tours / Blois", tags: "UT", tool: "ade", url: "https://ent.univ-tours.fr/", hpUrl: "" },
    { id: 'uphf', name: "Université Polytechnique Hauts-de-France (UPHF)", city: "Valenciennes / Maubeuge / Cambrai", tags: "UPHF UVHC", tool: "hyperplanning", url: "https://ent.uphf.fr/", hpUrl: "https://vtmob.uphf.fr/" },
    { id: 'utbm', name: "Université de Technologie de Belfort-Montbéliard", city: "Belfort / Montbéliard / Sevenans", tags: "UTBM", tool: "ade", url: "https://ent.utbm.fr/", hpUrl: "" },
    { id: 'utc', name: "Université de Technologie de Compiègne", city: "Compiègne", tags: "UTC", tool: "ade", url: "https://ent.utc.fr/", hpUrl: "" },
    { id: 'utt', name: "Université de Technologie de Troyes", city: "Troyes", tags: "UTT", tool: "ade", url: "https://ent.utt.fr/", hpUrl: "" },
    { id: 'uttop', name: "Université de Technologie Tarbes Occitanie Pyrénées", city: "Tarbes", tags: "UTTOP ENIT", tool: "ade", url: "https://ent.uttop.fr/", hpUrl: "" }
  ];

  const TOOL_LABELS = {
    hyperplanning: 'Hyperplanning',
    ade: 'ADE Campus',
    celcat: 'Celcat / ENT'
  };

  const TYPE_META = {
    CM: { label: 'CM', color: '#38bdf8' },
    TD: { label: 'TD', color: '#34d399' },
    TP: { label: 'TP', color: '#a78bfa' },
    EXAM: { label: 'Examen', color: '#fb7185' },
    AUTRE: { label: 'Autre', color: '#94a3b8' }
  };

  const GUIDE_STEPS = {
    hyperplanning: `
      <ol class="edt-steps">
        <li>Ouvre l'<strong>Espace Étudiants</strong> d'Hyperplanning de ta fac (évite l'Espace Invités, où le bouton iCal est souvent désactivé) et connecte-toi avec tes codes ENT.</li>
        <li>Va dans <strong>Cours → Emploi du temps (en grille)</strong> pour afficher ta semaine.</li>
        <li>Clique sur l'icône <strong>iCal</strong> (calendrier avec flèche) en haut à droite de la grille.</li>
        <li>Coche <strong>Toutes les semaines publiées</strong> puis copie toute l'adresse dans le champ <em>URL de synchronisation</em> (<code>https://...</code> ou <code>webcal://...</code>).</li>
        <li>Colle ce lien ci-dessous puis clique sur <strong>Enregistrer & Synchroniser</strong>.</li>
      </ol>
    `,
    ade: `
      <ol class="edt-steps">
        <li>Connecte-toi à l'ENT de ta fac et ouvre l'outil <strong>Emploi du temps / ADE Campus</strong>.</li>
        <li>Dans l'arborescence à gauche, sélectionne ta filière et tes groupes de TD/TP.</li>
        <li>Clique sur l'icône <strong>Exporter / Calendrier</strong> en bas à gauche de la fenêtre.</li>
        <li>Sélectionne la période du semestre (ou de l'année), clique sur <strong>Générer URL</strong> et copie le lien complet.</li>
        <li>Colle ce lien ci-dessous puis clique sur <strong>Enregistrer & Synchroniser</strong>.</li>
      </ol>
    `,
    celcat: `
      <ol class="edt-steps">
        <li>Connecte-toi à ton ENT puis ouvre ton emploi du temps <strong>Celcat / Mon EDT</strong>.</li>
        <li>Clique sur <strong>Abonnement iCal</strong>, <strong>Flux iCal / RSS</strong> ou <strong>Exporter</strong> (en haut à droite ou dans le menu latéral).</li>
        <li>Copie l'adresse <code>.ics</code> ou <code>webcal://</code> et colle-la ci-dessous.</li>
        <li><em>En secours :</em> si ta fac ne propose pas de lien public, télécharge le fichier <code>.ics</code> et dépose-le dans la zone <strong>Fichier .ics local</strong>.</li>
      </ol>
    `
  };

  const DB_NAME = 'centralstud_edt_db';
  const LS_KEY = 'centralstud_edt_fallback_v1';

  const State = {
    config: {
      url: '',
      uniId: '',
      sourceType: 'none', // 'url' | 'file' | 'demo' | 'none'
      fileName: '',
      autoRefreshMin: 15,
      lastSync: null,
      lastError: null
    },
    events: []
  };

  const UIState = {
    view: window.innerWidth < 760 ? 'day' : 'week', // 'week' | 'day' | 'list'
    weekOffset: 0,
    selectedDayIdx: Math.min(5, Math.max(0, (new Date().getDay() + 6) % 7)), // 0=Lun .. 5=Sam
    search: '',
    hiddenTypes: new Set(),
    showConfig: false,
    syncing: false,
    uniFilter: '',
    selectedUniId: '',
    guideTab: 'hyperplanning',
    modalEvent: null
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
    const old = document.getElementById('edt-module-styles');
    if (old) old.remove();
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = MODULE_CSS;
    document.head.appendChild(s);
  }

  function esc(s) {
    return String(s ?? '').replace(/&/g, '&').replace(/</g, '<').replace(/>/g, '>').replace(/"/g, '"');
  }

  function normalizeStr(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  function fmtTime(iso) {
    return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  function fmtDuration(startIso, endIso) {
    const mins = Math.max(0, Math.round((new Date(endIso) - new Date(startIso)) / 60000));
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m} min`;
    return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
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
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff, 0, 0, 0, 0);
  }

  function minutesOfDay(d) {
    return d.getHours() * 60 + d.getMinutes();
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
      if (State.config.uniId) {
        UIState.selectedUniId = State.config.uniId;
        const u = FRENCH_UNIVERSITIES.find(x => x.id === State.config.uniId);
        if (u) UIState.guideTab = u.tool;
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
      const mDate = val.match(/^(\d{4})(\d{2})(\d{2})$/);
      if (mDate) {
        return { date: new Date(+mDate[1], +mDate[2] - 1, +mDate[3], 8, 0, 0), allDay: true };
      }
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
      if (/\b(EXAM|EXAMEN|PARTIEL|DS|CC|CONTROLE|CONTRÔLE|EVALUATION|ÉVALUATION|GALOP)\b/.test(txt)) return 'EXAM';
      if (/\b(TP|TRAVAUX PRATIQUES|LABO)\b/.test(txt)) return 'TP';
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
            const end = cur.end && cur.end > cur.start ? cur.end : new Date(cur.start.getTime() + 60 * 60 * 1000);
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
        const key = line.slice(0, colonIdx).toUpperCase().split(';')[0];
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

  function getFilteredEvents() {
    const q = normalizeStr(UIState.search.trim());
    return State.events.filter(ev => {
      if (UIState.hiddenTypes.has(ev.type)) return false;
      if (!q) return true;
      return normalizeStr(`${ev.summary} ${ev.location} ${ev.description}`).includes(q);
    });
  }

  // Algorithme de placement côte à côte pour les cours qui se chevauchent
  function layoutOverlappingEvents(dayEvents) {
    const items = dayEvents
      .map(ev => ({
        ev,
        startMin: minutesOfDay(new Date(ev.start)),
        endMin: Math.max(minutesOfDay(new Date(ev.start)) + 30, minutesOfDay(new Date(ev.end)))
      }))
      .sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);

    const laidOut = [];
    let cluster = [];
    let clusterEnd = -1;

    const flushCluster = () => {
      if (cluster.length === 0) return;
      const colEnds = [];
      for (const item of cluster) {
        let placedCol = -1;
        for (let c = 0; c < colEnds.length; c++) {
          if (colEnds[c] <= item.startMin) { placedCol = c; break; }
        }
        if (placedCol === -1) {
          placedCol = colEnds.length;
          colEnds.push(item.endMin);
        } else {
          colEnds[placedCol] = item.endMin;
        }
        item.col = placedCol;
      }
      const totalCols = Math.max(1, colEnds.length);
      for (const item of cluster) {
        item.totalCols = totalCols;
        laidOut.push(item);
      }
      cluster = [];
      clusterEnd = -1;
    };

    for (const item of items) {
      if (cluster.length === 0 || item.startMin < clusterEnd) {
        cluster.push(item);
        clusterEnd = Math.max(clusterEnd, item.endMin);
      } else {
        flushCluster();
        cluster.push(item);
        clusterEnd = item.endMin;
      }
    }
    flushCluster();
    return laidOut;
  }

  function jumpToNextBusyWeek() {
    const now = Date.now();
    const target = State.events.find(ev => new Date(ev.end).getTime() >= now) || State.events[0];
    if (!target) return;
    const baseMon = getMonday(0);
    const evDate = new Date(target.start);
    const evDay = evDate.getDay();
    const evMonDiff = evDay === 0 ? -6 : 1 - evDay;
    const evMon = new Date(evDate.getFullYear(), evDate.getMonth(), evDate.getDate() + evMonDiff, 0, 0, 0, 0);
    UIState.weekOffset = Math.round((evMon - baseMon) / (7 * 24 * 3600 * 1000));
    UIState.selectedDayIdx = Math.min(5, Math.max(0, (evDate.getDay() + 6) % 7));
    render();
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
      if (Host.mounted) render();
      return false;
    }
  }

  function loadDemoSchedule() {
    const mon = getMonday(0);
    const mk = (dayIdx, sh, sm, eh, em, summary, location, type, desc) => {
      const s = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + dayIdx, sh, sm, 0);
      const e = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + dayIdx, eh, em, 0);
      return {
        uid: `demo_${dayIdx}_${sh}_${sm}`,
        summary, location,
        description: desc || 'Enseignant : M. Martin\nGroupe : L1 Promo A',
        start: s.toISOString(), end: e.toISOString(), allDay: false, type
      };
    };
    State.events = [
      mk(0, 8, 30, 10, 30, 'CM — Microéconomie', 'Amphi A', 'CM', 'Enseignant : Pr. Lefèvre\nIntroduction à la théorie du consommateur'),
      mk(0, 11, 0, 12, 30, 'TD — Mathématiques appliquées', 'Salle B204', 'TD', 'Groupe TD 2 — Exercices matrices'),
      mk(0, 14, 0, 16, 0, 'CM — Droit constitutionnel', 'Amphi C', 'CM', 'Enseignant : Mme Laurent'),
      mk(1, 9, 0, 11, 0, 'TP — Statistiques & Excel', 'Labo Info 2', 'TP', 'Apporter clé USB / identifiants'),
      mk(1, 13, 30, 15, 30, 'TD — Anglais économique', 'Salle L108', 'TD', 'Groupe B1/B2'),
      mk(2, 10, 0, 12, 0, 'CM — Macroéconomie', 'Amphi A', 'CM'),
      mk(2, 14, 30, 16, 30, 'TD — Comptabilité générale', 'Salle D112', 'TD'),
      mk(3, 8, 30, 10, 30, 'CM — Histoire des faits économiques', 'Amphi B', 'CM'),
      mk(3, 13, 30, 15, 0, 'TP — Python pour la gestion', 'Salle Info 4', 'TP'),
      mk(4, 9, 30, 11, 30, 'EXAM — Contrôle continu Microéconomie', 'Amphi B', 'EXAM', 'Calculatrice collège autorisée • Pièce d’identité obligatoire')
    ];
    State.config.sourceType = 'demo';
    State.config.fileName = 'Démo semaine en cours';
    State.config.lastSync = new Date().toISOString();
    State.config.lastError = null;
    Storage.save().then(() => {
      UIState.showConfig = false;
      UIState.weekOffset = 0;
      Host.options.onUpdate?.(EDTModule.getSummary());
      render();
    });
  }

  function renderUniItemsHtml(query) {
    const q = normalizeStr(query.trim());
    const matches = q
      ? FRENCH_UNIVERSITIES.filter(u => normalizeStr(`${u.name} ${u.city} ${u.tags}`).includes(q))
      : FRENCH_UNIVERSITIES;

    if (matches.length === 0) {
      const gUrl = `https://www.google.com/search?q=${encodeURIComponent(`hyperplanning emploi du temps ${query.trim()}`)}`;
      return `
        <div style="padding:0.9rem;text-align:center;">
          <div class="edt-muted" style="margin-bottom:0.55rem;">Aucun établissement trouvé pour « ${esc(query)} ».</div>
          <a href="${gUrl}" target="_blank" rel="noopener noreferrer" class="edt-btn edt-btn-sm edt-btn-primary">Rechercher « ${esc(query)} » sur Google ↗</a>
        </div>
      `;
    }

    return matches.map(u => `
      <button type="button" class="edt-uni-item ${u.id === UIState.selectedUniId ? 'selected' : ''}" data-uni-id="${esc(u.id)}">
        <div>
          <div class="edt-uni-name">${esc(u.name)}</div>
          <div class="edt-uni-sub">${esc(u.city)}</div>
        </div>
        <span class="edt-badge ${u.tool === 'hyperplanning' ? 'edt-badge-info' : 'edt-badge-neutral'}">${esc(TOOL_LABELS[u.tool] || 'ENT')}</span>
      </button>
    `).join('');
  }

  function renderWeekView(filtered, monday, now, currentEvent) {
    const dayDates = Array.from({ length: 6 }, (_, i) =>
      new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)
    );

    // Masquer le samedi automatiquement s'il n'y a aucun cours ce samedi-là (5 colonnes = beaucoup plus lisible)
    const hasSaturday = filtered.some(ev => sameDay(new Date(ev.start), dayDates[5]));
    const colsCount = hasSaturday ? 6 : 5;
    const activeDays = dayDates.slice(0, colsCount);

    const weekEvents = filtered.filter(ev => {
      const d = new Date(ev.start);
      return activeDays.some(ad => sameDay(d, ad));
    });

    if (weekEvents.length === 0) {
      return `
        <div style="text-align:center;padding:2.6rem 1rem;border:1px dashed var(--edt-border-strong);border-radius:14px;background:rgba(7,13,25,0.45);">
          <div style="font-size:1.05rem;font-weight:700;margin-bottom:0.35rem;">Aucun cours sur cette semaine</div>
          <p class="edt-muted" style="margin:0 0 1rem;">Semaine de vacances, révisions, ou aucun cours ne correspond à ton filtre.</p>
          <button type="button" class="edt-btn edt-btn-primary edt-btn-sm" id="edt-jump-busy">Aller à la prochaine semaine avec cours →</button>
        </div>
      `;
    }

    // Plage horaire auto-ajustée (minimum 8h–19h, étendue si un cours sort de cette plage)
    let startHour = 8;
    let endHour = 19;
    let hasAllDay = false;

    for (const ev of weekEvents) {
      if (ev.allDay) { hasAllDay = true; continue; }
      const s = new Date(ev.start);
      const e = new Date(ev.end);
      startHour = Math.min(startHour, Math.max(6, s.getHours()));
      endHour = Math.max(endHour, Math.min(23, e.getHours() + (e.getMinutes() > 0 ? 1 : 0)));
    }
    const totalHours = Math.max(6, endHour - startHour);
    const totalHeight = totalHours * HOUR_PX;
    const nowMin = minutesOfDay(now);
    const showNowLine = nowMin >= startHour * 60 && nowMin <= endHour * 60;
    const nowTopPx = ((nowMin - startHour * 60) / 60) * HOUR_PX;

    let html = `<div class="edt-cal-scroll"><div class="edt-cal-inner" style="--edt-cols:${colsCount};">`;

    // En-tête des jours
    html += `<div class="edt-cal-header"><div class="edt-cal-corner">Heure</div>`;
    for (const d of activeDays) {
      const isToday = sameDay(d, now);
      const dayShort = d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '');
      html += `
        <div class="edt-cal-day-hd ${isToday ? 'today' : ''}">
          <div class="edt-cal-day-lbl">${esc(dayShort)}</div>
          <div class="edt-cal-day-num">${d.getDate()}</div>
        </div>
      `;
    }
    html += `</div>`;

    // Ligne événements "Journée entière" si présente
    if (hasAllDay) {
      html += `<div class="edt-allday-row"><div class="edt-cal-corner">Jour</div>`;
      for (const d of activeDays) {
        const adEvs = weekEvents.filter(ev => ev.allDay && sameDay(new Date(ev.start), d));
        html += `<div class="edt-allday-cell">${adEvs.map(ev =>
          `<div class="edt-allday-pill" data-open-ev="${esc(ev.uid)}|${esc(ev.start)}">${esc(ev.summary)}</div>`
        ).join('')}</div>`;
      }
      html += `</div>`;
    }

    // Corps horaire
    html += `<div class="edt-cal-body" style="height:${totalHeight}px;">`;

    // Colonne des heures à gauche
    html += `<div class="edt-time-col" style="height:${totalHeight}px;">`;
    for (let h = startHour; h <= endHour; h++) {
      if (h === startHour || h === endHour) continue;
      const top = (h - startHour) * HOUR_PX;
      html += `<div class="edt-time-lbl" style="top:${top}px;">${String(h).padStart(2, '0')}h</div>`;
    }
    html += `<div class="edt-time-lbl" style="top:10px;">${String(startHour).padStart(2, '0')}h</div></div>`;

    // Colonnes de chaque jour
    for (const d of activeDays) {
      const isToday = sameDay(d, now);
      const dayTimed = weekEvents.filter(ev => !ev.allDay && sameDay(new Date(ev.start), d));
      const placed = layoutOverlappingEvents(dayTimed);

      html += `<div class="edt-day-track ${isToday ? 'today' : ''}" style="height:${totalHeight}px;">`;

      // Lignes horaires
      for (let h = 0; h < totalHours; h++) {
        const top = h * HOUR_PX;
        if (h > 0) html += `<div class="edt-hour-line" style="top:${top}px;"></div>`;
        html += `<div class="edt-half-line" style="top:${top + HOUR_PX / 2}px;"></div>`;
      }

      // Ligne d'heure actuelle en direct
      if (isToday && showNowLine) {
        html += `<div class="edt-now-line" style="top:${nowTopPx}px;"></div>`;
      }

      // Blocs de cours proportionnels
      for (const item of placed) {
        const ev = item.ev;
        const topPx = Math.max(0, ((item.startMin - startHour * 60) / 60) * HOUR_PX) + 2;
        const rawH = ((item.endMin - item.startMin) / 60) * HOUR_PX - 4;
        const heightPx = Math.max(36, rawH);
        const widthPct = 100 / item.totalCols;
        const leftPct = item.col * widthPct;
        const isNow = currentEvent && currentEvent.uid === ev.uid && currentEvent.start === ev.start;
        const clampLines = heightPx < 58 ? 1 : heightPx < 92 ? 2 : 3;

        html += `
          <div class="edt-slot type-${esc(ev.type)} ${isNow ? 'is-now' : ''}"
               data-open-ev="${esc(ev.uid)}|${esc(ev.start)}"
               style="top:${topPx}px;height:${heightPx}px;left:calc(${leftPct}% + 3px);width:calc(${widthPct}% - 6px);">
            <div class="edt-slot-top">
              <span>${fmtTime(ev.start)} – ${fmtTime(ev.end)}</span>
              ${ev.type !== 'AUTRE' ? `<span class="edt-slot-tag">${esc(ev.type)}</span>` : ''}
            </div>
            <div class="edt-slot-title" style="-webkit-line-clamp:${clampLines};">${esc(ev.summary)}</div>
            ${ev.location && heightPx >= 52 ? `<div class="edt-slot-loc">📍 ${esc(ev.location)}</div>` : ''}
          </div>
        `;
      }

      html += `</div>`;
    }

    html += `</div></div></div>`;
    return html;
  }

  function renderDayView(filtered, monday, now) {
    const dayDates = Array.from({ length: 6 }, (_, i) =>
      new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)
    );
    const activeDate = dayDates[UIState.selectedDayIdx] || dayDates[0];
    const dayEvs = filtered.filter(ev => sameDay(new Date(ev.start), activeDate));

    let html = `<div class="edt-day-pills">`;
    dayDates.forEach((d, i) => {
      const cnt = filtered.filter(ev => sameDay(new Date(ev.start), d)).length;
      const dShort = d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '');
      html += `
        <button type="button" class="edt-day-pill ${i === UIState.selectedDayIdx ? 'active' : ''}" data-pick-day="${i}">
          <div class="p-name">${esc(dShort)}${sameDay(d, now) ? ' • Auj.' : ''}</div>
          <div class="p-date">${d.getDate()}</div>
          <div class="p-cnt">${cnt > 0 ? `${cnt} cours` : 'Libre'}</div>
        </button>
      `;
    });
    html += `</div>`;

    if (dayEvs.length === 0) {
      return html + `
        <div style="text-align:center;padding:2.2rem 1rem;border:1px dashed var(--edt-border-strong);border-radius:14px;">
          <div style="font-weight:700;margin-bottom:0.3rem;">Aucun cours le ${esc(activeDate.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))}</div>
          <div class="edt-muted">Choisis un autre jour ci-dessus ou change de semaine.</div>
        </div>
      `;
    }

    dayEvs.forEach((ev, idx) => {
      if (idx > 0 && !ev.allDay && !dayEvs[idx - 1].allDay) {
        const gapMin = Math.round((new Date(ev.start) - new Date(dayEvs[idx - 1].end)) / 60000);
        if (gapMin >= 20) {
          const gh = Math.floor(gapMin / 60);
          const gm = gapMin % 60;
          const gapTxt = gh > 0 ? (gm > 0 ? `${gh}h${String(gm).padStart(2, '0')}` : `${gh}h`) : `${gm} min`;
          html += `<div class="edt-gap-bar">Pause de ${gapTxt}</div>`;
        }
      }
      html += `
        <div class="edt-day-card type-${esc(ev.type)}" data-open-ev="${esc(ev.uid)}|${esc(ev.start)}">
          <div>
            <div class="edt-day-time">${ev.allDay ? 'Journée' : `${fmtTime(ev.start)} – ${fmtTime(ev.end)}`}</div>
            ${!ev.allDay ? `<div class="edt-day-dur">Durée : ${fmtDuration(ev.start, ev.end)}</div>` : ''}
            <span class="edt-badge edt-badge-neutral" style="margin-top:0.45rem;">${esc(ev.type)}</span>
          </div>
          <div>
            <div style="font-size:1rem;font-weight:800;color:#fff;line-height:1.3;margin-bottom:0.35rem;">${esc(ev.summary)}</div>
            ${ev.location ? `<div style="font-size:0.86rem;font-weight:600;color:#e0f2fe;margin-bottom:0.3rem;">📍 ${esc(ev.location)}</div>` : ''}
            ${ev.description ? `<div style="font-size:0.81rem;color:rgba(226,232,240,0.82);white-space:pre-line;line-height:1.4;">${esc(ev.description.slice(0, 220))}${ev.description.length > 220 ? '…' : ''}</div>` : ''}
          </div>
        </div>
      `;
    });

    return html;
  }

  function renderListView(filtered) {
    const upcoming = filtered.filter(ev => new Date(ev.end).getTime() >= Date.now()).slice(0, 50);
    if (upcoming.length === 0) {
      return `<p class="edt-muted" style="text-align:center;padding:1.8rem 0;">Aucun cours à venir trouvé.</p>`;
    }

    let html = '';
    let lastDayKey = '';
    for (const ev of upcoming) {
      const d = new Date(ev.start);
      const dayKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      if (dayKey !== lastDayKey) {
        lastDayKey = dayKey;
        const lbl = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
        html += `<div class="edt-list-day-hd">${esc(lbl)}</div>`;
      }
      html += `
        <div class="edt-list-item type-${esc(ev.type)}" data-open-ev="${esc(ev.uid)}|${esc(ev.start)}">
          <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;">
            <div style="font-family:ui-monospace,monospace;font-weight:800;font-size:0.88rem;min-width:108px;color:#fff;">
              ${ev.allDay ? 'Journée' : `${fmtTime(ev.start)} – ${fmtTime(ev.end)}`}
            </div>
            <div>
              <div style="font-weight:700;color:#fff;">${esc(ev.summary)}</div>
              ${ev.location ? `<div style="font-size:0.8rem;color:rgba(226,232,240,0.85);">📍 ${esc(ev.location)}</div>` : ''}
            </div>
          </div>
          <span class="edt-badge edt-badge-neutral">${esc(ev.type)}</span>
        </div>
      `;
    }
    return html;
  }

  function renderModal() {
    const ev = UIState.modalEvent;
    if (!ev) return '';
    const d = new Date(ev.start);
    const dateStr = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return `
      <div class="edt-modal-backdrop" id="edt-modal-bg">
        <div class="edt-modal" role="dialog" aria-modal="true">
          <div class="edt-between" style="margin-bottom:0.85rem;">
            <span class="edt-badge edt-badge-info">${esc(TYPE_META[ev.type]?.label || ev.type)}</span>
            <button type="button" class="edt-btn edt-btn-sm" id="edt-modal-close">✕ Fermer</button>
          </div>
          <h3 style="margin:0 0 0.9rem;font-size:1.12rem;line-height:1.35;">${esc(ev.summary)}</h3>
          <div class="edt-modal-row">
            <div class="edt-modal-k">Date</div>
            <div class="edt-modal-v" style="text-transform:capitalize;">${esc(dateStr)}</div>
          </div>
          <div class="edt-modal-row">
            <div class="edt-modal-k">Horaire</div>
            <div class="edt-modal-v">${ev.allDay ? 'Journée entière' : `${fmtTime(ev.start)} – ${fmtTime(ev.end)} (${fmtDuration(ev.start, ev.end)})`}</div>
          </div>
          <div class="edt-modal-row">
            <div class="edt-modal-k">Salle / Lieu</div>
            <div class="edt-modal-v">${ev.location ? `📍 ${esc(ev.location)}` : '<span class="edt-muted">Non précisée</span>'}</div>
          </div>
          ${ev.description ? `
            <div class="edt-modal-row">
              <div class="edt-modal-k">Détails</div>
              <div class="edt-modal-v">${esc(ev.description)}</div>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function render() {
    if (!Host.mounted || !Host.rootEl) return;
    const cfg = State.config;
    const hasData = State.events.length > 0;
    const showCfg = UIState.showConfig || !hasData;
    const { currentEvent, nextEvent } = getLiveStatus();
    const now = new Date();
    const selectedUni = FRENCH_UNIVERSITIES.find(u => u.id === UIState.selectedUniId) || null;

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
          <strong>Info synchro :</strong> ${esc(cfg.lastError)} <span style="color:#fecdd3;">(Ton dernier emploi du temps en cache reste affiché.)</span>
        </div>` : ''}
      </div>
    `;

    if (showCfg) {
      const hpSearchUrl = selectedUni
        ? `https://www.google.com/search?q=${encodeURIComponent(`hyperplanning etudiant ${selectedUni.name}`)}`
        : '';

      html += `
        <div class="edt-card">
          <div class="edt-guide-box">
            <div class="edt-between" style="margin-bottom:0.65rem;">
              <strong>Étape 1 — Choisis ton université en France (${FRENCH_UNIVERSITIES.length} facs)</strong>
              <span class="edt-badge edt-badge-info">Sélecteur national</span>
            </div>

            <label class="edt-label">Rechercher par nom d'université, ville ou sigle (ex : Sorbonne, Rennes, Lyon, AMU, USPN…)</label>
            <input type="text" class="edt-input" id="edt-uni-search" placeholder="Tape le nom de ta fac ou ta ville…" value="${esc(UIState.uniFilter)}">

            <div class="edt-uni-list" id="edt-uni-list">
              ${renderUniItemsHtml(UIState.uniFilter)}
            </div>

            ${selectedUni ? `
              <div class="edt-uni-selected-bar">
                <div>
                  <div style="font-weight:700;font-size:0.9rem;">${esc(selectedUni.name)}</div>
                  <div class="edt-muted">${esc(selectedUni.city)} • Outil habituel : <strong>${esc(TOOL_LABELS[selectedUni.tool])}</strong></div>
                </div>
                <div class="edt-row">
                  ${selectedUni.hpUrl ? `<a href="${esc(selectedUni.hpUrl)}" target="_blank" rel="noopener noreferrer" class="edt-btn edt-btn-primary edt-btn-sm">Ouvrir Hyperplanning ↗</a>` : ''}
                  <a href="${esc(selectedUni.url)}" target="_blank" rel="noopener noreferrer" class="edt-btn ${selectedUni.hpUrl ? '' : 'edt-btn-primary'} edt-btn-sm">Ouvrir l'ENT / EDT ↗</a>
                  <a href="${hpSearchUrl}" target="_blank" rel="noopener noreferrer" class="edt-btn edt-btn-sm" title="Trouver le lien Hyperplanning de l'année en cours">Chercher Hyperplanning ↗</a>
                </div>
              </div>
            ` : `<div class="edt-muted" style="margin-top:0.55rem;">Clique sur ton université dans la liste ci-dessus pour ouvrir directement son portail.</div>`}

            <div style="border-top:1px solid var(--edt-border);padding-top:0.75rem;margin-top:0.85rem;">
              <strong style="font-size:0.86rem;">Consignes pour copier ton lien iCal (.ics) :</strong>
              <div class="edt-tab-bar">
                <button type="button" class="edt-tab ${UIState.guideTab === 'hyperplanning' ? 'active' : ''}" data-gtab="hyperplanning">Hyperplanning</button>
                <button type="button" class="edt-tab ${UIState.guideTab === 'ade' ? 'active' : ''}" data-gtab="ade">ADE Campus</button>
                <button type="button" class="edt-tab ${UIState.guideTab === 'celcat' ? 'active' : ''}" data-gtab="celcat">Celcat / Autre ENT</button>
              </div>
              ${GUIDE_STEPS[UIState.guideTab] || GUIDE_STEPS.hyperplanning}
            </div>
          </div>

          <h3 style="margin:0 0 0.8rem;font-size:0.95rem;">Étape 2 — Connecter ton emploi du temps dans Centralstud</h3>
          <div class="edt-grid-2">
            <div style="background:var(--edt-surface-alt);border:1px solid var(--edt-border);border-radius:12px;padding:1rem;">
              <div class="edt-between" style="margin-bottom:0.5rem;">
                <strong>Lien ENT en direct (Recommandé)</strong>
                <span class="edt-badge edt-badge-ok">Auto-actualisé</span>
              </div>
              <p class="edt-muted" style="margin:0 0 0.75rem;">
                Colle une seule fois ton lien d'abonnement <code>.ics</code> / <code>webcal://</code>. Tes cours se mettront à jour automatiquement en réseau, sans jamais demander tes codes ENT.
              </p>
              <div style="margin-bottom:0.65rem;">
                <label class="edt-label">URL d'abonnement calendrier ENT</label>
                <input type="url" class="edt-input" id="edt-url-in" placeholder="https://hyperplanning.../Telechargements/ical/..." value="${esc(cfg.url)}">
              </div>
              <div style="margin-bottom:0.8rem;">
                <label class="edt-label">Fréquence d'actualisation auto</label>
                <select class="edt-select" id="edt-freq-in">
                  <option value="5" ${cfg.autoRefreshMin === 5 ? 'selected' : ''}>Toutes les 5 min</option>
                  <option value="15" ${cfg.autoRefreshMin === 15 ? 'selected' : ''}>Toutes les 15 min</option>
                  <option value="30" ${cfg.autoRefreshMin === 30 ? 'selected' : ''}>Toutes les 30 min</option>
                  <option value="60" ${cfg.autoRefreshMin === 60 ? 'selected' : ''}>Toutes les heures</option>
                </select>
              </div>
              <div class="edt-row">
                <button type="button" class="edt-btn edt-btn-primary" id="edt-save-url" ${UIState.syncing ? 'disabled' : ''}>Enregistrer & Synchroniser</button>
                ${cfg.url ? `<button type="button" class="edt-btn edt-btn-danger edt-btn-sm" id="edt-clear">Déconnecter</button>` : ''}
              </div>
            </div>

            <div style="background:var(--edt-surface-alt);border:1px solid var(--edt-border);border-radius:12px;padding:1rem;display:flex;flex-direction:column;justify-content:space-between;">
              <div>
                <div class="edt-between" style="margin-bottom:0.5rem;">
                  <strong>Secours : Fichier .ics local</strong>
                  <span class="edt-badge edt-badge-neutral">Hors ligne</span>
                </div>
                <p class="edt-muted" style="margin:0 0 0.75rem;">
                  Si ton ENT ne donne pas de lien d'abonnement public, exporte un fichier <code>.ics</code> et dépose-le ici.
                </p>
                <div class="edt-dropzone" id="edt-dz">
                  <label class="edt-btn edt-btn-sm" style="margin-bottom:0.4rem;">
                    Choisir un fichier .ics
                    <input type="file" id="edt-file-in" accept=".ics,text/calendar" class="edt-hidden">
                  </label>
                  <div class="edt-muted">ou glisse-dépose ton fichier ici</div>
                </div>
              </div>
              <div style="margin-top:0.85rem;padding-top:0.75rem;border-top:1px solid var(--edt-border);" class="edt-between">
                <span class="edt-muted">Tester la nouvelle grille ?</span>
                <button type="button" class="edt-btn edt-btn-sm" id="edt-demo-btn">Charger un EDT de démo</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (hasData) {
      if (currentEvent) {
        html += `
          <div class="edt-card edt-hero live-now" data-open-ev="${esc(currentEvent.uid)}|${esc(currentEvent.start)}" style="cursor:pointer;">
            <div class="edt-between">
              <div>
                <span class="edt-badge edt-badge-ok" style="margin-bottom:0.35rem;"><span class="edt-dot-live"></span> En cours maintenant</span>
                <div style="font-size:1.05rem;font-weight:800;">${esc(currentEvent.summary)}</div>
                <div class="edt-muted" style="color:#cbd5e1;">${fmtTime(currentEvent.start)} – ${fmtTime(currentEvent.end)} ${currentEvent.location ? `• 📍 ${esc(currentEvent.location)}` : ''}</div>
              </div>
              <span class="edt-badge edt-badge-neutral">${esc(currentEvent.type)}</span>
            </div>
          </div>
        `;
      } else if (nextEvent) {
        const dNext = new Date(nextEvent.start);
        const dayLbl = sameDay(dNext, now) ? "Aujourd'hui" : dNext.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' });
        html += `
          <div class="edt-card edt-hero" data-open-ev="${esc(nextEvent.uid)}|${esc(nextEvent.start)}" style="cursor:pointer;">
            <div class="edt-between">
              <div>
                <span class="edt-badge edt-badge-info" style="margin-bottom:0.35rem;">Prochain cours • ${esc(dayLbl)}</span>
                <div style="font-size:1.05rem;font-weight:800;">${esc(nextEvent.summary)}</div>
                <div class="edt-muted" style="color:#cbd5e1;">${fmtTime(nextEvent.start)} – ${fmtTime(nextEvent.end)} ${nextEvent.location ? `• 📍 ${esc(nextEvent.location)}` : ''}</div>
              </div>
              <span class="edt-badge edt-badge-neutral">${esc(nextEvent.type)}</span>
            </div>
          </div>
        `;
      }

      const monday = getMonday(UIState.weekOffset);
      const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6, 23, 59, 59);
      const filtered = getFilteredEvents();

      // Calcul volume horaire de la semaine affichée
      const weekTimed = filtered.filter(ev => {
        const s = new Date(ev.start);
        return !ev.allDay && s >= monday && s <= sunday;
      });
      const weekMins = weekTimed.reduce((acc, ev) => acc + Math.max(0, (new Date(ev.end) - new Date(ev.start)) / 60000), 0);
      const wH = Math.floor(weekMins / 60);
      const wM = Math.round(weekMins % 60);
      const weekVol = weekMins > 0 ? `${wH}h${wM ? String(wM).padStart(2, '0') : ''}` : '0h';
      const friday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 5);

      html += `
        <div class="edt-card" style="padding:1.05rem;">
          <div class="edt-between" style="margin-bottom:0.8rem;">
            <div class="edt-row">
              <div class="edt-seg">
                <button type="button" class="${UIState.view === 'week' ? 'active' : ''}" id="edt-v-week">Semaine</button>
                <button type="button" class="${UIState.view === 'day' ? 'active' : ''}" id="edt-v-day">Jour</button>
                <button type="button" class="${UIState.view === 'list' ? 'active' : ''}" id="edt-v-list">À venir</button>
              </div>
              ${UIState.view !== 'list' ? `
                <div class="edt-row" style="gap:0.3rem;">
                  <button type="button" class="edt-btn edt-btn-sm" id="edt-prev-w" title="Semaine précédente">←</button>
                  <button type="button" class="edt-btn edt-btn-sm" id="edt-today-w">Aujourd'hui</button>
                  <button type="button" class="edt-btn edt-btn-sm" id="edt-next-w" title="Semaine suivante">→</button>
                </div>
                <span style="font-weight:700;font-size:0.88rem;color:#e2e8f0;">
                  ${fmtDateShort(monday)} – ${fmtDateShort(friday)}
                </span>
                <span class="edt-badge edt-badge-neutral">${weekVol} • ${weekTimed.length} cours</span>
              ` : ''}
            </div>
            <input type="text" class="edt-input" id="edt-search" placeholder="Filtrer matière, salle, prof…" value="${esc(UIState.search)}" style="width:230px;min-height:34px;">
          </div>

          <div class="edt-row" style="margin-bottom:0.85rem;gap:0.4rem;">
            <span class="edt-muted" style="font-size:0.76rem;margin-right:0.2rem;">Filtres :</span>
            ${Object.entries(TYPE_META).map(([k, m]) => `
              <button type="button" class="edt-chip ${UIState.hiddenTypes.has(k) ? 'inactive' : ''}" data-toggle-type="${k}">
                <span class="edt-chip-dot" style="background:${m.color};"></span>${m.label}
              </button>
            `).join('')}
            <span class="edt-muted" style="font-size:0.75rem;margin-left:auto;">Clique sur un cours pour voir les détails</span>
          </div>
      `;

      if (UIState.view === 'week') html += renderWeekView(filtered, monday, now, currentEvent);
      else if (UIState.view === 'day') html += renderDayView(filtered, monday, now);
      else html += renderListView(filtered);

      html += `</div>`;
    }

    html += renderModal();

    Host.rootEl.innerHTML = html;
    bindEvents();
  }

  function bindUniListClicks(r) {
    r.querySelectorAll('[data-uni-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.uniId;
        UIState.selectedUniId = id;
        State.config.uniId = id;
        const u = FRENCH_UNIVERSITIES.find(x => x.id === id);
        if (u) UIState.guideTab = u.tool;
        Storage.save();
        render();
      });
    });
  }

  function bindEvents() {
    const r = Host.rootEl;
    if (!r) return;

    r.querySelector('#edt-refresh')?.addEventListener('click', () => syncFromUrl(false));
    r.querySelector('#edt-toggle-cfg')?.addEventListener('click', () => { UIState.showConfig = !UIState.showConfig; render(); });
    r.querySelector('#edt-demo-btn')?.addEventListener('click', () => loadDemoSchedule());
    r.querySelector('#edt-jump-busy')?.addEventListener('click', () => jumpToNextBusyWeek());

    // Recherche fluide dans les 74 facs françaises sans perdre le focus
    const uniSearch = r.querySelector('#edt-uni-search');
    const uniList = r.querySelector('#edt-uni-list');
    if (uniSearch && uniList) {
      uniSearch.addEventListener('input', e => {
        UIState.uniFilter = e.target.value;
        uniList.innerHTML = renderUniItemsHtml(UIState.uniFilter);
        bindUniListClicks(r);
      });
    }
    bindUniListClicks(r);

    // Onglets du guide iCal
    r.querySelectorAll('[data-gtab]').forEach(btn => {
      btn.addEventListener('click', () => { UIState.guideTab = btn.dataset.gtab; render(); });
    });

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
      State.config = { url: '', uniId: State.config.uniId, sourceType: 'none', fileName: '', autoRefreshMin: 15, lastSync: null, lastError: null };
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
    r.querySelector('#edt-v-day')?.addEventListener('click', () => { UIState.view = 'day'; render(); });
    r.querySelector('#edt-v-list')?.addEventListener('click', () => { UIState.view = 'list'; render(); });
    r.querySelector('#edt-prev-w')?.addEventListener('click', () => { UIState.weekOffset--; render(); });
    r.querySelector('#edt-today-w')?.addEventListener('click', () => {
      UIState.weekOffset = 0;
      UIState.selectedDayIdx = Math.min(5, Math.max(0, (new Date().getDay() + 6) % 7));
      render();
    });
    r.querySelector('#edt-next-w')?.addEventListener('click', () => { UIState.weekOffset++; render(); });

    r.querySelectorAll('[data-pick-day]').forEach(btn => {
      btn.addEventListener('click', () => { UIState.selectedDayIdx = Number(btn.dataset.pickDay); render(); });
    });

    r.querySelectorAll('[data-toggle-type]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.toggleType;
        if (UIState.hiddenTypes.has(t)) UIState.hiddenTypes.delete(t);
        else UIState.hiddenTypes.add(t);
        render();
      });
    });

    const searchEl = r.querySelector('#edt-search');
    searchEl?.addEventListener('input', e => {
      const pos = e.target.selectionStart;
      UIState.search = e.target.value;
      render();
      const next = Host.rootEl?.querySelector('#edt-search');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    });

    // Ouverture de la fiche détaillée au clic sur un cours
    r.querySelectorAll('[data-open-ev]').forEach(el => {
      el.addEventListener('click', () => {
        const key = el.dataset.openEv;
        const found = State.events.find(ev => `${ev.uid}|${ev.start}` === key);
        if (found) { UIState.modalEvent = found; render(); }
      });
    });

    // Fermeture de la modale
    r.querySelector('#edt-modal-close')?.addEventListener('click', () => { UIState.modalEvent = null; render(); });
    r.querySelector('#edt-modal-bg')?.addEventListener('click', e => {
      if (e.target.id === 'edt-modal-bg') { UIState.modalEvent = null; render(); }
    });
  }

  function onKeyDown(e) {
    if (e.key === 'Escape' && UIState.modalEvent) {
      UIState.modalEvent = null;
      render();
    }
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
      window.addEventListener('keydown', onKeyDown);
      setupAutoRefresh();
      render();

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
      window.removeEventListener('keydown', onKeyDown);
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
