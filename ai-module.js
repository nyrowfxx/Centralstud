/**
 * AIModule — Assistant IA BYOK (Gemini, OpenAI, Mistral) pour Centralstud
 * API publique (window.AIModule) :
 *   - initSilent()
 *   - mount(target, options)
 *   - unmount()
 *   - getSummary()
 *   - getPayload()   (N'exporte JAMAIS la clé API vers le cloud)
 *   - loadPayload(data, options)
 */
(function (global) {
  'use strict';

  const STYLE_ID = 'ai-module-styles';
  const KEY_STORAGE = 'centralstud_ai_byok_v1';
  const DB_NAME = 'centralstud_ai_db';

  const PROVIDERS = {
    gemini: {
      label: 'Google Gemini (Gratuit via AI Studio)',
      models: [
        { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Rapide & gratuit)' },
        { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Plus poussé)' }
      ],
      keyHint: 'AIzaSy...',
      helpUrl: 'https://aistudio.google.com/apikey'
    },
    openai: {
      label: 'OpenAI (ChatGPT API)',
      models: [
        { id: 'gpt-4o-mini', label: 'GPT-4o mini (Économique & rapide)' },
        { id: 'gpt-4o', label: 'GPT-4o (Avancé)' }
      ],
      keyHint: 'sk-...',
      helpUrl: 'https://platform.openai.com/api-keys'
    },
    mistral: {
      label: 'Mistral AI (Français)',
      models: [
        { id: 'mistral-small-latest', label: 'Mistral Small (Rapide)' },
        { id: 'mistral-large-latest', label: 'Mistral Large (Avancé)' }
      ],
      keyHint: 'Clé API Mistral...',
      helpUrl: 'https://console.mistral.ai/api-keys/'
    }
  };

  const MODULE_CSS = `
    .ai-mod {
      --ai-surface: rgba(15, 23, 42, 0.78);
      --ai-surface-alt: rgba(10, 17, 30, 0.8);
      --ai-border: rgba(148, 179, 214, 0.16);
      --ai-border-glow: rgba(56, 189, 248, 0.45);
      --ai-text: #f1f5f9;
      --ai-text-sec: #cbd5e1;
      --ai-muted: #8ca0bc;
      --ai-primary: #38bdf8;
      --ai-primary-soft: rgba(56, 189, 248, 0.14);
      --ai-grad: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
      color: var(--ai-text);
      font-family: inherit;
    }
    .ai-mod * { box-sizing: border-box; }
    .ai-card {
      background: var(--ai-surface); backdrop-filter: blur(16px);
      border: 1px solid var(--ai-border); border-radius: 16px;
      padding: 1.05rem 1.2rem; margin-bottom: 1rem;
    }
    .ai-row { display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; }
    .ai-between { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; }
    .ai-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    .ai-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.75rem; }

    .ai-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 0.38rem;
      min-height: 36px; padding: 0.38rem 0.84rem; border-radius: 10px;
      border: 1px solid var(--ai-border); background: var(--ai-surface-alt);
      color: var(--ai-text); font-family: inherit; font-size: 0.83rem; font-weight: 600;
      cursor: pointer; text-decoration: none; transition: all 0.14s;
    }
    .ai-btn:hover:not(:disabled) { border-color: var(--ai-border-glow); background: var(--ai-primary-soft); }
    .ai-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .ai-btn-primary { background: var(--ai-grad); border-color: rgba(147,197,253,0.38); color: #fff; }
    .ai-btn-ok { background: rgba(16, 185, 129, 0.18); border-color: rgba(52, 211, 153, 0.45); color: #6ee7b7; }
    .ai-btn-danger { background: rgba(244, 63, 94, 0.15); border-color: rgba(251,113,133,0.4); color: #fda4af; }
    .ai-btn-sm { min-height: 30px; padding: 0.22rem 0.62rem; font-size: 0.78rem; }

    .ai-seg {
      display: inline-flex; background: rgba(7, 13, 25, 0.78);
      border: 1px solid var(--ai-border); border-radius: 11px; padding: 3px; gap: 2px; flex-wrap: wrap;
    }
    .ai-seg button {
      border: none; background: transparent; color: var(--ai-muted);
      padding: 0.36rem 0.8rem; border-radius: 8px; font-family: inherit;
      font-size: 0.82rem; font-weight: 600; cursor: pointer;
    }
    .ai-seg button.active { background: var(--ai-grad); color: #fff; }

    .ai-badge {
      display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.18rem 0.58rem;
      border-radius: 999px; font-size: 0.73rem; font-weight: 700; border: 1px solid transparent;
    }
    .ai-badge-ok { background: rgba(16, 185, 129, 0.16); color: #6ee7b7; border-color: rgba(52,211,153,0.35); }
    .ai-badge-warn { background: rgba(245, 158, 11, 0.16); color: #fcd34d; border-color: rgba(251,191,36,0.35); }
    .ai-badge-info { background: var(--ai-primary-soft); color: #7dd3fc; border-color: var(--ai-border-glow); }

    .ai-input, .ai-select, .ai-textarea {
      width: 100%; min-height: 36px; padding: 0.45rem 0.72rem;
      border-radius: 10px; border: 1px solid var(--ai-border);
      background: rgba(7, 13, 25, 0.84); color: var(--ai-text);
      font-family: inherit; font-size: 0.86rem;
    }
    .ai-textarea { min-height: 145px; resize: vertical; line-height: 1.52; }
    .ai-input:focus, .ai-select:focus, .ai-textarea:focus { outline: none; border-color: var(--ai-primary); }
    .ai-label { display: block; font-size: 0.78rem; font-weight: 600; color: var(--ai-text-sec); margin-bottom: 0.3rem; }
    .ai-muted { color: var(--ai-muted); font-size: 0.82rem; }

    /* Aperçu QCM & Flashcards */
    .ai-q-item {
      background: var(--ai-surface-alt); border: 1px solid var(--ai-border);
      border-radius: 12px; padding: 0.85rem 1rem; margin-bottom: 0.65rem;
    }
    .ai-prop {
      padding: 0.34rem 0.6rem; border-radius: 8px; margin-top: 0.35rem;
      font-size: 0.84rem; background: rgba(15, 23, 42, 0.65); border: 1
