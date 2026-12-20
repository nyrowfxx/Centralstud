/**
 * QCMModule — Module QCM autonome (Local-First, sans SRS/Anki, sans Supabase intégré)
 * API publique (window.QCMModule) :
 *   - mount(target, options)
 *   - unmount()
 *   - setTab(tab)
 *   - setTheme(theme)
 *   - isTestActive()
 *   - getSummary()
 *   - getPayload()
 *   - loadPayload(data, { merge })
 */
(function (global) {
  'use strict';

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

    .qcm-table-wrap { overflow-x: auto; }
    .qcm-mod table { width: 100%; border-collapse: collapse; font-size: 0.87rem; }
    .qcm-mod th, .qcm-mod td { padding: 0.7rem 0.78rem; border-bottom: 1px solid var(--qcm-border); text-align: left; }
    .qcm-mod th { background: var(--qcm-surface-alt); font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--qcm-text-muted); }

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

  const STORES = ['folders', 'subjects', 'banks', 'questions', 'attempts', 'qstats', 'prefs', 'local_meta'];
  const DEFAULT_PREFS = {
    id: 'prefs',
    default_scoring: { mode: 'moodle_floor', plus: 1, minus: 0.5, unanswered: 0, floor0: true },
    updated_at: '1970-01-01T00:00:00.000Z'
  };
  const DEFAULT_META = { id: 'meta', demo_seeded: false, active_session: null };

  const State = {
    folders: [], subjects: [], banks: [], questions: [], attempts: [],
    qstats: {},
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
      DB.notifyDirty();
      Utils.toast('Banque de démonstration supprimée.', 'success');
      UI.render();
    }
  };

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
          <div style="display:flex;flex-direction:column;gap:0.55rem;margin-
