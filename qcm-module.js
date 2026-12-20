/**
 * QCMModule — Module QCM autonome (Local-First, sans SRS/Anki, sans Supabase intégré)
 * Prêt à être monté dans n'importe quelle application hôte (ex: Centralstud).
 *
 * API publique (window.QCMModule) :
 *   - mount(target, options)        : Monte l'interface dans un sélecteur ou élément DOM
 *   - unmount()                     : Démonte proprement (stoppe chrono + événements)
 *   - setTab(tab)                   : 'setup' | 'library' | 'stats' | 'backup'
 *   - setTheme(theme)               : 'dark' | 'light'
 *   - isTestActive()                : Indique si une session de test est en cours
 *   - getSummary()                  : Résumé KPI pour le tableau de bord de l'app hôte
 *   - getPayload()                  : Exporte toutes les données du module (pour sync cloud hôte)
 *   - loadPayload(data, { merge })  : Injecte ou fusionne des données distantes dans le module
 */
(function (global) {
  'use strict';

  /* ==========================================================================
     1. STYLES SCOPÉS (.qcm-mod) — ZÉRO FUITE SUR L'APP HÔTE
     ========================================================================== */
  const STYLE_ID = 'qcm-module-styles';
  const MODULE_CSS = `
    .qcm-mod, .qcm-modal-root, .qcm-toast-root {
      --qcm-surface: rgba(16, 25, 41, 0.62);
      --qcm-surface-solid: #111b2c;
      --qcm-surface-alt: rgba(10, 17, 30, 0.54);
      --qcm-hover: rgba(56, 189, 248, 0.10);
      --qcm-input: rgba(8, 14, 25, 0.68);
      --qcm-highlight: rgba(255, 255, 255, 0.07);
      --qcm-blur: blur(18px) saturate(140%);
      --qcm-border: rgba(148, 179, 214, 0.16);
      --qcm-border-strong: rgba(148, 189, 230, 0.30);
      --qcm-border-glow: rgba(56, 189, 248, 0.42);
      --qcm-text: #eef4fc;
      --qcm-text-sec: #b8c7dc;
      --qcm-text-muted: #7f94b0;
      --qcm-primary: #38bdf8;
      --qcm-primary-grad: linear-gradient(135deg, #4b8bff 0%, #2563eb 100%);
      --qcm-primary-grad-hover: linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%);
      --qcm-aurora-grad: linear-gradient(90deg, #2563eb 0%, #06b6d4 58%, #38bdf8 100%);
      --qcm-primary-soft: rgba(56, 189, 248, 0.14);
      --qcm-q-bg: rgba(14, 27, 47, 0.72);
      --qcm-q-border: rgba(56, 189, 248, 0.28);
      --qcm-timer-bg: rgba(127, 29, 29, 0.38);
      --qcm-timer-border: #f87171;
      --qcm-timer-text: #fee2e2;
      --qcm-success-bg: rgba(16, 185, 129, 0.14);
      --qcm-success-border: #34d399;
      --qcm-success-text: #6ee7b7;
      --qcm-warning-bg: rgba(245, 158, 11, 0.15);
      --qcm-warning-border: #fbbf24;
      --qcm-warning-text: #fcd34d;
      --qcm-danger-bg: rgba(244, 63, 94, 0.15);
      --qcm-danger-border: #fb7185;
      --qcm-danger-text: #fda4af;
      --qcm-info-bg: rgba(56, 189, 248, 0.14);
      --qcm-info-border: #38bdf8;
      --qcm-info-text: #bae6fd;
      --qcm-flag: #fb923c;
      --qcm-shadow-sm: 0 4px 16px rgba(2, 6, 15, 0.32);
      --qcm-shadow-md: 0 10px 32px rgba(2, 6, 15, 0.44);
      --qcm-shadow-lg: 0 20px 56px rgba(1, 4, 12, 0.65);
      --qcm-glow: 0 0 18px rgba(56, 189, 248, 0.25);
      --qcm-r-sm: 10px;
      --qcm-r-md: 16px;
      --qcm-r-lg: 20px;
      font-family: inherit;
      color: var(--qcm-text);
      line-height: 1.52;
    }

    .qcm-mod[data-qcm-theme="light"],
    .qcm-modal-root[data-qcm-theme="light"],
    .qcm-toast-root[data-qcm-theme="light"] {
      --qcm-surface: rgba(255, 255, 255, 0.78);
      --qcm-surface-solid: #ffffff;
      --qcm-surface-alt: rgba(241, 246, 252, 0.78);
      --qcm-hover: rgba(14, 165, 233, 0.09);
      --qcm-input: rgba(255, 255, 255, 0.90);
      --qcm-highlight: rgba(255, 255, 255, 0.85);
      --qcm-border: rgba(148, 163, 184, 0.30);
      --qcm-border-strong: rgba(100, 116, 139, 0.45);
      --qcm-border-glow: rgba(2, 132, 199, 0.45);
      --qcm-text: #0f1b2d;
      --qcm-text-sec: #3b4f69;
      --qcm-text-muted: #5b708b;
      --qcm-primary: #0284c7;
      --qcm-primary-soft: rgba(2, 132, 199, 0.11);
      --qcm-q-bg: rgba(232, 244, 253, 0.84);
      --qcm-q-border: rgba(56, 189, 248, 0.50);
      --qcm-timer-bg: rgba(254, 242, 242, 0.92);
      --qcm-timer-border: #dc2626;
      --qcm-timer-text: #991b1b;
      --qcm-success-text: #065f46;
      --qcm-warning-text: #92400e;
      --qcm-danger-text: #991b1b;
      --qcm-info-text: #075985;
    }

    .qcm-mod *, .qcm-modal-root *, .qcm-toast-root * { box-sizing: border-box; }
    .qcm-mod h2 { margin: 0 0 0.5rem; font-size: 1.3rem; font-weight: 700; color: var(--qcm-text); }
    .qcm-mod h3 { margin: 0 0 0.65rem; font-size: 0.9rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--qcm-text-sec); }
    .qcm-mod p { margin: 0 0 0.7rem; }
    .qcm-mod hr { border: 0; border-top: 1px solid var(--qcm-border); margin: 1.1rem 0; }
    .qcm-mod code, .qcm-modal-root code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.85em; padding: 0.12rem 0.38rem; border-radius: 6px;
      background: var(--qcm-surface-alt); border: 1px solid var(--qcm-border); color: var(--qcm-primary);
    }

    /* Barre d'onglets interne du module */
    .qcm-subnav {
      display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap;
      background: var(--qcm-surface); backdrop-filter: var(--qcm-blur); -webkit-backdrop-filter: var(--qcm-blur);
      border: 1px solid var(--qcm-border); border-radius: var(--qcm-r-md);
      padding: 0.45rem 0.65rem; margin-bottom: 1.25rem;
      box-shadow: inset 0 1px 0 var(--qcm-highlight), var(--qcm-shadow-sm);
    }
    .qcm-tabs { display: flex; align-items: center; gap: 0.3rem; flex-wrap: wrap; }
    .qcm-tab {
      display: inline-flex; align-items: center; gap: 0.45rem; min-height: 40px; padding: 0.42rem 0.85rem;
      border: 1px solid transparent; background: transparent; color: var(--qcm-text-sec);
      font-size: 0.88rem; font-weight: 600; border-radius: var(--qcm-r-sm); cursor: pointer; transition: all 0.16s;
    }
    .qcm-tab:hover { background: var(--qcm-hover); color: var(--qcm-text); border-color: var(--qcm-border); }
    .qcm-tab.active {
      background: linear-gradient(135deg, rgba(56, 189, 248, 0.18), rgba(37, 99, 235, 0.22));
      border-color: var(--qcm-border-glow); color: var(--qcm-text);
      box-shadow: inset 0 1px 0 var(--qcm-highlight), var(--qcm-glow);
    }
    .qcm-tab svg { width: 17px; height: 17px; flex-shrink: 0; }

    /* Cartes & grilles */
    .qcm-card {
      background: var(--qcm-surface); backdrop-filter: var(--qcm-blur); -webkit-backdrop-filter: var(--qcm-blur);
      border: 1px solid var(--qcm-border); border-radius: var(--qcm-r-md); padding: 1.25rem;
      box-shadow: inset 0 1px 0 var(--qcm-highlight), var(--qcm-shadow-md); margin-bottom: 1.15rem;
    }
    .qcm-card-header {
      display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap;
      margin-bottom: 1rem; padding-bottom: 0.75rem; border-bottom: 1px solid var(--qcm-border);
    }
    .qcm-card-header h3 { margin: 0; color: var(--qcm-text); }
    .qcm-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    .qcm-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
    .qcm-grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; }
    .qcm-row { display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; }
    .qcm-between { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; }

    /* Boutons */
    .qcm-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 0.42rem;
      min-height: 40px; padding: 0.48rem 0.95rem; border-radius: var(--qcm-r-sm);
      border: 1px solid var(--qcm-border); background: var(--qcm-surface-alt); color: var(--qcm-text);
      font-family: inherit; font-size: 0.88rem; font-weight: 600; cursor: pointer;
      box-shadow: inset 0 1px 0 var(--qcm-highlight); transition: all 0.16s;
    }
    .qcm-btn:hover:not(:disabled) { background: var(--qcm-hover); border-color: var(--qcm-border-glow); box-shadow: var(--qcm-glow); }
    .qcm-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .qcm-btn svg { width: 16px; height: 16px; flex-shrink: 0; }
    .qcm-btn-primary {
      background: var(--qcm-primary-grad); color: #fff; border-color: rgba(147, 197, 253, 0.36);
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 4px 18px rgba(37, 99, 235, 0.38);
    }
    .qcm-btn-primary:hover:not(:disabled) { background: var(--qcm-primary-grad-hover); color: #fff; }
    .qcm-btn-success { background: linear-gradient(135deg, #10b981, #059669); color: #fff; border-color: rgba(110,231,183,0.35); }
    .qcm-btn-warning { background: linear-gradient(135deg, #f59e0b, #d97706); color: #0b1120; border-color: rgba(253,224,71,0.38); }
    .qcm-btn-danger { background: linear-gradient(135deg, #ef4444, #dc2626); color: #fff; border-color: rgba(252,165,165,0.35); }
    .qcm-btn-ghost { background: transparent; border-color: transparent; box-shadow: none; }
    .qcm-btn-sm { min-height: 34px; padding: 0.3rem 0.68rem; font-size: 0.8rem; }
    .qcm-btn-icon { width: 38px; min-height: 38px; padding: 0.4rem; }

    /* Formulaires */
    .qcm-group { margin-bottom: 0.9rem; }
    .qcm-label { display: block; font-size: 0.82rem; font-weight: 600; color: var(--qcm-text-sec); margin-bottom: 0.35rem; }
    .qcm-mod input[type="text"], .qcm-mod input[type="number"], .qcm-mod select, .qcm-mod textarea,
    .qcm-modal-root input[type="text"], .qcm-modal-root input[type="number"], .qcm-modal-root select, .qcm-modal-root textarea {
      width: 100%; min-height: 40px; padding: 0.5rem 0.75rem;
      border: 1px solid var(--qcm-border); border-radius: var(--qcm-r-sm);
      background: var(--qcm-input); color: var(--qcm-text); font-family: inherit; font-size: 0.9rem;
    }
    .qcm-mod select option, .qcm-modal-root select option { background: var(--qcm-surface-solid); color: var(--qcm-text); }
    .qcm-mod textarea, .qcm-modal-root textarea { min-height: 88px; resize: vertical; }
    .qcm-mod input:focus, .qcm-mod select:focus, .qcm-mod textarea:focus,
    .qcm-modal-root input:focus, .qcm-modal-root select:focus, .qcm-modal-root textarea:focus {
      outline: none; border-color: var(--qcm-primary); box-shadow: 0 0 0 3px var(--qcm-primary-soft);
    }
    .qcm-check {
      display: inline-flex; align-items: center; gap: 0.5rem; min-height: 38px; padding: 0.3rem 0.55rem;
      border-radius: var(--qcm-r-sm); cursor: pointer; user-select: none; font-size: 0.88rem;
    }
    .qcm-check:hover { background: var(--qcm-hover); }
    .qcm-check input[type="checkbox"] { width: 17px; height: 17px; accent-color: var(--qcm-primary); flex-shrink: 0; }

    /* Badges & Alertes */
    .qcm-badge {
      display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.2rem 0.58rem;
      border-radius: 999px; font-size: 0.74rem; font-weight: 700; border: 1px solid transparent; white-space: nowrap;
    }
    .qcm-badge-primary { background: var(--qcm-primary-soft); color: var(--qcm-primary); border-color: rgba(56,189,248,0.35); }
    .qcm-badge-success { background: var(--qcm-success-bg); color: var(--qcm-success-text); border-color: rgba(52,211,153,0.38); }
    .qcm-badge-warning { background: var(--qcm-warning-bg); color: var(--qcm-warning-text); border-color: rgba(251,191,36,0.40); }
    .qcm-badge-danger { background: var(--qcm-danger-bg); color: var(--qcm-danger-text); border-color: rgba(251,113,133,0.40); }
    .qcm-badge-info { background: var(--qcm-info-bg); color: var(--qcm-info-text); border-color: rgba(56,189,248,0.38); }
    .qcm-badge-neutral { background: var(--qcm-surface-alt); color: var(--qcm-text-sec); border-color: var(--qcm-border); }

    .qcm-alert {
      padding: 0.85rem 1.05rem; border-radius: var(--qcm-r-md); border: 1px solid var(--qcm-border);
      margin-bottom: 1rem; display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap;
      font-size: 0.88rem;
    }
    .qcm-alert-info { background: var(--qcm-info-bg); border-color: rgba(56,189,248,0.38); color: var(--qcm-info-text); }
    .qcm-alert-warning { background: var(--qcm-warning-bg); border-color: rgba(251,191,36,0.40); color: var(--qcm-warning-text); }

    /* Barres de progression & Stats */
    .qcm-track { width: 100%; height: 9px; background: var(--qcm-input); border: 1px solid var(--qcm-border); border-radius: 999px; overflow: hidden; }
    .qcm-fill { height: 100%; background: var(--qcm-aurora-grad); border-radius: 999px; transition: width 0.3s ease; }
    .qcm-fill.good { background: linear-gradient(90deg, #059669, #34d399); }
    .qcm-fill.mid { background: linear-gradient(90deg, #d97706, #fbbf24); }
    .qcm-fill.bad { background: linear-gradient(90deg, #dc2626, #fb7185); }
    .qcm-stat {
      background: var(--qcm-surface); border: 1px solid var(--qcm-border); border-radius: var(--qcm-r-md);
      padding: 1rem 0.85rem; text-align: center; box-shadow: inset 0 1px 0 var(--qcm-highlight);
    }
    .qcm-stat-val { font-size: 1.55rem; font-weight: 800; font-variant-numeric: tabular-nums; color: var(--qcm-primary); line-height: 1.2; }
    .qcm-stat-lbl { font-size: 0.78rem; color: var(--qcm-text-muted); font-weight: 600; margin-top: 0.25rem; }

    /* Arborescence */
    .qcm-lib-layout { display: grid; grid-template-columns: 330px minmax(0, 1fr); gap: 1.15rem; align-items: start; }
    .qcm-search-wrap { position: relative; margin-bottom: 0.7rem; }
    .qcm-search-wrap svg { position: absolute; left: 0.7rem; top: 50%; transform: translateY(-50%); width: 15px; height: 15px; color: var(--qcm-text-muted); pointer-events: none; }
    .qcm-search-wrap input { padding-left: 2.2rem !important; min-height: 36px !important; font-size: 0.85rem !important; }
    .qcm-tree-picker { max-height: 215px; overflow-y: auto; border: 1px solid var(--qcm-border); border-radius: var(--qcm-r-sm); padding: 0.4rem; background: var(--qcm-surface-alt); margin-bottom: 0.8rem; }
    .qcm-tree-list { display: flex; flex-direction: column; gap: 0.22rem; }
    .qcm-tree-children { margin-left: 0.85rem; padding-left: 0.6rem; border-left: 1.5px solid var(--qcm-border); display: flex; flex-direction: column; gap: 0.2rem; margin-top: 0.2rem; }
    .qcm-tree-row { display: flex; align-items: center; gap: 0.28rem; min-height: 38px; padding: 0.2rem 0.4rem; border-radius: var(--qcm-r-sm); border: 1px solid transparent; }
    .qcm-tree-row:hover { background: var(--qcm-hover); border-color: var(--qcm-border); }
    .qcm-tree-row.active { background: var(--qcm-primary-soft); border-color: var(--qcm-border-glow); color: #e0f2fe; }
    .qcm-tree-toggle { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; border: 0; background: transparent; color: var(--qcm-text-muted); border-radius: 6px; cursor: pointer; padding: 0; flex-shrink: 0; }
    .qcm-tree-toggle svg { width: 14px; height: 14px; }
    .qcm-tree-spacer { width: 24px; flex-shrink: 0; }
    .qcm-tree-main { flex: 1; min-width: 0; display: flex; align-items: center; gap: 0.45rem; border: 0; background: transparent; color: inherit; font-family: inherit; font-size: 0.86rem; font-weight: 600; text-align: left; cursor: pointer; padding: 0.15rem; }
    .qcm-tree-main.is-folder { font-weight: 700; }
    .qcm-tree-main svg { width: 16px; height: 16px; flex-shrink: 0; }
    .qcm-tree-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
    .qcm-tree-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .qcm-tree-cnt { font-size: 0.7rem; font-weight: 700; padding: 0.1rem 0.45rem; border-radius: 999px; background: var(--qcm-surface-alt); color: var(--qcm-text-muted); border: 1px solid var(--qcm-border); }
    .qcm-tree-acts { display: inline-flex; gap: 2px; }
    .qcm-tree-act { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border: 1px solid transparent; border-radius: 6px; background: transparent; color: var(--qcm-text-muted); cursor: pointer; padding: 0; }
    .qcm-tree-act:hover { background: var(--qcm-surface-alt); border-color: var(--qcm-border); color: var(--qcm-text); }
    .qcm-tree-act.danger:hover { background: var(--qcm-danger-bg); border-color: var(--qcm-danger-border); color: var(--qcm-danger-text); }
    .qcm-tree-act svg { width: 13px; height: 13px; }
    .qcm-tree-sec { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--qcm-text-muted); padding: 0.5rem 0.4rem 0.18rem; }

    .qcm-breadcrumb { display: flex; align-items: center; flex-wrap: wrap; gap: 0.3rem; margin-bottom: 0.65rem; }
    .qcm-crumb-btn { border: 1px solid var(--qcm-border); background: var(--qcm-surface-alt); color: var(--qcm-primary); font-family: inherit; font-size: 0.8rem; font-weight: 600; padding: 0.22rem 0.58rem; border-radius: 999px; cursor: pointer; }
    .qcm-crumb-btn.current { background: var(--qcm-primary-soft); border-color: var(--qcm-border-glow); color: var(--qcm-text); cursor: default; }
    .qcm-subcards { display: grid; grid-template-columns: repeat(auto-fill, minmax(185px, 1fr)); gap: 0.65rem; margin-bottom: 1rem; }
    .qcm-subcard { display: flex; align-items: center; gap: 0.6rem; padding: 0.72rem 0.85rem; border: 1px solid var(--qcm-border); border-radius: var(--qcm-r-sm); background: var(--qcm-surface-alt); color: var(--qcm-text); cursor: pointer; text-align: left; font-family: inherit; transition: all 0.15s; }
    .qcm-subcard:hover { border-color: var(--qcm-border-glow); background: var(--qcm-primary-soft); }
    .qcm-subcard svg { width: 19px; height: 19px; flex-shrink: 0; }
    .qcm-dropzone { border: 1.5px dashed var(--qcm-border-strong); border-radius: var(--qcm-r-md); padding: 1.4rem; text-align: center; background: var(--qcm-surface-alt); transition: all 0.18s; }
    .qcm-dropzone.dragover { border-color: var(--qcm-primary); background: var(--qcm-primary-soft); }
    .qcm-scroll { max-height: 210px; overflow-y: auto; border: 1px solid var(--qcm-border); border-radius: var(--qcm-r-sm); padding: 0.45rem; background: var(--qcm-surface-alt); }

    /* Interface de Test */
    .qcm-test-bar {
      background: var(--qcm-surface); backdrop-filter: var(--qcm-blur); -webkit-backdrop-filter: var(--qcm-blur);
      border: 1px solid var(--qcm-border-glow); border-radius: var(--qcm-r-md);
      padding: 0.65rem 1rem; margin-bottom: 1.15rem;
      display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap;
    }
    .qcm-timer {
      display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.3rem 0.75rem;
      border: 1.5px solid var(--qcm-timer-border); background: var(--qcm-timer-bg); color: var(--qcm-timer-text);
      border-radius: var(--qcm-r-sm); font-weight: 800; font-family: ui-monospace, monospace; font-size: 1rem;
    }
    @keyframes qcmBlink { 0%, 100% { opacity: 1; } 50% { background: rgba(220,38,38,0.82); color: #fff; } }
    .qcm-timer.low { animation: qcmBlink 0.9s infinite; }

    .qcm-test-layout { display: grid; grid-template-columns: 1fr 280px; gap: 1.15rem; align-items: start; }
    .qcm-qcard {
      background: var(--qcm-q-bg); backdrop-filter: var(--qcm-blur); -webkit-backdrop-filter: var(--qcm-blur);
      border: 1px solid var(--qcm-q-border); border-radius: var(--qcm-r-md); padding: 1.35rem;
      box-shadow: inset 0 1px 0 rgba(125,211,252,0.14), var(--qcm-shadow-md);
    }
    .qcm-enonce { font-size: 1.05rem; font-weight: 600; line-height: 1.6; margin-bottom: 1.15rem; color: var(--qcm-text); }
    .qcm-props { display: flex; flex-direction: column; gap: 0.62rem; }
    .qcm-prop {
      display: flex; align-items: flex-start; gap: 0.75rem; min-height: 46px; padding: 0.75rem 0.95rem;
      background: var(--qcm-surface-alt); border: 1px solid var(--qcm-border); border-radius: var(--qcm-r-sm);
      cursor: pointer; transition: all 0.15s;
    }
    .qcm-prop:hover:not(.locked) { border-color: var(--qcm-border-glow); background: var(--qcm-hover); }
    .qcm-prop.selected { border-color: var(--qcm-primary); background: var(--qcm-primary-soft); }
    .qcm-prop.locked { cursor: default; }
    .qcm-prop.res-correct { border-color: var(--qcm-success-border); background: var(--qcm-success-bg); }
    .qcm-prop.res-missed { border-color: var(--qcm-warning-border); background: var(--qcm-warning-bg); }
    .qcm-prop.res-wrong { border-color: var(--qcm-danger-border); background: var(--qcm-danger-bg); }
    .qcm-prop input[type="checkbox"] { width: 19px; height: 19px; margin-top: 2px; accent-color: var(--qcm-primary); flex-shrink: 0; }
    .qcm-prop-letter { font-weight: 800; color: var(--qcm-primary); min-width: 20px; }

    .qcm-sidebar {
      background: var(--qcm-surface); border: 1px solid var(--qcm-border); border-radius: var(--qcm-r-md);
      padding: 1.05rem; position: sticky; top: 80px;
    }
    .qcm-nav-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 0.42rem; margin: 0.85rem 0 1rem; max-height: 340px; overflow-y: auto; padding: 2px; }
    .qcm-qnav {
      position: relative; min-height: 38px; border: 1px solid var(--qcm-border); border-radius: 8px;
      background: var(--qcm-surface-alt); color: var(--qcm-text-sec); font-weight: 700; font-size: 0.82rem;
      cursor: pointer; display: flex; align-items: center; justify-content: center; overflow: hidden;
    }
    .qcm-qnav.answered { background: var(--qcm-primary-soft); border-color: rgba(56,189,248,0.5); color: var(--qcm-primary); }
    .qcm-qnav.current { outline: 2px solid var(--qcm-primary); outline-offset: 1px; color: var(--qcm-text); }
    .qcm-qnav.st-perfect { background: var(--qcm-success-bg); border-color: var(--qcm-success-border); color: var(--qcm-success-text); }
    .qcm-qnav.st-partial { background: var(--qcm-warning-bg); border-color: var(--qcm-warning-border); color: var(--qcm-warning-text); }
    .qcm-qnav.st-wrong { background: var(--qcm-danger-bg); border-color: var(--qcm-danger-border); color: var(--qcm-danger-text); }
    .qcm-qnav.flagged::after { content: ""; position: absolute; top: 0; right: 0; border-style: solid; border-width: 0 12px 12px 0; border-color: transparent var(--qcm-flag) transparent transparent; }
    .qcm-qnav:disabled { opacity: 0.36; cursor: not-allowed; }

    /* Tableaux */
    .qcm-table-wrap { overflow-x: auto; }
    .qcm-mod table { width: 100%; border-collapse: collapse; font-size: 0.87rem; }
    .qcm-mod th, .qcm-mod td { padding: 0.7rem 0.78rem; border-bottom: 1px solid var(--qcm-border); text-align: left; }
    .qcm-mod th { background: var(--qcm-surface-alt); font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--qcm-text-muted); }

    /* Modales & Toasts scopés */
    .qcm-modal-backdrop {
      position: fixed; inset: 0; background: rgba(4, 8, 16, 0.74); backdrop-filter: blur(8px);
      z-index: 9990; display: flex; align-items: center; justify-content: center; padding: 1rem;
    }
    .qcm-modal-dialog {
      background: var(--qcm-surface-solid); border: 1px solid var(--qcm-border-strong); border-radius: var(--qcm-r-lg);
      box-shadow: var(--qcm-shadow-lg); width: 100%; max-width: 660px; max-height: 90vh;
      display: flex; flex-direction: column; overflow: hidden;
    }
    .qcm-modal-dialog.lg { max-width: 860px; }
    .qcm-modal-header { padding: 0.95rem 1.25rem; border-bottom: 1px solid var(--qcm-border); display: flex; align-items: center; justify-content: space-between; background: var(--qcm-surface-alt); }
    .qcm-modal-header h3 { margin: 0; font-size: 1rem; color: var(--qcm-text); text-transform: none; letter-spacing: 0; }
    .qcm-modal-body { padding: 1.25rem; overflow-y: auto; flex: 1; }
    .qcm-modal-footer { padding: 0.85rem 1.25rem; border-top: 1px solid var(--qcm-border); display: flex; justify-content: flex-end; gap: 0.55rem; background: var(--qcm-surface-alt); }
    .qcm-toast-root { position: fixed; bottom: 1.2rem; right: 1.2rem; z-index: 9999; display: flex; flex-direction: column; gap: 0.5rem; max-width: 370px; pointer-events: none; }
    .qcm-toast {
      pointer-events: auto; background: var(--qcm-surface-solid); color: var(--qcm-text);
      border: 1px solid var(--qcm-border-strong); border-left: 4px solid var(--qcm-primary);
      border-radius: var(--qcm-r-sm); padding: 0.78rem 1rem; box-shadow: var(--qcm-shadow-lg); font-size: 0.86rem; font-weight: 600;
    }
    .qcm-toast.success { border-left-color: var(--qcm-success-border); }
    .qcm-toast.error { border-left-color: var(--qcm-danger-border); }
    .qcm-toast.warning { border-left-color: var(--qcm-warning-border); }
    .qcm-swatches { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.35rem; }
    .qcm-swatch { width: 28px; height: 28px; border-radius: 50%; border: 2px solid rgba(255,255,255,0.22); cursor: pointer; }
    .qcm-swatch.selected { outline: 2px solid var(--qcm-primary); outline-offset: 2px; }
    .qcm-muted { color: var(--qcm-text-muted); font-size: 0.85rem; }
    .qcm-sm { font-size: 0.82rem; }
    .qcm-hidden { display: none !important; }
    .qcm-mobile-only { display: none; }

    @media (max-width: 960px) {
      .qcm-lib-layout, .qcm-test-layout { grid-template-columns: 1fr; }
      .qcm-grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .qcm-mobile-only { display: inline-flex; }
      .qcm-sidebar { display: none; position: fixed; top: 0; right: 0; bottom: 0; width: min(310px, 88vw); z-index: 9980; border-radius: 0; background: var(--qcm-surface-solid); overflow-y: auto; }
      .qcm-sidebar.open { display: block; }
      .qcm-drawer-bg { position: fixed; inset: 0; background: rgba(4,8,16,0.65); z-index: 9975; }
    }
    @media (max-width: 640px) {
      .qcm-grid-2, .qcm-grid-3, .qcm-grid-4 { grid-template-columns: 1fr; }
    }
  `;

  /* ==========================================================================
     2. ICÔNES SVG INLINE & UTILITAIRES
     ========================================================================== */
  const ICONS = {
    play: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>`,
    book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
    chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
    backup: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>`,
    flag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>`,
    upload: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
    download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
    copy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    folder: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
    folderPlus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>`,
    chevRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`,
    chevDown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`,
    search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    layers: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`
  };

  const DIFFICULTIES = [
    { key: 'tres_facile', label: 'Très facile', color: 'qcm-badge-success' },
    { key: 'facile', label: 'Facile', color: 'qcm-badge-info' },
    { key: 'moyen', label: 'Moyen', color: 'qcm-badge-primary' },
    { key: 'difficile', label: 'Difficile', color: 'qcm-badge-warning' },
    { key: 'tres_difficile', label: 'Très difficile', color: 'qcm-badge-danger' }
  ];
  const DIFF_MAP = Object.fromEntries(DIFFICULTIES.map(d => [d.key, d]));
  const FOLDER_COLORS = ['#38bdf8', '#3b82f6', '#34d399', '#fbbf24', '#fb7185', '#a78bfa', '#2dd4bf', '#94a3b8'];

  const Utils = {
    esc(s) {
      if (s === null || s === undefined) return '';
      return String(s).replace(/&/g, '&').replace(/</g, '<').replace(/>/g, '>').replace(/"/g, '"').replace(/'/g, ''');
    },
    fmtText(s) { return this.esc(s).replace(/\r?\n/g, '<br>'); },
    uid(p = 'id') { return `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`; },
    nowISO() { return new Date().toISOString(); },
    clean(s) { return String(s || '').trim().replace(/\s+/g, ' '); },
    norm(s) { return this.clean(s).toLowerCase(); },
    letter(i) { return String.fromCharCode(97 + i); },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    clock(sec) {
      const s = Math.max(0, Math.floor(sec));
      const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
      const p = n => String(n).padStart(2, '0');
      return h > 0 ? `${h}:${p(m)}:${p(r)}` : `${p(m)}:${p(r)}`;
    },
    fmtDate(iso) {
      if (!iso) return '—';
      try { return new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
      catch { return iso; }
    },
    download(filename, content, mime = 'application/json') {
      const blob = new Blob([content], { type: mime + ';charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click();
      setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 100);
    },
    copy(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
        return true;
      }
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch {}
      document.body.removeChild(ta);
      return ok;
    },
    toast(msg, type = 'info') {
      if (Host.options.onToast) { Host.options.onToast(msg, type); return; }
      const root = ensurePortal('qcm-toast-root', 'qcm-toast-root');
      const el = document.createElement('div');
      el.className = `qcm-toast ${type}`;
      el.textContent = msg;
      root.appendChild(el);
      setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.25s'; setTimeout(() => el.remove(), 260); }, 3400);
    }
  };

  /* ==========================================================================
     3. CONFIGURATION HÔTE & PORTAILS DOM
     ========================================================================== */
  const Host = {
    container: null,
    rootEl: null,
    mounted: false,
    initialized: false,
    options: {
      dbName: 'centralstud_qcm_db',
      theme: 'dark',
      initialTab: 'setup',
      hideNav: false,
      seedDemo: true,
      onDirty: null,
      onAttemptComplete: null,
      onTestStateChange: null,
      onToast: null
    }
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = MODULE_CSS;
    document.head.appendChild(style);
  }

  function ensurePortal(id, cls) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      el.className = cls;
      document.body.appendChild(el);
    }
    el.setAttribute('data-qcm-theme', Host.options.theme || 'dark');
    return el;
  }

  const Modal = {
    open(title, bodyHTML, footerHTML = '', large = false) {
      const root = ensurePortal('qcm-modal-root', 'qcm-modal-root');
      root.innerHTML = `
        <div class="qcm-modal-backdrop" id="qcm-modal-backdrop">
          <div class="qcm-modal-dialog ${large ? 'lg' : ''}" role="dialog" aria-modal="true">
            <div class="qcm-modal-header">
              <h3>${Utils.esc(title)}</h3>
              <button type="button" class="qcm-btn qcm-btn-ghost qcm-btn-icon" id="qcm-modal-x">${ICONS.close}</button>
            </div>
            <div class="qcm-modal-body">${bodyHTML}</div>
            ${footerHTML ? `<div class="qcm-modal-footer">${footerHTML}</div>` : ''}
          </div>
        </div>
      `;
      root.querySelector('#qcm-modal-x').onclick = () => this.close();
      root.querySelector('#qcm-modal-backdrop').onclick = (e) => { if (e.target.id === 'qcm-modal-backdrop') this.close(); };
      root.querySelectorAll('[data-qcm-close]').forEach(b => { b.onclick = () => this.close(); });
    },
    close() {
      const root = document.getElementById('qcm-modal-root');
      if (root) root.innerHTML = '';
    }
  };

  /* ==========================================================================
     4. PERSISTANCE LOCALE (IndexedDB + Repli localStorage) & API PAYLOAD
     ========================================================================== */
  const STORES = ['folders', 'subjects', 'banks', 'questions', 'attempts', 'qstats', 'prefs', 'local_meta'];
  const DEFAULT_PREFS = {
    id: 'prefs',
    default_scoring: { mode: 'moodle_floor', plus: 1, minus: 0.5, unanswered: 0, floor0: true },
    updated_at: '1970-01-01T00:00:00.000Z'
  };
  const DEFAULT_META = { id: 'meta', demo_seeded: false, active_session: null };

  const State = {
    folders: [], subjects: [], banks: [], questions: [], attempts: [],
    qstats: {}, // question_id -> { question_id, seen, successes, errors, last_seen }
    prefs: { ...DEFAULT_PREFS },
    local_meta: { ...DEFAULT_META }
  };

  const DB = {
    idb: null,
    useLS: false,

    async init(dbName) {
      this.dbName = dbName || 'centralstud_qcm_db';
      if (!window.indexedDB) { this.useLS = true; this.loadLS(); return; }
      try {
        this.idb = await new Promise((resolve, reject) => {
          const req = indexedDB.open(this.dbName, 1);
          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            STORES.forEach(s => {
              if (!db.objectStoreNames.contains(s)) {
                db.createObjectStore(s, { keyPath: s === 'qstats' ? 'question_id' : 'id' });
              }
            });
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        await this.loadIDB();
      } catch {
        this.useLS = true;
        this.loadLS();
      }
    },

    loadLS() {
      try {
        const raw = localStorage.getItem(this.dbName);
        if (!raw) return;
        const p = JSON.parse(raw);
        State.folders = p.folders || [];
        State.subjects = p.subjects || [];
        State.banks = p.banks || [];
        State.questions = p.questions || [];
        State.attempts = p.attempts || [];
        State.qstats = p.qstats || {};
        State.prefs = { ...DEFAULT_PREFS, ...(p.prefs || {}) };
        State.local_meta = { ...DEFAULT_META, ...(p.local_meta || {}) };
      } catch {}
    },

    saveLS() {
      try { localStorage.setItem(this.dbName, JSON.stringify(State)); } catch {}
    },

    async loadIDB() {
      const read = (s) => new Promise((res, rej) => {
        const tx = this.idb.transaction(s, 'readonly');
        const req = tx.objectStore(s).getAll();
        req.onsuccess = () => res(req.result || []);
        req.onerror = () => rej(req.error);
      });
      const [folders, subjects, banks, questions, attempts, statsArr, prefsArr, metaArr] = await Promise.all(STORES.map(read));
      State.folders = folders;
      State.subjects = subjects;
      State.banks = banks;
      State.questions = questions;
      State.attempts = attempts.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      State.qstats = {};
      statsArr.forEach(st => { State.qstats[st.question_id] = st; });
      State.prefs = { ...DEFAULT_PREFS, ...(prefsArr.find(x => x.id === 'prefs') || {}) };
      State.local_meta = { ...DEFAULT_META, ...(metaArr.find(x => x.id === 'meta') || {}) };
    },

    async put(store, item) {
      if (this.useLS) { this.saveLS(); return; }
      return new Promise((res, rej) => {
        const tx = this.idb.transaction(store, 'readwrite');
        tx.objectStore(store).put(item);
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
    },

    async replaceStore(store, items) {
      if (this.useLS) { this.saveLS(); return; }
      return new Promise((res, rej) => {
        const tx = this.idb.transaction(store, 'readwrite');
        const os = tx.objectStore(store);
        os.clear();
        items.forEach(it => os.put(it));
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
    },

    async persistAll() {
      if (this.useLS) { this.saveLS(); return; }
      await Promise.all([
        this.replaceStore('folders', State.folders),
        this.replaceStore('subjects', State.subjects),
        this.replaceStore('banks', State.banks),
        this.replaceStore('questions', State.questions),
        this.replaceStore('attempts', State.attempts),
        this.replaceStore('qstats', Object.values(State.qstats)),
        this.put('prefs', State.prefs),
        this.put('local_meta', State.local_meta)
      ]);
    },

    notifyDirty() {
      if (typeof Host.options.onDirty === 'function') {
        try { Host.options.onDirty(this.exportPayload()); } catch {}
      }
    },

    exportPayload() {
      return {
        module: 'qcm',
        schema_version: '1.0',
        folders: State.folders,
        subjects: State.subjects,
        banks: State.banks,
        questions: State.questions,
        attempts: State.attempts,
        qstats: State.qstats,
        prefs: State.prefs
      };
    },

    mergePayloads(localP, remoteP) {
      if (!remoteP) return localP;
      const mergeTS = (a = [], b = []) => {
        const map = new Map();
        const ts = x => Math.max(x?.updated_at ? new Date(x.updated_at).getTime() : 0, x?.deleted_at ? new Date(x.deleted_at).getTime() : 0);
        [...a, ...b].forEach(it => {
          if (!it || !it.id) return;
          const prev = map.get(it.id);
          if (!prev || ts(it) >= ts(prev)) map.set(it.id, it);
        });
        return Array.from(map.values());
      };
      const attMap = new Map();
      [...(localP.attempts || []), ...(remoteP.attempts || [])].forEach(a => { if (a?.id && !attMap.has(a.id)) attMap.set(a.id, a); });
      const qstats = { ...(localP.qstats || {}) };
      Object.entries(remoteP.qstats || {}).forEach(([qId, rem]) => {
        const loc = qstats[qId];
        if (!loc || (rem.seen || 0) > (loc.seen || 0)) qstats[qId] = rem;
      });
      const pLoc = localP.prefs || DEFAULT_PREFS, pRem = remoteP.prefs || DEFAULT_PREFS;
      const prefs = new Date(pRem.updated_at || 0) > new Date(pLoc.updated_at || 0) ? pRem : pLoc;
      return {
        module: 'qcm', schema_version: '1.0',
        folders: mergeTS(localP.folders, remoteP.folders),
        subjects: mergeTS(localP.subjects, remoteP.subjects),
        banks: mergeTS(localP.banks, remoteP.banks),
        questions: mergeTS(localP.questions, remoteP.questions),
        attempts: Array.from(attMap.values()).sort((a, b) => (b.date || '').localeCompare(a.date || '')),
        qstats, prefs
      };
    },

    getStat(qId) {
      return State.qstats[qId] || { question_id: qId, seen: 0, successes: 0, errors: 0, last_seen: null };
    },
    async recordStat(qId, status) {
      const st = { ...this.getStat(qId) };
      st.seen = (st.seen || 0) + 1;
      if (status === 'perfect') st.successes = (st.successes || 0) + 1;
      else st.errors = (st.errors || 0) + 1;
      st.last_seen = Utils.nowISO();
      State.qstats[qId] = st;
      await this.put('qstats', st);
    },

    activeFolders() { return State.folders.filter(f => !f.deleted_at).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'fr', { numeric: true })); },
    activeSubjects() { return State.subjects.filter(s => !s.deleted_at).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'fr', { numeric: true })); },
    activeBanks() { return State.banks.filter(b => !b.deleted_at).sort((a, b) => (a.titre || '').localeCompare(b.titre || '', 'fr', { numeric: true })); },
    activeQuestions() { return State.questions.filter(q => !q.deleted_at); },

    getFolderById(id) { return id ? State.folders.find(f => f.id === id && !f.deleted_at) || null : null; },
    getFolderPath(id) {
      const path = [], seen = new Set();
      let cur = this.getFolderById(id);
      while (cur && !seen.has(cur.id)) { seen.add(cur.id); path.unshift(cur); cur = this.getFolderById(cur.parent_id); }
      return path;
    },
    getFolderPathText(id) { return this.getFolderPath(id).map(f => f.name).join(' › '); },
    getSubjectPathText(id) {
      const s = State.subjects.find(x => x.id === id && !x.deleted_at);
      if (!s) return '';
      const fp = this.getFolderPathText(s.folder_id);
      return fp ? `${fp} › ${s.name}` : s.name;
    },
    getDescendantFolderIds(id) {
      const res = new Set(); if (!id) return res;
      const all = this.activeFolders(), stack = [id];
      while (stack.length) {
        const cur = stack.pop(); if (res.has(cur)) continue;
        res.add(cur);
        all.forEach(f => { if (f.parent_id === cur && !res.has(f.id)) stack.push(f.id); });
      }
      return res;
    },
    getChildFolders(parentId = null) {
      const ids = new Set(this.activeFolders().map(f => f.id));
      return this.activeFolders().filter(f => ((f.parent_id && ids.has(f.parent_id)) ? f.parent_id : null) === (parentId || null));
    },
    getSubjectsInFolder(folderId = null, recursive = false) {
      const ids = new Set(this.activeFolders().map(f => f.id));
      if (!folderId) return this.activeSubjects().filter(s => !s.folder_id || !ids.has(s.folder_id));
      if (!recursive) return this.activeSubjects().filter(s => s.folder_id === folderId);
      const desc = this.getDescendantFolderIds(folderId);
      return this.activeSubjects().filter(s => s.folder_id && desc.has(s.folder_id));
    },
    getBanksForScope(type, id) {
      const banks = this.activeBanks();
      if (!type || type === 'ALL') return banks;
      if (type === 'folder') {
        const sIds = new Set(this.getSubjectsInFolder(id, true).map(s => s.id));
        return banks.filter(b => sIds.has(b.subject_id));
      }
      if (type === 'subject') return banks.filter(b => b.subject_id === id);
      return banks;
    },
    getFolderStats(folderId) {
      const subjs = this.getSubjectsInFolder(folderId, true);
      const sIds = new Set(subjs.map(s => s.id));
      const banks = this.activeBanks().filter(b => sIds.has(b.subject_id));
      const bIds = new Set(banks.map(b => b.id));
      return { subjects: subjs.length, banks: banks.length, questions: this.activeQuestions().filter(q => bIds.has(q.bank_id)).length };
    },
    getFolderSelectOptions(excludeId = null) {
      const excl = excludeId ? this.getDescendantFolderIds(excludeId) : new Set();
      const opts = [];
      const walk = (pid, depth) => {
        this.getChildFolders(pid).forEach(f => {
          if (excl.has(f.id)) return;
          opts.push({ id: f.id, label: `${depth > 0 ? ' '.repeat(depth) + '↳ ' : ''}${f.name}` });
          walk(f.id, depth + 1);
        });
      };
      walk(null, 0);
      return opts;
    },

    async seedDemoIfNeeded() {
      if (!Host.options.seedDemo) return;
      const isVirgin = State.subjects.length === 0 && State.banks.length === 0 && State.questions.length === 0;
      if (!isVirgin || State.local_meta.demo_seeded) return;
      const now = '2020-01-01T00:00:00.000Z';
      const subj = { id: 'demo_subj_1', name: 'Méthodologie & Sciences', norm_name: 'méthodologie & sciences', folder_id: null, updated_at: now };
      const bank = {
        id: 'demo_bank_1', subject_id: subj.id, matiere: subj.name,
        titre: 'Banque de démonstration (4 questions)',
        description: 'Exemple prêt à l’emploi illustrant réponse unique, choix multiples et cas limite 4/4.',
        langue: 'fr', date_creation: '2020-01-01',
        chapitres: ['Chapitre 1 : Méthodologie', 'Chapitre 2 : Droit & Logique'], updated_at: now
      };
      const qs = [
        {
          id: 'demo_q_1', bank_id: bank.id, chapitre: 'Chapitre 1 : Méthodologie', difficulte: 'facile',
          enonce: 'Quel bénéfice principal apporte l’entraînement actif par QCM chronométrés avant un examen ?',
          propositions: [
            { id: 'p1', texte: 'Renforcer le rappel actif et repérer précisément ses confusions conceptuelles.', correct: true, explication_specifique: 'Le test actif consolide nettement mieux la mémoire que la relecture passive.' },
            { id: 'p2', texte: 'Éviter totalement d’avoir à comprendre son cours.', correct: false },
            { id: 'p3', texte: 'Supprimer toute notion dès qu’elle a été lue une seule fois.', correct: false },
            { id: 'p4', texte: 'Ne jamais s’auto-évaluer avant le jour de l’épreuve.', correct: false }
          ],
          explication: 'L’effet de test (testing effect) démontre que se tester activement améliore durablement la récupération en mémoire.',
          reference: 'Sciences cognitives — Rappel actif', tags: ['méthode'], updated_at: now
        },
        {
          id: 'demo_q_2', bank_id: bank.id, chapitre: 'Chapitre 1 : Méthodologie', difficulte: 'moyen',
          enonce: 'Sur le barème Moodle partiel avec plancher à 0, quelles affirmations sont exactes ? (Plusieurs réponses)',
          propositions: [
            { id: 'p1', texte: 'Chaque bonne réponse cochée rapporte +1 / nombre de bonnes réponses.', correct: true },
            { id: 'p2', texte: 'Chaque mauvaise réponse cochée retire -1 / nombre de mauvaises réponses.', correct: true },
            { id: 'p3', texte: 'Une question peut descendre à -1 et pénaliser les autres questions.', correct: false },
            { id: 'p4', texte: 'Un score calculé négatif est ramené à 0 sur la question.', correct: true }
          ],
          explication: 'Le plancher à 0 garantit qu’une question ne descend jamais sous zéro.',
          reference: 'Notation QCM Moodle', tags: ['barème'], updated_at: now
        },
        {
          id: 'demo_q_3', bank_id: bank.id, chapitre: 'Chapitre 2 : Droit & Logique', difficulte: 'difficile',
          enonce: 'En droit français, quels éléments caractérisent une règle de droit ? (Plusieurs réponses)',
          propositions: [
            { id: 'p1', texte: 'Son caractère général et impersonnel.', correct: true },
            { id: 'p2', texte: 'Son caractère obligatoire et assorti d’une sanction étatique.', correct: true },
            { id: 'p3', texte: 'Son application exclusivement facultative.', correct: false },
            { id: 'p4', texte: 'Son origine uniquement coutumière.', correct: false }
          ],
          explication: 'La règle de droit est générale, abstraite, obligatoire et sanctionnée par la puissance publique.',
          reference: 'Introduction au droit', tags: ['droit'], updated_at: now
        },
        {
          id: 'demo_q_4', bank_id: bank.id, chapitre: 'Chapitre 2 : Droit & Logique', difficulte: 'tres_difficile',
          enonce: 'Cas limite (4/4 bonnes réponses) : quelles pratiques renforcent la fiabilité d’un module Local-First ?',
          propositions: [
            { id: 'p1', texte: 'Échapper systématiquement les contenus importés contre les failles XSS.', correct: true },
            { id: 'p2', texte: 'Utiliser IndexedDB pour persister les données localement hors ligne.', correct: true },
            { id: 'p3', texte: 'Conserver des marqueurs de suppression (tombstones) pour fusionner proprement.', correct: true },
            { id: 'p4', texte: 'Séparer le module métier de la couche d’authentification cloud centrale.', correct: true }
          ],
          explication: 'Toutes les propositions sont exactes (vérifie aussi l’absence de division par zéro lorsque 0 proposition fausse).',
          reference: 'Architecture modulaire', tags: ['architecture'], updated_at: now
        }
      ];
      State.subjects.push(subj); State.banks.push(bank); State.questions.push(...qs);
      State.local_meta.demo_seeded = true;
      await this.persistAll();
    },

    async deleteDemoBank() {
      const now = Utils.nowISO();
      const b = State.banks.find(x => x.id === 'demo_bank_1' && !x.deleted_at);
      if (b) { b.deleted_at = now; b.updated_at = now; }
      State.questions.forEach(q => { if (q.bank_id === 'demo_bank_1' && !q.deleted_at) { q.deleted_at = now; q.updated_at = now; } });
      if (!State.banks.some(x => x.subject_id === 'demo_subj_1' && !x.deleted_at)) {
        const s = State.subjects.find(x => x.id === 'demo_subj_1' && !x.deleted_at);
        if (s) { s.deleted_at = now; s.updated_at = now; }
      }
      await this.persistAll();
      this.notifyDirty();
      Utils.toast('Banque de démonstration supprimée.', 'success');
      UI.render();
    }
  };

  /* ==========================================================================
     5. MOTEUR DE NOTATION (5 BARÈMES)
     ========================================================================== */
  const Scoring = {
    LABELS: {
      moodle_floor: 'Moodle partiel (plancher à 0)',
      moodle_no_floor: 'Moodle partiel (sans plancher)',
      strict_all_or_nothing: 'Strict « Tout ou rien » (+1 / 0)',
      strict_negative: 'Points négatifs stricts (+1 / -0,5 / 0)',
      custom: 'Barème personnalisé'
    },
    scoreItem(propositions, selectedIds, cfg) {
      const sel = new Set(selectedIds || []);
      const totalCorrect = propositions.filter(p => p.correct).length;
      const totalWrong = propositions.length - totalCorrect;
      let checkedCorrect = 0, checkedWrong = 0;
      propositions.forEach(p => { if (sel.has(p.id)) { if (p.correct) checkedCorrect++; else checkedWrong++; } });
      const isUnans = sel.size === 0;
      const isPerfect = (checkedCorrect === totalCorrect && checkedWrong === 0 && totalCorrect > 0) || (totalCorrect === 0 && isUnans);
      let pts = 0;
      const mode = cfg?.mode || 'moodle_floor';
      if (mode === 'moodle_floor' || mode === 'moodle_no_floor') {
        pts = (totalCorrect > 0 ? checkedCorrect / totalCorrect : 0) - (totalWrong > 0 ? checkedWrong / totalWrong : 0);
        if (mode === 'moodle_floor') pts = Math.max(0, pts);
      } else if (mode === 'strict_all_or_nothing') {
        pts = isPerfect ? 1 : 0;
      } else if (mode === 'strict_negative') {
        pts = isUnans ? 0 : (isPerfect ? 1 : -0.5);
      } else if (mode === 'custom') {
        pts = isUnans ? (Number(cfg.unanswered) || 0) : (checkedCorrect * (Number(cfg.plus) || 0) - checkedWrong * (Number(cfg.minus) || 0));
        if (cfg.floor0 && !isUnans) pts = Math.max(0, pts);
      }
      if (!Number.isFinite(pts)) pts = 0;
      pts = Math.round(pts * 1000) / 1000;
      const status = isPerfect ? 'perfect' : isUnans ? 'unanswered' : (checkedCorrect > 0 ? 'partial' : 'wrong');
      const maxPoints = (mode === 'custom' && totalCorrect > 0) ? (totalCorrect * (Number(cfg.plus) || 1)) : 1;
      return { points: pts, maxPoints: maxPoints || 1, status };
    },
    scoreAttempt(items, cfg) {
      let raw = 0, max = 0, perfect = 0, partial = 0, wrong = 0, unanswered = 0;
      const perItem = items.map(it => {
        const r = this.scoreItem(it.propositions, it.selected_ids, cfg);
        raw += r.points; max += r.maxPoints;
        if (r.status === 'perfect') perfect++;
        else if (r.status === 'partial') partial++;
        else if (r.status === 'unanswered') unanswered++;
        else wrong++;
        return r;
      });
      const note20 = max > 0 ? Math.max(0, Math.min(20, (raw / max) * 20)) : 0;
      return { raw: Math.round(raw * 100) / 100, max: Math.round(max * 100) / 100, note20: Math.round(note20 * 100) / 100, perfect, partial, wrong, unanswered, perItem };
    }
  };

  /* ==========================================================================
     6. IMPORT / EXPORT JSON STRICT (v1.0)
     ========================================================================== */
  const Importer = {
    validate(obj) {
      if (!obj || typeof obj !== 'object') return 'Le fichier JSON doit contenir un objet racine.';
      if (obj.schema_version && String(obj.schema_version) !== '1.0') return `Version non supportée : ${obj.schema_version}`;
      if (!obj.banque?.id || !obj.banque?.matiere || !obj.banque?.titre) return 'Champs "banque" obligatoires manquants (id, matiere, titre).';
      if (!Array.isArray(obj.questions) || obj.questions.length === 0) return 'Le tableau "questions" est vide ou manquant.';
      for (let i = 0; i < obj.questions.length; i++) {
        const q = obj.questions[i];
        if (!q.id || !q.enonce || !Array.isArray(q.propositions) || q.propositions.length < 2) return `Question #${i + 1} invalide.`;
        for (let j = 0; j < q.propositions.length; j++) {
          const p = q.propositions[j];
          if (!p.id || typeof p.texte !== 'string' || typeof p.correct !== 'boolean') return `Question #${i + 1}, proposition #${j + 1} invalide.`;
        }
      }
      return null;
    },
    ensureSubject(name, folderId = null) {
      const clean = Utils.clean(name), norm = Utils.norm(clean);
      let s = State.subjects.find(x => x.norm_name === norm && !x.deleted_at);
      if (!s) { s = { id: Utils.uid('subj'), name: clean, norm_name: norm, folder_id: folderId, updated_at: Utils.nowISO() }; State.subjects.push(s); }
      return s;
    },
    async processBank(obj, strategy = null) {
      const err = this.validate(obj);
      if (err) { Utils.toast(err, 'error'); return false; }
      const existing = State.banks.find(b => b.id === obj.banque.id && !b.deleted_at);
      if (existing && !strategy) {
        Modal.open('Banque déjà existante', `
          <p>La banque <strong>${Utils.esc(obj.banque.titre)}</strong> (<code>${Utils.esc(obj.banque.id)}</code>) existe déjà.</p>
          <div style="display:flex;flex-direction:column;gap:0.55rem;margin-top:0.9rem;">
            <button type="button" class="qcm-btn qcm-btn-primary" id="qcm-imp-merge">1. Fusionner (conserver l'historique)</button>
            <button type="button" class="qcm-btn qcm-btn-warning" id="qcm-imp-replace">2. Remplacer complètement la banque</button>
            <button type="button" class="qcm-btn" id="qcm-imp-dup">3. Importer en doublon</button>
          </div>
        `, `<button type="button" class="qcm-btn" data-qcm-close>Annuler</button>`);
        document.getElementById('qcm-imp-merge').onclick = () => { Modal.close(); this.processBank(obj, 'merge'); };
        document.getElementById('qcm-imp-replace').onclick = () => { Modal.close(); this.processBank(obj, 'replace'); };
        document.getElementById('qcm-imp-dup').onclick = () => { Modal.close(); this.processBank(obj, 'duplicate'); };
        return false;
      }
      const now = Utils.nowISO();
      const subj = this.ensureSubject(obj.banque.matiere);
      const bankId = strategy === 'duplicate' ? `${obj.banque.id}_${Date.now().toString(36)}` : obj.banque.id;
      const bankTitle = strategy === 'duplicate' ? `${obj.banque.titre} (copie)` : obj.banque.titre;
      const chaps = new Set(Array.isArray(obj.banque.chapitres) ? obj.banque.chapitres : []);
      obj.questions.forEach(q => { if (q.chapitre) chaps.add(q.chapitre); });
      const bankObj = {
        id: bankId, subject_id: subj.id, matiere: subj.name, titre: bankTitle,
        description: obj.banque.description || '', langue: obj.banque.langue || 'fr',
        date_creation: obj.banque.date_creation || now.slice(0, 10), chapitres: Array.from(chaps), updated_at: now
      };
      if (strategy === 'replace' && existing) {
        State.questions.forEach(q => { if (q.bank_id === bankId && !q.deleted_at) { q.deleted_at = now; q.updated_at = now; } });
      }
      const bIdx = State.banks.findIndex(b => b.id === bankId);
      if (bIdx >= 0) State.banks[bIdx] = bankObj; else State.banks.push(bankObj);
      let added = 0, updated = 0;
      obj.questions.forEach(q => {
        const qId = strategy === 'duplicate' ? Utils.uid('q') : q.id;
        const qObj = {
          id: qId, bank_id: bankId, chapitre: q.chapitre || 'Général',
          difficulte: DIFF_MAP[q.difficulte] ? q.difficulte : 'moyen',
          enonce: q.enonce,
          propositions: q.propositions.map(p => ({ id: p.id, texte: p.texte, correct: Boolean(p.correct), explication_specifique: p.explication_specifique || '' })),
          explication: q.explication || '', reference: q.reference || '', tags: Array.isArray(q.tags) ? q.tags : [], updated_at: now
        };
        const idx = State.questions.findIndex(x => x.id === qId);
        if (idx >= 0) { State.questions[idx] = qObj; updated++; } else { State.questions.push(qObj); added++; }
      });
      await DB.persistAll();
      DB.notifyDirty();
      Utils.toast(`Banque « ${bankTitle} » importée (${added} ajoutée(s), ${updated} maj).`, 'success');
      UI.render();
      return true;
    },
    async handleFiles(fileList) {
      for (const f of Array.from(fileList || [])) {
        try { await this.processBank(JSON.parse(await f.text())); }
        catch (e) { Utils.toast(`Erreur JSON (${f.name}) : ${e.message}`, 'error'); }
      }
    },
    exportBank(bankId) {
      const b = State.banks.find(x => x.id === bankId && !x.deleted_at);
      if (!b) return;
      const qs = State.questions.filter(q => q.bank_id === bankId && !q.deleted_at).map(q => ({
        id: q.id, chapitre: q.chapitre, difficulte: q.difficulte, enonce: q.enonce,
        propositions: q.propositions, explication: q.explication, reference: q.reference, tags: q.tags || []
      }));
      Utils.download(`${b.id}.json`, JSON.stringify({
        schema_version: '1.0',
        banque: { id: b.id, matiere: b.matiere, titre: b.titre, description: b.description || '', langue: b.langue || 'fr', date_creation: b.date_creation, chapitres: b.chapitres || [] },
        questions: qs
      }, null, 2));
    }
  };

  /* ==========================================================================
     7. MOTEUR DE SESSION DE TEST & RAPPORT GEMINI (.md)
     ========================================================================== */
  const TestRunner = {
    active: null, timer: null, drawerOpen: false,

    start(questions, config) {
      const ordered = config.shuffleQuestions ? Utils.shuffle(questions) : questions.slice();
      const items = ordered.map(q => {
        const bank = State.banks.find(b => b.id === q.bank_id);
        return {
          question_id: q.id, bank_id: q.bank_id, bank_title: bank?.titre || '', matiere: bank?.matiere || '',
          chapitre: q.chapitre || 'Général', difficulte: q.difficulte || 'moyen', enonce: q.enonce,
          propositions: config.shuffleProps ? Utils.shuffle(q.propositions) : q.propositions.slice(),
          explication: q.explication || '', reference: q.reference || '',
          selected_ids: [], flagged: false, checked: false, locked: false, time_spent_sec: 0
        };
      });
      const secPerQ = config.timeUnit === 'min' ? config.timePerQ * 60 : config.timePerQ;
      const totalTime = secPerQ * items.length;
      this.active = {
        id: Utils.uid('att'), started_at: Utils.nowISO(), subject_name: config.subjectName,
        bank_ids: Array.from(new Set(items.map(i => i.bank_id))),
        bank_titles: Array.from(new Set(items.map(i => i.bank_title))),
        config: { ...config, secPerQ, totalTime }, items, currentIndex: 0,
        timerHidden: false, elapsed_sec: 0, remaining_global: totalTime, remaining_question: secPerQ
      };
      this.drawerOpen = false;
      this.saveSession();
      this.startTimer();
      Host.options.onTestStateChange?.(true);
      UI.render();
    },

    resume(saved) {
      this.active = saved; this.drawerOpen = false;
      this.startTimer();
      Host.options.onTestStateChange?.(true);
      UI.render();
    },

    async saveSession() {
      State.local_meta.active_session = this.active;
      await DB.put('local_meta', State.local_meta);
    },

    startTimer() {
      this.stopTimer();
      this.timer = setInterval(() => {
        if (!this.active) { this.stopTimer(); return; }
        const s = this.active, cur = s.items[s.currentIndex];
        s.elapsed_sec++;
        if (cur) cur.time_spent_sec++;
        if (s.config.timerMode === 'global') {
          s.remaining_global = Math.max(0, s.remaining_global - 1);
          if (s.remaining_global === 0) { this.finish(true); return; }
        } else if (s.config.timerMode === 'per_question' && !cur.locked) {
          s.remaining_question = Math.max(0, s.remaining_question - 1);
          if (s.remaining_question === 0) {
            cur.locked = true;
            if (s.config.responseMode === 'immediate') cur.checked = true;
            if (s.currentIndex < s.items.length - 1) { s.currentIndex++; s.remaining_question = s.config.secPerQ; }
            else { this.finish(true); return; }
            UI.render();
          }
        }
        this.updateTimerDOM();
        if (s.elapsed_sec % 3 === 0) this.saveSession();
      }, 1000);
    },

    stopTimer() { if (this.timer) { clearInterval(this.timer); this.timer = null; } },

    updateTimerDOM() {
      const box = Host.rootEl?.querySelector('#qcm-timer-box');
      const val = Host.rootEl?.querySelector('#qcm-timer-val');
      if (!box || !val || !this.active) return;
      const s = this.active;
      let txt = '', low = false;
      if (s.config.timerMode === 'global') { txt = Utils.clock(s.remaining_global); low = s.remaining_global <= Math.max(60, s.config.totalTime * 0.1); }
      else if (s.config.timerMode === 'per_question') { txt = Utils.clock(s.remaining_question); low = s.remaining_question <= Math.max(10, s.config.secPerQ * 0.1); }
      else txt = Utils.clock(s.elapsed_sec);
      val.textContent = s.timerHidden ? '••:••' : txt;
      box.classList.toggle('low', low && !s.timerHidden);
    },

    toggleProp(propId) {
      const s = this.active, it = s?.items[s.currentIndex];
      if (!it || it.locked || (s.config.responseMode === 'immediate' && it.checked)) return;
      const i = it.selected_ids.indexOf(propId);
      if (i >= 0) it.selected_ids.splice(i, 1); else it.selected_ids.push(propId);
      this.saveSession(); UI.render();
    },

    clearSel() {
      const s = this.active, it = s?.items[s.currentIndex];
      if (!it || it.locked || (s.config.responseMode === 'immediate' && it.checked)) return;
      it.selected_ids = []; this.saveSession(); UI.render();
    },

    toggleFlag() {
      const it = this.active?.items[this.active.currentIndex];
      if (!it) return;
      it.flagged = !it.flagged; this.saveSession(); UI.render();
    },

    maxReachable() {
      const s = this.active;
      if (!s || s.config.responseMode !== 'immediate') return s ? s.items.length - 1 : 0;
      const idx = s.items.findIndex(x => !x.checked);
      return idx === -1 ? s.items.length - 1 : idx;
    },

    goTo(idx) {
      const s = this.active;
      if (!s || idx < 0 || idx >= s.items.length) return;
      if (s.config.responseMode === 'immediate') {
        if (idx > s.currentIndex && !s.items[s.currentIndex].checked) { Utils.toast('Corrigez d’abord cette question.', 'warning'); return; }
        if (idx > this.maxReachable()) { Utils.toast('Corrigez les questions dans l’ordre.', 'warning'); return; }
      }
      if (s.config.timerMode === 'per_question' && idx !== s.currentIndex) {
        s.items[s.currentIndex].locked = true;
        s.remaining_question = s.config.secPerQ;
      }
      s.currentIndex = idx; this.drawerOpen = false;
      this.saveSession(); UI.render();
    },

    verifyImmediate() {
      const it = this.active?.items[this.active.currentIndex];
      if (!it || it.checked) return;
      it.checked = true; it.locked = true;
      this.saveSession(); UI.render();
    },

    promptFinish() {
      const s = this.active; if (!s) return;
      const ans = s.items.filter(i => i.selected_ids.length > 0).length;
      const unans = s.items.length - ans;
      const flg = s.items.filter(i => i.flagged).length;
      Modal.open('Terminer la session ?', `
        <div class="qcm-grid-3" style="margin-bottom:0.9rem;">
          <div class="qcm-stat"><div class="qcm-stat-val">${ans}</div><div class="qcm-stat-lbl">Répondues</div></div>
          <div class="qcm-stat"><div class="qcm-stat-val" style="color:var(--qcm-warning-border)">${unans}</div><div class="qcm-stat-lbl">Non répondues</div></div>
          <div class="qcm-stat"><div class="qcm-stat-val" style="color:var(--qcm-flag)">${flg}</div><div class="qcm-stat-lbl">Marquées</div></div>
        </div>
        <p class="qcm-muted">Votre copie sera corrigée et enregistrée dans l'historique.</p>
      `, `<button type="button" class="qcm-btn" data-qcm-close>Retour</button><button type="button" class="qcm-btn qcm-btn-primary" id="qcm-cf-finish">Valider et voir le corrigé</button>`);
      document.getElementById('qcm-cf-finish').onclick = () => { Modal.close(); this.finish(false); };
    },

    async finish(timeout = false) {
      const s = this.active; if (!s) return;
      this.stopTimer();
      const sc = Scoring.scoreAttempt(s.items, s.config.scoring);
      for (let i = 0; i < s.items.length; i++) await DB.recordStat(s.items[i].question_id, sc.perItem[i].status);
      const attempt = {
        id: s.id, date: Utils.nowISO(), subject_name: s.subject_name, bank_ids: s.bank_ids, bank_titles: s.bank_titles,
        mode: s.config.responseMode, timer_mode: s.config.timerMode, scoring_config: s.config.scoring,
        duration_sec: s.elapsed_sec, items: s.items, note20: sc.note20, raw_score: sc.raw, max_score: sc.max
      };
      State.attempts.unshift(attempt);
      this.active = null;
      State.local_meta.active_session = null;
      await DB.put('attempts', attempt);
      await DB.put('local_meta', State.local_meta);
      DB.notifyDirty();
      Host.options.onTestStateChange?.(false);
      Host.options.onAttemptComplete?.(attempt);
      if (timeout) Utils.toast('Temps écoulé ! Session validée automatiquement.', 'warning');
      UI.openResults(attempt);
    }
  };

  const GeminiReport = {
    generate(att, cfg, onlyErrors = true) {
      const sc = Scoring.scoreAttempt(att.items, cfg);
      const L = [
        `# Analyse pédagogique de session QCM — Demande pour Gemini`, '',
        `> **Consigne** : Analyse mes réponses ci-dessous, identifie mes confusions et résume les notions prioritaires à revoir.`, '',
        `- **Matière** : ${att.subject_name}`,
        `- **Banque(s)** : ${(att.bank_titles || []).join(', ')}`,
        `- **Date** : ${Utils.fmtDate(att.date)}`,
        `- **Barème** : ${Scoring.LABELS[cfg.mode] || cfg.mode}`,
        `- **Note** : **${sc.note20.toFixed(2)} / 20** (${sc.raw}/${sc.max}) — ${sc.perfect} parfaites, ${sc.partial} partielles, ${sc.wrong} fausses, ${sc.unanswered} non répondues`, ''
      ];
      let cnt = 0;
      att.items.forEach((it, idx) => {
        const r = sc.perItem[idx];
        if (onlyErrors && r.status === 'perfect') return;
        cnt++;
        const sel = new Set(it.selected_ids || []);
        L.push(`### Q${idx + 1} — ${it.chapitre} (${r.points}/${r.maxPoints} pt)`, `**Énoncé** : ${it.enonce}`, '');
        it.propositions.forEach((p, i) => {
          const chk = sel.has(p.id);
          const tag = p.correct ? (chk ? '✓ Bien cochée' : '! Oubliée') : (chk ? '✗ Erreur cochée' : 'Non cochée');
          L.push(`- **${Utils.letter(i)})** ${p.texte} — _[${tag}]_`);
        });
        if (it.explication) L.push('', `- **Explication** : ${it.explication}`);
        L.push('');
      });
      if (!cnt) L.push('Aucune erreur sur cette session !');
      return L.join('\n');
    }
  };

  /* ==========================================================================
     8. INTERFACE UTILISATEUR DU MODULE
     ========================================================================== */
  const UI = {
    tab: 'setup',
    setup: {
      scopeType: 'ALL', scopeId: 'ALL', treeSearch: '', selectedBankIds: null, selectedChapters: null,
      count: 20, shuffleQuestions: true, shuffleProps: true, examMode: false,
      scoring: { ...DEFAULT_PREFS.default_scoring }, timePerQ: 120, timeUnit: 'sec',
      timerMode: 'global', responseMode: 'deferred',
      difficulties: DIFFICULTIES.map(d => d.key),
      weights: { tres_facile: 1, facile: 1, moyen: 1, difficile: 1, tres_difficile: 1 },
      useWeights: false, focusMode: 'all' // all | errors | unseen | mastered
    },
    libSel: { type: 'ALL', id: 'ALL' }, libTreeSearch: '', libInspectBankId: null, libSearchQ: '',
    collapsed: new Set(),
    currentAttempt: null, resultScoring: null, resultFilter: 'all', geminiOnlyErrors: true,
    statsSubject: 'ALL', statsBank: 'ALL', statsPeriod: 'all',

    toggleFolder(id) {
      if (this.collapsed.has(id)) this.collapsed.delete(id); else this.collapsed.add(id);
      this.render();
    },

    openResults(att) {
      this.currentAttempt = att;
      this.resultScoring = JSON.parse(JSON.stringify(att.scoring_config || DEFAULT_PREFS.default_scoring));
      this.resultFilter = 'all';
      this.tab = 'results';
      this.render();
    },

    render() {
      if (!Host.mounted || !Host.rootEl) return;
      Host.rootEl.setAttribute('data-qcm-theme', Host.options.theme || 'dark');

      if (TestRunner.active) {
        Host.rootEl.innerHTML = this.renderTest();
        this.bindTest();
        TestRunner.updateTimerDOM();
        return;
      }

      let html = '';
      if (!Host.options.hideNav) {
        html += `
          <div class="qcm-subnav">
            <div class="qcm-tabs">
              <button type="button" class="qcm-tab ${this.tab === 'setup' ? 'active' : ''}" data-qcm-tab="setup">${ICONS.play}<span>Lancer un QCM</span></button>
              <button type="button" class="qcm-tab ${this.tab === 'library' ? 'active' : ''}" data-qcm-tab="library">${ICONS.book}<span>Bibliothèque</span></button>
              <button type="button" class="qcm-tab ${this.tab === 'stats' ? 'active' : ''}" data-qcm-tab="stats">${ICONS.chart}<span>Statistiques</span></button>
              <button type="button" class="qcm-tab ${this.tab === 'backup' ? 'active' : ''}" data-qcm-tab="backup">${ICONS.backup}<span>Import / Export</span></button>
            </div>
            <span class="qcm-badge qcm-badge-neutral">${DB.activeBanks().length} banque(s) • ${DB.activeQuestions().length} Q</span>
          </div>
        `;
      }

      if (State.local_meta.active_session) {
        const as = State.local_meta.active_session;
        html += `
          <div class="qcm-alert qcm-alert-warning">
            <div><strong>Session inachevée :</strong> ${Utils.esc(as.subject_name)} (${as.currentIndex + 1}/${as.items.length})</div>
            <div class="qcm-row">
              <button type="button" class="qcm-btn qcm-btn-primary qcm-btn-sm" id="qcm-resume">Reprendre</button>
              <button type="button" class="qcm-btn qcm-btn-sm" id="qcm-discard">Abandonner</button>
            </div>
          </div>
        `;
      }

      if (State.banks.some(b => b.id === 'demo_bank_1' && !b.deleted_at) && this.tab === 'setup') {
        html += `
          <div class="qcm-alert qcm-alert-info">
            <div>Une <strong>banque de démonstration</strong> (4 questions) est disponible pour tester le module.</div>
            <button type="button" class="qcm-btn qcm-btn-sm" id="qcm-del-demo">${ICONS.trash} Supprimer la démo</button>
          </div>
        `;
      }

      if (this.tab === 'setup') html += this.renderSetup();
      else if (this.tab === 'library') html += this.renderLibrary();
      else if (this.tab === 'stats') html += this.renderStats();
      else if (this.tab === 'backup') html += this.renderBackup();
      else if (this.tab === 'results') html += this.renderResults();

      Host.rootEl.innerHTML = html;
      this.bindGlobal();
      if (this.tab === 'setup') this.bindSetup();
      else if (this.tab === 'library') this.bindLibrary();
      else if (this.tab === 'stats') this.bindStats();
      else if (this.tab === 'backup') this.bindBackup();
      else if (this.tab === 'results') this.bindResults();
    },

    bindGlobal() {
      const r = Host.rootEl;
      r.querySelectorAll('[data-qcm-tab]').forEach(b => b.addEventListener('click', () => { this.tab = b.dataset.qcmTab; this.render(); }));
      r.querySelector('#qcm-resume')?.addEventListener('click', () => TestRunner.resume(State.local_meta.active_session));
      r.querySelector('#qcm-discard')?.addEventListener('click', async () => { State.local_meta.active_session = null; await DB.put('local_meta', State.local_meta); this.render(); });
      r.querySelector('#qcm-del-demo')?.addEventListener('click', () => DB.deleteDemoBank());
    },

    /* --- ARBORESCENCE PARTAGÉE --- */
    renderTree({ mode, activeType, activeId, search = '' }) {
      const q = search.trim().toLowerCase(), isLib = mode === 'library';
      const selCls = isLib ? 'js-qcm-lib-sel' : 'js-qcm-setup-sel';
      const allBanks = DB.activeBanks();
      const matches = (fid) => {
        if (!q) return true;
        const f = DB.getFolderById(fid);
        if (f && f.name.toLowerCase().includes(q)) return true;
        if (DB.getChildFolders(fid).some(cf => matches(cf.id))) return true;
        return DB.getSubjectsInFolder(fid, false).some(s => s.name.toLowerCase().includes(q));
      };
      const renderSubj = (s) => {
        if (q && !s.name.toLowerCase().includes(q) && !DB.getFolderPathText(s.folder_id).toLowerCase().includes(q)) return '';
        const cnt = allBanks.filter(b => b.subject_id === s.id).length;
        return `
          <div class="qcm-tree-row ${activeType === 'subject' && activeId === s.id ? 'active' : ''}">
            <span class="qcm-tree-spacer"></span>
            <button type="button" class="qcm-tree-main ${selCls}" data-stype="subject" data-sid="${Utils.esc(s.id)}">
              ${ICONS.book}<span class="qcm-tree-name">${Utils.esc(s.name)}</span><span class="qcm-tree-cnt">${cnt} bq.</span>
            </button>
            ${isLib ? `<div class="qcm-tree-acts">
              <button type="button" class="qcm-tree-act js-qcm-edit-s" data-id="${Utils.esc(s.id)}">${ICONS.edit}</button>
              <button type="button" class="qcm-tree-act danger js-qcm-del-s" data-id="${Utils.esc(s.id)}">${ICONS.trash}</button>
            </div>` : ''}
          </div>`;
      };
      const renderFold = (f) => {
        if (!matches(f.id)) return '';
        const cf = DB.getChildFolders(f.id), cs = DB.getSubjectsInFolder(f.id, false);
        const has = cf.length > 0 || cs.length > 0, col = !q && this.collapsed.has(f.id);
        const st = DB.getFolderStats(f.id);
        return `
          <div>
            <div class="qcm-tree-row ${activeType === 'folder' && activeId === f.id ? 'active' : ''}">
              ${has ? `<button type="button" class="qcm-tree-toggle js-qcm-tog" data-fid="${Utils.esc(f.id)}">${col ? ICONS.chevRight : ICONS.chevDown}</button>` : `<span class="qcm-tree-spacer"></span>`}
              <button type="button" class="qcm-tree-main is-folder ${selCls}" data-stype="folder" data-sid="${Utils.esc(f.id)}">
                <span class="qcm-tree-dot" style="background:${Utils.esc(f.color || FOLDER_COLORS[0])}"></span>
                <span class="qcm-tree-name">${Utils.esc(f.name)}</span><span class="qcm-tree-cnt">${st.banks} bq.</span>
              </button>
              ${isLib ? `<div class="qcm-tree-acts">
                <button type="button" class="qcm-tree-act js-qcm-add-in" data-id="${Utils.esc(f.id)}">${ICONS.plus}</button>
                <button type="button" class="qcm-tree-act js-qcm-edit-f" data-id="${Utils.esc(f.id)}">${ICONS.edit}</button>
                <button type="button" class="qcm-tree-act danger js-qcm-del-f" data-id="${Utils.esc(f.id)}">${ICONS.trash}</button>
              </div>` : ''}
            </div>
            ${has && !col ? `<div class="qcm-tree-children">${cf.map(renderFold).join('')}${cs.map(renderSubj).join('')}</div>` : ''}
          </div>`;
      };
      const fHTML = DB.getChildFolders(null).map(renderFold).join('');
      const sHTML = DB.getSubjectsInFolder(null, false).map(renderSubj).join('');
      return `
        <div class="qcm-tree-list">
          <div class="qcm-tree-row ${activeType === 'ALL' ? 'active' : ''}">
            <span class="qcm-tree-spacer"></span>
            <button type="button" class="qcm-tree-main is-folder ${selCls}" data-stype="ALL" data-sid="ALL">
              ${ICONS.layers}<span class="qcm-tree-name">Toutes les matières</span><span class="qcm-tree-cnt">${allBanks.length} bq.</span>
            </button>
          </div>
          ${fHTML ? `<div class="qcm-tree-sec">Subdivisions</div>${fHTML}` : ''}
          ${sHTML ? `<div class="qcm-tree-sec">${fHTML ? 'Hors subdivision' : 'Matières'}</div>${sHTML}` : ''}
        </div>`;
    },

    /* --- VUE 1 : CONFIGURATEUR DE SESSION --- */
    getFilteredQuestions() {
      const st = this.setup;
      const allowedBanks = DB.getBanksForScope(st.scopeType, st.scopeId);
      const selBankIds = st.selectedBankIds === null ? new Set(allowedBanks.map(b => b.id)) : new Set(st.selectedBankIds.filter(id => allowedBanks.some(b => b.id === id)));
      let qs = DB.activeQuestions().filter(q => selBankIds.has(q.bank_id));
      if (st.selectedChapters !== null) {
        const chSet = new Set(st.selectedChapters);
        qs = qs.filter(q => chSet.has(`${q.bank_id}::${q.chapitre || 'Général'}`));
      }
      const diffSet = new Set(st.difficulties);
      qs = qs.filter(q => diffSet.has(q.difficulte || 'moyen'));
      if (st.focusMode === 'errors') {
        qs = qs.slice().sort((a, b) => {
          const ra = DB.getStat(a.id), rb = DB.getStat(b.id);
          return ((rb.seen ? rb.errors / rb.seen : 0) - (ra.seen ? ra.errors / ra.seen : 0)) || (rb.errors - ra.errors);
        });
      } else if (st.focusMode === 'unseen') {
        qs = qs.filter(q => DB.getStat(q.id).seen === 0);
      } else if (st.focusMode === 'mastered') {
        qs = qs.filter(q => { const r = DB.getStat(q.id); return r.seen > 0 && (r.successes / r.seen) >= 0.8; });
      }
      return { qs, allowedBanks, selBankIds };
    },

    renderSetup() {
      const st = this.setup;
      const { qs, allowedBanks, selBankIds } = this.getFilteredQuestions();
      const chapGroups = [];
      allowedBanks.filter(b => selBankIds.has(b.id)).forEach(b => {
        const chs = Array.from(new Set(DB.activeQuestions().filter(q => q.bank_id === b.id).map(q => q.chapitre || 'Général')));
        if (chs.length) chapGroups.push({ bank: b, chapters: chs });
      });
      const eff = Math.min(Math.max(1, Number(st.count) || 1), qs.length);
      const secPerQ = st.timeUnit === 'min' ? st.timePerQ * 60 : st.timePerQ;
      const totalStr = Utils.clock(secPerQ * eff);

      return `
        <div class="qcm-card" style="border-left:4px solid var(--qcm-primary);">
          <div class="qcm-between">
            <div>
              <h2>Configurer une session QCM</h2>
              <p class="qcm-muted" style="margin:0;"><strong style="color:var(--qcm-primary);font-size:1.05rem;">${qs.length}</strong> question(s) disponible(s)</p>
            </div>
            <button type="button" class="qcm-btn qcm-btn-primary" id="qcm-start-btn" ${qs.length === 0 ? 'disabled' : ''}>${ICONS.play} Démarrer (${qs.length ? eff : 0} Q)</button>
          </div>
        </div>
        <div class="qcm-grid-2">
          <div class="qcm-card">
            <div class="qcm-card-header"><h3>1. Matières & Banques</h3><button type="button" class="qcm-btn qcm-btn-sm" id="qcm-go-lib">Organiser</button></div>
            <div class="qcm-search-wrap">${ICONS.search}<input type="text" id="qcm-setup-search" placeholder="Filtrer..." value="${Utils.esc(st.treeSearch)}"></div>
            <div class="qcm-tree-picker">${this.renderTree({ mode: 'setup', activeType: st.scopeType, activeId: st.scopeId, search: st.treeSearch })}</div>
            <div class="qcm-between" style="margin-bottom:0.4rem;">
              <span class="qcm-label" style="margin:0;">Banques (${allowedBanks.length})</span>
              <div class="qcm-row"><button type="button" class="qcm-btn qcm-btn-sm" id="qcm-bk-all">Toutes</button><button type="button" class="qcm-btn qcm-btn-sm" id="qcm-bk-none">Aucune</button></div>
            </div>
            <div class="qcm-scroll">
              ${allowedBanks.length === 0 ? `<p class="qcm-muted" style="padding:0.4rem;">Aucune banque. Importez un JSON dans Bibliothèque.</p>` :
                allowedBanks.map(b => `<label class="qcm-check" style="display:flex;"><input type="checkbox" class="js-qcm-bk" value="${Utils.esc(b.id)}" ${selBankIds.has(b.id) ? 'checked' : ''}><span><strong>${Utils.esc(b.titre)}</strong> <span class="qcm-muted">(${DB.activeQuestions().filter(q => q.bank_id === b.id).length} Q)</span></span></label>`).join('')}
            </div>
          </div>

          <div class="qcm-card">
            <div class="qcm-card-header"><h3>2. Chapitres & Options</h3></div>
            <div class="qcm-between" style="margin-bottom:0.4rem;">
              <span class="qcm-label" style="margin:0;">Chapitres inclus</span>
              <div class="qcm-row"><button type="button" class="qcm-btn qcm-btn-sm" id="qcm-ch-all">Tous</button><button type="button" class="qcm-btn qcm-btn-sm" id="qcm-ch-none">Aucun</button></div>
            </div>
            <div class="qcm-scroll" style="margin-bottom:0.85rem;max-height:155px;">
              ${chapGroups.length === 0 ? `<p class="qcm-muted" style="padding:0.4rem;">Sélectionnez au moins une banque.</p>` :
                chapGroups.map(g => `<div class="qcm-sm" style="font-weight:700;color:var(--qcm-primary);padding:0.2rem 0.4rem;">${Utils.esc(g.bank.titre)}</div>${g.chapters.map(ch => {
                  const key = `${g.bank.id}::${ch}`;
                  return `<label class="qcm-check" style="display:flex;"><input type="checkbox" class="js-qcm-ch" value="${Utils.esc(key)}" ${st.selectedChapters === null || st.selectedChapters.includes(key) ? 'checked' : ''}><span>${Utils.esc(ch)}</span></label>`;
                }).join('')}`).join('')}
            </div>
            <div class="qcm-group">
              <label class="qcm-label">Nombre de questions</label>
              <div class="qcm-row">
                <input type="number" id="qcm-count" min="1" max="${Math.max(1, qs.length)}" value="${st.count}" style="width:90px;">
                <button type="button" class="qcm-btn qcm-btn-sm js-qcm-cnt" data-n="10">10</button>
                <button type="button" class="qcm-btn qcm-btn-sm js-qcm-cnt" data-n="20">20</button>
                <button type="button" class="qcm-btn qcm-btn-sm js-qcm-cnt" data-n="30">30</button>
                <button type="button" class="qcm-btn qcm-btn-sm js-qcm-cnt" data-n="${qs.length || 1}">Toutes (${qs.length})</button>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;">
              <label class="qcm-check"><input type="checkbox" id="qcm-shuf-q" ${st.shuffleQuestions ? 'checked' : ''}> Mélanger les questions</label>
              <label class="qcm-check"><input type="checkbox" id="qcm-shuf-p" ${st.shuffleProps ? 'checked' : ''}> Mélanger les propositions</label>
              <label class="qcm-check"><input type="checkbox" id="qcm-exam" ${st.examMode ? 'checked' : ''}> Mode examen réel (masquer chapitre et difficulté)</label>
            </div>
          </div>

          <div class="qcm-card">
            <div class="qcm-card-header"><h3>3. Barème & Chronomètre</h3></div>
            <div class="qcm-group">
              <label class="qcm-label">Mode de notation</label>
              <select id="qcm-scoring">${Object.entries(Scoring.LABELS).map(([k, v]) => `<option value="${k}" ${st.scoring.mode === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
            </div>
            ${st.scoring.mode === 'custom' ? `
              <div class="qcm-grid-3" style="background:var(--qcm-surface-alt);padding:0.7rem;border-radius:var(--qcm-r-sm);margin-bottom:0.85rem;">
                <div><label class="qcm-label">+X bonne</label><input type="number" step="0.1" id="qcm-sc-p" value="${st.scoring.plus}"></div>
                <div><label class="qcm-label">-Y fausse</label><input type="number" step="0.1" id="qcm-sc-m" value="${st.scoring.minus}"></div>
                <div><label class="qcm-label">Z vide</label><input type="number" step="0.1" id="qcm-sc-u" value="${st.scoring.unanswered}"></div>
                <div style="grid-column:1/-1;"><label class="qcm-check"><input type="checkbox" id="qcm-sc-f0" ${st.scoring.floor0 ? 'checked' : ''}> Plancher à 0 par question</label></div>
              </div>` : ''}
            <div class="qcm-group">
              <label class="qcm-label">Temps par question</label>
              <div class="qcm-row">
                <input type="number" id="qcm-tval" min="5" value="${st.timePerQ}" style="width:95px;">
                <select id="qcm-tunit" style="width:120px;"><option value="sec" ${st.timeUnit === 'sec' ? 'selected' : ''}>Secondes</option><option value="min" ${st.timeUnit === 'min' ? 'selected' : ''}>Minutes</option></select>
                <span class="qcm-muted">Total : <strong>${totalStr}</strong></span>
              </div>
            </div>
            <div class="qcm-group">
              <label class="qcm-label">Mode de chronomètre</label>
              <select id="qcm-tmode">
                <option value="global" ${st.timerMode === 'global' ? 'selected' : ''}>Chrono global (${totalStr})</option>
                <option value="per_question" ${st.timerMode === 'per_question' ? 'selected' : ''}>Chrono strict par question</option>
                <option value="free" ${st.timerMode === 'free' ? 'selected' : ''}>Mode libre (sans limite)</option>
              </select>
            </div>
            <div class="qcm-group">
              <label class="qcm-label">Moment de la correction</label>
              <select id="qcm-rmode">
                <option value="deferred" ${st.responseMode === 'deferred' ? 'selected' : ''}>Correction différée à la fin (examen)</option>
                <option value="immediate" ${st.responseMode === 'immediate' ? 'selected' : ''}>Correction immédiate après chaque question</option>
              </select>
            </div>
          </div>

          <div class="qcm-card">
            <div class="qcm-card-header"><h3>4. Difficulté & Ciblage</h3></div>
            <div class="qcm-row" style="margin-bottom:0.5rem;">
              <button type="button" class="qcm-btn qcm-btn-sm js-qcm-prof" data-p="all">Équilibré</button>
              <button type="button" class="qcm-btn qcm-btn-sm js-qcm-prof" data-p="consolidation">Consolidation</button>
              <button type="button" class="qcm-btn qcm-btn-sm js-qcm-prof" data-p="examen">Examen</button>
              <button type="button" class="qcm-btn qcm-btn-sm js-qcm-prof" data-p="pieges">Pièges</button>
            </div>
            <div class="qcm-row" style="margin-bottom:0.55rem;">
              ${DIFFICULTIES.map(d => `<label class="qcm-check"><input type="checkbox" class="js-qcm-diff" value="${d.key}" ${st.difficulties.includes(d.key) ? 'checked' : ''}><span class="qcm-badge ${d.color}">${d.label}</span></label>`).join('')}
            </div>
            <label class="qcm-check" style="margin-bottom:0.65rem;"><input type="checkbox" id="qcm-use-w" ${st.useWeights ? 'checked' : ''}> Pondérer les proportions par difficulté</label>
            ${st.useWeights ? `<div class="qcm-grid-3" style="background:var(--qcm-surface-alt);padding:0.6rem;border-radius:var(--qcm-r-sm);margin-bottom:0.8rem;">${DIFFICULTIES.filter(d => st.difficulties.includes(d.key)).map(d => `<div><label class="qcm-label">${d.label}</label><input type="number" min="0" max="10" class="js-qcm-w" data-k="${d.key}" value="${st.weights[d.key] ?? 1}"></div>`).join('')}</div>` : ''}
            <div class="qcm-group">
              <label class="qcm-label">Ciblage des questions</label>
              <select id="qcm-focus">
                <option value="all" ${st.focusMode === 'all' ? 'selected' : ''}>Toutes les questions filtrées (tirage classique)</option>
                <option value="errors" ${st.focusMode === 'errors' ? 'selected' : ''}>Erreurs fréquentes en priorité</option>
                <option value="unseen" ${st.focusMode === 'unseen' ? 'selected' : ''}>Questions jamais vues</option>
                <option value="mastered" ${st.focusMode === 'mastered' ? 'selected' : ''}>Questions réussies (≥ 80 %)</option>
              </select>
            </div>
          </div>
        </div>`;
    },

    bindSetup() {
      const r = Host.rootEl, st = this.setup;
      r.querySelector('#qcm-go-lib')?.addEventListener('click', () => { this.tab = 'library'; this.render(); });
      r.querySelector('#qcm-setup-search')?.addEventListener('input', e => {
        const p = e.target.selectionStart; st.treeSearch = e.target.value; this.render();
        const inp = Host.rootEl.querySelector('#qcm-setup-search'); if (inp) { inp.focus(); inp.setSelectionRange(p, p); }
      });
      r.querySelectorAll('.js-qcm-tog').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); this.toggleFolder(b.dataset.fid); }));
      r.querySelectorAll('.js-qcm-setup-sel').forEach(b => b.addEventListener('click', () => { st.scopeType = b.dataset.stype; st.scopeId = b.dataset.sid; st.selectedBankIds = null; st.selectedChapters = null; this.render(); }));
      r.querySelectorAll('.js-qcm-bk').forEach(cb => cb.addEventListener('change', () => { st.selectedBankIds = Array.from(r.querySelectorAll('.js-qcm-bk:checked')).map(x => x.value); st.selectedChapters = null; this.render(); }));
      r.querySelector('#qcm-bk-all')?.addEventListener('click', () => { st.selectedBankIds = null; st.selectedChapters = null; this.render(); });
      r.querySelector('#qcm-bk-none')?.addEventListener('click', () => { st.selectedBankIds = []; st.selectedChapters = []; this.render(); });
      r.querySelectorAll('.js-qcm-ch').forEach(cb => cb.addEventListener('change', () => { st.selectedChapters = Array.from(r.querySelectorAll('.js-qcm-ch:checked')).map(x => x.value); this.render(); }));
      r.querySelector('#qcm-ch-all')?.addEventListener('click', () => { st.selectedChapters = null; this.render(); });
      r.querySelector('#qcm-ch-none')?.addEventListener('click', () => { st.selectedChapters = []; this.render(); });
      r.querySelector('#qcm-count')?.addEventListener('change', e => { st.count = Math.max(1, Number(e.target.value) || 1); this.render(); });
      r.querySelectorAll('.js-qcm-cnt').forEach(b => b.addEventListener('click', () => { st.count = Number(b.dataset.n) || 1; this.render(); }));
      r.querySelector('#qcm-shuf-q')?.addEventListener('change', e => { st.shuffleQuestions = e.target.checked; });
      r.querySelector('#qcm-shuf-p')?.addEventListener('change', e => { st.shuffleProps = e.target.checked; });
      r.querySelector('#qcm-exam')?.addEventListener('change', e => { st.examMode = e.target.checked; });
      r.querySelector('#qcm-scoring')?.addEventListener('change', e => { st.scoring.mode = e.target.value; this.render(); });
      r.querySelector('#qcm-sc-p')?.addEventListener('change', e => { st.scoring.plus = Number(e.target.value); });
      r.querySelector('#qcm-sc-m')?.addEventListener('change', e => { st.scoring.minus = Number(e.target.value); });
      r.querySelector('#qcm-sc-u')?.addEventListener('change', e => { st.scoring.unanswered = Number(e.target.value); });
      r.querySelector('#qcm-sc-f0')?.addEventListener('change', e => { st.scoring.floor0 = e.target.checked; });
      r.querySelector('#qcm-tval')?.addEventListener('change', e => { st.timePerQ = Math.max(5, Number(e.target.value) || 60); this.render(); });
      r.querySelector('#qcm-tunit')?.addEventListener('change', e => { st.timeUnit = e.target.value; this.render(); });
      r.querySelector('#qcm-tmode')?.addEventListener('change', e => { st.timerMode = e.target.value; this.render(); });
      r.querySelector('#qcm-rmode')?.addEventListener('change', e => { st.responseMode = e.target.value; this.render(); });
      r.querySelectorAll('.js-qcm-diff').forEach(cb => cb.addEventListener('change', () => { st.difficulties = Array.from(r.querySelectorAll('.js-qcm-diff:checked')).map(x => x.value); this.render(); }));
      r.querySelectorAll('.js-qcm-prof').forEach(b => b.addEventListener('click', () => {
        const p = b.dataset.p;
        st.difficulties = p === 'all' ? DIFFICULTIES.map(d => d.key) : p === 'consolidation' ? ['tres_facile', 'facile', 'moyen'] : p === 'examen' ? ['moyen', 'difficile', 'tres_difficile'] : ['difficile', 'tres_difficile'];
        this.render();
      }));
      r.querySelector('#qcm-use-w')?.addEventListener('change', e => { st.useWeights = e.target.checked; this.render(); });
      r.querySelectorAll('.js-qcm-w').forEach(inp => inp.addEventListener('change', e => { st.weights[inp.dataset.k] = Math.max(0, Number(e.target.value) || 0); }));
      r.querySelector('#qcm-focus')?.addEventListener('change', e => { st.focusMode = e.target.value; this.render(); });

      r.querySelector('#qcm-start-btn')?.addEventListener('click', () => {
        const { qs } = this.getFilteredQuestions();
        if (!qs.length) return;
        const targetN = Math.min(Math.max(1, Number(st.count) || 1), qs.length);
        let chosen = [];
        if (st.useWeights && st.focusMode !== 'errors') {
          const pools = {}; DIFFICULTIES.forEach(d => { pools[d.key] = Utils.shuffle(qs.filter(q => q.difficulte === d.key)); });
          const totW = st.difficulties.reduce((acc, k) => acc + (st.weights[k] || 0), 0) || 1;
          st.difficulties.forEach(k => { chosen.push(...pools[k].splice(0, Math.round(targetN * ((st.weights[k] || 0) / totW)))); });
          const rem = Utils.shuffle(Object.values(pools).flat());
          while (chosen.length < targetN && rem.length) chosen.push(rem.shift());
          chosen = chosen.slice(0, targetN);
        } else {
          chosen = (st.focusMode === 'errors' ? qs : (st.shuffleQuestions ? Utils.shuffle(qs) : qs)).slice(0, targetN);
        }
        const name = st.scopeType === 'folder' ? DB.getFolderPathText(st.scopeId) : st.scopeType === 'subject' ? DB.getSubjectPathText(st.scopeId) : 'Toutes matières';
        TestRunner.start(chosen, {
          subjectName: name || 'Session QCM', shuffleQuestions: st.shuffleQuestions, shuffleProps: st.shuffleProps,
          examMode: st.examMode, scoring: JSON.parse(JSON.stringify(st.scoring)),
          timePerQ: st.timePerQ, timeUnit: st.timeUnit, timerMode: st.timerMode, responseMode: st.responseMode
        });
      });
    },

    /* --- VUE 2 : BIBLIOTHÈQUE & ÉDITION --- */
    renderLibrary() {
      if (this.libInspectBankId) return this.renderBankQuestions(this.libInspectBankId);
      if (this.libSel.type === 'folder' && !DB.getFolderById(this.libSel.id)) this.libSel = { type: 'ALL', id: 'ALL' };
      if (this.libSel.type === 'subject' && !State.subjects.some(s => s.id === this.libSel.id && !s.deleted_at)) this.libSel = { type: 'ALL', id: 'ALL' };
      const sel = this.libSel, visibleBanks = DB.getBanksForScope(sel.type, sel.id), allQs = DB.activeQuestions();
      const crumbs = [{ type: 'ALL', id: 'ALL', label: 'Toutes les matières' }];
      if (sel.type === 'folder') DB.getFolderPath(sel.id).forEach(f => crumbs.push({ type: 'folder', id: f.id, label: f.name }));
      else if (sel.type === 'subject') {
        const s = State.subjects.find(x => x.id === sel.id && !x.deleted_at);
        if (s) { DB.getFolderPath(s.folder_id).forEach(f => crumbs.push({ type: 'folder', id: f.id, label: f.name })); crumbs.push({ type: 'subject', id: s.id, label: s.name }); }
      }
      const cFolds = sel.type === 'ALL' ? DB.getChildFolders(null) : sel.type === 'folder' ? DB.getChildFolders(sel.id) : [];
      const cSubjs = sel.type === 'ALL' ? DB.getSubjectsInFolder(null, false) : sel.type === 'folder' ? DB.getSubjectsInFolder(sel.id, false) : [];

      return `
        <div class="qcm-card">
          <div class="qcm-card-header">
            <h3>Importer des banques QCM (.json)</h3>
            <div class="qcm-row">
              <button type="button" class="qcm-btn qcm-btn-primary qcm-btn-sm" id="qcm-paste-json">${ICONS.plus} Coller JSON</button>
              <label class="qcm-btn qcm-btn-sm" style="margin:0;">${ICONS.upload} Fichier(s) .json<input type="file" id="qcm-file-in" accept=".json,application/json" multiple class="qcm-hidden"></label>
            </div>
          </div>
          <div class="qcm-dropzone" id="qcm-dz"><strong>Glissez-déposez vos fichiers <code>.json</code> ici</strong><div class="qcm-muted">Schéma v1.0 • Classement automatique par matière</div></div>
        </div>
        <div class="qcm-lib-layout">
          <div class="qcm-card" style="padding:1rem;">
            <div class="qcm-row" style="margin-bottom:0.65rem;">
              <button type="button" class="qcm-btn qcm-btn-primary qcm-btn-sm" id="qcm-add-f" style="flex:1;">${ICONS.folderPlus} Subdivision</button>
              <button type="button" class="qcm-btn qcm-btn-sm" id="qcm-add-s" style="flex:1;">${ICONS.plus} Matière</button>
            </div>
            <div class="qcm-search-wrap">${ICONS.search}<input type="text" id="qcm-lib-search" placeholder="Filtrer..." value="${Utils.esc(this.libTreeSearch)}"></div>
            ${this.renderTree({ mode: 'library', activeType: sel.type, activeId: sel.id, search: this.libTreeSearch })}
          </div>
          <div class="qcm-card">
            <div class="qcm-breadcrumb">${crumbs.map((c, i) => `${i > 0 ? '<span class="qcm-muted">›</span>' : ''}<button type="button" class="qcm-crumb-btn ${i === crumbs.length - 1 ? 'current' : 'js-qcm-lib-sel'}" data-stype="${c.type}" data-sid="${Utils.esc(c.id)}">${Utils.esc(c.label)}</button>`).join('')}</div>
            <div class="qcm-card-header">
              <h3>${Utils.esc(crumbs[crumbs.length - 1].label)} <span class="qcm-badge qcm-badge-neutral">${visibleBanks.length} banque(s)</span></h3>
              <div class="qcm-row">
                ${sel.type === 'folder' ? `<button type="button" class="qcm-btn qcm-btn-sm" id="qcm-ctx-f">${ICONS.folderPlus} Sous-division</button><button type="button" class="qcm-btn qcm-btn-primary qcm-btn-sm" id="qcm-ctx-s">${ICONS.plus} Matière</button>` : ''}
              </div>
            </div>
            ${(cFolds.length || cSubjs.length) ? `<div class="qcm-subcards">
              ${cFolds.map(f => { const st = DB.getFolderStats(f.id); return `<button type="button" class="qcm-subcard js-qcm-lib-sel" data-stype="folder" data-sid="${Utils.esc(f.id)}"><span style="color:${Utils.esc(f.color || FOLDER_COLORS[0])}">${ICONS.folder}</span><div><div style="font-weight:700;font-size:0.88rem;">${Utils.esc(f.name)}</div><div class="qcm-muted" style="font-size:0.75rem;">${st.banks} bq. • ${st.questions} Q</div></div></button>`; }).join('')}
              ${cSubjs.map(s => { const bks = DB.activeBanks().filter(b => b.subject_id === s.id); return `<button type="button" class="qcm-subcard js-qcm-lib-sel" data-stype="subject" data-sid="${Utils.esc(s.id)}"><span style="color:var(--qcm-primary)">${ICONS.book}</span><div><div style="font-weight:700;font-size:0.88rem;">${Utils.esc(s.name)}</div><div class="qcm-muted" style="font-size:0.75rem;">${bks.length} banque(s)</div></div></button>`; }).join('')}
            </div>` : ''}
            ${visibleBanks.length === 0 ? `<p class="qcm-muted">Aucune banque dans cette vue.</p>` : `<div style="display:flex;flex-direction:column;gap:0.75rem;">
              ${visibleBanks.map(b => `<div style="border:1px solid var(--qcm-border);border-radius:var(--qcm-r-sm);padding:0.9rem;background:var(--qcm-surface-alt);">
                <div class="qcm-between">
                  <div>
                    <div class="qcm-row"><strong>${Utils.esc(b.titre)}</strong><span class="qcm-badge qcm-badge-primary">${Utils.esc(DB.getSubjectPathText(b.subject_id) || b.matiere)}</span><span class="qcm-badge qcm-badge-neutral">${allQs.filter(q => q.bank_id === b.id).length} Q</span></div>
                    ${b.description ? `<div class="qcm-muted" style="margin-top:0.3rem;">${Utils.esc(b.description)}</div>` : ''}
                  </div>
                  <div class="qcm-row">
                    <button type="button" class="qcm-btn qcm-btn-primary qcm-btn-sm js-qcm-insp" data-id="${Utils.esc(b.id)}">Questions</button>
                    <button type="button" class="qcm-btn qcm-btn-sm js-qcm-eb" data-id="${Utils.esc(b.id)}">Modifier</button>
                    <button type="button" class="qcm-btn qcm-btn-sm js-qcm-exp" data-id="${Utils.esc(b.id)}">${ICONS.download} JSON</button>
                    <button type="button" class="qcm-btn qcm-btn-danger qcm-btn-sm js-qcm-delb" data-id="${Utils.esc(b.id)}">${ICONS.trash}</button>
                  </div>
                </div>
              </div>`).join('')}
            </div>`}
          </div>
        </div>`;
    },

    renderBankQuestions(bankId) {
      const bank = State.banks.find(b => b.id === bankId && !b.deleted_at);
      if (!bank) { this.libInspectBankId = null; return this.renderLibrary(); }
      let qs = DB.activeQuestions().filter(q => q.bank_id === bankId);
      const s = this.libSearchQ.trim().toLowerCase();
      if (s) qs = qs.filter(q => q.enonce.toLowerCase().includes(s) || (q.chapitre || '').toLowerCase().includes(s));
      return `
        <div class="qcm-card">
          <div class="qcm-card-header">
            <div><button type="button" class="qcm-btn qcm-btn-sm" id="qcm-back-bks" style="margin-bottom:0.4rem;">← Retour aux banques</button><h2>${Utils.esc(bank.titre)}</h2></div>
            <div class="qcm-row">
              <input type="text" id="qcm-qsearch" placeholder="Rechercher..." value="${Utils.esc(this.libSearchQ)}" style="width:210px;">
              <button type="button" class="qcm-btn qcm-btn-primary qcm-btn-sm" id="qcm-add-q">${ICONS.plus} Question</button>
            </div>
          </div>
          ${qs.map((q, i) => `<div style="border:1px solid var(--qcm-border);border-radius:var(--qcm-r-sm);padding:0.85rem;background:var(--qcm-surface-alt);margin-bottom:0.65rem;">
            <div class="qcm-between" style="margin-bottom:0.35rem;">
              <div class="qcm-row"><strong>#${i + 1}</strong><span class="qcm-badge qcm-badge-neutral">${Utils.esc(q.chapitre)}</span><span class="qcm-badge ${DIFF_MAP[q.difficulte]?.color || 'qcm-badge-primary'}">${DIFF_MAP[q.difficulte]?.label || q.difficulte}</span></div>
              <div class="qcm-row"><button type="button" class="qcm-btn qcm-btn-sm js-qcm-eq" data-id="${Utils.esc(q.id)}">${ICONS.edit}</button><button type="button" class="qcm-btn qcm-btn-danger qcm-btn-sm js-qcm-dq" data-id="${Utils.esc(q.id)}">${ICONS.trash}</button></div>
            </div>
            <div style="font-weight:600;">${Utils.fmtText(q.enonce)}</div>
          </div>`).join('') || `<p class="qcm-muted">Aucune question trouvée.</p>`}
        </div>`;
    },

    bindLibrary() {
      const r = Host.rootEl;
      if (this.libInspectBankId) {
        r.querySelector('#qcm-back-bks')?.addEventListener('click', () => { this.libInspectBankId = null; this.libSearchQ = ''; this.render(); });
        r.querySelector('#qcm-qsearch')?.addEventListener('input', e => { this.libSearchQ = e.target.value; this.render(); });
        r.querySelector('#qcm-add-q')?.addEventListener('click', () => this.openQEditor(this.libInspectBankId, null));
        r.querySelectorAll('.js-qcm-eq').forEach(b => b.addEventListener('click', () => this.openQEditor(this.libInspectBankId, b.dataset.id)));
        r.querySelectorAll('.js-qcm-dq').forEach(b => b.addEventListener('click', async () => {
          const q = State.questions.find(x => x.id === b.dataset.id);
          if (q) { q.deleted_at = Utils.nowISO(); q.updated_at = q.deleted_at; await DB.put('questions', q); DB.notifyDirty(); this.render(); }
        }));
        return;
      }
      r.querySelector('#qcm-file-in')?.addEventListener('change', e => Importer.handleFiles(e.target.files));
      const dz = r.querySelector('#qcm-dz');
      if (dz) {
        dz.ondragover = e => { e.preventDefault(); dz.classList.add('dragover'); };
        dz.ondragleave = () => dz.classList.remove('dragover');
        dz.ondrop = e => { e.preventDefault(); dz.classList.remove('dragover'); Importer.handleFiles(e.dataTransfer.files); };
      }
      r.querySelector('#qcm-paste-json')?.addEventListener('click', () => {
        Modal.open('Coller une banque JSON', `<textarea id="qcm-pj-txt" style="min-height:220px;font-family:monospace;" placeholder='{"schema_version":"1.0","banque":{...},"questions":[...]}'></textarea><div id="qcm-pj-err" style="color:var(--qcm-danger-text);margin-top:0.4rem;"></div>`,
          `<button type="button" class="qcm-btn" data-qcm-close>Annuler</button><button type="button" class="qcm-btn qcm-btn-primary" id="qcm-pj-ok">Importer</button>`, true);
        document.getElementById('qcm-pj-ok').onclick = async () => {
          try {
            const obj = JSON.parse(document.getElementById('qcm-pj-txt').value.trim());
            const err = Importer.validate(obj);
            if (err) { document.getElementById('qcm-pj-err').textContent = err; return; }
            Modal.close(); await Importer.processBank(obj);
          } catch (e) { document.getElementById('qcm-pj-err').textContent = `JSON invalide : ${e.message}`; }
        };
      });
      r.querySelector('#qcm-lib-search')?.addEventListener('input', e => {
        const p = e.target.selectionStart; this.libTreeSearch = e.target.value; this.render();
        const inp = Host.rootEl.querySelector('#qcm-lib-search'); if (inp) { inp.focus(); inp.setSelectionRange(p, p); }
      });
      r.querySelectorAll('.js-qcm-tog').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); this.toggleFolder(b.dataset.fid); }));
      r.querySelectorAll('.js-qcm-lib-sel').forEach(b => b.addEventListener('click', () => { this.libSel = { type: b.dataset.stype, id: b.dataset.sid }; this.render(); }));
      const curF = this.libSel.type === 'folder' ? this.libSel.id : null;
      r.querySelector('#qcm-add-f')?.addEventListener('click', () => this.openFolderModal(null, curF));
      r.querySelector('#qcm-ctx-f')?.addEventListener('click', () => this.openFolderModal(null, this.libSel.id));
      r.querySelector('#qcm-add-s')?.addEventListener('click', () => this.openSubjectModal(null, curF));
      r.querySelector('#qcm-ctx-s')?.addEventListener('click', () => this.openSubjectModal(null, this.libSel.id));
      r.querySelectorAll('.js-qcm-add-in').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); this.openSubjectModal(null, b.dataset.id); }));
      r.querySelectorAll('.js-qcm-edit-f').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); this.openFolderModal(b.dataset.id); }));
      r.querySelectorAll('.js-qcm-del-f').forEach(b => b.addEventListener('click', async e => {
        e.stopPropagation();
        const f = DB.getFolderById(b.dataset.id); if (!f) return;
        const now = Utils.nowISO(), pid = f.parent_id || null;
        State.folders.forEach(c => { if (c.parent_id === f.id && !c.deleted_at) { c.parent_id = pid; c.updated_at = now; } });
        State.subjects.forEach(s => { if (s.folder_id === f.id && !s.deleted_at) { s.folder_id = pid; s.updated_at = now; } });
        f.deleted_at = now; f.updated_at = now;
        await DB.persistAll(); DB.notifyDirty(); this.render();
      }));
      r.querySelectorAll('.js-qcm-edit-s').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); this.openSubjectModal(b.dataset.id); }));
      r.querySelectorAll('.js-qcm-del-s').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation();
        const s = State.subjects.find(x => x.id === b.dataset.id); if (!s) return;
        Modal.open('Supprimer la matière ?', `<p>Supprimer <strong>${Utils.esc(s.name)}</strong> et toutes ses banques ?</p>`, `<button type="button" class="qcm-btn" data-qcm-close>Annuler</button><button type="button" class="qcm-btn qcm-btn-danger" id="qcm-cf-ds">Supprimer</button>`);
        document.getElementById('qcm-cf-ds').onclick = async () => {
          const now = Utils.nowISO(); s.deleted_at = now; s.updated_at = now;
          State.banks.filter(bk => bk.subject_id === s.id).forEach(bk => { bk.deleted_at = now; bk.updated_at = now; State.questions.filter(q => q.bank_id === bk.id).forEach(q => { q.deleted_at = now; q.updated_at = now; }); });
          await DB.persistAll(); DB.notifyDirty(); Modal.close(); this.render();
        };
      }));
      r.querySelectorAll('.js-qcm-insp').forEach(b => b.addEventListener('click', () => { this.libInspectBankId = b.dataset.id; this.render(); }));
      r.querySelectorAll('.js-qcm-exp').forEach(b => b.addEventListener('click', () => Importer.exportBank(b.dataset.id)));
      r.querySelectorAll('.js-qcm-eb').forEach(b => b.addEventListener('click', () => {
        const bk = State.banks.find(x => x.id === b.dataset.id); if (!bk) return;
        Modal.open('Modifier la banque', `
          <div class="qcm-group"><label class="qcm-label">Titre</label><input type="text" id="qcm-eb-t" value="${Utils.esc(bk.titre)}"></div>
          <div class="qcm-group"><label class="qcm-label">Matière</label><select id="qcm-eb-s">${DB.activeSubjects().map(s => `<option value="${Utils.esc(s.id)}" ${s.id === bk.subject_id ? 'selected' : ''}>${Utils.esc(DB.getSubjectPathText(s.id))}</option>`).join('')}</select></div>
          <div class="qcm-group"><label class="qcm-label">Description</label><textarea id="qcm-eb-d">${Utils.esc(bk.description || '')}</textarea></div>
        `, `<button type="button" class="qcm-btn" data-qcm-close>Annuler</button><button type="button" class="qcm-btn qcm-btn-primary" id="qcm-eb-ok">Enregistrer</button>`);
        document.getElementById('qcm-eb-ok').onclick = async () => {
          const ns = State.subjects.find(s => s.id === document.getElementById('qcm-eb-s').value);
          bk.titre = Utils.clean(document.getElementById('qcm-eb-t').value) || bk.titre;
          bk.description = document.getElementById('qcm-eb-d').value.trim();
          if (ns) { bk.subject_id = ns.id; bk.matiere = ns.name; }
          bk.updated_at = Utils.nowISO();
          await DB.put('banks', bk); DB.notifyDirty(); Modal.close(); this.render();
        };
      }));
      r.querySelectorAll('.js-qcm-delb').forEach(b => b.addEventListener('click', () => {
        const bk = State.banks.find(x => x.id === b.dataset.id); if (!bk) return;
        Modal.open('Supprimer la banque ?', `<p>Supprimer <strong>${Utils.esc(bk.titre)}</strong> ?</p>`, `<button type="button" class="qcm-btn" data-qcm-close>Annuler</button><button type="button" class="qcm-btn qcm-btn-danger" id="qcm-cf-db">Supprimer</button>`);
        document.getElementById('qcm-cf-db').onclick = async () => {
          const now = Utils.nowISO(); bk.deleted_at = now; bk.updated_at = now;
          State.questions.filter(q => q.bank_id === bk.id).forEach(q => { q.deleted_at = now; q.updated_at = now; });
          await DB.persistAll(); DB.notifyDirty(); Modal.close(); this.render();
        };
      }));
    },

    openFolderModal(id = null, defParent = null) {
      const ex = id ? DB.getFolderById(id) : null;
      let col = ex?.color || FOLDER_COLORS[0];
      const opts = DB.getFolderSelectOptions(ex?.id || null);
      Modal.open(ex ? 'Modifier la subdivision' : 'Nouvelle subdivision', `
        <div class="qcm-group"><label class="qcm-label">Nom</label><input type="text" id="qcm-fm-n" value="${Utils.esc(ex?.name || '')}" placeholder="Ex. L1, S1, UE1..."></div>
        <div class="qcm-group"><label class="qcm-label">Parent</label><select id="qcm-fm-p"><option value="">Racine</option>${opts.map(o => `<option value="${Utils.esc(o.id)}" ${(ex ? ex.parent_id : defParent) === o.id ? 'selected' : ''}>${Utils.esc(o.label)}</option>`).join('')}</select></div>
        <div class="qcm-group"><label class="qcm-label">Couleur</label><div class="qcm-swatches">${FOLDER_COLORS.map(c => `<button type="button" class="qcm-swatch ${c === col ? 'selected' : ''}" data-c="${c}" style="background:${c}"></button>`).join('')}</div></div>
      `, `<button type="button" class="qcm-btn" data-qcm-close>Annuler</button><button type="button" class="qcm-btn qcm-btn-primary" id="qcm-fm-ok">Enregistrer</button>`);
      document.querySelectorAll('.qcm-swatch').forEach(sw => sw.onclick = () => { col = sw.dataset.c; document.querySelectorAll('.qcm-swatch').forEach(x => x.classList.toggle('selected', x === sw)); });
      document.getElementById('qcm-fm-ok').onclick = async () => {
        const name = Utils.clean(document.getElementById('qcm-fm-n').value); if (!name) return;
        const pid = document.getElementById('qcm-fm-p').value || null, now = Utils.nowISO();
        if (ex) { ex.name = name; ex.parent_id = pid; ex.color = col; ex.updated_at = now; await DB.put('folders', ex); }
        else { const f = { id: Utils.uid('fld'), name, parent_id: pid, color: col, updated_at: now }; State.folders.push(f); await DB.put('folders', f); }
        DB.notifyDirty(); Modal.close(); this.render();
      };
    },

    openSubjectModal(id = null, defFolder = null) {
      const ex = id ? State.subjects.find(x => x.id === id && !x.deleted_at) : null;
      const opts = DB.getFolderSelectOptions(null);
      Modal.open(ex ? 'Modifier la matière' : 'Nouvelle matière', `
        <div class="qcm-group"><label class="qcm-label">Nom de la matière</label><input type="text" id="qcm-sm-n" value="${Utils.esc(ex?.name || '')}"></div>
        <div class="qcm-group"><label class="qcm-label">Subdivision</label><select id="qcm-sm-f"><option value="">Hors subdivision</option>${opts.map(o => `<option value="${Utils.esc(o.id)}" ${(ex ? ex.folder_id : defFolder) === o.id ? 'selected' : ''}>${Utils.esc(o.label)}</option>`).join('')}</select></div>
      `, `<button type="button" class="qcm-btn" data-qcm-close>Annuler</button><button type="button" class="qcm-btn qcm-btn-primary" id="qcm-sm-ok">Enregistrer</button>`);
      document.getElementById('qcm-sm-ok').onclick = async () => {
        const name = Utils.clean(document.getElementById('qcm-sm-n').value); if (!name) return;
        const fid = document.getElementById('qcm-sm-f').value || null, now = Utils.nowISO();
        if (ex) { ex.name = name; ex.norm_name = Utils.norm(name); ex.folder_id = fid; ex.updated_at = now; State.banks.forEach(b => { if (b.subject_id === ex.id) { b.matiere = name; b.updated_at = now; } }); }
        else { const s = Importer.ensureSubject(name, fid); s.folder_id = fid; s.updated_at = now; }
        await DB.persistAll(); DB.notifyDirty(); Modal.close(); this.render();
      };
    },

    openQEditor(bankId, qId) {
      const ex = qId ? State.questions.find(q => q.id === qId) : null;
      const q = ex ? JSON.parse(JSON.stringify(ex)) : {
        id: Utils.uid('q'), bank_id: bankId, chapitre: 'Général', difficulte: 'moyen', enonce: '',
        propositions: [{ id: 'p1', texte: '', correct: true, explication_specifique: '' }, { id: 'p2', texte: '', correct: false, explication_specifique: '' }],
        explication: '', reference: '', tags: []
      };
      const drawProps = () => q.propositions.map((p, i) => `
        <div style="border:1px solid var(--qcm-border);padding:0.6rem;border-radius:var(--qcm-r-sm);margin-bottom:0.45rem;">
          <div class="qcm-between"><label class="qcm-check"><input type="checkbox" class="qcm-qe-c" data-i="${i}" ${p.correct ? 'checked' : ''}><strong>Prop ${Utils.letter(i).toUpperCase()} — Correcte</strong></label>${q.propositions.length > 2 ? `<button type="button" class="qcm-btn qcm-btn-danger qcm-btn-sm qcm-qe-del" data-i="${i}">×</button>` : ''}</div>
          <input type="text" class="qcm-qe-t" data-i="${i}" placeholder="Texte" value="${Utils.esc(p.texte)}" style="margin-bottom:0.35rem;">
          <input type="text" class="qcm-qe-e" data-i="${i}" placeholder="Explication spécifique (optionnelle)" value="${Utils.esc(p.explication_specifique || '')}">
        </div>`).join('');
      Modal.open(ex ? 'Éditer la question' : 'Nouvelle question', `
        <div class="qcm-grid-2">
          <div class="qcm-group"><label class="qcm-label">Chapitre</label><input type="text" id="qcm-qe-ch" value="${Utils.esc(q.chapitre)}"></div>
          <div class="qcm-group"><label class="qcm-label">Difficulté</label><select id="qcm-qe-df">${DIFFICULTIES.map(d => `<option value="${d.key}" ${q.difficulte === d.key ? 'selected' : ''}>${d.label}</option>`).join('')}</select></div>
        </div>
        <div class="qcm-group"><label class="qcm-label">Énoncé</label><textarea id="qcm-qe-en">${Utils.esc(q.enonce)}</textarea></div>
        <div class="qcm-between" style="margin-bottom:0.4rem;"><span class="qcm-label" style="margin:0;">Propositions</span><button type="button" class="qcm-btn qcm-btn-sm" id="qcm-qe-add">+ Proposition</button></div>
        <div id="qcm-qe-wrap">${drawProps()}</div>
        <div class="qcm-group"><label class="qcm-label">Explication globale</label><textarea id="qcm-qe-ex">${Utils.esc(q.explication)}</textarea></div>
      `, `<button type="button" class="qcm-btn" data-qcm-close>Annuler</button><button type="button" class="qcm-btn qcm-btn-primary" id="qcm-qe-save">Enregistrer</button>`, true);
      const sync = () => {
        document.querySelectorAll('.qcm-qe-t').forEach(el => { q.propositions[el.dataset.i].texte = el.value; });
        document.querySelectorAll('.qcm-qe-e').forEach(el => { q.propositions[el.dataset.i].explication_specifique = el.value; });
        document.querySelectorAll('.qcm-qe-c').forEach(el => { q.propositions[el.dataset.i].correct = el.checked; });
      };
      const bindDel = () => document.querySelectorAll('.qcm-qe-del').forEach(b => b.onclick = () => { sync(); q.propositions.splice(Number(b.dataset.i), 1); document.getElementById('qcm-qe-wrap').innerHTML = drawProps(); bindDel(); });
      bindDel();
      document.getElementById('qcm-qe-add').onclick = () => { sync(); q.propositions.push({ id: `p${Date.now().toString(36)}`, texte: '', correct: false, explication_specifique: '' }); document.getElementById('qcm-qe-wrap').innerHTML = drawProps(); bindDel(); };
      document.getElementById('qcm-qe-save').onclick = async () => {
        sync();
        q.chapitre = document.getElementById('qcm-qe-ch').value.trim() || 'Général';
        q.difficulte = document.getElementById('qcm-qe-df').value;
        q.enonce = document.getElementById('qcm-qe-en').value.trim();
        q.explication = document.getElementById('qcm-qe-ex').value.trim();
        q.updated_at = Utils.nowISO();
        if (!q.enonce) return;
        const i = State.questions.findIndex(x => x.id === q.id);
        if (i >= 0) State.questions[i] = q; else State.questions.push(q);
        await DB.put('questions', q); DB.notifyDirty(); Modal.close(); this.render();
      };
    },

    /* --- VUE 3 : INTERFACE DE TEST --- */
    renderTest() {
      const s = TestRunner.active, it = s.items[s.currentIndex];
      const imm = s.config.responseMode === 'immediate' && it.checked;
      const sc = imm ? Scoring.scoreItem(it.propositions, it.selected_ids, s.config.scoring) : null;
      const ans = s.items.filter(i => i.selected_ids.length > 0).length;
      const pct = Math.round((ans / s.items.length) * 100);
      const mustVerify = s.config.responseMode === 'immediate' && !it.checked;
      const maxR = TestRunner.maxReachable();
      const goodLetters = it.propositions.map((p, i) => p.correct ? Utils.letter(i) : null).filter(Boolean).join(', ');

      return `
        <div class="qcm-test-bar">
          <div class="qcm-row"><strong>${Utils.esc(s.subject_name)}</strong>${!s.config.examMode && it.bank_title ? `<span class="qcm-badge qcm-badge-neutral">${Utils.esc(it.bank_title)}</span>` : ''}</div>
          <div class="qcm-row">
            <div class="qcm-timer" id="qcm-timer-box"><span id="qcm-timer-val">00:00</span><button type="button" class="qcm-btn qcm-btn-ghost qcm-btn-sm" id="qcm-tvis" style="color:inherit;min-height:26px;">${s.timerHidden ? 'Afficher' : 'Cacher'}</button></div>
            <button type="button" class="qcm-btn qcm-btn-sm qcm-mobile-only" id="qcm-open-drw">${ICONS.menu} Grille</button>
          </div>
        </div>
        ${TestRunner.drawerOpen ? `<div class="qcm-drawer-bg" id="qcm-drw-bg"></div>` : ''}
        <div class="qcm-test-layout">
          <div>
            <div class="qcm-qcard">
              <div class="qcm-between" style="margin-bottom:0.85rem;">
                <div class="qcm-row">
                  <span class="qcm-badge qcm-badge-primary">Question ${s.currentIndex + 1} / ${s.items.length}</span>
                  ${!s.config.examMode ? `<span class="qcm-badge qcm-badge-neutral">${Utils.esc(it.chapitre)}</span><span class="qcm-badge ${DIFF_MAP[it.difficulte]?.color || 'qcm-badge-primary'}">${DIFF_MAP[it.difficulte]?.label || it.difficulte}</span>` : ''}
                </div>
                <button type="button" class="qcm-btn qcm-btn-sm ${it.flagged ? 'qcm-btn-warning' : ''}" id="qcm-flag">${ICONS.flag} ${it.flagged ? 'Marquée' : 'Marquer'}</button>
              </div>
              <div class="qcm-enonce">${Utils.fmtText(it.enonce)}</div>
              <div class="qcm-props">
                ${it.propositions.map((p, idx) => {
                  const chk = it.selected_ids.includes(p.id);
                  let cls = '', bdg = '';
                  if (imm) {
                    if (p.correct && chk) { cls = 'res-correct'; bdg = `<span class="qcm-badge qcm-badge-success">✓ Bien cochée</span>`; }
                    else if (p.correct && !chk) { cls = 'res-missed'; bdg = `<span class="qcm-badge qcm-badge-warning">! Oubliée</span>`; }
                    else if (!p.correct && chk) { cls = 'res-wrong'; bdg = `<span class="qcm-badge qcm-badge-danger">✗ Erreur</span>`; }
                  }
                  return `<label class="qcm-prop ${chk ? 'selected' : ''} ${it.locked ? 'locked' : ''} ${cls}">
                    <input type="checkbox" class="js-qcm-prop" data-id="${Utils.esc(p.id)}" ${chk ? 'checked' : ''} ${it.locked ? 'disabled' : ''}>
                    <span class="qcm-prop-letter">${Utils.letter(idx)}.</span>
                    <div style="flex:1;"><div>${Utils.fmtText(p.texte)} ${bdg}</div>${imm && p.explication_specifique ? `<div class="qcm-muted" style="margin-top:0.25rem;"><em>${Utils.fmtText(p.explication_specifique)}</em></div>` : ''}</div>
                  </label>`;
                }).join('')}
              </div>
              ${imm ? `<div class="qcm-card" style="margin:1rem 0 0;background:var(--qcm-surface);">
                <div class="qcm-between" style="margin-bottom:0.4rem;"><strong>Correction : ${sc.points} / ${sc.maxPoints} pt</strong><span class="qcm-badge ${sc.status === 'perfect' ? 'qcm-badge-success' : sc.status === 'partial' ? 'qcm-badge-warning' : 'qcm-badge-danger'}">${sc.status === 'perfect' ? 'Parfait' : sc.status === 'partial' ? 'Partiel' : 'Erreur'}</span></div>
                <p><strong>Réponse(s) attendue(s) : ${goodLetters || 'Aucune'}</strong></p>
                ${it.explication ? `<p>${Utils.fmtText(it.explication)}</p>` : ''}
                ${it.reference ? `<p class="qcm-muted" style="margin:0;">Référence : ${Utils.esc(it.reference)}</p>` : ''}
              </div>` : ''}
            </div>
            <div class="qcm-between" style="margin-top:0.9rem;">
              <div class="qcm-row">
                <button type="button" class="qcm-btn" id="qcm-prev" ${s.currentIndex === 0 ? 'disabled' : ''}>← Précédent</button>
                <button type="button" class="qcm-btn" id="qcm-clr" ${it.locked ? 'disabled' : ''}>Effacer</button>
              </div>
              <div class="qcm-row">
                ${mustVerify ? `<button type="button" class="qcm-btn qcm-btn-success" id="qcm-verif">${ICONS.check} Corriger</button>` : ''}
                ${s.currentIndex < s.items.length - 1
                  ? `<button type="button" class="qcm-btn qcm-btn-primary" id="qcm-next" ${mustVerify ? 'disabled' : ''}>Suivant →</button>`
                  : `<button type="button" class="qcm-btn qcm-btn-primary" id="qcm-fin-b" ${mustVerify ? 'disabled' : ''}>Terminer…</button>`}
              </div>
            </div>
          </div>
          <aside class="qcm-sidebar ${TestRunner.drawerOpen ? 'open' : ''}">
            <div class="qcm-between"><h3>Navigation</h3>${TestRunner.drawerOpen ? `<button type="button" class="qcm-btn qcm-btn-ghost qcm-btn-sm" id="qcm-cls-drw">${ICONS.close}</button>` : ''}</div>
            <div class="qcm-muted" style="margin-bottom:0.35rem;">Progression : ${ans}/${s.items.length} (${pct}%)</div>
            <div class="qcm-track"><div class="qcm-fill" style="width:${pct}%"></div></div>
            <div class="qcm-nav-grid">${s.items.map((x, i) => {
              let c = x.selected_ids.length ? 'answered' : '';
              if (s.config.responseMode === 'immediate' && x.checked) {
                const st = Scoring.scoreItem(x.propositions, x.selected_ids, s.config.scoring).status;
                c = st === 'perfect' ? 'st-perfect' : st === 'partial' ? 'st-partial' : 'st-wrong';
              }
              return `<button type="button" class="qcm-qnav ${c} ${i === s.currentIndex ? 'current' : ''} ${x.flagged ? 'flagged' : ''}" data-goto="${i}" ${s.config.responseMode === 'immediate' && i > maxR ? 'disabled' : ''}>${i + 1}</button>`;
            }).join('')}</div>
            <button type="button" class="qcm-btn qcm-btn-primary" id="qcm-fin-s" style="width:100%;">Terminer le test…</button>
          </aside>
        </div>`;
    },

    bindTest() {
      const r = Host.rootEl;
      r.querySelector('#qcm-tvis')?.addEventListener('click', () => { TestRunner.active.timerHidden = !TestRunner.active.timerHidden; this.render(); });
      r.querySelector('#qcm-open-drw')?.addEventListener('click', () => { TestRunner.drawerOpen = true; this.render(); });
      r.querySelector('#qcm-cls-drw')?.addEventListener('click', () => { TestRunner.drawerOpen = false; this.render(); });
      r.querySelector('#qcm-drw-bg')?.addEventListener('click', () => { TestRunner.drawerOpen = false; this.render(); });
      r.querySelectorAll('.js-qcm-prop').forEach(cb => cb.addEventListener('change', () => TestRunner.toggleProp(cb.dataset.id)));
      r.querySelector('#qcm-flag')?.addEventListener('click', () => TestRunner.toggleFlag());
      r.querySelector('#qcm-clr')?.addEventListener('click', () => TestRunner.clearSel());
      r.querySelector('#qcm-verif')?.addEventListener('click', () => TestRunner.verifyImmediate());
      r.querySelector('#qcm-prev')?.addEventListener('click', () => TestRunner.goTo(TestRunner.active.currentIndex - 1));
      r.querySelector('#qcm-next')?.addEventListener('click', () => TestRunner.goTo(TestRunner.active.currentIndex + 1));
      r.querySelector('#qcm-fin-s')?.addEventListener('click', () => TestRunner.promptFinish());
      r.querySelector('#qcm-fin-b')?.addEventListener('click', () => TestRunner.promptFinish());
      r.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => TestRunner.goTo(Number(b.dataset.goto))));
    },

    /* --- VUE 4 : RÉSULTATS --- */
    renderResults() {
      const att = this.currentAttempt; if (!att) { this.tab = 'setup'; return this.renderSetup(); }
      const cfg = this.resultScoring, sc = Scoring.scoreAttempt(att.items, cfg);
      const grp = fn => { const m = {}; att.items.forEach((it, i) => { const k = fn(it); m[k] = m[k] || { ok: 0, tot: 0 }; m[k].tot++; if (sc.perItem[i].status === 'perfect') m[k].ok++; }); return Object.entries(m); };
      const bars = ent => ent.map(([k, v]) => { const p = Math.round(v.ok / v.tot * 100); return `<div style="margin-bottom:0.5rem;"><div class="qcm-between qcm-sm"><span>${Utils.esc(k)}</span><strong>${v.ok}/${v.tot} (${p}%)</strong></div><div class="qcm-track"><div class="qcm-fill ${p >= 75 ? 'good' : p >= 45 ? 'mid' : 'bad'}" style="width:${p}%"></div></div></div>`; }).join('');
      return `
        <div class="qcm-card">
          <div class="qcm-between" style="margin-bottom:0.9rem;">
            <div><h2>Résultats — ${Utils.esc(att.subject_name)}</h2><div class="qcm-muted">${Utils.fmtDate(att.date)} • ${Utils.clock(att.duration_sec || 0)}</div></div>
            <div class="qcm-row">
              <button type="button" class="qcm-btn qcm-btn-warning" id="qcm-redo">Refaire erreurs (${sc.partial + sc.wrong + sc.unanswered})</button>
              <button type="button" class="qcm-btn qcm-btn-primary" id="qcm-new">Nouvelle session</button>
            </div>
          </div>
          <div style="background:var(--qcm-surface-alt);padding:0.75rem;border-radius:var(--qcm-r-sm);border:1px solid var(--qcm-border);margin-bottom:0.9rem;">
            <div class="qcm-row"><span class="qcm-label" style="margin:0;">Recalculer avec un autre barème :</span><select id="qcm-res-sc" style="width:auto;min-width:240px;">${Object.entries(Scoring.LABELS).map(([k, v]) => `<option value="${k}" ${cfg.mode === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
          </div>
          <div class="qcm-grid-4">
            <div class="qcm-stat"><div class="qcm-stat-val">${sc.note20.toFixed(2)} / 20</div><div class="qcm-stat-lbl">Brut : ${sc.raw}/${sc.max}</div></div>
            <div class="qcm-stat"><div class="qcm-stat-val" style="color:var(--qcm-success-border)">${sc.perfect}</div><div class="qcm-stat-lbl">Parfaites</div></div>
            <div class="qcm-stat"><div class="qcm-stat-val" style="color:var(--qcm-warning-border)">${sc.partial}</div><div class="qcm-stat-lbl">Partielles</div></div>
            <div class="qcm-stat"><div class="qcm-stat-val" style="color:var(--qcm-danger-border)">${sc.wrong + sc.unanswered}</div><div class="qcm-stat-lbl">Fausses / Non rép.</div></div>
          </div>
        </div>
        <div class="qcm-card">
          <div class="qcm-between">
            <div><h3>Rapport pédagogique Gemini (.md)</h3><label class="qcm-check" style="padding-left:0;"><input type="checkbox" id="qcm-gem-err" ${this.geminiOnlyErrors ? 'checked' : ''}> Uniquement les erreurs & partielles</label></div>
            <div class="qcm-row"><button type="button" class="qcm-btn qcm-btn-sm" id="qcm-gem-cp">${ICONS.copy} Copier</button><button type="button" class="qcm-btn qcm-btn-primary qcm-btn-sm" id="qcm-gem-dl">${ICONS.download} Télécharger .md</button></div>
          </div>
        </div>
        <div class="qcm-grid-2"><div class="qcm-card"><h3>Par chapitre</h3>${bars(grp(i => i.chapitre || 'Général'))}</div><div class="qcm-card"><h3>Par difficulté</h3>${bars(grp(i => DIFF_MAP[i.difficulte]?.label || i.difficulte))}</div></div>
        <div class="qcm-card">
          <div class="qcm-card-header">
            <h3>Corrigé détaillé</h3>
            <div class="qcm-row">
              <button type="button" class="qcm-btn qcm-btn-sm ${this.resultFilter === 'all' ? 'qcm-btn-primary' : ''} js-qcm-rf" data-f="all">Toutes</button>
              <button type="button" class="qcm-btn qcm-btn-sm ${this.resultFilter === 'errors' ? 'qcm-btn-primary' : ''} js-qcm-rf" data-f="errors">Erreurs</button>
              <button type="button" class="qcm-btn qcm-btn-sm ${this.resultFilter === 'flagged' ? 'qcm-btn-primary' : ''} js-qcm-rf" data-f="flagged">Marquées</button>
            </div>
          </div>
          ${att.items.map((it, idx) => {
            const r = sc.perItem[idx];
            if (this.resultFilter === 'errors' && r.status === 'perfect') return '';
            if (this.resultFilter === 'flagged' && !it.flagged) return '';
            const sel = new Set(it.selected_ids || []);
            return `<div class="qcm-qcard" style="margin-bottom:0.85rem;">
              <div class="qcm-between" style="margin-bottom:0.5rem;"><div class="qcm-row"><span class="qcm-badge qcm-badge-primary">Q${idx + 1}</span><span class="qcm-badge qcm-badge-neutral">${Utils.esc(it.chapitre)}</span></div><span class="qcm-badge ${r.status === 'perfect' ? 'qcm-badge-success' : r.status === 'partial' ? 'qcm-badge-warning' : 'qcm-badge-danger'}">${r.points}/${r.maxPoints} pt</span></div>
              <div class="qcm-enonce">${Utils.fmtText(it.enonce)}</div>
              <div class="qcm-props" style="margin-bottom:0.7rem;">${it.propositions.map((p, i) => {
                const chk = sel.has(p.id);
                const cls = p.correct && chk ? 'res-correct' : p.correct && !chk ? 'res-missed' : !p.correct && chk ? 'res-wrong' : '';
                return `<div class="qcm-prop locked ${cls}"><span class="qcm-prop-letter">${Utils.letter(i)}.</span><div>${Utils.fmtText(p.texte)}</div></div>`;
              }).join('')}</div>
              ${it.explication ? `<div class="qcm-muted">${Utils.fmtText(it.explication)}</div>` : ''}
            </div>`;
          }).join('')}
        </div>`;
    },

    bindResults() {
      const r = Host.rootEl, att = this.currentAttempt, cfg = this.resultScoring;
      r.querySelector('#qcm-res-sc')?.addEventListener('change', e => { cfg.mode = e.target.value; this.render(); });
      r.querySelectorAll('.js-qcm-rf').forEach(b => b.addEventListener('click', () => { this.resultFilter = b.dataset.f; this.render(); }));
      r.querySelector('#qcm-gem-err')?.addEventListener('change', e => { this.geminiOnlyErrors = e.target.checked; });
      r.querySelector('#qcm-gem-cp')?.addEventListener('click', () => { Utils.copy(GeminiReport.generate(att, cfg, this.geminiOnlyErrors)); Utils.toast('Rapport copié !', 'success'); });
      r.querySelector('#qcm-gem-dl')?.addEventListener('click', () => Utils.download(`rapport-gemini-${att.date.slice(0, 10)}.md`, GeminiReport.generate(att, cfg, this.geminiOnlyErrors), 'text/markdown'));
      r.querySelector('#qcm-new')?.addEventListener('click', () => { this.tab = 'setup'; this.render(); });
      r.querySelector('#qcm-redo')?.addEventListener('click', () => {
        const sc = Scoring.scoreAttempt(att.items, cfg);
        const ids = new Set(att.items.filter((_, i) => sc.perItem[i].status !== 'perfect').map(x => x.question_id));
        const qs = DB.activeQuestions().filter(q => ids.has(q.id));
        if (!qs.length) { Utils.toast('Aucune erreur à refaire !', 'success'); return; }
        TestRunner.start(qs, { ...this.setup, subjectName: `${att.subject_name} (Erreurs)`, scoring: JSON.parse(JSON.stringify(cfg)) });
      });
    },

    /* --- VUE 5 : STATISTIQUES (SANS ANKI) --- */
    renderStats() {
      const banks = DB.activeBanks(), now = Date.now();
      const cut = this.statsPeriod === '7d' ? now - 7 * 864e5 : this.statsPeriod === '30d' ? now - 30 * 864e5 : 0;
      const atts = State.attempts.filter(a => {
        if (cut && new Date(a.date).getTime() < cut) return false;
        if (this.statsBank !== 'ALL' && !(a.bank_ids || []).includes(this.statsBank)) return false;
        return true;
      });
      const avg = atts.length ? (atts.reduce((s, a) => s + (a.note20 || 0), 0) / atts.length).toFixed(2) : '—';
      const activeQs = DB.activeQuestions();
      let unseen = 0, progress = 0, mastered = 0, hard = 0, totSeen = 0, totOk = 0;
      activeQs.forEach(q => {
        const r = DB.getStat(q.id);
        totSeen += r.seen || 0; totOk += r.successes || 0;
        if (!r.seen) unseen++;
        else if (r.successes / r.seen >= 0.8) mastered++;
        else progress++;
        if (r.seen >= 2 && r.errors / r.seen >= 0.5) hard++;
      });
      const rate = totSeen ? Math.round((totOk / totSeen) * 100) + '%' : '—';
      const hardest = activeQs.map(q => ({ q, r: DB.getStat(q.id) })).filter(x => x.r.errors > 0).sort((a, b) => b.r.errors - a.r.errors).slice(0, 8);
      const chrono = atts.slice().reverse();
      let svg = `<p class="qcm-muted">Effectuez une session pour afficher la courbe.</p>`;
      if (chrono.length) {
        const W = 600, H = 190, p = 32;
        const pts = chrono.map((a, i) => ({ x: chrono.length === 1 ? W / 2 : p + i / (chrono.length - 1) * (W - p * 2), y: H - p - (a.note20 || 0) / 20 * (H - p * 2), a }));
        svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;max-height:220px;">
          ${[0, 5, 10, 15, 20].map(v => { const y = H - p - v / 20 * (H - p * 2); return `<line x1="${p}" y1="${y}" x2="${W - p}" y2="${y}" stroke="var(--qcm-border)" stroke-dasharray="3,3"/><text x="${p - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="var(--qcm-text-muted)">${v}</text>`; }).join('')}
          ${pts.length > 1 ? `<polyline fill="none" stroke="var(--qcm-primary)" stroke-width="2.5" points="${pts.map(x => `${x.x.toFixed(1)},${x.y.toFixed(1)}`).join(' ')}"/>` : ''}
          ${pts.map(x => `<circle cx="${x.x}" cy="${x.y}" r="4.5" fill="var(--qcm-primary)"><title>${Utils.esc(x.a.subject_name)} — ${x.a.note20}/20</title></circle>`).join('')}
        </svg>`;
      }
      return `
        <div class="qcm-card"><div class="qcm-row">
          <select id="qcm-st-bk" style="width:auto;min-width:190px;"><option value="ALL">Toutes les banques</option>${banks.map(b => `<option value="${Utils.esc(b.id)}" ${this.statsBank === b.id ? 'selected' : ''}>${Utils.esc(b.titre)}</option>`).join('')}</select>
          <select id="qcm-st-per" style="width:auto;"><option value="all" ${this.statsPeriod === 'all' ? 'selected' : ''}>Toute la période</option><option value="30d" ${this.statsPeriod === '30d' ? 'selected' : ''}>30 jours</option><option value="7d" ${this.statsPeriod === '7d' ? 'selected' : ''}>7 jours</option></select>
        </div></div>
        <div class="qcm-grid-4" style="margin-bottom:1.1rem;">
          <div class="qcm-stat"><div class="qcm-stat-val">${atts.length}</div><div class="qcm-stat-lbl">Sessions</div></div>
          <div class="qcm-stat"><div class="qcm-stat-val">${avg} / 20</div><div class="qcm-stat-lbl">Moyenne</div></div>
          <div class="qcm-stat"><div class="qcm-stat-val">${atts.reduce((s, a) => s + (a.items?.length || 0), 0)}</div><div class="qcm-stat-lbl">Questions traitées</div></div>
          <div class="qcm-stat"><div class="qcm-stat-val" style="color:var(--qcm-success-border)">${rate}</div><div class="qcm-stat-lbl">Taux de réussite</div></div>
        </div>
        <div class="qcm-grid-2">
          <div class="qcm-card"><h3>Évolution des notes (/20)</h3>${svg}</div>
          <div class="qcm-card"><h3>Couverture de la banque</h3>
            <div class="qcm-grid-2">
              <div class="qcm-stat"><div class="qcm-stat-val">${unseen}</div><div class="qcm-stat-lbl">Jamais vues</div></div>
              <div class="qcm-stat"><div class="qcm-stat-val" style="color:var(--qcm-warning-border)">${progress}</div><div class="qcm-stat-lbl">En cours</div></div>
              <div class="qcm-stat"><div class="qcm-stat-val" style="color:var(--qcm-success-border)">${mastered}</div><div class="qcm-stat-lbl">Maîtrisées (≥80%)</div></div>
              <div class="qcm-stat"><div class="qcm-stat-val" style="color:var(--qcm-danger-border)">${hard}</div><div class="qcm-stat-lbl">Erreurs fréquentes</div></div>
            </div>
          </div>
        </div>
        <div class="qcm-card">
          <div class="qcm-card-header"><h3>Questions les plus difficiles</h3>${hardest.length ? `<button type="button" class="qcm-btn qcm-btn-warning qcm-btn-sm" id="qcm-train-hard">S'entraîner (${hardest.length})</button>` : ''}</div>
          ${hardest.map(x => `<div class="qcm-between" style="padding:0.55rem;border:1px solid var(--qcm-border);border-radius:var(--qcm-r-sm);margin-bottom:0.45rem;"><span>${Utils.esc(x.q.enonce.slice(0, 110))}…</span><span class="qcm-badge qcm-badge-danger">${x.r.errors} err. / ${x.r.seen}</span></div>`).join('') || `<p class="qcm-muted">Aucune erreur récurrente.</p>`}
        </div>
        <div class="qcm-card"><h3>Historique (${atts.length})</h3><div class="qcm-table-wrap"><table>
          <thead><tr><th>Date</th><th>Matière</th><th>Q</th><th>Note</th><th>Actions</th></tr></thead>
          <tbody>${atts.map(a => `<tr><td>${Utils.fmtDate(a.date)}</td><td><strong>${Utils.esc(a.subject_name)}</strong></td><td>${a.items?.length || 0}</td><td><strong>${(a.note20 || 0).toFixed(2)}/20</strong></td><td class="qcm-row"><button type="button" class="qcm-btn qcm-btn-primary qcm-btn-sm js-qcm-open-a" data-id="${Utils.esc(a.id)}">Corrigé</button><button type="button" class="qcm-btn qcm-btn-danger qcm-btn-sm js-qcm-del-a" data-id="${Utils.esc(a.id)}">${ICONS.trash}</button></td></tr>`).join('') || `<tr><td colspan="5" class="qcm-muted">Aucune session.</td></tr>`}</tbody>
        </table></div></div>`;
    },

    bindStats() {
      const r = Host.rootEl;
      r.querySelector('#qcm-st-bk')?.addEventListener('change', e => { this.statsBank = e.target.value; this.render(); });
      r.querySelector('#qcm-st-per')?.addEventListener('change', e => { this.statsPeriod = e.target.value; this.render(); });
      r.querySelectorAll('.js-qcm-open-a').forEach(b => b.addEventListener('click', () => { const a = State.attempts.find(x => x.id === b.dataset.id); if (a) this.openResults(a); }));
      r.querySelectorAll('.js-qcm-del-a').forEach(b => b.addEventListener('click', async () => { State.attempts = State.attempts.filter(x => x.id !== b.dataset.id); await DB.persistAll(); DB.notifyDirty(); this.render(); }));
      r.querySelector('#qcm-train-hard')?.addEventListener('click', () => {
        const qs = DB.activeQuestions().map(q => ({ q, r: DB.getStat(q.id) })).filter(x => x.r.errors > 0).sort((a, b) => b.r.errors - a.r.errors).slice(0, 15).map(x => x.q);
        if (qs.length) TestRunner.start(qs, { ...this.setup, subjectName: 'Questions difficiles', scoring: JSON.parse(JSON.stringify(this.setup.scoring)) });
      });
    },

    /* --- VUE 6 : IMPORT / EXPORT DU MODULE --- */
    renderBackup() {
      return `
        <div class="qcm-card">
          <div class="qcm-card-header"><h3>Sauvegarde locale du module QCM (.json)</h3></div>
          <p class="qcm-muted">La synchronisation cloud est gérée par l'application centrale. Vous pouvez toutefois exporter ou importer manuellement les données de ce module au format JSON.</p>
          <div class="qcm-row">
            <button type="button" class="qcm-btn qcm-btn-primary" id="qcm-exp-all">${ICONS.download} Exporter tout (.json)</button>
            <label class="qcm-btn" style="margin:0;">${ICONS.upload} Importer sauvegarde (.json)<input type="file" id="qcm-imp-all" accept=".json,application/json" class="qcm-hidden"></label>
            <button type="button" class="qcm-btn qcm-btn-danger" id="qcm-rst-all">${ICONS.trash} Vider le module QCM</button>
          </div>
        </div>`;
    },

    bindBackup() {
      const r = Host.rootEl;
      r.querySelector('#qcm-exp-all')?.addEventListener('click', () => Utils.download(`qcm-backup-${Utils.nowISO().slice(0, 10)}.json`, JSON.stringify({ ...DB.exportPayload(), exported_at: Utils.nowISO() }, null, 2)));
      r.querySelector('#qcm-imp-all')?.addEventListener('change', async e => {
        const f = e.target.files?.[0]; if (!f) return;
        try {
          const parsed = JSON.parse(await f.text());
          await QCMModule.loadPayload(parsed, { merge: true });
          Utils.toast('Sauvegarde fusionnée avec succès !', 'success');
        } catch (err) { Utils.toast(`Erreur : ${err.message}`, 'error'); }
      });
      r.querySelector('#qcm-rst-all')?.addEventListener('click', () => {
        Modal.open('Réinitialiser le module QCM ?', '<p>Toutes les banques et tentatives QCM locales seront effacées.</p>', `<button type="button" class="qcm-btn" data-qcm-close>Annuler</button><button type="button" class="qcm-btn qcm-btn-danger" id="qcm-cf-rst">Tout effacer</button>`);
        document.getElementById('qcm-cf-rst').onclick = async () => {
          State.folders = []; State.subjects = []; State.banks = []; State.questions = []; State.attempts = []; State.qstats = {};
          State.local_meta = { ...DEFAULT_META, demo_seeded: true };
          await DB.persistAll(); DB.notifyDirty(); Modal.close(); Utils.toast('Module QCM vidé.', 'info'); this.render();
        };
      });
    }
  };

  /* ==========================================================================
     9. RACCOURCIS CLAVIER & API PUBLIQUE DU MODULE
     ========================================================================== */
  function onKeyDown(e) {
    if (!Host.mounted || !TestRunner.active) return;
    const tag = (e.target?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    const s = TestRunner.active, it = s.items[s.currentIndex];
    if (e.key === 'ArrowLeft') { e.preventDefault(); TestRunner.goTo(s.currentIndex - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); TestRunner.goTo(s.currentIndex + 1); }
    else if (e.key === 'm' || e.key === 'M') { e.preventDefault(); TestRunner.toggleFlag(); }
    else if (e.key >= '1' && e.key <= '9') { const i = Number(e.key) - 1; if (it.propositions[i]) { e.preventDefault(); TestRunner.toggleProp(it.propositions[i].id); } }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (s.config.responseMode === 'immediate' && !it.checked) TestRunner.verifyImmediate();
      else if (s.currentIndex < s.items.length - 1) TestRunner.goTo(s.currentIndex + 1);
      else if (s.config.responseMode === 'immediate' && it.checked) TestRunner.promptFinish();
    }
  }

  const QCMModule = {
    async mount(target, options = {}) {
      const container = typeof target === 'string' ? document.querySelector(target) : target;
      if (!container) throw new Error('QCMModule.mount : conteneur introuvable.');
      injectStyles();
      Host.options = { ...Host.options, ...options };
      Host.container = container;
      if (!Host.initialized) {
        await DB.init(Host.options.dbName);
        await DB.seedDemoIfNeeded();
        Host.initialized = true;
      }
      if (options.initialTab) UI.tab = options.initialTab;
      container.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'qcm-mod';
      container.appendChild(wrap);
      Host.rootEl = wrap;
      Host.mounted = true;
      document.addEventListener('keydown', onKeyDown);
      UI.render();
      return this;
    },

    unmount() {
      TestRunner.stopTimer();
      document.removeEventListener('keydown', onKeyDown);
      Modal.close();
      if (Host.container) Host.container.innerHTML = '';
      Host.rootEl = null;
      Host.mounted = false;
    },

    setTab(tab) { UI.tab = tab; UI.render(); },
    setTheme(theme) { Host.options.theme = theme; UI.render(); },
    isTestActive() { return Boolean(TestRunner.active); },

    getSummary() {
      const atts = State.attempts;
      return {
        subjectsCount: DB.activeSubjects().length,
        banksCount: DB.activeBanks().length,
        questionsCount: DB.activeQuestions().length,
        attemptsCount: atts.length,
        average20: atts.length ? Number((atts.reduce((s, a) => s + (a.note20 || 0), 0) / atts.length).toFixed(2)) : null
      };
    },

    getPayload() { return DB.exportPayload(); },

    async loadPayload(remotePayload, { merge = true } = {}) {
      if (!Host.initialized) await DB.init(Host.options.dbName);
      const data = merge ? DB.mergePayloads(DB.exportPayload(), remotePayload) : remotePayload;
      State.folders = data.folders || [];
      State.subjects = data.subjects || [];
      State.banks = data.banks || [];
      State.questions = data.questions || [];
      State.attempts = data.attempts || [];
      State.qstats = data.qstats || {};
      State.prefs = { ...DEFAULT_PREFS, ...(data.prefs || {}) };
      await DB.persistAll();
      if (Host.mounted) UI.render();
      return DB.exportPayload();
    }
  };

  global.QCMModule = QCMModule;
})(window);
