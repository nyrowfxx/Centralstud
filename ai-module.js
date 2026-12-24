/**
 * AIModule v2.2 — Studio IA Avancé avec Auto-Détection Stricte des Modèles par Clé API
 * Charge UNIQUEMENT les modèles réellement disponibles sur la clé API de l'utilisateur
 * (Gemini, OpenAI, Claude, Mistral, Ollama/LM Studio).
 *
 * API publique compatible Centralstud v0.7+ (window.AIModule) :
 *   - initSilent()
 *   - mount(target, options)
 *   - unmount()
 *   - getSummary()
 *   - getPayload()   (N'exporte JAMAIS les clés API ni les blobs binaires)
 *   - loadPayload(data, options)
 */
(function (global) {
  'use strict';

  const STYLE_ID = 'ai-module-v2-styles';
  const KEY_STORAGE = 'centralstud_ai_byok_v1';
  const MODELS_CACHE_KEY = 'centralstud_ai_detected_models_v2';
  const DB_NAME = 'centralstud_ai_db';

  const PROVIDERS = {
    gemini: {
      label: 'Google Gemini (Multimodal PDF & Images)',
      supportsPdf: true,
      supportsImage: true,
      keyHint: 'AIzaSy...',
      helpUrl: 'https://aistudio.google.com/apikey'
    },
    openai: {
      label: 'OpenAI (Texte & Images)',
      supportsPdf: false,
      supportsImage: true,
      keyHint: 'sk-...',
      helpUrl: 'https://platform.openai.com/api-keys'
    },
    claude: {
      label: 'Anthropic Claude (Multimodal PDF & Images)',
      supportsPdf: true,
      supportsImage: true,
      keyHint: 'sk-ant-...',
      helpUrl: 'https://console.anthropic.com/settings/keys'
    },
    mistral: {
      label: 'Mistral AI (Français)',
      supportsPdf: false,
      supportsImage: false,
      keyHint: 'Clé API Mistral...',
      helpUrl: 'https://console.mistral.ai/api-keys/'
    },
    ollama: {
      label: 'Ollama / LM Studio (100 % Local sur ton PC)',
      supportsPdf: false,
      supportsImage: false,
      keyHint: 'Optionnel en local',
      helpUrl: 'https://ollama.com'
    }
  };

  const LEVELS = [
    { id: 'L1-L2', label: 'Licence 1 / Licence 2' },
    { id: 'L3-M1', label: 'Licence 3 / Master 1' },
    { id: 'M2-Concours', label: 'Master 2 / Prépa / Concours (Exigeant)' },
    { id: 'Lycee', label: 'Lycée / BTS / BUT' }
  ];

  const MODULE_CSS = `
    .ai2 {
      --a-surf: rgba(15, 23, 42, 0.8);
      --a-alt: rgba(10, 17, 30, 0.84);
      --a-bd: rgba(148, 179, 214, 0.16);
      --a-bd-hi: rgba(56, 189, 248, 0.48);
      --a-txt: #f1f5f9;
      --a-sec: #cbd5e1;
      --a-mut: #8ca0bc;
      --a-pri: #38bdf8;
      --a-pri-bg: rgba(56, 189, 248, 0.14);
      --a-grad: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
      color: var(--a-txt);
      font-family: inherit;
    }
    .ai2 * { box-sizing: border-box; }
    .ai2-hide { display: none !important; }
    .ai2-card {
      background: var(--a-surf); backdrop-filter: blur(16px);
      border: 1px solid var(--a-bd); border-radius: 16px;
      padding: 1.05rem 1.2rem; margin-bottom: 1rem;
    }
    .ai2-row { display: flex; align-items: center; gap: 0.52rem; flex-wrap: wrap; }
    .ai2-btw { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; }
    .ai2-g2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.9rem; }
    .ai2-g3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.75rem; }
    .ai2-g4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.7rem; }

    .ai2-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 0.38rem;
      min-height: 36px; padding: 0.38rem 0.84rem; border-radius: 10px;
      border: 1px solid var(--a-bd); background: var(--a-alt);
      color: var(--a-txt); font-family: inherit; font-size: 0.83rem; font-weight: 600;
      cursor: pointer; text-decoration: none; transition: all 0.14s;
    }
    .ai2-btn:hover:not(:disabled) { border-color: var(--a-bd-hi); background: var(--a-pri-bg); }
    .ai2-btn:disabled { opacity: 0.48; cursor: not-allowed; }
    .ai2-btn-pri { background: var(--a-grad); border-color: rgba(147,197,253,0.4); color: #fff; }
    .ai2-btn-pri:hover:not(:disabled) { filter: brightness(1.08); background: var(--a-grad); }
    .ai2-btn-ok { background: rgba(16,185,129,0.18); border-color: rgba(52,211,153,0.45); color: #6ee7b7; }
    .ai2-btn-warn { background: rgba(245,158,11,0.16); border-color: rgba(251,191,36,0.45); color: #fcd34d; }
    .ai2-btn-err { background: rgba(244,63,94,0.16); border-color: rgba(251,113,133,0.45); color: #fda4af; }
    .ai2-btn-sm { min-height: 30px; padding: 0.22rem 0.62rem; font-size: 0.78rem; }

    .ai2-nav {
      display: flex; gap: 0.35rem; flex-wrap: wrap;
      background: rgba(7, 13, 25, 0.78); border: 1px solid var(--a-bd);
      border-radius: 12px; padding: 4px;
    }
    .ai2-nav button {
      border: none; background: transparent; color: var(--a-mut);
      padding: 0.38rem 0.78rem; border-radius: 9px; font-family: inherit;
      font-size: 0.82rem; font-weight: 700; cursor: pointer; transition: all 0.13s;
    }
    .ai2-nav button:hover { color: #fff; background: rgba(56,189,248,0.1); }
    .ai2-nav button.active { background: var(--a-grad); color: #fff; box-shadow: 0 3px 12px rgba(37,99,235,0.35); }

    .ai2-badge {
      display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.18rem 0.56rem;
      border-radius: 999px; font-size: 0.72rem; font-weight: 700; border: 1px solid transparent;
    }
    .ai2-b-ok { background: rgba(16,185,129,0.16); color: #6ee7b7; border-color: rgba(52,211,153,0.35); }
    .ai2-b-warn { background: rgba(245,158,11,0.16); color: #fcd34d; border-color: rgba(251,191,36,0.35); }
    .ai2-b-err { background: rgba(244,63,94,0.16); color: #fda4af; border-color: rgba(251,113,133,0.35); }
    .ai2-b-info { background: var(--a-pri-bg); color: #7dd3fc; border-color: var(--a-bd-hi); }
    .ai2-b-neu { background: var(--a-alt); color: var(--a-sec); border-color: var(--a-bd); }

    .ai2-in, .ai2-sel, .ai2-ta {
      width: 100%; min-height: 36px; padding: 0.45rem 0.72rem;
      border-radius: 10px; border: 1px solid var(--a-bd);
      background: rgba(7, 13, 25, 0.86); color: var(--a-txt);
      font-family: inherit; font-size: 0.86rem;
    }
    .ai2-sel:disabled { opacity: 0.6; cursor: not-allowed; }
    .ai2-ta { min-height: 135px; resize: vertical; line-height: 1.54; }
    .ai2-in:focus, .ai2-sel:focus, .ai2-ta:focus { outline: none; border-color: var(--a-pri); box-shadow: 0 0 0 3px rgba(56,189,248,0.12); }
    .ai2-lbl { display: block; font-size: 0.77rem; font-weight: 600; color: var(--a-sec); margin-bottom: 0.28rem; }
    .ai2-mut { color: var(--a-mut); font-size: 0.81rem; }

    .ai2-docbar {
      border: 1px dashed rgba(56, 189, 248, 0.36); border-radius: 14px;
      padding: 0.8rem 1rem; margin-bottom: 1rem;
      background: linear-gradient(135deg, rgba(14, 28, 50, 0.75), rgba(9, 17, 32, 0.8));
    }
    .ai2-docbar.drag { border-color: #38bdf8; background: rgba(56, 189, 248, 0.16); }
    .ai2-docchip {
      display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.32rem 0.68rem;
      border-radius: 10px; background: rgba(56, 189, 248, 0.15); border: 1px solid var(--a-bd-hi);
      font-size: 0.82rem; font-weight: 700; color: #e0f2fe;
    }

    .ai2-busybar {
      display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap;
      padding: 0.7rem 1rem; border-radius: 12px; margin-bottom: 1rem;
      background: rgba(37, 99, 235, 0.18); border: 1px solid var(--a-bd-hi);
    }

    .ai2-qcard {
      background: var(--a-alt); border: 1px solid var(--a-bd);
      border-radius: 13px; padding: 0.9rem 1rem; margin-bottom: 0.7rem;
    }
    .ai2-prop {
      padding: 0.35rem 0.65rem; border-radius: 8px; margin-top: 0.35rem;
      font-size: 0.84rem; background: rgba(15, 23, 42, 0.7); border: 1px solid transparent;
    }
    .ai2-prop.ok { background: rgba(16, 185, 129, 0.15); border-color: rgba(52, 211, 153, 0.38); color: #a7f3d0; }

    .ai2-md {
      background: var(--a-alt); border: 1px solid var(--a-bd); border-radius: 13px;
      padding: 1.25rem 1.45rem; line-height: 1.66; font-size: 0.92rem; color: #e2e8f0;
      max-height: 580px; overflow-y: auto;
    }
    .ai2-md h1, .ai2-md h2, .ai2-md h3 { color: #fff; margin: 1.15em 0 0.45em; line-height: 1.3; }
    .ai2-md h1 { font-size: 1.38rem; border-bottom: 1px solid var(--a-bd); padding-bottom: 0.32rem; margin-top: 0; }
    .ai2-md h2 { font-size: 1.14rem; color: #7dd3fc; }
    .ai2-md h3 { font-size: 1rem; color: #a5b4fc; }
    .ai2-md p { margin: 0.5em 0; }
    .ai2-md ul, .ai2-md ol { padding-left: 1.35rem; margin: 0.5em 0; }
    .ai2-md li { margin-bottom: 0.25em; }
    .ai2-md blockquote {
      margin: 0.75em 0; padding: 0.55rem 0.9rem; border-left: 3px solid var(--a-pri);
      background: rgba(56, 189, 248, 0.08); border-radius: 0 8px 8px 0;
    }
    .ai2-md code { background: rgba(56,189,248,0.14); color: #7dd3fc; padding: 1px 5px; border-radius: 5px; font-family: ui-monospace, monospace; font-size: 0.85em; }
    .ai2-md pre { background: #060b16; border: 1px solid var(--a-bd); border-radius: 10px; padding: 0.85rem; overflow-x: auto; }
    .ai2-md pre code { background: none; padding: 0; color: #e2e8f0; }
    .ai2-md table { width: 100%; border-collapse: collapse; margin: 0.85em 0; font-size: 0.84rem; }
    .ai2-md th, .ai2-md td { border: 1px solid var(--a-bd); padding: 0.45rem 0.65rem; text-align: left; }
    .ai2-md th { background: rgba(56,189,248,0.14); color: #fff; }

    .ai2-fc-stage {
      min-height: 210px; padding: 1.6rem 1.8rem; border-radius: 16px; cursor: pointer;
      background: linear-gradient(155deg, #13233e 0%, #0b1426 100%);
      border: 1px solid var(--a-bd-hi); display: flex; flex-direction: column;
      justify-content: center; align-items: center; text-align: center;
      transition: transform 0.14s, border-color 0.14s; margin-bottom: 0.8rem;
    }
    .ai2-fc-stage:hover { transform: translateY(-2px); border-color: #7dd3fc; }
    .ai2-fc-stage.flipped { background: linear-gradient(155deg, #0d282c 0%, #0a1726 100%); border-color: rgba(52,211,153,0.55); }

    .ai2-task {
      display: flex; align-items: flex-start; gap: 0.65rem; padding: 0.65rem 0.85rem;
      border-radius: 11px; background: var(--a-alt); border: 1px solid var(--a-bd); margin-bottom: 0.45rem;
    }
    .ai2-task.done { opacity: 0.58; text-decoration: line-through; }
    .ai2-bar { height: 8px; border-radius: 999px; background: rgba(148,179,214,0.14); overflow: hidden; margin-top: 0.4rem; }
    .ai2-bar-in { height: 100%; background: linear-gradient(90deg, #38bdf8, #34d399); border-radius: 999px; transition: width 0.25s; }

    .ai2-chat {
      background: rgba(7, 13, 25, 0.78); border: 1px solid var(--a-bd); border-radius: 14px;
      padding: 1rem; height: 390px; overflow-y: auto; display: flex; flex-direction: column;
      gap: 0.75rem; margin-bottom: 0.8rem;
    }
    .ai2-msg { max-width: 85%; padding: 0.75rem 1rem; border-radius: 13px; font-size: 0.89rem; line-height: 1.56; white-space: pre-wrap; }
    .ai2-msg.user { align-self: flex-end; background: var(--a-grad); color: #fff; border-bottom-right-radius: 4px; }
    .ai2-msg.assistant { align-self: flex-start; background: var(--a-surf); border: 1px solid var(--a-bd); color: #e2e8f0; border-bottom-left-radius: 4px; }

    .ai2-crit { background: var(--a-alt); border: 1px solid var(--a-bd); border-radius: 12px; padding: 0.78rem; }

    @media (max-width: 860px) {
      .ai2-g2, .ai2-g3, .ai2-g4 { grid-template-columns: 1fr; }
    }
  `;

  const LocalConfig = {
    provider: 'gemini',
    model: '',
    apiKey: '',
    ollamaUrl: 'http://localhost:11434',
    level: 'L1-L2',
    major: '',
    temperature: 0.45
  };

  const State = {
    historyCount: 0,
    history: [],
    lastQcmBank: null,
    lastFlashcards: null,
    lastSheetMd: '',
    lastSheetTitle: '',
    activePlan: null,
    lastEssayReview: null
  };

  const UIState = {
    tab: 'qcm',
    showSettings: false,
    busy: false,
    statusText: '',
    elapsedSec: 0,
    timerId: null,
    abortCtrl: null,
    detectedModels: [], // UNIQUEMENT les modèles renvoyés par la clé API active
    detectedKeySig: '', // Signature de la clé ayant produit detectedModels
    detectingModels: false,
    detectError: '',
    detectDebounce: null,
    coursesMeta: { subjects: [], chapters: [], files: [] },
    attachedDoc: null,
    // QCM
    qcmSubject: 'Économie',
    qcmChapter: 'Chapitre 1',
    qcmCount: 10,
    qcmDiff: 'mixte',
    qcmMulti: false,
    qcmTraps: true,
    qcmSource: '',
    // Studio
    studioFormat: 'sheet',
    studioTitle: 'Fiche de révision',
    studioCount: 12,
    studioSource: '',
    studioRawMd: false,
    studioSaveSubId: '',
    studioSaveChId: '',
    fcIdx: 0,
    fcFlipped: false,
    // Planning
    planExamDate: '',
    planHoursPerDay: 3,
    planTopics: '',
    planShowMd: false,
    // Tuteur
    tutorMode: 'socratic',
    tutorContext: '',
    tutorMessages: [],
    tutorInput: '',
    tutorConfidence: 2,
    tutorVoiceOut: false,
    tutorListening: false,
    tutorReportMd: '',
    // Correcteur
    essayType: 'Dissertation',
    essayPrompt: '',
    essayText: ''
  };

  const Host = {
    container: null,
    rootEl: null,
    mounted: false,
    initialized: false,
    recognition: null,
    options: { onToast: null, onUpdate: null }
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

  function fmtSize(b) {
    if (!b) return '0 o';
    if (b < 1024) return `${b} o`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} Ko`;
    return `${(b / (1024 * 1024)).toFixed(1)} Mo`;
  }

  function cleanModelId(id) {
    return String(id || '').trim().replace(/^models\//i, '');
  }

  function currentKeySignature() {
    const prov = LocalConfig.provider;
    const secret = prov === 'ollama'
      ? (LocalConfig.ollamaUrl || '').trim().replace(/\/+$/, '')
      : (LocalConfig.apiKey || '').trim();
    if (!secret) return '';
    return `${prov}:${secret.length}:${secret.slice(0, 6)}:${secret.slice(-4)}`;
  }

  function hasCredentials() {
    if (LocalConfig.provider === 'ollama') return Boolean((LocalConfig.ollamaUrl || '').trim());
    return Boolean((LocalConfig.apiKey || '').trim().length >= 10);
  }

  function isReadyToGenerate() {
    return hasCredentials() && Boolean(LocalConfig.model) && UIState.detectedModels.some(m => m.id === LocalConfig.model);
  }

  function loadLocalConfig() {
    try {
      const raw = localStorage.getItem(KEY_STORAGE);
      if (raw) {
        const p = JSON.parse(raw);
        if (p.provider && PROVIDERS[p.provider]) LocalConfig.provider = p.provider;
        if (typeof p.model === 'string') LocalConfig.model = cleanModelId(p.model);
        if (typeof p.apiKey === 'string') LocalConfig.apiKey = p.apiKey;
        if (p.ollamaUrl) LocalConfig.ollamaUrl = p.ollamaUrl;
        if (p.level) LocalConfig.level = p.level;
        if (typeof p.major === 'string') LocalConfig.major = p.major;
        if (typeof p.temperature === 'number') LocalConfig.temperature = p.temperature;
      }
      const sig = currentKeySignature();
      const cacheRaw = localStorage.getItem(MODELS_CACHE_KEY);
      if (cacheRaw && sig) {
        const c = JSON.parse(cacheRaw);
        if (c && c.sig === sig && Array.isArray(c.models)) {
          UIState.detectedModels = c.models;
          UIState.detectedKeySig = sig;
          if (!c.models.some(m => m.id === LocalConfig.model)) {
            LocalConfig.model = c.models[0]?.id || '';
          }
        }
      }
    } catch {}
  }

  function saveLocalConfig() {
    LocalConfig.model = cleanModelId(LocalConfig.model);
    localStorage.setItem(KEY_STORAGE, JSON.stringify(LocalConfig));
  }

  function saveDetectedCache(sig, models) {
    try {
      localStorage.setItem(MODELS_CACHE_KEY, JSON.stringify({ sig, models, ts: Date.now() }));
    } catch {}
  }

  function clearDetectedModels() {
    UIState.detectedModels = [];
    UIState.detectedKeySig = '';
    UIState.detectError = '';
    LocalConfig.model = '';
    try { localStorage.removeItem(MODELS_CACHE_KEY); } catch {}
    saveLocalConfig();
  }

  function profilePromptLine() {
    const lvl = LEVELS.find(l => l.id === LocalConfig.level)?.label || LocalConfig.level;
    const maj = LocalConfig.major ? ` en filière ${LocalConfig.major}` : '';
    return `Niveau de l'étudiant : ${lvl}${maj}. Réponds toujours en français clair, rigoureux et académique.`;
  }

  // --- AUTO-DÉTECTION STRICTE DES MODÈLES SUR LA CLÉ API ---
  function modelPriorityScore(id) {
    const s = id.toLowerCase();
    if (s.includes('helium')) return 110;
    if (s.includes('neon')) return 108;
    if (s.includes('argon')) return 106;
    if (s.includes('carbon')) return 104;
    if (s.includes('gemini-4')) return 100;
    if (s.includes('gemini-3.7')) return 96;
    if (s.includes('gemini-3.6')) return 95;
    if (s.includes('gemini-3.5')) return 94;
    if (s.includes('gemini-3.1')) return 92;
    if (s.includes('gemini-3')) return 90;
    if (s.includes('gemini-2.5-pro')) return 86;
    if (s.includes('gemini-2.5-flash')) return 85;
    if (s.includes('gemini-2.5')) return 84;
    if (s.includes('gemini-2.0')) return 75;
    if (s.includes('claude-sonnet-4') || s.includes('claude-opus-4')) return 95;
    if (s.includes('claude-3-7') || s.includes('claude-3-5')) return 85;
    if (s.startsWith('gpt-5') || s.startsWith('o4') || s.startsWith('o3')) return 95;
    if (s.startsWith('gpt-4o') || s.startsWith('gpt-4.1')) return 90;
    if (s.includes('mistral-large')) return 90;
    if (s.includes('mistral-small')) return 85;
    return 50;
  }

  async function detectAvailableModels({ silent = false, preserveFocusId = null } = {}) {
    const prov = LocalConfig.provider;
    const key = (LocalConfig.apiKey || '').trim();
    const sig = currentKeySignature();

    if (!hasCredentials()) {
      clearDetectedModels();
      if (Host.mounted) renderAndRestoreFocus(preserveFocusId);
      return [];
    }

    UIState.detectingModels = true;
    UIState.detectError = '';
    if (Host.mounted) renderAndRestoreFocus(preserveFocusId);

    try {
      let models = [];

      if (prov === 'gemini') {
        let pageToken = '';
        const allRaw = [];
        for (let page = 0; page < 5; page++) {
          const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}&pageSize=100${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
          const res = await fetch(url);
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data?.error?.message || `Clé Gemini refusée (${res.status})`);
          if (Array.isArray(data.models)) allRaw.push(...data.models);
          pageToken = data.nextPageToken || '';
          if (!pageToken) break;
        }
        models = allRaw
          .filter(m => {
            const id = cleanModelId(m.name).toLowerCase();
            const methods = Array.isArray(m.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
            return methods.includes('generateContent') && !id.includes('embedding') && !id.includes('aqa');
          })
          .map(m => {
            const id = cleanModelId(m.name);
            const ctx = m.inputTokenLimit ? ` • ${Math.round(m.inputTokenLimit / 1000)}k ctx` : '';
            const dn = (m.displayName && m.displayName !== id) ? `${m.displayName} — ` : '';
            return { id, label: `${dn}${id}${ctx}` };
          });
      } else if (prov === 'openai') {
        const res = await fetch('https://api.openai.com/v1/models', {
          headers: { 'Authorization': `Bearer ${key}` }
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error?.message || `Clé OpenAI refusée (${res.status})`);
        models = (Array.isArray(data.data) ? data.data : [])
          .filter(m => {
            const id = String(m.id || '').toLowerCase();
            return /^(gpt-|o1|o3|o4|chatgpt-)/.test(id) && !/(realtime|audio|tts|transcribe|embedding|moderation|dall-e|whisper|sora|image|instruct)/.test(id);
          })
          .map(m => ({ id: m.id, label: m.id }));
      } else if (prov === 'claude') {
        const res = await fetch('https://api.anthropic.com/v1/models', {
          headers: {
            'x-api-key': key,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true'
          }
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error?.message || `Clé Claude refusée (${res.status})`);
        models = (Array.isArray(data.data) ? data.data : []).map(m => ({
          id: m.id,
          label: m.display_name ? `${m.display_name} — ${m.id}` : m.id
        }));
      } else if (prov === 'mistral') {
        const res = await fetch('https://api.mistral.ai/v1/models', {
          headers: { 'Authorization': `Bearer ${key}` }
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error?.message || data?.message || `Clé Mistral refusée (${res.status})`);
        models = (Array.isArray(data.data) ? data.data : [])
          .filter(m => m.capabilities?.completion_chat !== false && !/(embed|moderation|ocr)/i.test(m.id || ''))
          .map(m => ({ id: m.id, label: m.name && m.name !== m.id ? `${m.name} — ${m.id}` : m.id }));
      } else if (prov === 'ollama') {
        const base = (LocalConfig.ollamaUrl || 'http://localhost:11434').trim().replace(/\/+$/, '');
        let ok = false;
        try {
          const r1 = await fetch(`${base}/v1/models`);
          if (r1.ok) {
            const d1 = await r1.json();
            models = (Array.isArray(d1.data) ? d1.data : []).map(m => ({ id: m.id, label: m.id }));
            ok = true;
          }
        } catch {}
        if (!ok) {
          const r2 = await fetch(`${base}/api/tags`);
          if (!r2.ok) throw new Error(`Serveur local injoignable (${r2.status})`);
          const d2 = await r2.json();
          models = (Array.isArray(d2.models) ? d2.models : []).map(m => ({ id: m.name, label: m.name }));
        }
      }

      // Déduplication + tri intelligent
      const uniq = new Map();
      for (const m of models) {
        if (m.id && !uniq.has(m.id)) uniq.set(m.id, m);
      }
      const sorted = Array.from(uniq.values()).sort(
        (a, b) => modelPriorityScore(b.id) - modelPriorityScore(a.id) || a.id.localeCompare(b.id)
      );

      // Ignorer si l'utilisateur a déjà changé de clé entre-temps
      if (sig !== currentKeySignature()) return [];

      UIState.detectedModels = sorted;
      UIState.detectedKeySig = sig;
      UIState.detectError = sorted.length === 0 ? 'Aucun modèle compatible trouvé sur cette clé.' : '';

      if (sorted.length > 0 && !sorted.some(m => m.id === LocalConfig.model)) {
        LocalConfig.model = sorted[0].id;
      } else if (sorted.length === 0) {
        LocalConfig.model = '';
      }

      saveLocalConfig();
      saveDetectedCache(sig, sorted);

      if (!silent) {
        if (sorted.length > 0) Host.options.onToast?.(`${sorted.length} modèle${sorted.length > 1 ? 's' : ''} détecté${sorted.length > 1 ? 's' : ''} sur ta clé API !`, 'ok');
        else Host.options.onToast?.('Aucun modèle compatible détecté sur cette clé.', 'error');
      }
      return sorted;
    } catch (err) {
      if (sig === currentKeySignature()) {
        UIState.detectedModels = [];
        UIState.detectedKeySig = '';
        UIState.detectError = err.message || 'Impossible de contacter l’API.';
        LocalConfig.model = '';
        saveLocalConfig();
      }
      if (!silent) Host.options.onToast?.(err.message || 'Échec de la détection des modèles.', 'error');
      return [];
    } finally {
      UIState.detectingModels = false;
      if (Host.mounted) renderAndRestoreFocus(preserveFocusId);
    }
  }

  function scheduleAutoDetect(focusId) {
    clearTimeout(UIState.detectDebounce);
    UIState.detectDebounce = setTimeout(() => {
      if (hasCredentials() && currentKeySignature() !== UIState.detectedKeySig) {
        detectAvailableModels({ silent: false, preserveFocusId: focusId });
      }
    }, 650);
  }

  function renderAndRestoreFocus(focusId) {
    const active = document.activeElement;
    const keepId = focusId && active && active.id === focusId ? focusId : null;
    const selStart = keepId ? active.selectionStart : null;
    const selEnd = keepId ? active.selectionEnd : null;
    render();
    if (keepId) {
      const next = Host.rootEl?.querySelector(`#${keepId}`);
      if (next) {
        next.focus();
        try { if (selStart !== null) next.setSelectionRange(selStart, selEnd); } catch {}
      }
    }
  }

  // --- STOCKAGE LOCAL INDEXEDDB ---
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
        const req = tx.objectStore('store').get('ai_state');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
      if (saved) {
        State.historyCount = Number(saved.historyCount) || 0;
        State.history = Array.isArray(saved.history) ? saved.history : [];
        State.lastQcmBank = saved.lastQcmBank || null;
        State.lastFlashcards = saved.lastFlashcards || null;
        State.lastSheetMd = saved.lastSheetMd || '';
        State.lastSheetTitle = saved.lastSheetTitle || '';
        State.activePlan = saved.activePlan || (saved.lastPlanMd ? { title: 'Planning IA', examDate: '', generatedAt: new Date().toISOString(), markdown: saved.lastPlanMd, tasks: [] } : null);
        State.lastEssayReview = saved.lastEssayReview || null;
      }
    },
    async save() {
      if (!this.db) await this.init();
      return new Promise((resolve) => {
        const tx = this.db.transaction('store', 'readwrite');
        tx.objectStore('store').put({ id: 'ai_state', ...State });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
  };

  function pushHistory(type, title, summary, data) {
    State.historyCount++;
    State.history.unshift({
      id: uid('h'),
      type,
      title: String(title || type).slice(0, 110),
      summary: String(summary || '').slice(0, 140),
      createdAt: new Date().toISOString(),
      data
    });
    if (State.history.length > 25) State.history = State.history.slice(0, 25);
  }

  // --- EXTRACTION UNIVERSELLE DE FICHIERS ---
  const FileExtractor = {
    async inflateRaw(bytes) {
      if (typeof DecompressionStream === 'undefined') throw new Error('Décompression ZIP non supportée par ce navigateur.');
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    },
    async readZipTexts(blob, pathRegex) {
      const buf = await blob.arrayBuffer();
      const view = new DataView(buf);
      const len = buf.byteLength;
      let eocd = -1;
      for (let i = len - 22; i >= Math.max(0, len - 65557); i--) {
        if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
      }
      if (eocd === -1) throw new Error('Archive Office invalide.');
      const cdCount = view.getUint16(eocd + 10, true);
      let pos = view.getUint32(eocd + 16, true);
      const dec = new TextDecoder('utf-8');
      const matched = [];
      for (let n = 0; n < cdCount && pos + 46 <= len; n++) {
        if (view.getUint32(pos, true) !== 0x02014b50) break;
        const method = view.getUint16(pos + 10, true);
        const compSize = view.getUint32(pos + 20, true);
        const nameLen = view.getUint16(pos + 28, true);
        const extraLen = view.getUint16(pos + 30, true);
        const commentLen = view.getUint16(pos + 32, true);
        const lhOffset = view.getUint32(pos + 42, true);
        const name = dec.decode(new Uint8Array(buf, pos + 46, nameLen));
        pos += 46 + nameLen + extraLen + commentLen;
        if (pathRegex.test(name)) matched.push({ name, method, compSize, lhOffset });
      }
      matched.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      const out = [];
      for (const e of matched) {
        const lhNameLen = view.getUint16(e.lhOffset + 26, true);
        const lhExtraLen = view.getUint16(e.lhOffset + 28, true);
        const raw = new Uint8Array(buf, e.lhOffset + 30 + lhNameLen + lhExtraLen, e.compSize);
        const bytes = e.method === 0 ? raw : (e.method === 8 ? await this.inflateRaw(raw) : null);
        if (bytes) out.push({ name: e.name, xml: dec.decode(bytes) });
      }
      return out;
    },
    xmlToText(xml) {
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      const paras = Array.from(doc.getElementsByTagName('*')).filter(el => el.localName === 'p' || el.localName === 'h');
      return paras.map(p => (p.textContent || '').trim()).filter(Boolean).join('\n');
    },
    async blobToBase64(blob) {
      return new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => {
          const res = String(fr.result || '');
          const idx = res.indexOf(',');
          resolve(idx > -1 ? res.slice(idx + 1) : res);
        };
        fr.onerror = () => reject(fr.error);
        fr.readAsDataURL(blob);
      });
    },
    async prepare(blob, fileName, mimeHint = '') {
      const ext = (fileName.split('.').pop() || '').toLowerCase();
      const mime = (mimeHint || blob.type || '').toLowerCase();

      if (ext === 'pdf' || mime === 'application/pdf') {
        if (blob.size > 18 * 1024 * 1024) throw new Error('PDF supérieur à 18 Mo : compresse-le ou découpe le chapitre.');
        return { name: fileName, mime: 'application/pdf', size: blob.size, kind: 'pdf', base64: await this.blobToBase64(blob) };
      }
      if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext) || mime.startsWith('image/')) {
        if (blob.size > 10 * 1024 * 1024) throw new Error('Image trop lourde (> 10 Mo).');
        const safeMime = mime.startsWith('image/') ? mime : `image/${ext === 'jpg' ? 'jpeg' : ext}`;
        return { name: fileName, mime: safeMime, size: blob.size, kind: 'image', base64: await this.blobToBase64(blob) };
      }
      if (ext === 'docx') {
        const items = await this.readZipTexts(blob, /^word\/document\.xml$/i);
        return { name: fileName, mime: 'text/plain', size: blob.size, kind: 'text', text: items.map(i => this.xmlToText(i.xml)).join('\n\n') };
      }
      if (ext === 'pptx') {
        const items = await this.readZipTexts(blob, /^ppt\/slides\/slide\d+\.xml$/i);
        return { name: fileName, mime: 'text/plain', size: blob.size, kind: 'text', text: items.map((it, idx) => `--- Diapositive ${idx + 1} ---\n${this.xmlToText(it.xml)}`).join('\n\n') };
      }
      if (ext === 'odt' || ext === 'odp') {
        const items = await this.readZipTexts(blob, /^content\.xml$/i);
        return { name: fileName, mime: 'text/plain', size: blob.size, kind: 'text', text: items.map(i => this.xmlToText(i.xml)).join('\n\n') };
      }
      return { name: fileName, mime: 'text/plain', size: blob.size, kind: 'text', text: await blob.text() };
    }
  };

  // --- PONTS AVEC LES AUTRES MODULES CENTRALSTUD ---
  const Bridges = {
    async openDb(name, version, initStore) {
      return new Promise((resolve, reject) => {
        const req = indexedDB.open(name, version);
        req.onupgradeneeded = (e) => { if (initStore) initStore(e.target.result); };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    },
    async loadCoursesMeta() {
      try {
        const db = await this.openDb('centralstud_courses_db', 1, (d) => {
          if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'id' });
          if (!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs', { keyPath: 'id' });
        });
        const meta = await new Promise((resolve) => {
          const tx = db.transaction('meta', 'readonly');
          const r = tx.objectStore('meta').get('library_state');
          r.onsuccess = () => resolve(r.result || null);
          r.onerror = () => resolve(null);
        });
        if (meta) {
          UIState.coursesMeta = {
            subjects: Array.isArray(meta.subjects) ? meta.subjects : [],
            chapters: Array.isArray(meta.chapters) ? meta.chapters : [],
            files: Array.isArray(meta.files) ? meta.files : []
          };
        }
      } catch {}
    },
    async readCourseFile(fileId) {
      const meta = UIState.coursesMeta.files.find(f => f.id === fileId);
      if (!meta) throw new Error('Fichier introuvable.');
      const db = await this.openDb('centralstud_courses_db', 1);
      const rec = await new Promise((resolve) => {
        const tx = db.transaction('blobs', 'readonly');
        const r = tx.objectStore('blobs').get(fileId);
        r.onsuccess = () => resolve(r.result || null);
        r.onerror = () => resolve(null);
      });
      if (!rec || !rec.blob) throw new Error('Contenu binaire absent dans ce navigateur.');
      return FileExtractor.prepare(rec.blob, meta.name, meta.mime);
    },
    async saveMarkdownToCourses(title, markdown, subjectId = '', chapterId = '', tags = ['IA', 'fiche']) {
      const db = await this.openDb('centralstud_courses_db', 1, (d) => {
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs', { keyPath: 'id' });
      });
      const safe = (title || 'Fiche_IA').trim().replace(/[^\wÀ-ÿ\s-]/g, '').replace(/\s+/g, '_');
      const fileName = safe.endsWith('.md') ? safe : `${safe}.md`;
      const id = uid('f');
      const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
      await new Promise((resolve, reject) => {
        const tx = db.transaction(['meta', 'blobs'], 'readwrite');
        tx.objectStore('blobs').put({ id, blob });
        const st = tx.objectStore('meta');
        const g = st.get('library_state');
        g.onsuccess = () => {
          const cur = g.result || { id: 'library_state', subjects: [], chapters: [], files: [] };
          cur.files = Array.isArray(cur.files) ? cur.files : [];
          cur.files.unshift({
            id, subjectId: subjectId || null, chapterId: chapterId || null,
            name: fileName, ext: 'md', mime: 'text/markdown', size: blob.size,
            category: 'text', tags, notes: 'Généré avec le Studio IA Centralstud.',
            starred: false, addedAt: new Date().toISOString(), lastOpenedAt: null
          });
          st.put(cur);
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      await this.loadCoursesMeta();
      Host.options.onUpdate?.(AIModule.getSummary());
      return fileName;
    },
    async injectBankIntoQcmModule(bank) {
      if (!window.QCMModule || typeof window.QCMModule.loadPayload !== 'function') return false;
      try {
        const normalized = {
          id: bank.banque?.id || uid('bank'),
          matiere: bank.banque?.matiere || 'Matière',
          titre: bank.banque?.titre || 'QCM IA',
          subject: bank.banque?.matiere || 'Matière',
          title: bank.banque?.titre || 'QCM IA',
          schema_version: '1.0',
          banque: bank.banque,
          questions: bank.questions,
          createdAt: new Date().toISOString()
        };
        await window.QCMModule.loadPayload({ banks: [normalized] }, { merge: true });
        Host.options.onUpdate?.(AIModule.getSummary());
        return true;
      } catch { return false; }
    },
    async gatherStudentContextForPlan() {
      const lines = [];
      try {
        if (window.AnalyticsModule) {
          await window.AnalyticsModule.initSilent();
          const p = window.AnalyticsModule.getPayload();
          if (p && Array.isArray(p.ues) && p.ues.length > 0) {
            lines.push('UE & Moyennes (Analytique) :');
            for (const u of p.ues) {
              const gList = (p.grades || []).filter(g => g.ueId === u.id);
              const avg = gList.length > 0
                ? (gList.reduce((a, g) => a + (Number(g.score) / (Number(g.outOf) || 20)) * 20, 0) / gList.length).toFixed(1)
                : 'pas encore de note';
              lines.push(`- ${u.name} (${u.code || 'UE'}, coef ${u.coef}, ${u.ects} ECTS) — moyenne actuelle : ${avg}`);
            }
          }
        }
      } catch {}
      try {
        if (window.QCMModule && typeof window.QCMModule.getPayload === 'function') {
          const qp = window.QCMModule.getPayload();
          const weak = [];
          const stats = qp?.stats || {};
          for (const b of (qp?.banks || [])) {
            let ok = 0, err = 0;
            for (const q of (b.questions || [])) {
              const st = stats[q.id] || q.stats || {};
              ok += Number(st.successes || 0);
              err += Number(st.errors || 0);
            }
            if (err > 0 && (ok / (ok + err)) < 0.75) {
              weak.push(`${b.matiere || b.titre} (${Math.round((ok / (ok + err)) * 100)}% réussite, ${err} erreurs)`);
            }
          }
          if (weak.length > 0) lines.push('\nChapitres fragiles en QCM :\n- ' + weak.join('\n- '));
        }
      } catch {}
      try {
        if (window.EDTModule) {
          const edt = await window.EDTModule.initSilent();
          if (edt && edt.eventsCount > 0) {
            lines.push(`\nEmploi du temps : ${edt.eventsCount} cours chargés (prévoir des créneaux de révision adaptés en soirée / week-end).`);
          }
        }
      } catch {}
      return lines.join('\n');
    },
    getWeakQcmQuestionsText() {
      try {
        if (!window.QCMModule || typeof window.QCMModule.getPayload !== 'function') return '';
        const qp = window.QCMModule.getPayload();
        const stats = qp?.stats || {};
        const hard = [];
        for (const b of (qp?.banks || [])) {
          for (const q of (b.questions || [])) {
            const st = stats[q.id] || q.stats || {};
            const err = Number(st.errors || 0);
            if (err > 0) hard.push({ err, txt: `[${b.matiere || 'QCM'} / ${q.chapitre || ''}] ${q.enonce} — Explication : ${q.explication || ''}` });
          }
        }
        hard.sort((a, b) => b.err - a.err);
        return hard.slice(0, 15).map(h => `- (${h.err} erreurs) ${h.txt}`).join('\n');
      } catch { return ''; }
    }
  };

  // --- MOTEUR MARKDOWN RICHE ---
  function renderMarkdown(md) {
    const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    let html = '', inCode = false, listType = '', tableRows = [];
    const flushList = () => { if (listType) { html += `</${listType}>`; listType = ''; } };
    const flushTable = () => {
      if (tableRows.length === 0) return;
      const bodyRows = tableRows.filter((r, i) => !(i === 1 && r.every(c => /^:?-{2,}:?$/.test(c.trim()))));
      html += '<table><thead><tr>' + bodyRows[0].map(c => `<th>${inline(c)}</th>`).join('') + '</tr></thead><tbody>';
      for (const r of bodyRows.slice(1)) html += '<tr>' + r.map(c => `<td>${inline(c)}</td>`).join('') + '</tr>';
      html += '</tbody></table>';
      tableRows = [];
    };
    const inline = (s) => esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');

    for (const line of lines) {
      if (line.trim().startsWith('```')) { flushList(); flushTable(); html += inCode ? '</code></pre>' : '<pre><code>'; inCode = !inCode; continue; }
      if (inCode) { html += esc(line) + '\n'; continue; }
      if (/^\s*\|.+\|\s*$/.test(line)) { flushList(); tableRows.push(line.trim().slice(1, -1).split('|').map(c => c.trim())); continue; }
      else flushTable();
      if (!line.trim()) { flushList(); continue; }
      if (/^\s*---+\s*$/.test(line)) { flushList(); html += '<hr style="border:none;border-top:1px solid var(--a-bd);margin:1em 0;">'; continue; }
      const hm = line.match(/^(#{1,3})\s+(.*)$/);
      if (hm) { flushList(); html += `<h${hm[1].length}>${inline(hm[2])}</h${hm[1].length}>`; continue; }
      if (line.trim().startsWith('> ')) { flushList(); html += `<blockquote>${inline(line.trim().slice(2))}</blockquote>`; continue; }
      const ul = line.match(/^\s*[-*•]\s+(.*)$/);
      if (ul) { if (listType !== 'ul') { flushList(); html += '<ul>'; listType = 'ul'; } html += `<li>${inline(ul[1])}</li>`; continue; }
      const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
      if (ol) { if (listType !== 'ol') { flushList(); html += '<ol>'; listType = 'ol'; } html += `<li>${inline(ol[1])}</li>`; continue; }
      flushList();
      html += `<p>${inline(line)}</p>`;
    }
    flushList(); flushTable();
    if (inCode) html += '</code></pre>';
    return html || '<p class="ai2-mut">Contenu vide.</p>';
  }

  // --- APPEL LLM MULTI-FOURNISSEURS + MULTIMODAL + ABORT ---
  async function callLLM(messages, { jsonMode = false, temperature = LocalConfig.temperature, attachment = null } = {}) {
    const prov = LocalConfig.provider;
    const provMeta = PROVIDERS[prov] || PROVIDERS.gemini;
    const key = (LocalConfig.apiKey || '').trim();
    const model = cleanModelId(LocalConfig.model);

    if (prov !== 'ollama' && !key) throw new Error('Renseigne ta clé API dans ⚙ Config IA.');
    if (!model) throw new Error('Aucun modèle détecté : vérifie ta clé API dans ⚙ Config IA.');
    if (attachment && attachment.kind === 'pdf' && !provMeta.supportsPdf) {
      throw new Error(`Le fournisseur ${prov} ne lit pas les PDF nativement. Sélectionne Google Gemini ou Claude.`);
    }
    if (attachment && attachment.kind === 'image' && !provMeta.supportsImage) {
      throw new Error(`Le fournisseur ${prov} ne lit pas les images directement. Sélectionne Gemini, OpenAI ou Claude.`);
    }

    UIState.abortCtrl = new AbortController();
    const signal = UIState.abortCtrl.signal;

    // 1. GOOGLE GEMINI
    if (prov === 'gemini') {
      const sysMsg = messages.find(m => m.role === 'system')?.content || '';
      const nonSys = messages.filter(m => m.role !== 'system');
      const contents = nonSys.map((m, idx) => {
        const parts = [{ text: m.content }];
        if (attachment && (attachment.kind === 'pdf' || attachment.kind === 'image') && idx === nonSys.length - 1 && m.role === 'user') {
          parts.unshift({ inlineData: { mimeType: attachment.mime, data: attachment.base64 } });
        }
        return { role: m.role === 'assistant' ? 'model' : 'user', parts };
      });

      const res = await fetch(
        `[https://generativelanguage.googleapis.com/v1beta/models/$](https://generativelanguage.googleapis.com/v1beta/models/$){encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents,
            generationConfig: { temperature, ...(jsonMode ? { responseMimeType: 'application/json' } : {}) },
            ...(sysMsg ? { systemInstruction: { parts: [{ text: sysMsg }] } } : {})
          })
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || `Erreur Gemini (${res.status})`);
      const txt = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
      if (!txt) throw new Error('Réponse vide reçue de Gemini.');
      return txt;
    }

    // 2. ANTHROPIC CLAUDE
    if (prov === 'claude') {
      const sysMsg = messages.find(m => m.role === 'system')?.content || '';
      const nonSys = messages.filter(m => m.role !== 'system');
      const claudeMsgs = nonSys.map((m, idx) => {
        if (attachment && (attachment.kind === 'pdf' || attachment.kind === 'image') && idx === nonSys.length - 1 && m.role === 'user') {
          const mediaBlock = attachment.kind === 'pdf'
            ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: attachment.base64 } }
            : { type: 'image', source: { type: 'base64', media_type: attachment.mime, data: attachment.base64 } };
          return { role: 'user', content: [mediaBlock, { type: 'text', text: m.content }] };
        }
        return { role: m.role, content: m.content };
      });

      const res = await fetch('[https://api.anthropic.com/v1/messages](https://api.anthropic.com/v1/messages)', {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({ model, max_tokens: 4096, temperature, ...(sysMsg ? { system: sysMsg } : {}), messages: claudeMsgs })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || `Erreur Claude (${res.status})`);
      const txt = (data?.content || []).map(c => c.text || '').join('');
      if (!txt) throw new Error('Réponse vide reçue de Claude.');
      return txt;
    }

    // 3. OPENAI / MISTRAL / OLLAMA
    const endpoint = prov === 'mistral'
      ? '[https://api.mistral.ai/v1/chat/completions](https://api.mistral.ai/v1/chat/completions)'
      : prov === 'ollama'
        ? `${LocalConfig.ollamaUrl.replace(/\/+$/, '')}/v1/chat/completions`
        : '[https://api.openai.com/v1/chat/completions](https://api.openai.com/v1/chat/completions)';

    const formattedMsgs = messages.map((m, idx) => {
      if (prov === 'openai' && attachment && attachment.kind === 'image' && idx === messages.length - 1 && m.role === 'user') {
        return { role: 'user', content: [{ type: 'text', text: m.content }, { type: 'image_url', image_url: { url: `data:${attachment.mime};base64,${attachment.base64}` } }] };
      }
      return { role: m.role, content: m.content };
    });

    const headers = { 'Content-Type': 'application/json' };
    if (key) headers['Authorization'] = `Bearer ${key}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      signal,
      headers,
      body: JSON.stringify({ model, messages: formattedMsgs, temperature, ...(jsonMode && prov !== 'ollama' ? { response_format: { type: 'json_object' } } : {}) })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || data?.message || `Erreur ${prov} (${res.status})`);
    const txt = data?.choices?.[0]?.message?.content || '';
    if (!txt) throw new Error('Réponse vide reçue du modèle.');
    return txt;
  }

  function extractJson(raw) {
    const cleaned = String(raw || '').replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    const s = cleaned.indexOf('{'), e = cleaned.lastIndexOf('}');
    if (s === -1 || e === -1) throw new Error('Le modèle n’a pas renvoyé de JSON valide.');
    return JSON.parse(cleaned.slice(s, e + 1));
  }

  async function runWithStatus(label, fn) {
    UIState.busy = true;
    UIState.statusText = label;
    UIState.elapsedSec = 0;
    clearInterval(UIState.timerId);
    UIState.timerId = setInterval(() => {
      UIState.elapsedSec++;
      const el = Host.rootEl?.querySelector('#ai2-elapsed');
      if (el) el.textContent = `${UIState.elapsedSec}s`;
    }, 1000);
    render();
    try {
      await fn();
    } catch (err) {
      if (err.name === 'AbortError') Host.options.onToast?.('Génération annulée.', 'info');
      else Host.options.onToast?.(err.message || 'Erreur lors de l’appel IA.', 'error');
    } finally {
      clearInterval(UIState.timerId);
      UIState.abortCtrl = null;
      UIState.busy = false;
      UIState.statusText = '';
      render();
    }
  }

  function getEffectiveSource(textAreaVal) {
    const parts = [];
    if (UIState.attachedDoc && UIState.attachedDoc.kind === 'text' && UIState.attachedDoc.text) {
      parts.push(`[DOCUMENT : ${UIState.attachedDoc.name}]\n${UIState.attachedDoc.text.slice(0, 22000)}`);
    }
    if (textAreaVal && textAreaVal.trim()) parts.push(textAreaVal.trim().slice(0, 18000));
    const mediaAttachment = (UIState.attachedDoc && (UIState.attachedDoc.kind === 'pdf' || UIState.attachedDoc.kind === 'image'))
      ? UIState.attachedDoc
      : null;
    return { combinedText: parts.join('\n\n'), mediaAttachment };
  }

  // --- ACTIONS DES ATELIERS ---
  async function generateQcm(remediationMode = false) {
    const { combinedText, mediaAttachment } = remediationMode
      ? { combinedText: Bridges.getWeakQcmQuestionsText(), mediaAttachment: null }
      : getEffectiveSource(UIState.qcmSource);

    if (!mediaAttachment && combinedText.length < 25) {
      Host.options.onToast?.(remediationMode ? 'Aucune erreur QCM enregistrée pour le moment.' : 'Colle un cours ou attache un fichier (PDF, Word, Diapo, Image).', 'error');
      return;
    }

    await runWithStatus(remediationMode ? 'Création d’un QCM de remédiation ciblé…' : 'Génération de la banque QCM…', async () => {
      const prompt = `${remediationMode ? 'Voici des questions où l’étudiant a fait des erreurs. Crée de NOUVELLES questions variantes pour consolider exactement ces notions faibles.' : 'Crée un QCM universitaire rigoureux basé sur le cours fourni.'}
Paramètres :
- Nombre exact de questions : ${UIState.qcmCount}
- Difficulté : ${UIState.qcmDiff}
- Choix multiples possibles : ${UIState.qcmMulti ? 'Oui (1 à 3 bonnes réponses par question)' : 'Non (une seule bonne réponse exacte par question)'}
- Distracteurs réalistes / pièges d'examen : ${UIState.qcmTraps ? 'Oui, propositions crédibles' : 'Standard'}

Réponds UNIQUEMENT en JSON valide respectant STRICTEMENT ce format :
{
  "schema_version": "1.0",
  "banque": {
    "id": "banque_${Date.now().toString(36)}",
    "matiere": ${JSON.stringify(UIState.qcmSubject || 'Matière')},
    "titre": ${JSON.stringify(remediationMode ? 'Remédiation — Mes erreurs' : (UIState.qcmChapter || 'QCM IA'))}
  },
  "questions": [
    {
      "id": "q1",
      "chapitre": ${JSON.stringify(UIState.qcmChapter || 'Chapitre 1')},
      "difficulte": "facile",
      "enonce": "Question précise ?",
      "explication": "Explication pédagogique claire de la bonne réponse et des pièges.",
      "propositions": [
        { "id": "p1", "texte": "Option A", "correct": true },
        { "id": "p2", "texte": "Option B", "correct": false },
        { "id": "p3", "texte": "Option C", "correct": false },
        { "id": "p4", "texte": "Option D", "correct": false }
      ]
    }
  ]
}
${combinedText ? `\nCONTENU SOURCE :\n${combinedText}` : '\nAnalyse intégralement le document joint.'}`;

      const raw = await callLLM([
        { role: 'system', content: `Tu es un professeur d'université expert en évaluation. ${profilePromptLine()}` },
        { role: 'user', content: prompt }
      ], { jsonMode: true, attachment: mediaAttachment });

      const parsed = extractJson(raw);
      if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) throw new Error('Aucune question valide générée.');
      State.lastQcmBank = parsed;
      pushHistory('qcm', parsed.banque?.titre || 'QCM IA', `${parsed.questions.length} questions • ${parsed.banque?.matiere || ''}`, parsed);
      await Storage.save();
      Host.options.onUpdate?.(AIModule.getSummary());
      Host.options.onToast?.(`${parsed.questions.length} questions QCM prêtes !`, 'ok');
    });
  }

  async function generateStudioContent() {
    const { combinedText, mediaAttachment } = getEffectiveSource(UIState.studioSource);
    if (!mediaAttachment && combinedText.length < 25) {
      Host.options.onToast?.('Colle un cours ou attache un fichier en haut de la page.', 'error');
      return;
    }
    const fmt = UIState.studioFormat;
    await runWithStatus(fmt === 'flashcards' ? 'Génération des flashcards actives…' : 'Rédaction structurée en cours…', async () => {
      if (fmt === 'flashcards') {
        const raw = await callLLM([
          { role: 'system', content: `Tu es un expert en sciences cognitives et répétition espacée (FSRS). Crée des flashcards atomiques (1 concept précis = 1 carte). ${profilePromptLine()}` },
          { role: 'user', content: `Génère ${UIState.studioCount} flashcards en JSON strict :
{ "cards": [ { "question": "...", "answer": "...", "hint": "indice court optionnel", "tags": ["tag1"] } ] }
${combinedText ? `\nCOURS :\n${combinedText}` : '\nAnalyse le document joint.'}` }
        ], { jsonMode: true, attachment: mediaAttachment });

        const parsed = extractJson(raw);
        if (!Array.isArray(parsed.cards) || !parsed.cards.length) throw new Error('Aucune flashcard générée.');
        State.lastFlashcards = parsed.cards;
        UIState.fcIdx = 0;
        UIState.fcFlipped = false;
        pushHistory('flashcards', UIState.studioTitle || 'Flashcards IA', `${parsed.cards.length} cartes recto/verso`, parsed.cards);
      } else {
        const instructions = fmt === 'summary'
          ? 'Construis une fiche de synthèse ultra-visuelle en Markdown comprenant : 1) Un plan hiérarchique complet, 2) Un tableau comparatif des concepts clés, 3) Les définitions/formules à savoir par cœur, 4) Les 5 points qui tombent toujours aux partiels.'
          : fmt === 'feynman'
            ? 'Explique ce cours avec la méthode Feynman en Markdown : 1) Explication ultra-simple avec analogies concrètes, 2) Passage progressif au vocabulaire universitaire rigoureux, 3) Les 3 erreurs de compréhension les plus fréquentes, 4) Un mini auto-test de 3 questions ouvertes.'
            : 'Rédige une fiche de révision universitaire complète et structurée en Markdown (titres #, ##, ###, définitions en gras, citations > pour les théorèmes/articles clés, listes claires, pièges d’examen et résumé express final).';

        const md = await callLLM([
          { role: 'system', content: `Tu es un major de promo et pédagogue universitaire. ${profilePromptLine()}` },
          { role: 'user', content: `Titre : "${UIState.studioTitle || 'Fiche de révision'}".\n${instructions}\n${combinedText ? `\nCOURS :\n${combinedText}` : '\nAnalyse le document joint.'}` }
        ], { jsonMode: false, attachment: mediaAttachment });

        State.lastSheetTitle = UIState.studioTitle || 'Fiche de révision';
        State.lastSheetMd = md.trim();
        pushHistory('sheet', State.lastSheetTitle, `Fiche Markdown (${md.length} car.)`, { title: State.lastSheetTitle, md: State.lastSheetMd });
      }
      await Storage.save();
      Host.options.onUpdate?.(AIModule.getSummary());
      Host.options.onToast?.('Création terminée !', 'ok');
    });
  }

  async function generateStrategicPlan() {
    if (!UIState.planTopics.trim()) {
      Host.options.onToast?.('Renseigne tes matières ou clique sur « Importer UE & Lacunes ».', 'error');
      return;
    }
    await runWithStatus('Construction du rétro-planning interactif…', async () => {
      const todayIso = new Date().toISOString().slice(0, 10);
      const raw = await callLLM([
        { role: 'system', content: `Tu es un coach méthodologique universitaire expert en répétition espacée (J+1, J+3, J+7) et entrelacement. ${profilePromptLine()}` },
        { role: 'user', content: `Date d'aujourd'hui : ${todayIso}.
Date cible des partiels : ${UIState.planExamDate || 'Dans 14 jours'}.
Temps disponible / jour : ${UIState.planHoursPerDay} heures.
Matières, coefficients et lacunes :
${UIState.planTopics}

Retourne UNIQUEMENT un JSON valide :
{
  "title": "Rétro-planning Partiels",
  "strategy": "2 phrases résumant la stratégie de priorisation.",
  "tasks": [
    { "date": "YYYY-MM-DD", "dayLabel": "Jour 1", "subject": "Matière", "title": "Action concrète", "durationMin": 60, "priority": "haute | moyenne | revision" }
  ],
  "markdown": "Version Markdown complète et détaillée du planning jour par jour."
}
Génère entre 10 et 24 tâches concrètes bien réparties jusqu'à la date d'examen.` }
      ], { jsonMode: true, temperature: 0.45 });

      const parsed = extractJson(raw);
      const tasks = (Array.isArray(parsed.tasks) ? parsed.tasks : []).map(t => ({
        id: uid('tk'),
        date: t.date || todayIso,
        dayLabel: t.dayLabel || t.date || 'Session',
        subject: t.subject || 'Révision',
        title: t.title || 'Séance de travail',
        durationMin: Number(t.durationMin) || 45,
        priority: t.priority || 'moyenne',
        done: false
      }));

      State.activePlan = {
        title: parsed.title || 'Rétro-planning IA',
        strategy: parsed.strategy || '',
        examDate: UIState.planExamDate || '',
        generatedAt: new Date().toISOString(),
        tasks,
        markdown: parsed.markdown || tasks.map(t => `- **${t.dayLabel}** (${t.durationMin} min) — *${t.subject}* : ${t.title}`).join('\n')
      };
      pushHistory('plan', State.activePlan.title, `${tasks.length} séances planifiées`, State.activePlan);
      await Storage.save();
      Host.options.onUpdate?.(AIModule.getSummary());
      Host.options.onToast?.(`Planning interactif créé (${tasks.length} séances) !`, 'ok');
    });
  }

  async function sendTutorTurn(startNew = false) {
    const { combinedText, mediaAttachment } = getEffectiveSource(UIState.tutorContext);
    if (startNew) {
      if (!mediaAttachment && combinedText.length < 10) {
        Host.options.onToast?.('Indique un thème ou attache un cours pour démarrer.', 'error');
        return;
      }
      UIState.tutorMessages = [];
      UIState.tutorReportMd = '';
    } else {
      const txt = UIState.tutorInput.trim();
      if (!txt) return;
      const confLbl = UIState.tutorConfidence === 3 ? 'Sûr de moi' : UIState.tutorConfidence === 1 ? 'Hésitant' : 'Moyennement sûr';
      UIState.tutorMessages.push({ role: 'user', content: txt, confidence: confLbl });
      UIState.tutorInput = '';
    }

    const modePrompts = {
      socratic: 'Tu es un tuteur socratique universitaire. Pose UNE seule question précise à la fois. Évalue la réponse de l’étudiant, pointe les "illusions de savoir" (s’il se dit sûr mais se trompe), donne un indice ciblé si besoin, puis enchaîne.',
      oral: 'Tu es un examinateur de colle / examen oral universitaire. Pose des questions exigeantes, rebondis sur les imprécisions de vocabulaire, demande des définitions et des exemples précis.',
      feynman: 'Tu joues le rôle d’un étudiant curieux (Méthode Feynman). Demande à l’utilisateur de t’expliquer le concept simplement, puis pose des questions naïves mais pertinentes sur les zones floues.'
    };

    await runWithStatus('Le tuteur prépare sa réponse…', async () => {
      const sys = `${modePrompts[UIState.tutorMode]} ${profilePromptLine()} Limite chaque réponse à 8-10 lignes maximum.\n${combinedText ? `\nCOURS DE RÉFÉRENCE :\n${combinedText.slice(0, 14000)}` : '\nAppuie-toi sur le document joint.'}`;
      const historyMsgs = UIState.tutorMessages.length === 0
        ? [{ role: 'user', content: 'Démarre la séance maintenant avec ta première question.' }]
        : UIState.tutorMessages.map(m => ({ role: m.role, content: m.confidence ? `[Confiance déclarée : ${m.confidence}]\n${m.content}` : m.content }));

      const reply = await callLLM([{ role: 'system', content: sys }, ...historyMsgs], {
        jsonMode: false,
        temperature: 0.6,
        attachment: UIState.tutorMessages.length <= 1 ? mediaAttachment : null
      });
      UIState.tutorMessages.push({ role: 'assistant', content: reply.trim() });

      if (UIState.tutorVoiceOut && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(reply.replace(/[#*_`]/g, ''));
          u.lang = 'fr-FR';
          window.speechSynthesis.speak(u);
        } catch {}
      }
    });
  }

  async function generateTutorReport() {
    if (UIState.tutorMessages.length < 2) { Host.options.onToast?.('Fais au moins un échange avant le bilan.', 'info'); return; }
    await runWithStatus('Rédaction du bilan de séance…', async () => {
      const transcript = UIState.tutorMessages.map(m => `${m.role === 'user' ? 'ÉTUDIANT' : 'TUTEUR'}${m.confidence ? ` (${m.confidence})` : ''} : ${m.content}`).join('\n\n');
      const md = await callLLM([
        { role: 'system', content: `Tu es un examinateur universitaire. Rédige un bilan pédagogique en Markdown (Note estimée /20, Notions maîtrisées, Illusions de savoir détectées, Points à retravailler). ${profilePromptLine()}` },
        { role: 'user', content: `Transcription :\n\n${transcript}` }
      ], { jsonMode: false, temperature: 0.35 });
      UIState.tutorReportMd = md.trim();
      pushHistory('sheet', 'Bilan Tuteur Oral', `Séance de ${UIState.tutorMessages.length} échanges`, { title: 'Bilan_Tuteur_Oral', md: UIState.tutorReportMd });
      await Storage.save();
    });
  }

  async function evaluateEssay() {
    if (UIState.essayText.trim().length < 40) {
      Host.options.onToast?.('Écris ou colle au moins quelques lignes à corriger.', 'error');
      return;
    }
    const { combinedText, mediaAttachment } = getEffectiveSource('');
    await runWithStatus('Correction approfondie de ta copie…', async () => {
      const raw = await callLLM([
        { role: 'system', content: `Tu es un correcteur universitaire rigoureux et constructif. ${profilePromptLine()}` },
        { role: 'user', content: `Type d'exercice : ${UIState.essayType}
Sujet : ${UIState.essayPrompt || '(Non précisé)'}
${combinedText ? `Cours de référence :\n${combinedText.slice(0, 12000)}\n` : ''}
COPIE DE L'ÉTUDIANT :
${UIState.essayText.slice(0, 15000)}

Retourne UNIQUEMENT un JSON valide :
{
  "grade": 13.5,
  "verdict": "Appréciation globale en 2 phrases.",
  "criteria": [
    { "name": "Structure & Problématique", "score": 14, "comment": "..." },
    { "name": "Maîtrise du cours & Notions", "score": 13, "comment": "..." },
    { "name": "Argumentation & Exemples", "score": 13, "comment": "..." },
    { "name": "Expression & Clarté", "score": 15, "comment": "..." }
  ],
  "strengths": ["Point fort 1", "Point fort 2"],
  "gaps": ["Erreur ou oubli 1", "Erreur ou oubli 2"],
  "rewriteSuggestion": "Exemple concret de reformulation améliorée ou de plan corrigé en Markdown."
}` }
      ], { jsonMode: true, temperature: 0.3, attachment: mediaAttachment });

      const parsed = extractJson(raw);
      State.lastEssayReview = { ...parsed, type: UIState.essayType, prompt: UIState.essayPrompt, createdAt: new Date().toISOString() };
      pushHistory('essay', `${UIState.essayType} — ${parsed.grade ?? '?'}/20`, UIState.essayPrompt || 'Correction de rédaction', State.lastEssayReview);
      await Storage.save();
      Host.options.onUpdate?.(AIModule.getSummary());
      Host.options.onToast?.(`Copie corrigée : ${parsed.grade ?? '—'}/20`, 'ok');
    });
  }

  function exportPlanToIcs(plan) {
    if (!plan || !plan.tasks?.length) return;
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Centralstud//AI Planner//FR'];
    plan.tasks.forEach((t, i) => {
      const d = (t.date || new Date().toISOString().slice(0, 10)).replace(/-/g, '');
      const startH = 18;
      const endMin = startH * 60 + (Number(t.durationMin) || 45);
      const eh = String(Math.min(23, Math.floor(endMin / 60))).padStart(2, '0');
      const em = String(endMin % 60).padStart(2, '0');
      lines.push('BEGIN:VEVENT', `UID:centralstud-ai-${i}-${Date.now()}@centralstud`, `DTSTART:${d}T180000`, `DTEND:${d}T${eh}${em}00`, `SUMMARY:[Révision] ${t.subject} — ${t.title}`, 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    downloadFile('planning-revisions-centralstud.ics', lines.join('\r\n'), 'text/calendar;charset=utf-8');
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  }

  // --- RENDU ---
  function renderSourceBar() {
    const doc = UIState.attachedDoc;
    const provMeta = PROVIDERS[LocalConfig.provider] || PROVIDERS.gemini;
    const files = UIState.coursesMeta.files || [];

    return `
      <div class="ai2-docbar" id="ai2-docbar">
        <div class="ai2-btw">
          <div>
            <div style="font-weight:700;font-size:0.86rem;margin-bottom:0.2rem;">
              Document source actif (partagé entre QCM, Fiches, Tuteur & Correcteur)
            </div>
            ${doc ? `
              <div class="ai2-row" style="margin-top:0.35rem;">
                <span class="ai2-docchip">
                  <span>${doc.kind === 'pdf' ? '📄 PDF' : doc.kind === 'image' ? '🖼️ IMG' : '📝 TEXTE'}</span>
                  <span>${esc(doc.name)}</span>
                  <span style="opacity:0.7;font-weight:500;">(${doc.kind === 'text' ? `${doc.text.length} car.` : fmtSize(doc.size)})</span>
                </span>
                ${doc.kind === 'pdf' && !provMeta.supportsPdf ? `<span class="ai2-badge ai2-b-warn">Passe sur Gemini ou Claude pour lire ce PDF</span>` : ''}
                <button type="button" class="ai2-btn ai2-btn-err ai2-btn-sm" id="ai2-clear-doc">✕ Retirer</button>
              </div>
            ` : `
              <div class="ai2-mut">Glisse ici un <strong>PDF, Word (.docx), PowerPoint (.pptx), Image, Markdown ou TXT</strong>, ou choisis un cours de ta bibliothèque.</div>
            `}
          </div>
          <div class="ai2-row">
            ${files.length > 0 ? `
              <select class="ai2-sel" id="ai2-pick-course" style="width:auto;max-width:240px;min-height:32px;font-size:0.79rem;">
                <option value="">📚 Depuis Matières & Cours…</option>
                ${files.map(f => `<option value="${esc(f.id)}">[.${esc(f.ext || 'doc')}] ${esc(f.name)}</option>`).join('')}
              </select>
            ` : ''}
            <label class="ai2-btn ai2-btn-sm">
              + Charger un fichier
              <input type="file" id="ai2-file-in" accept=".pdf,.docx,.pptx,.odt,.odp,.md,.txt,.csv,.png,.jpg,.jpeg,.webp" class="ai2-hide">
            </label>
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    if (!Host.mounted || !Host.rootEl) return;
    const ready = isReadyToGenerate();
    const provInfo = PROVIDERS[LocalConfig.provider] || PROVIDERS.gemini;
    const showCfg = UIState.showSettings || !ready;
    const detected = UIState.detectedModels;

    const statusBadge = UIState.detectingModels
      ? `<span class="ai2-badge ai2-b-info">⏳ Détection des modèles…</span>`
      : ready
        ? `<span class="ai2-badge ai2-b-ok">● ${esc(LocalConfig.model)}</span>`
        : hasCredentials()
          ? `<span class="ai2-badge ai2-b-err">Aucun modèle détecté</span>`
          : `<span class="ai2-badge ai2-b-warn">Clé API requise</span>`;

    let html = `
      <div class="ai2-card" style="padding:0.8rem 1rem;">
        <div class="ai2-btw">
          <div class="ai2-nav">
            <button type="button" class="${UIState.tab === 'qcm' ? 'active' : ''}" data-t="qcm">QCM</button>
            <button type="button" class="${UIState.tab === 'studio' ? 'active' : ''}" data-t="studio">Fiches & Flashcards</button>
            <button type="button" class="${UIState.tab === 'plan' ? 'active' : ''}" data-t="plan">Planning IA</button>
            <button type="button" class="${UIState.tab === 'tutor' ? 'active' : ''}" data-t="tutor">Tuteur & Oral</button>
            <button type="button" class="${UIState.tab === 'essay' ? 'active' : ''}" data-t="essay">Correcteur</button>
            <button type="button" class="${UIState.tab === 'history' ? 'active' : ''}" data-t="history">Historique (${State.history.length})</button>
          </div>
          <div class="ai2-row">
            ${statusBadge}
            <button type="button" class="ai2-btn ai2-btn-sm" id="ai2-toggle-cfg">${showCfg ? 'Masquer config' : '⚙ Config IA'}</button>
          </div>
        </div>
      </div>
    `;

    if (UIState.busy) {
      html += `
        <div class="ai2-busybar">
          <div class="ai2-row">
            <strong>⏳ ${esc(UIState.statusText || 'Génération en cours…')}</strong>
            <span class="ai2-badge ai2-b-info" id="ai2-elapsed">${UIState.elapsedSec}s</span>
          </div>
          <button type="button" class="ai2-btn ai2-btn-err ai2-btn-sm" id="ai2-abort">⏹ Arrêter</button>
        </div>
      `;
    }

    if (showCfg) {
      html += `
        <div class="ai2-card">
          <div class="ai2-btw" style="margin-bottom:0.8rem;">
            <div>
              <strong style="font-size:0.96rem;">Configuration IA (Auto-détection directe sur ta clé API)</strong>
              <div class="ai2-mut">Colle ta clé API : Centralstud détecte automatiquement et affiche <strong>uniquement les modèles réellement disponibles</strong> sur ton compte.</div>
            </div>
            <a href="${esc(provInfo.helpUrl)}" target="_blank" rel="noopener noreferrer" class="ai2-btn ai2-btn-sm">Obtenir une clé ↗</a>
          </div>
          <div class="ai2-g3" style="margin-bottom:0.75rem;">
            <div>
              <label class="ai2-lbl">1. Fournisseur</label>
              <select class="ai2-sel" id="ai2-prov">
                ${Object.entries(PROVIDERS).map(([k, v]) => `<option value="${k}" ${k === LocalConfig.provider ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="ai2-lbl">2. ${LocalConfig.provider === 'ollama' ? 'URL Ollama / LM Studio' : 'Clé API (privée, 100 % locale)'}</label>
              ${LocalConfig.provider === 'ollama'
                ? `<input type="url" class="ai2-in" id="ai2-ollama-url" value="${esc(LocalConfig.ollamaUrl)}" placeholder="http://localhost:11434">`
                : `<input type="password" class="ai2-in" id="ai2-key" value="${esc(LocalConfig.apiKey)}" placeholder="${esc(provInfo.keyHint)}">`}
            </div>
            <div>
              <label class="ai2-lbl">
                3. Modèle disponible
                ${detected.length > 0 ? `<span style="color:#6ee7b7;font-weight:700;">(${detected.length} détecté${detected.length > 1 ? 's' : ''})</span>` : ''}
              </label>
              <select class="ai2-sel" id="ai2-model" ${detected.length === 0 || UIState.detectingModels ? 'disabled' : ''}>
                ${UIState.detectingModels
                  ? `<option value="">⏳ Détection des modèles en cours…</option>`
                  : detected.length === 0
                    ? `<option value="">${hasCredentials() ? 'Aucun modèle détecté — clique sur Actualiser' : 'Entre ta clé API pour détecter tes modèles…'}</option>`
                    : detected.map(m => `<option value="${esc(m.id)}" ${m.id === LocalConfig.model ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}
              </select>
            </div>
          </div>

          ${UIState.detectError ? `
            <div style="margin-bottom:0.75rem;padding:0.55rem 0.8rem;border-radius:10px;background:rgba(244,63,94,0.12);border:1px solid rgba(251,113,133,0.38);color:#fda4af;font-size:0.82rem;">
              ⚠ ${esc(UIState.detectError)}
            </div>
          ` : ''}

          <div class="ai2-g3" style="margin-bottom:0.85rem;">
            <div>
              <label class="ai2-lbl">Niveau d'études</label>
              <select class="ai2-sel" id="ai2-level">
                ${LEVELS.map(l => `<option value="${esc(l.id)}" ${l.id === LocalConfig.level ? 'selected' : ''}>${esc(l.label)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="ai2-lbl">Filière / Spécialité (optionnel)</label>
              <input type="text" class="ai2-in" id="ai2-major" value="${esc(LocalConfig.major)}" placeholder="Ex : Éco-Gestion, Droit, Médecine, Info…">
            </div>
            <div>
              <label class="ai2-lbl">Créativité / Rigueur (${LocalConfig.temperature})</label>
              <input type="range" min="0.1" max="0.9" step="0.05" id="ai2-temp" value="${LocalConfig.temperature}" style="width:100%;margin-top:8px;">
            </div>
          </div>
          <div class="ai2-row">
            <button type="button" class="ai2-btn ai2-btn-ok ai2-btn-sm" id="ai2-detect-btn" ${UIState.detectingModels ? 'disabled' : ''}>
              ${UIState.detectingModels ? '⏳ Détection…' : '↻ Détecter les modèles de ma clé'}
            </button>
            <button type="button" class="ai2-btn ai2-btn-pri ai2-btn-sm" id="ai2-save-cfg" ${!ready ? 'disabled' : ''}>Valider et fermer</button>
            <button type="button" class="ai2-btn ai2-btn-sm" id="ai2-test-cfg" ${UIState.busy || !ready ? 'disabled' : ''}>Tester ce modèle</button>
            ${LocalConfig.apiKey ? `<button type="button" class="ai2-btn ai2-btn-err ai2-btn-sm" id="ai2-wipe-key">Effacer la clé</button>` : ''}
          </div>
        </div>
      `;
    }

    if (['qcm', 'studio', 'tutor', 'essay'].includes(UIState.tab)) {
      html += renderSourceBar();
    }

    // --- ATELIER 1 : QCM ---
    if (UIState.tab === 'qcm') {
      const bank = State.lastQcmBank;
      html += `
        <div class="ai2-card">
          <div class="ai2-btw" style="margin-bottom:0.75rem;">
            <strong style="font-size:0.98rem;">Générateur de QCM d'examen</strong>
            <button type="button" class="ai2-btn ai2-btn-warn ai2-btn-sm" id="ai2-qcm-rem" ${UIState.busy || !ready ? 'disabled' : ''}>🎯 Générer depuis mes erreurs QCM</button>
          </div>
          <div class="ai2-g4" style="margin-bottom:0.75rem;">
            <div><label class="ai2-lbl">Matière</label><input type="text" class="ai2-in" id="ai2-q-sub" value="${esc(UIState.qcmSubject)}"></div>
            <div><label class="ai2-lbl">Chapitre / Titre</label><input type="text" class="ai2-in" id="ai2-q-chap" value="${esc(UIState.qcmChapter)}"></div>
            <div><label class="ai2-lbl">Nb questions</label><input type="number" min="3" max="30" class="ai2-in" id="ai2-q-cnt" value="${UIState.qcmCount}"></div>
            <div>
              <label class="ai2-lbl">Difficulté</label>
              <select class="ai2-sel" id="ai2-q-diff">
                <option value="facile" ${UIState.qcmDiff === 'facile' ? 'selected' : ''}>Facile (Découverte)</option>
                <option value="mixte" ${UIState.qcmDiff === 'mixte' ? 'selected' : ''}>Mixte</option>
                <option value="difficile" ${UIState.qcmDiff === 'difficile' ? 'selected' : ''}>Partiel / Piégeux</option>
              </select>
            </div>
          </div>
          <div class="ai2-row" style="margin-bottom:0.75rem;gap:1.1rem;">
            <label style="font-size:0.83rem;display:flex;align-items:center;gap:0.4rem;cursor:pointer;">
              <input type="checkbox" id="ai2-q-multi" ${UIState.qcmMulti ? 'checked' : ''}> Plusieurs bonnes réponses possibles
            </label>
            <label style="font-size:0.83rem;display:flex;align-items:center;gap:0.4rem;cursor:pointer;">
              <input type="checkbox" id="ai2-q-traps" ${UIState.qcmTraps ? 'checked' : ''}> Inclure des pièges classiques d'examen
            </label>
          </div>
          <label class="ai2-lbl">Texte du cours (optionnel si tu as chargé un PDF / Word / Diapo au-dessus)</label>
          <textarea class="ai2-ta" id="ai2-q-src" placeholder="Colle un passage de cours ou des notes complémentaires…">${esc(UIState.qcmSource)}</textarea>
          <div class="ai2-btw" style="margin-top:0.8rem;">
            <span class="ai2-mut">Tu pourras injecter la banque directement dans QCM & Examens.</span>
            <button type="button" class="ai2-btn ai2-btn-pri" id="ai2-q-run" ${UIState.busy || !ready ? 'disabled' : ''}>✦ Générer les ${UIState.qcmCount} questions</button>
          </div>
        </div>
      `;

      if (bank && Array.isArray(bank.questions)) {
        html += `
          <div class="ai2-card">
            <div class="ai2-btw" style="margin-bottom:0.9rem;">
              <div>
                <strong>${esc(bank.banque?.titre || 'QCM généré')}</strong>
                <span class="ai2-badge ai2-b-info" style="margin-left:0.4rem;">${bank.questions.length} questions</span>
              </div>
              <div class="ai2-row">
                <button type="button" class="ai2-btn ai2-btn-ok ai2-btn-sm" id="ai2-q-inject">⚡ Envoyer dans QCM & Examens</button>
                <button type="button" class="ai2-btn ai2-btn-sm" id="ai2-q-dl">⬇ Télécharger .json</button>
              </div>
            </div>
            ${bank.questions.map((q, i) => `
              <div class="ai2-qcard">
                <div class="ai2-btw" style="margin-bottom:0.35rem;">
                  <div style="font-weight:700;font-size:0.9rem;">${i + 1}. ${esc(q.enonce)}</div>
                  <button type="button" class="ai2-btn ai2-btn-sm" data-del-q="${i}" title="Retirer cette question">✕</button>
                </div>
                ${(q.propositions || []).map(p => `<div class="ai2-prop ${p.correct ? 'ok' : ''}">${p.correct ? '✓ ' : '• '}${esc(p.texte)}</div>`).join('')}
                ${q.explication ? `<div class="ai2-mut" style="margin-top:0.45rem;font-size:0.8rem;">💡 ${esc(q.explication)}</div>` : ''}
              </div>
            `).join('')}
          </div>
        `;
      }
    }

    // --- ATELIER 2 : FICHES & FLASHCARDS ---
    else if (UIState.tab === 'studio') {
      const subs = UIState.coursesMeta.subjects || [];
      const chaps = (UIState.coursesMeta.chapters || []).filter(c => c.subjectId === UIState.studioSaveSubId);

      html += `
        <div class="ai2-card">
          <div class="ai2-g3" style="margin-bottom:0.75rem;">
            <div>
              <label class="ai2-lbl">Format à générer</label>
              <select class="ai2-sel" id="ai2-s-fmt">
                <option value="sheet" ${UIState.studioFormat === 'sheet' ? 'selected' : ''}>Fiche de révision complète (Markdown)</option>
                <option value="flashcards" ${UIState.studioFormat === 'flashcards' ? 'selected' : ''}>Flashcards interactives (Anki / FSRS)</option>
                <option value="summary" ${UIState.studioFormat === 'summary' ? 'selected' : ''}>Synthèse & Tableau comparatif</option>
                <option value="feynman" ${UIState.studioFormat === 'feynman' ? 'selected' : ''}>Explication Méthode Feynman</option>
              </select>
            </div>
            <div><label class="ai2-lbl">Titre du document</label><input type="text" class="ai2-in" id="ai2-s-title" value="${esc(UIState.studioTitle)}"></div>
            ${UIState.studioFormat === 'flashcards'
              ? `<div><label class="ai2-lbl">Nombre de cartes</label><input type="number" min="4" max="35" class="ai2-in" id="ai2-s-cnt" value="${UIState.studioCount}"></div>`
              : `<div style="display:flex;align-items:flex-end;"><span class="ai2-mut">Rendu visuel + sauvegarde directe dans ta matière.</span></div>`}
          </div>
          <label class="ai2-lbl">Texte du cours (optionnel si document attaché en haut)</label>
          <textarea class="ai2-ta" id="ai2-s-src" placeholder="Colle ton cours ou laisse vide si tu utilises le fichier chargé au-dessus…">${esc(UIState.studioSource)}</textarea>
          <div class="ai2-btw" style="margin-top:0.8rem;">
            <span class="ai2-mut">Adapté automatiquement au niveau <strong>${esc(LocalConfig.level)}</strong>.</span>
            <button type="button" class="ai2-btn ai2-btn-pri" id="ai2-s-run" ${UIState.busy || !ready ? 'disabled' : ''}>✦ Générer</button>
          </div>
        </div>
      `;

      if (UIState.studioFormat === 'flashcards' && Array.isArray(State.lastFlashcards) && State.lastFlashcards.length > 0) {
        const cards = State.lastFlashcards;
        const idx = Math.max(0, Math.min(cards.length - 1, UIState.fcIdx));
        const cur = cards[idx];
        html += `
          <div class="ai2-card">
            <div class="ai2-btw" style="margin-bottom:0.8rem;">
              <strong>Paquet généré (${cards.length} cartes) — Clique sur la carte pour la retourner</strong>
              <div class="ai2-row">
                <button type="button" class="ai2-btn ai2-btn-ok ai2-btn-sm" id="ai2-fc-csv">⬇ CSV Anki</button>
                <button type="button" class="ai2-btn ai2-btn-sm" id="ai2-fc-json">⬇ JSON</button>
              </div>
            </div>
            <div class="ai2-fc-stage ${UIState.fcFlipped ? 'flipped' : ''}" id="ai2-fc-card">
              <span class="ai2-badge ${UIState.fcFlipped ? 'ai2-b-ok' : 'ai2-b-info'}" style="margin-bottom:0.75rem;">
                ${UIState.fcFlipped ? 'RÉPONSE' : `QUESTION ${idx + 1} / ${cards.length}`}
              </span>
              <div style="font-size:1.12rem;font-weight:700;max-width:680px;line-height:1.5;">
                ${esc(UIState.fcFlipped ? cur.answer : cur.question)}
              </div>
              ${!UIState.fcFlipped && cur.hint ? `<div class="ai2-mut" style="margin-top:0.7rem;">Indice : ${esc(cur.hint)}</div>` : ''}
            </div>
            <div class="ai2-btw">
              <button type="button" class="ai2-btn ai2-btn-sm" id="ai2-fc-prev" ${idx <= 0 ? 'disabled' : ''}>← Précédente</button>
              <button type="button" class="ai2-btn ai2-btn-pri ai2-btn-sm" id="ai2-fc-flip">↻ Retourner</button>
              <button type="button" class="ai2-btn ai2-btn-sm" id="ai2-fc-next" ${idx >= cards.length - 1 ? 'disabled' : ''}>Suivante →</button>
            </div>
          </div>
        `;
      } else if (UIState.studioFormat !== 'flashcards' && State.lastSheetMd) {
        html += `
          <div class="ai2-card">
            <div class="ai2-btw" style="margin-bottom:0.75rem;">
              <strong>${esc(State.lastSheetTitle || 'Fiche générée')}</strong>
              <div class="ai2-row">
                <button type="button" class="ai2-btn ai2-btn-sm" id="ai2-s-raw">${UIState.studioRawMd ? 'Voir rendu' : 'Code MD'}</button>
                <button type="button" class="ai2-btn ai2-btn-sm" id="ai2-s-copy">Copier</button>
                <button type="button" class="ai2-btn ai2-btn-sm" id="ai2-s-dl">⬇ .md</button>
              </div>
            </div>
            <div class="ai2-row" style="margin-bottom:0.8rem;padding:0.6rem 0.75rem;border-radius:11px;background:var(--a-alt);border:1px solid var(--a-bd);">
              <span class="ai2-mut">Enregistrer dans Cours :</span>
              <select class="ai2-sel" id="ai2-save-sub" style="width:auto;min-height:30px;font-size:0.79rem;">
                <option value="">Non classé</option>
                ${subs.map(s => `<option value="${esc(s.id)}" ${s.id === UIState.studioSaveSubId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
              </select>
              ${chaps.length > 0 ? `
                <select class="ai2-sel" id="ai2-save-ch" style="width:auto;min-height:30px;font-size:0.79rem;">
                  <option value="">Racine matière</option>
                  ${chaps.map(c => `<option value="${esc(c.id)}" ${c.id === UIState.studioSaveChId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                </select>
              ` : ''}
              <button type="button" class="ai2-btn ai2-btn-ok ai2-btn-sm" id="ai2-s-save" style="margin-left:auto;">💾 Sauvegarder dans Matières & Cours</button>
            </div>
            ${UIState.studioRawMd
              ? `<textarea class="ai2-ta" style="min-height:380px;font-family:ui-monospace,monospace;" readonly>${esc(State.lastSheetMd)}</textarea>`
              : `<div class="ai2-md">${renderMarkdown(State.lastSheetMd)}</div>`}
          </div>
        `;
      }
    }

    // --- ATELIER 3 : PLANNING INTERACTIF ---
    else if (UIState.tab === 'plan') {
      const plan = State.activePlan;
      html += `
        <div class="ai2-card">
          <div class="ai2-btw" style="margin-bottom:0.75rem;">
            <strong style="font-size:0.98rem;">Rétro-Planning Stratégique (Entrelacement + Répétition Espacée)</strong>
            <button type="button" class="ai2-btn ai2-btn-ok ai2-btn-sm" id="ai2-p-import">⚡ Importer UE, Lacunes QCM & EDT</button>
          </div>
          <div class="ai2-g2" style="margin-bottom:0.75rem;">
            <div><label class="ai2-lbl">Date des examens / partiels</label><input type="date" class="ai2-in" id="ai2-p-date" value="${esc(UIState.planExamDate)}"></div>
            <div><label class="ai2-lbl">Budget travail / jour (heures)</label><input type="number" min="0.5" max="12" step="0.5" class="ai2-in" id="ai2-p-hrs" value="${UIState.planHoursPerDay}"></div>
          </div>
          <label class="ai2-lbl">Matières, coefficients, moyennes et chapitres à prioriser</label>
          <textarea class="ai2-ta" id="ai2-p-topics" placeholder="Clique sur « Importer UE & Lacunes » ci-dessus ou liste tes matières…">${esc(UIState.planTopics)}</textarea>
          <div class="ai2-btw" style="margin-top:0.8rem;">
            <span class="ai2-mut">Génère une check-list interactive exportable dans ton agenda (.ics).</span>
            <button type="button" class="ai2-btn ai2-btn-pri" id="ai2-p-run" ${UIState.busy || !ready ? 'disabled' : ''}>✦ Construire mon planning</button>
          </div>
        </div>
      `;

      if (plan) {
        const doneCnt = (plan.tasks || []).filter(t => t.done).length;
        const totCnt = (plan.tasks || []).length;
        const pct = totCnt > 0 ? Math.round((doneCnt / totCnt) * 100) : 0;
        html += `
          <div class="ai2-card">
            <div class="ai2-btw" style="margin-bottom:0.6rem;">
              <div>
                <strong>${esc(plan.title)}</strong>
                ${plan.strategy ? `<div class="ai2-mut" style="margin-top:2px;">${esc(plan.strategy)}</div>` : ''}
              </div>
              <div class="ai2-row">
                <button type="button" class="ai2-btn ai2-btn-sm" id="ai2-p-view">${UIState.planShowMd ? 'Vue Check-list' : 'Vue Détaillée MD'}</button>
                <button type="button" class="ai2-btn ai2-btn-sm" id="ai2-p-ics">📅 Export .ics</button>
                <button type="button" class="ai2-btn ai2-btn-ok ai2-btn-sm" id="ai2-p-save">💾 Enregistrer en cours</button>
              </div>
            </div>
            ${totCnt > 0 ? `
              <div style="margin-bottom:0.9rem;">
                <div class="ai2-btw"><span class="ai2-mut">Avancement du planning</span><strong>${doneCnt} / ${totCnt} séances (${pct} %)</strong></div>
                <div class="ai2-bar"><div class="ai2-bar-in" style="width:${pct}%;"></div></div>
              </div>
            ` : ''}
            ${UIState.planShowMd || totCnt === 0
              ? `<div class="ai2-md">${renderMarkdown(plan.markdown)}</div>`
              : plan.tasks.map(t => `
                  <div class="ai2-task ${t.done ? 'done' : ''}">
                    <input type="checkbox" data-toggle-tk="${esc(t.id)}" ${t.done ? 'checked' : ''} style="margin-top:4px;cursor:pointer;">
                    <div style="flex:1;">
                      <div class="ai2-row" style="gap:0.4rem;">
                        <span class="ai2-badge ai2-b-info">${esc(t.dayLabel)}</span>
                        <span class="ai2-badge ${t.priority === 'haute' ? 'ai2-b-err' : 'ai2-b-neu'}">${esc(t.subject)}</span>
                        <span class="ai2-mut" style="font-size:0.75rem;">⏱ ${t.durationMin} min</span>
                      </div>
                      <div style="font-weight:600;font-size:0.88rem;margin-top:0.25rem;">${esc(t.title)}</div>
                    </div>
                  </div>
                `).join('')}
          </div>
        `;
      }
    }

    // --- ATELIER 4 : TUTEUR SOCRATIQUE & ORAL ---
    else if (UIState.tab === 'tutor') {
      const hasSpeech = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
      html += `
        <div class="ai2-card">
          <div class="ai2-btw" style="margin-bottom:0.7rem;">
            <div class="ai2-row">
              <strong style="font-size:0.96rem;">Mode :</strong>
              <select class="ai2-sel" id="ai2-tu-mode" style="width:auto;min-height:32px;">
                <option value="socratic" ${UIState.tutorMode === 'socratic' ? 'selected' : ''}>Tuteur Socratique (Guidé)</option>
                <option value="oral" ${UIState.tutorMode === 'oral' ? 'selected' : ''}>Examinateur Oral / Colle</option>
                <option value="feynman" ${UIState.tutorMode === 'feynman' ? 'selected' : ''}>Méthode Feynman (J'explique)</option>
              </select>
              <label style="font-size:0.8rem;display:flex;align-items:center;gap:0.35rem;cursor:pointer;">
                <input type="checkbox" id="ai2-tu-tts" ${UIState.tutorVoiceOut ? 'checked' : ''}> 🔊 Lire les questions
              </label>
            </div>
            <div class="ai2-row">
              <button type="button" class="ai2-btn ai2-btn-pri ai2-btn-sm" id="ai2-tu-start" ${UIState.busy || !ready ? 'disabled' : ''}>▶ Nouvelle séance</button>
              <button type="button" class="ai2-btn ai2-btn-ok ai2-btn-sm" id="ai2-tu-report" ${UIState.busy || !ready || UIState.tutorMessages.length < 2 ? 'disabled' : ''}>📋 Bilan & Note</button>
            </div>
          </div>

          <textarea class="ai2-ta" id="ai2-tu-ctx" style="min-height:76px;margin-bottom:0.8rem;" placeholder="Thème à réviser (ou laisse vide si un document PDF/Word/Diapo est chargé au-dessus)…">${esc(UIState.tutorContext)}</textarea>

          <div class="ai2-chat" id="ai2-chat-scroll">
            ${UIState.tutorMessages.length === 0
              ? `<div class="ai2-mut" style="margin:auto;text-align:center;">Clique sur <strong>▶ Nouvelle séance</strong> pour commencer l'interrogation.</div>`
              : UIState.tutorMessages.map(m => `
                  <div class="ai2-msg ${m.role}">
                    ${m.confidence ? `<div style="font-size:0.7rem;opacity:0.8;margin-bottom:4px;">Confiance : ${esc(m.confidence)}</div>` : ''}
                    ${esc(m.content)}
                  </div>
                `).join('')}
          </div>

          <div class="ai2-row" style="margin-bottom:0.55rem;">
            <span class="ai2-mut">Ma certitude avant de répondre :</span>
            ${[[1, '😕 Hésitant'], [2, '🤔 Moyen'], [3, '😎 Sûr de moi']].map(([v, l]) => `
              <button type="button" class="ai2-btn ai2-btn-sm ${UIState.tutorConfidence === v ? 'ai2-btn-pri' : ''}" data-conf="${v}">${l}</button>
            `).join('')}
          </div>

          <div class="ai2-row" style="flex-wrap:nowrap;">
            ${hasSpeech ? `<button type="button" class="ai2-btn ${UIState.tutorListening ? 'ai2-btn-err' : ''}" id="ai2-tu-mic" title="Répondre à l'oral">${UIState.tutorListening ? '⏹ Stop' : '🎤'}</button>` : ''}
            <input type="text" class="ai2-in" id="ai2-tu-in" placeholder="Ta réponse (ou utilise le micro 🎤)…" value="${esc(UIState.tutorInput)}" ${UIState.busy || !ready ? 'disabled' : ''}>
            <button type="button" class="ai2-btn ai2-btn-pri" id="ai2-tu-send" ${UIState.busy || !ready ? 'disabled' : ''}>Envoyer</button>
          </div>
        </div>
      `;

      if (UIState.tutorReportMd) {
        html += `
          <div class="ai2-card">
            <div class="ai2-btw" style="margin-bottom:0.65rem;">
              <strong>Bilan de la séance</strong>
              <button type="button" class="ai2-btn ai2-btn-ok ai2-btn-sm" id="ai2-tu-save-rep">💾 Sauvegarder dans Cours</button>
            </div>
            <div class="ai2-md">${renderMarkdown(UIState.tutorReportMd)}</div>
          </div>
        `;
      }
    }

    // --- ATELIER 5 : CORRECTEUR DE RÉDACTION ---
    else if (UIState.tab === 'essay') {
      const rev = State.lastEssayReview;
      html += `
        <div class="ai2-card">
          <strong style="font-size:0.98rem;display:block;margin-bottom:0.75rem;">Correcteur de Dissertation, Cas pratique & Rédaction</strong>
          <div class="ai2-g2" style="margin-bottom:0.75rem;">
            <div>
              <label class="ai2-lbl">Type d'exercice</label>
              <select class="ai2-sel" id="ai2-e-type">
                ${['Dissertation', 'Cas pratique', 'Commentaire de texte / arrêt', 'Démonstration', 'Question de cours'].map(x => `<option value="${x}" ${UIState.essayType === x ? 'selected' : ''}>${x}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="ai2-lbl">Énoncé du sujet</label>
              <input type="text" class="ai2-in" id="ai2-e-prompt" value="${esc(UIState.essayPrompt)}" placeholder="Ex : L'inflation est-elle toujours un phénomène monétaire ?">
            </div>
          </div>
          <label class="ai2-lbl">Ta copie, ton introduction ou ton plan détaillé</label>
          <textarea class="ai2-ta" id="ai2-e-text" style="min-height:175px;" placeholder="Rédige ou colle ta réponse ici…">${esc(UIState.essayText)}</textarea>
          <div class="ai2-btw" style="margin-top:0.8rem;">
            <span class="ai2-mut">${UIState.essayText.trim().split(/\s+/).filter(Boolean).length} mots</span>
            <button type="button" class="ai2-btn ai2-btn-pri" id="ai2-e-run" ${UIState.busy || !ready ? 'disabled' : ''}>✦ Corriger ma copie</button>
          </div>
        </div>
      `;

      if (rev) {
        const g = Number(rev.grade);
        const col = g >= 14 ? '#34d399' : g >= 10 ? '#38bdf8' : '#fb7185';
        html += `
          <div class="ai2-card">
            <div class="ai2-btw" style="margin-bottom:0.9rem;">
              <div>
                <strong style="font-size:1.05rem;">Correction — ${esc(rev.type || 'Copie')}</strong>
                <div class="ai2-mut" style="margin-top:3px;">${esc(rev.verdict || '')}</div>
              </div>
              <div style="font-size:1.75rem;font-weight:800;color:${col};font-family:ui-monospace,monospace;">${isNaN(g) ? '—' : `${g} / 20`}</div>
            </div>
            ${Array.isArray(rev.criteria) ? `
              <div class="ai2-g4" style="margin-bottom:1rem;">
                ${rev.criteria.map(c => `
                  <div class="ai2-crit">
                    <div class="ai2-btw"><span style="font-size:0.78rem;font-weight:700;">${esc(c.name)}</span><strong style="color:#7dd3fc;">${c.score}/20</strong></div>
                    <div class="ai2-bar"><div class="ai2-bar-in" style="width:${Math.min(100, (Number(c.score) || 0) * 5)}%;"></div></div>
                    <div class="ai2-mut" style="font-size:0.75rem;margin-top:0.4rem;">${esc(c.comment)}</div>
                  </div>
                `).join('')}
              </div>
            ` : ''}
            <div class="ai2-g2" style="margin-bottom:1rem;">
              <div class="ai2-crit" style="border-left:3px solid #34d399;">
                <strong style="color:#6ee7b7;font-size:0.86rem;">✓ Points forts</strong>
                <ul style="margin:0.45rem 0 0;padding-left:1.1rem;font-size:0.84rem;color:#e2e8f0;">
                  ${(rev.strengths || []).map(s => `<li>${esc(s)}</li>`).join('')}
                </ul>
              </div>
              <div class="ai2-crit" style="border-left:3px solid #fb7185;">
                <strong style="color:#fda4af;font-size:0.86rem;">⚠ Erreurs, oublis & axes d'amélioration</strong>
                <ul style="margin:0.45rem 0 0;padding-left:1.1rem;font-size:0.84rem;color:#e2e8f0;">
                  ${(rev.gaps || []).map(s => `<li>${esc(s)}</li>`).join('')}
                </ul>
              </div>
            </div>
            ${rev.rewriteSuggestion ? `
              <div>
                <strong style="font-size:0.88rem;display:block;margin-bottom:0.45rem;">Proposition de réécriture / Plan amélioré</strong>
                <div class="ai2-md">${renderMarkdown(rev.rewriteSuggestion)}</div>
              </div>
            ` : ''}
          </div>
        `;
      }
    }

    // --- ATELIER 6 : HISTORIQUE ---
    else if (UIState.tab === 'history') {
      html += `
        <div class="ai2-card">
          <div class="ai2-btw" style="margin-bottom:0.85rem;">
            <strong>Historique de tes créations IA (${State.history.length})</strong>
            ${State.history.length > 0 ? `<button type="button" class="ai2-btn ai2-btn-err ai2-btn-sm" id="ai2-h-clear">Vider l'historique</button>` : ''}
          </div>
          ${State.history.length === 0
            ? `<div class="ai2-mut" style="padding:1.5rem;text-align:center;">Tes QCM, fiches, flashcards, plannings et corrections apparaîtront ici.</div>`
            : State.history.map(h => `
                <div class="ai2-task" style="align-items:center;">
                  <span class="ai2-badge ai2-b-info" style="text-transform:uppercase;">${esc(h.type)}</span>
                  <div style="flex:1;min-width:180px;">
                    <div style="font-weight:700;font-size:0.88rem;">${esc(h.title)}</div>
                    <div class="ai2-mut" style="font-size:0.75rem;">${esc(h.summary)} • ${new Date(h.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
                  </div>
                  <div class="ai2-row">
                    <button type="button" class="ai2-btn ai2-btn-sm" data-open-h="${esc(h.id)}">Ouvrir</button>
                    <button type="button" class="ai2-btn ai2-btn-sm" data-del-h="${esc(h.id)}">✕</button>
                  </div>
                </div>
              `).join('')}
        </div>
      `;
    }

    Host.rootEl.innerHTML = html;
    const cs = Host.rootEl.querySelector('#ai2-chat-scroll');
    if (cs) cs.scrollTop = cs.scrollHeight;
    bindEvents();
  }

  function bindEvents() {
    const r = Host.rootEl;
    if (!r) return;

    r.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => { UIState.tab = b.dataset.t; render(); }));
    r.querySelector('#ai2-toggle-cfg')?.addEventListener('click', () => { UIState.showSettings = !UIState.showSettings; render(); });
    r.querySelector('#ai2-abort')?.addEventListener('click', () => { UIState.abortCtrl?.abort(); });

    // Config BYOK & Auto-détection stricte
    r.querySelector('#ai2-prov')?.addEventListener('change', async (e) => {
      LocalConfig.provider = e.target.value;
      clearDetectedModels();
      saveLocalConfig();
      render();
      if (hasCredentials()) await detectAvailableModels({ silent: false });
    });

    r.querySelector('#ai2-key')?.addEventListener('input', (e) => {
      LocalConfig.apiKey = e.target.value.trim();
      saveLocalConfig();
      if (!hasCredentials()) {
        clearDetectedModels();
        renderAndRestoreFocus('ai2-key');
        return;
      }
      scheduleAutoDetect('ai2-key');
    });

    r.querySelector('#ai2-ollama-url')?.addEventListener('input', (e) => {
      LocalConfig.ollamaUrl = e.target.value.trim();
      saveLocalConfig();
      scheduleAutoDetect('ai2-ollama-url');
    });

    r.querySelector('#ai2-model')?.addEventListener('change', (e) => {
      LocalConfig.model = cleanModelId(e.target.value);
      saveLocalConfig();
      render();
    });

    r.querySelector('#ai2-level')?.addEventListener('change', (e) => { LocalConfig.level = e.target.value; saveLocalConfig(); });
    r.querySelector('#ai2-major')?.addEventListener('input', (e) => { LocalConfig.major = e.target.value; saveLocalConfig(); });
    r.querySelector('#ai2-temp')?.addEventListener('input', (e) => { LocalConfig.temperature = Number(e.target.value); saveLocalConfig(); });

    r.querySelector('#ai2-detect-btn')?.addEventListener('click', async () => {
      const k = r.querySelector('#ai2-key');
      const o = r.querySelector('#ai2-ollama-url');
      if (k) LocalConfig.apiKey = k.value.trim();
      if (o) LocalConfig.ollamaUrl = o.value.trim();
      saveLocalConfig();
      await detectAvailableModels({ silent: false });
    });

    r.querySelector('#ai2-save-cfg')?.addEventListener('click', () => {
      saveLocalConfig();
      UIState.showSettings = false;
      Host.options.onToast?.(`Modèle actif : ${LocalConfig.model}`, 'ok');
      render();
    });

    r.querySelector('#ai2-wipe-key')?.addEventListener('click', () => {
      LocalConfig.apiKey = '';
      clearDetectedModels();
      Host.options.onToast?.('Clé API effacée.', 'info');
      render();
    });

    r.querySelector('#ai2-test-cfg')?.addEventListener('click', async () => {
      await runWithStatus(`Test de ${LocalConfig.model}…`, async () => {
        await callLLM([{ role: 'user', content: 'Réponds uniquement par OK.' }], { temperature: 0 });
        UIState.showSettings = false;
        Host.options.onToast?.(`Connexion réussie avec ${LocalConfig.model} !`, 'ok');
      });
    });

    // Barre document multimodal
    const loadFileObj = async (file) => {
      if (!file) return;
      try {
        UIState.attachedDoc = await FileExtractor.prepare(file, file.name, file.type);
        Host.options.onToast?.(`Document « ${file.name} » prêt pour l’IA !`, 'ok');
        render();
      } catch (err) { Host.options.onToast?.(err.message, 'error'); }
    };
    r.querySelector('#ai2-file-in')?.addEventListener('change', (e) => loadFileObj(e.target.files?.[0]));
    r.querySelector('#ai2-clear-doc')?.addEventListener('click', () => { UIState.attachedDoc = null; render(); });
    r.querySelector('#ai2-pick-course')?.addEventListener('change', async (e) => {
      const id = e.target.value;
      if (!id) return;
      try {
        UIState.attachedDoc = await Bridges.readCourseFile(id);
        Host.options.onToast?.(`Cours « ${UIState.attachedDoc.name} » chargé !`, 'ok');
        render();
      } catch (err) { Host.options.onToast?.(err.message, 'error'); }
    });
    const docbar = r.querySelector('#ai2-docbar');
    if (docbar) {
      docbar.ondragover = (e) => { e.preventDefault(); docbar.classList.add('drag'); };
      docbar.ondragleave = () => docbar.classList.remove('drag');
      docbar.ondrop = (e) => { e.preventDefault(); docbar.classList.remove('drag'); loadFileObj(e.dataTransfer?.files?.[0]); };
    }

    // QCM
    r.querySelector('#ai2-q-sub')?.addEventListener('input', e => { UIState.qcmSubject = e.target.value; });
    r.querySelector('#ai2-q-chap')?.addEventListener('input', e => { UIState.qcmChapter = e.target.value; });
    r.querySelector('#ai2-q-cnt')?.addEventListener('change', e => { UIState.qcmCount = Math.max(3, Math.min(30, Number(e.target.value) || 10)); render(); });
    r.querySelector('#ai2-q-diff')?.addEventListener('change', e => { UIState.qcmDiff = e.target.value; });
    r.querySelector('#ai2-q-multi')?.addEventListener('change', e => { UIState.qcmMulti = e.target.checked; });
    r.querySelector('#ai2-q-traps')?.addEventListener('change', e => { UIState.qcmTraps = e.target.checked; });
    r.querySelector('#ai2-q-src')?.addEventListener('input', e => { UIState.qcmSource = e.target.value; });
    r.querySelector('#ai2-q-run')?.addEventListener('click', () => generateQcm(false));
    r.querySelector('#ai2-qcm-rem')?.addEventListener('click', () => generateQcm(true));
    r.querySelectorAll('[data-del-q]').forEach(b => b.addEventListener('click', async () => {
      if (!State.lastQcmBank?.questions) return;
      State.lastQcmBank.questions.splice(Number(b.dataset.delQ), 1);
      await Storage.save();
      render();
    }));
    r.querySelector('#ai2-q-inject')?.addEventListener('click', async () => {
      if (!State.lastQcmBank) return;
      const ok = await Bridges.injectBankIntoQcmModule(State.lastQcmBank);
      if (ok) Host.options.onToast?.('Banque injectée directement dans QCM & Examens !', 'ok');
      else Host.options.onToast?.('Télécharge le .json et importe-le dans QCM & Examens.', 'info');
    });
    r.querySelector('#ai2-q-dl')?.addEventListener('click', () => {
      if (!State.lastQcmBank) return;
      const slug = (State.lastQcmBank.banque?.titre || 'qcm-ia').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      downloadFile(`${slug}.json`, JSON.stringify(State.lastQcmBank, null, 2), 'application/json');
    });

    // Studio
    r.querySelector('#ai2-s-fmt')?.addEventListener('change', e => { UIState.studioFormat = e.target.value; render(); });
    r.querySelector('#ai2-s-title')?.addEventListener('input', e => { UIState.studioTitle = e.target.value; });
    r.querySelector('#ai2-s-cnt')?.addEventListener('change', e => { UIState.studioCount = Math.max(4, Math.min(35, Number(e.target.value) || 12)); });
    r.querySelector('#ai2-s-src')?.addEventListener('input', e => { UIState.studioSource = e.target.value; });
    r.querySelector('#ai2-s-run')?.addEventListener('click', generateStudioContent);
    r.querySelector('#ai2-s-raw')?.addEventListener('click', () => { UIState.studioRawMd = !UIState.studioRawMd; render(); });
    r.querySelector('#ai2-s-copy')?.addEventListener('click', async () => { await navigator.clipboard.writeText(State.lastSheetMd); Host.options.onToast?.('Markdown copié !', 'ok'); });
    r.querySelector('#ai2-s-dl')?.addEventListener('click', () => downloadFile(`${(State.lastSheetTitle || 'fiche').replace(/\s+/g, '_')}.md`, State.lastSheetMd, 'text/markdown'));
    r.querySelector('#ai2-save-sub')?.addEventListener('change', e => { UIState.studioSaveSubId = e.target.value; UIState.studioSaveChId = ''; render(); });
    r.querySelector('#ai2-save-ch')?.addEventListener('change', e => { UIState.studioSaveChId = e.target.value; });
    r.querySelector('#ai2-s-save')?.addEventListener('click', async () => {
      const fn = await Bridges.saveMarkdownToCourses(State.lastSheetTitle, State.lastSheetMd, UIState.studioSaveSubId, UIState.studioSaveChId);
      Host.options.onToast?.(`Enregistré dans Matières & Cours (${fn}) !`, 'ok');
    });
    const flipFc = () => { UIState.fcFlipped = !UIState.fcFlipped; render(); };
    r.querySelector('#ai2-fc-card')?.addEventListener('click', flipFc);
    r.querySelector('#ai2-fc-flip')?.addEventListener('click', flipFc);
    r.querySelector('#ai2-fc-prev')?.addEventListener('click', () => { UIState.fcIdx = Math.max(0, UIState.fcIdx - 1); UIState.fcFlipped = false; render(); });
    r.querySelector('#ai2-fc-next')?.addEventListener('click', () => { UIState.fcIdx = Math.min((State.lastFlashcards?.length || 1) - 1, UIState.fcIdx + 1); UIState.fcFlipped = false; render(); });
    r.querySelector('#ai2-fc-csv')?.addEventListener('click', () => {
      const lines = (State.lastFlashcards || []).map(c => `${(c.question || '').replace(/;/g, ',').replace(/\n/g, ' ')};${(c.answer || '').replace(/;/g, ',').replace(/\n/g, ' ')}`);
      downloadFile('flashcards-anki.csv', '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
    });
    r.querySelector('#ai2-fc-json')?.addEventListener('click', () => downloadFile('flashcards.json', JSON.stringify({ cards: State.lastFlashcards }, null, 2), 'application/json'));

    // Planning
    r.querySelector('#ai2-p-date')?.addEventListener('change', e => { UIState.planExamDate = e.target.value; });
    r.querySelector('#ai2-p-hrs')?.addEventListener('change', e => { UIState.planHoursPerDay = Number(e.target.value) || 2; });
    r.querySelector('#ai2-p-topics')?.addEventListener('input', e => { UIState.planTopics = e.target.value; });
    r.querySelector('#ai2-p-run')?.addEventListener('click', generateStrategicPlan);
    r.querySelector('#ai2-p-view')?.addEventListener('click', () => { UIState.planShowMd = !UIState.planShowMd; render(); });
    r.querySelector('#ai2-p-ics')?.addEventListener('click', () => exportPlanToIcs(State.activePlan));
    r.querySelector('#ai2-p-save')?.addEventListener('click', async () => {
      if (!State.activePlan) return;
      const fn = await Bridges.saveMarkdownToCourses(State.activePlan.title, State.activePlan.markdown, '', '', ['IA', 'planning']);
      Host.options.onToast?.(`Planning enregistré dans Cours (${fn}) !`, 'ok');
    });
    r.querySelector('#ai2-p-import')?.addEventListener('click', async () => {
      const ctx = await Bridges.gatherStudentContextForPlan();
      if (!ctx) { Host.options.onToast?.('Aucune UE ni lacune QCM trouvée pour l’instant.', 'info'); return; }
      UIState.planTopics = ctx;
      Host.options.onToast?.('UE, lacunes QCM et EDT importés !', 'ok');
      render();
    });
    r.querySelectorAll('[data-toggle-tk]').forEach(cb => cb.addEventListener('change', async () => {
      const tk = State.activePlan?.tasks?.find(x => x.id === cb.dataset.toggleTk);
      if (tk) { tk.done = cb.checked; await Storage.save(); Host.options.onUpdate?.(AIModule.getSummary()); render(); }
    }));

    // Tuteur
    r.querySelector('#ai2-tu-mode')?.addEventListener('change', e => { UIState.tutorMode = e.target.value; });
    r.querySelector('#ai2-tu-tts')?.addEventListener('change', e => { UIState.tutorVoiceOut = e.target.checked; });
    r.querySelector('#ai2-tu-ctx')?.addEventListener('input', e => { UIState.tutorContext = e.target.value; });
    r.querySelector('#ai2-tu-start')?.addEventListener('click', () => sendTutorTurn(true));
    r.querySelector('#ai2-tu-report')?.addEventListener('click', generateTutorReport);
    r.querySelector('#ai2-tu-save-rep')?.addEventListener('click', async () => {
      const fn = await Bridges.saveMarkdownToCourses('Bilan_Tuteur_Oral', UIState.tutorReportMd, '', '', ['IA', 'oral']);
      Host.options.onToast?.(`Bilan enregistré (${fn}) !`, 'ok');
    });
    r.querySelectorAll('[data-conf]').forEach(b => b.addEventListener('click', () => { UIState.tutorConfidence = Number(b.dataset.conf); render(); }));
    r.querySelector('#ai2-tu-in')?.addEventListener('input', e => { UIState.tutorInput = e.target.value; });
    r.querySelector('#ai2-tu-in')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendTutorTurn(false); } });
    r.querySelector('#ai2-tu-send')?.addEventListener('click', () => sendTutorTurn(false));
    r.querySelector('#ai2-tu-mic')?.addEventListener('click', () => {
      if (UIState.tutorListening && Host.recognition) { Host.recognition.stop(); UIState.tutorListening = false; render(); return; }
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return;
      const rec = new SR();
      rec.lang = 'fr-FR';
      rec.interimResults = false;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        UIState.tutorInput = (UIState.tutorInput ? UIState.tutorInput + ' ' : '') + transcript;
        UIState.tutorListening = false;
        render();
      };
      rec.onerror = () => { UIState.tutorListening = false; render(); };
      rec.onend = () => { UIState.tutorListening = false; render(); };
      Host.recognition = rec;
      UIState.tutorListening = true;
      rec.start();
      render();
    });

    // Correcteur
    r.querySelector('#ai2-e-type')?.addEventListener('change', e => { UIState.essayType = e.target.value; });
    r.querySelector('#ai2-e-prompt')?.addEventListener('input', e => { UIState.essayPrompt = e.target.value; });
    r.querySelector('#ai2-e-text')?.addEventListener('input', e => { UIState.essayText = e.target.value; });
    r.querySelector('#ai2-e-run')?.addEventListener('click', evaluateEssay);

    // Historique
    r.querySelector('#ai2-h-clear')?.addEventListener('click', async () => {
      if (!confirm('Vider tout l’historique IA ?')) return;
      State.history = [];
      await Storage.save();
      render();
    });
    r.querySelectorAll('[data-del-h]').forEach(b => b.addEventListener('click', async () => {
      State.history = State.history.filter(x => x.id !== b.dataset.delH);
      await Storage.save();
      render();
    }));
    r.querySelectorAll('[data-open-h]').forEach(b => b.addEventListener('click', () => {
      const h = State.history.find(x => x.id === b.dataset.openH);
      if (!h) return;
      if (h.type === 'qcm') { State.lastQcmBank = h.data; UIState.tab = 'qcm'; }
      else if (h.type === 'flashcards') { State.lastFlashcards = h.data; UIState.studioFormat = 'flashcards'; UIState.fcIdx = 0; UIState.tab = 'studio'; }
      else if (h.type === 'sheet') { State.lastSheetTitle = h.data?.title || h.title; State.lastSheetMd = h.data?.md || ''; UIState.studioFormat = 'sheet'; UIState.tab = 'studio'; }
      else if (h.type === 'plan') { State.activePlan = h.data; UIState.tab = 'plan'; }
      else if (h.type === 'essay') { State.lastEssayReview = h.data; UIState.tab = 'essay'; }
      render();
    }));
  }

  const AIModule = {
    async initSilent() {
      loadLocalConfig();
      if (!Host.initialized) { await Storage.init(); Host.initialized = true; }
      return this.getSummary();
    },

    async mount(target, options = {}) {
      const container = typeof target === 'string' ? document.querySelector(target) : target;
      if (!container) throw new Error('AIModule.mount : conteneur introuvable.');
      injectStyles();
      loadLocalConfig();
      Host.options = { ...Host.options, ...options };
      Host.container = container;
      if (!Host.initialized) { await Storage.init(); Host.initialized = true; }
      await Bridges.loadCoursesMeta();

      container.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'ai2';
      container.appendChild(wrap);
      Host.rootEl = wrap;
      Host.mounted = true;
      render();

      // Auto-détection au montage si une clé existe déjà et n'a pas encore été scannée
      if (hasCredentials() && currentKeySignature() !== UIState.detectedKeySig) {
        detectAvailableModels({ silent: true });
      }
      return this;
    },

    unmount() {
      clearInterval(UIState.timerId);
      clearTimeout(UIState.detectDebounce);
      UIState.abortCtrl?.abort();
      try { Host.recognition?.stop(); } catch {}
      try { window.speechSynthesis?.cancel(); } catch {}
      if (Host.container) Host.container.innerHTML = '';
      Host.rootEl = null;
      Host.mounted = false;
    },

    getSummary() {
      return {
        configured: isReadyToGenerate(),
        provider: LocalConfig.provider,
        model: LocalConfig.model || 'Non détecté',
        historyCount: State.historyCount
      };
    },

    // La clé API n'est JAMAIS envoyée dans Supabase
    getPayload() {
      return {
        historyCount: State.historyCount,
        activePlan: State.activePlan,
        lastSheetTitle: State.lastSheetTitle,
        lastSheetMd: State.lastSheetMd,
        history: State.history.slice(0, 15)
      };
    },

    async loadPayload(data) {
      if (!data) return;
      if (!Host.initialized) { await Storage.init(); Host.initialized = true; }
      if (data.historyCount) State.historyCount = Math.max(State.historyCount, Number(data.historyCount) || 0);
      if (data.activePlan && !State.activePlan) State.activePlan = data.activePlan;
      if (data.lastSheetMd && !State.lastSheetMd) { State.lastSheetTitle = data.lastSheetTitle || ''; State.lastSheetMd = data.lastSheetMd; }
      if (Array.isArray(data.history) && State.history.length === 0) State.history = data.history;
      await Storage.save();
    }
  };

  global.AIModule = AIModule;
})(window);
