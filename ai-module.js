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
      font-size: 0.84rem; background: rgba(15, 23, 42, 0.65); border: 1px solid transparent;
    }
    .ai-prop.ok { background: rgba(16, 185, 129, 0.14); border-color: rgba(52, 211, 153, 0.35); color: #a7f3d0; }

    .ai-md-out {
      background: var(--ai-surface-alt); border: 1px solid var(--ai-border);
      border-radius: 12px; padding: 1.1rem 1.25rem; line-height: 1.65; font-size: 0.9rem;
      white-space: pre-wrap; max-height: 520px; overflow-y: auto; color: #e2e8f0;
    }

    /* Chat Socratique */
    .ai-chat-box {
      background: rgba(7, 13, 25, 0.72); border: 1px solid var(--ai-border);
      border-radius: 14px; padding: 1rem; height: 390px; overflow-y: auto;
      display: flex; flex-direction: column; gap: 0.75rem; margin-bottom: 0.85rem;
    }
    .ai-msg { max-width: 84%; padding: 0.72rem 0.95rem; border-radius: 13px; font-size: 0.88rem; line-height: 1.55; white-space: pre-wrap; }
    .ai-msg.user { align-self: flex-end; background: var(--ai-grad); color: #fff; border-bottom-right-radius: 4px; }
    .ai-msg.assistant { align-self: flex-start; background: var(--ai-surface); border: 1px solid var(--ai-border); color: #e2e8f0; border-bottom-left-radius: 4px; }

    @media (max-width: 820px) {
      .ai-grid-2, .ai-grid-3 { grid-template-columns: 1fr; }
    }
  `;

  const LocalConfig = {
    provider: 'gemini',
    model: 'gemini-2.5-flash',
    apiKey: ''
  };

  const State = {
    historyCount: 0,
    lastQcmBank: null,
    lastFlashcards: null,
    lastSheetMd: '',
    lastSheetTitle: '',
    lastPlanMd: ''
  };

  const UIState = {
    tab: 'qcm', // 'qcm' | 'cards' | 'plan' | 'tutor'
    showKeyPanel: false,
    busy: false,
    statusText: '',
    courseFiles: [], // fiches texte/md disponibles dans Matières & Cours
    // Formulaires
    qcmSubject: 'Économie',
    qcmChapter: 'Chapitre 1',
    qcmCount: 8,
    qcmDiff: 'mixte',
    qcmSource: '',
    cardsMode: 'flashcards', // 'flashcards' | 'sheet'
    cardsTitle: 'Fiche de révision',
    cardsCount: 10,
    cardsSource: '',
    planExamDate: '',
    planHoursPerDay: 3,
    planTopics: '',
    tutorContext: '',
    tutorMessages: [],
    tutorInput: ''
  };

  const Host = {
    container: null,
    rootEl: null,
    mounted: false,
    initialized: false,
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

  function loadLocalKeyConfig() {
    try {
      const raw = localStorage.getItem(KEY_STORAGE);
      if (raw) {
        const p = JSON.parse(raw);
        if (p.provider && PROVIDERS[p.provider]) LocalConfig.provider = p.provider;
        if (p.model) LocalConfig.model = p.model;
        if (typeof p.apiKey === 'string') LocalConfig.apiKey = p.apiKey;
      }
    } catch {}
  }

  function saveLocalKeyConfig() {
    localStorage.setItem(KEY_STORAGE, JSON.stringify(LocalConfig));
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
        const req = tx.objectStore('store').get('ai_state');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
      if (saved) {
        State.historyCount = Number(saved.historyCount) || 0;
        State.lastQcmBank = saved.lastQcmBank || null;
        State.lastFlashcards = saved.lastFlashcards || null;
        State.lastSheetMd = saved.lastSheetMd || '';
        State.lastSheetTitle = saved.lastSheetTitle || '';
        State.lastPlanMd = saved.lastPlanMd || '';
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

  // --- PONT AVEC MATIÈRES & COURS (Lire des fiches + Sauvegarder des fiches générées) ---
  async function loadTextCoursesList() {
    UIState.courseFiles = [];
    try {
      const db = await new Promise((resolve, reject) => {
        const req = indexedDB.open('centralstud_courses_db', 1);
        req.onupgradeneeded = (e) => {
          const d = e.target.result;
          if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'id' });
          if (!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs', { keyPath: 'id' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const meta = await new Promise((resolve) => {
        const tx = db.transaction('meta', 'readonly');
        const r = tx.objectStore('meta').get('library_state');
        r.onsuccess = () => resolve(r.result || null);
        r.onerror = () => resolve(null);
      });
      if (meta && Array.isArray(meta.files)) {
        UIState.courseFiles = meta.files.filter(f => f.category === 'text' || ['md', 'txt', 'csv'].includes((f.ext || '').toLowerCase()));
      }
    } catch {}
  }

  async function readCourseFileText(fileId) {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('centralstud_courses_db', 1);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const rec = await new Promise((resolve) => {
      const tx = db.transaction('blobs', 'readonly');
      const r = tx.objectStore('blobs').get(fileId);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => resolve(null);
    });
    return rec && rec.blob ? await rec.blob.text() : '';
  }

  async function saveMarkdownToCourses(title, markdown) {
    try {
      const db = await new Promise((resolve, reject) => {
        const req = indexedDB.open('centralstud_courses_db', 1);
        req.onupgradeneeded = (e) => {
          const d = e.target.result;
          if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'id' });
          if (!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs', { keyPath: 'id' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });

      const safe = (title || 'Fiche_IA').trim().replace(/[^\wÀ-ÿ\s-]/g, '').replace(/\s+/g, '_');
      const fileName = safe.endsWith('.md') ? safe : `${safe}.md`;
      const id = `f_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });

      await new Promise((resolve, reject) => {
        const tx = db.transaction(['meta', 'blobs'], 'readwrite');
        tx.objectStore('blobs').put({ id, blob });
        const metaStore = tx.objectStore('meta');
        const g = metaStore.get('library_state');
        g.onsuccess = () => {
          const cur = g.result || { id: 'library_state', subjects: [], chapters: [], files: [] };
          cur.files = Array.isArray(cur.files) ? cur.files : [];
          cur.files.unshift({
            id, subjectId: null, chapterId: null, name: fileName, ext: 'md',
            mime: 'text/markdown', size: blob.size, category: 'text',
            tags: ['IA', 'fiche'], notes: 'Généré par l’Assistant IA Centralstud.',
            starred: false, addedAt: new Date().toISOString(), lastOpenedAt: null
          });
          metaStore.put(cur);
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      await loadTextCoursesList();
      Host.options.onToast?.(`Enregistré dans Matières & Cours (${fileName}) !`, 'ok');
    } catch (err) {
      Host.options.onToast?.(`Impossible d'enregistrer dans Cours : ${err.message}`, 'error');
    }
  }

  // --- APPEL API MULTI-FOURNISSEURS (Gemini / OpenAI / Mistral) ---
  async function callLLM(messages, { jsonMode = false, temperature = 0.5 } = {}) {
    const key = (LocalConfig.apiKey || '').trim();
    if (!key) throw new Error('Renseigne d’abord ta clé API dans ⚙ Clé API (BYOK).');

    const prov = LocalConfig.provider;
    const model = LocalConfig.model;

    if (prov === 'gemini') {
      const sysMsg = messages.find(m => m.role === 'system')?.content || '';
      const contents = messages
        .filter(m => m.role !== 'system')
        .map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }]
        }));

      const body = {
        contents,
        generationConfig: {
          temperature,
          ...(jsonMode ? { responseMimeType: 'application/json' } : {})
        },
        ...(sysMsg ? { systemInstruction: { parts: [{ text: sysMsg }] } } : {})
      };

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || `Erreur Gemini (${res.status})`);
      const txt = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
      if (!txt) throw new Error('Réponse vide reçue de Gemini.');
      return txt;
    }

    const endpoint = prov === 'mistral'
      ? 'https://api.mistral.ai/v1/chat/completions'
      : 'https://api.openai.com/v1/chat/completions';

    const payload = {
      model,
      messages,
      temperature,
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {})
    };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || data?.message || `Erreur API (${res.status})`);
    const txt = data?.choices?.[0]?.message?.content || '';
    if (!txt) throw new Error('Réponse vide reçue du modèle.');
    return txt;
  }

  function extractJson(raw) {
    const cleaned = String(raw || '').replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end === -1) throw new Error('Le modèle n’a pas renvoyé un JSON valide.');
    return JSON.parse(cleaned.slice(start, end + 1));
  }

  // --- ACTIONS IA ---
  async function generateQcm() {
    const src = UIState.qcmSource.trim();
    if (src.length < 30) { Host.options.onToast?.('Colle au moins un paragraphe de cours (30 caractères min.).', 'error'); return; }

    UIState.busy = true;
    UIState.statusText = 'Génération du QCM en cours…';
    render();

    try {
      const prompt = `À partir du cours ci-dessous, crée exactement ${UIState.qcmCount} questions QCM en français (difficulté : ${UIState.qcmDiff}).
Retourne UNIQUEMENT un objet JSON valide respectant STRICTEMENT ce schéma :
{
  "schema_version": "1.0",
  "banque": {
    "id": "banque_${Date.now().toString(36)}",
    "matiere": ${JSON.stringify(UIState.qcmSubject || 'Matière')},
    "titre": ${JSON.stringify(UIState.qcmChapter || 'QCM IA')}
  },
  "questions": [
    {
      "id": "q1",
      "chapitre": ${JSON.stringify(UIState.qcmChapter || 'Chapitre 1')},
      "difficulte": "facile | moyen | difficile",
      "enonce": "Question précise et sans ambiguïté ?",
      "explication": "Explication pédagogique courte de la bonne réponse.",
      "propositions": [
        { "id": "p1", "texte": "Proposition A", "correct": true },
        { "id": "p2", "texte": "Proposition B", "correct": false },
        { "id": "p3", "texte": "Proposition C", "correct": false },
        { "id": "p4", "texte": "Proposition D", "correct": false }
      ]
    }
  ]
}

COURS :
${src.slice(0, 18000)}`;

      const raw = await callLLM([
        { role: 'system', content: 'Tu es un professeur d’université exigeant qui rédige des QCM rigoureux au format JSON exact demandé.' },
        { role: 'user', content: prompt }
      ], { jsonMode: true, temperature: 0.4 });

      const parsed = extractJson(raw);
      if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
        throw new Error('Aucune question générée dans le JSON.');
      }
      State.lastQcmBank = parsed;
      State.historyCount++;
      await Storage.save();
      Host.options.onUpdate?.(AIModule.getSummary());
      Host.options.onToast?.(`${parsed.questions.length} questions QCM générées !`, 'ok');
    } catch (err) {
      Host.options.onToast?.(err.message, 'error');
    }

    UIState.busy = false;
    UIState.statusText = '';
    render();
  }

  async function generateCardsOrSheet() {
    const src = UIState.cardsSource.trim();
    if (src.length < 30) { Host.options.onToast?.('Colle ton texte de cours d’abord.', 'error'); return; }

    UIState.busy = true;
    UIState.statusText = UIState.cardsMode === 'sheet' ? 'Rédaction de la fiche Markdown…' : 'Création des flashcards…';
    render();

    try {
      if (UIState.cardsMode === 'sheet') {
        const md = await callLLM([
          { role: 'system', content: 'Tu es un expert en pédagogie universitaire. Tu rédiges des fiches de révision claires, structurées en Markdown (titres #, ##, listes à puces, définitions en gras, formules, pièges d’examen et résumé final).' },
          { role: 'user', content: `Crée une fiche de révision complète intitulée "${UIState.cardsTitle || 'Fiche de révision'}" à partir de ce cours :\n\n${src.slice(0, 18000)}` }
        ], { jsonMode: false, temperature: 0.45 });

        State.lastSheetTitle = UIState.cardsTitle || 'Fiche de révision';
        State.lastSheetMd = md.trim();
      } else {
        const raw = await callLLM([
          { role: 'system', content: 'Tu es un expert en mémorisation active (répétition espacée). Tu crées des flashcards atomiques (une idée par carte, question précise, réponse concise).' },
          { role: 'user', content: `Génère ${UIState.cardsCount} flashcards en français au format JSON strict :
{ "cards": [ { "question": "...", "answer": "...", "tags": ["mot1"] } ] }

COURS :
${src.slice(0, 18000)}` }
        ], { jsonMode: true, temperature: 0.4 });

        const parsed = extractJson(raw);
        if (!Array.isArray(parsed.cards) || parsed.cards.length === 0) throw new Error('Aucune flashcard générée.');
        State.lastFlashcards = parsed.cards;
      }

      State.historyCount++;
      await Storage.save();
      Host.options.onUpdate?.(AIModule.getSummary());
      Host.options.onToast?.('Génération terminée !', 'ok');
    } catch (err) {
      Host.options.onToast?.(err.message, 'error');
    }

    UIState.busy = false;
    UIState.statusText = '';
    render();
  }

  async function generatePlan() {
    const topics = UIState.planTopics.trim();
    if (!topics) { Host.options.onToast?.('Indique au moins tes matières ou chapitres à réviser.', 'error'); return; }

    UIState.busy = true;
    UIState.statusText = 'Élaboration du rétro-planning…';
    render();

    try {
      const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
      const md = await callLLM([
        { role: 'system', content: 'Tu es un coach méthodologique universitaire. Tu construis des rétro-plannings de révision réalistes en Markdown utilisant l’entrelacement (interleaving), la répétition espacée (J+1, J+3, J+7) et des séances de QCM/annales.' },
        { role: 'user', content: `Aujourd'hui nous sommes le ${today}.
Date cible des partiels : ${UIState.planExamDate || 'Dans 2 semaines'}.
Temps disponible par jour : ${UIState.planHoursPerDay} heure(s).
Matières / chapitres / priorités :
${topics}

Construis un rétro-planning clair jour par jour (ou par blocs de jours) en Markdown avec objectifs précis et pauses.` }
      ], { jsonMode: false, temperature: 0.5 });

      State.lastPlanMd = md.trim();
      State.historyCount++;
      await Storage.save();
      Host.options.onUpdate?.(AIModule.getSummary());
      Host.options.onToast?.('Planning de révisions généré !', 'ok');
    } catch (err) {
      Host.options.onToast?.(err.message, 'error');
    }

    UIState.busy = false;
    UIState.statusText = '';
    render();
  }

  async function sendTutorMessage(initialStart = false) {
    const ctx = UIState.tutorContext.trim();
    if (initialStart) {
      if (!ctx) { Host.options.onToast?.('Indique d’abord un thème ou colle un extrait de cours.', 'error'); return; }
      UIState.tutorMessages = [];
    } else {
      const msg = UIState.tutorInput.trim();
      if (!msg) return;
      UIState.tutorMessages.push({ role: 'user', content: msg });
      UIState.tutorInput = '';
    }

    UIState.busy = true;
    UIState.statusText = 'Le tuteur réfléchit…';
    render();

    try {
      const sys = `Tu es un tuteur universitaire socratique bienveillant mais exigeant.
Règles :
1. Pose UNE seule question précise à la fois sur le cours fourni.
2. Quand l'étudiant répond, évalue honnêtement sa réponse (ce qui est juste, ce qui manque ou est flou), donne un court indice ou complément, puis pose la question suivante.
3. Reste concis (8 lignes max par réponse) et parle en français.

COURS / THÈME DE LA SÉANCE :
${ctx.slice(0, 14000)}`;

      const msgs = [
        { role: 'system', content: sys },
        ...(UIState.tutorMessages.length === 0
          ? [{ role: 'user', content: 'Commence la séance en me posant une première question sur ce cours.' }]
          : UIState.tutorMessages)
      ];

      const reply = await callLLM(msgs, { jsonMode: false, temperature: 0.6 });
      UIState.tutorMessages.push({ role: 'assistant', content: reply.trim() });
    } catch (err) {
      Host.options.onToast?.(err.message, 'error');
    }

    UIState.busy = false;
    UIState.statusText = '';
    render();
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  }

  function renderCoursePicker(selectId) {
    if (UIState.courseFiles.length === 0) return '';
    return `
      <select class="ai-select" id="${selectId}" style="width:auto;min-height:30px;font-size:0.78rem;">
        <option value="">📂 Importer depuis Matières & Cours…</option>
        ${UIState.courseFiles.map(f => `<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}
      </select>
    `;
  }

  function render() {
    if (!Host.mounted || !Host.rootEl) return;
    const hasKey = Boolean(LocalConfig.apiKey && LocalConfig.apiKey.trim().length > 8);
    const provInfo = PROVIDERS[LocalConfig.provider] || PROVIDERS.gemini;
    const showKey = UIState.showKeyPanel || !hasKey;

    let html = `
      <div class="ai-card" style="padding:0.85rem 1.05rem;">
        <div class="ai-between">
          <div class="ai-row">
            <div class="ai-seg">
              <button type="button" class="${UIState.tab === 'qcm' ? 'active' : ''}" data-aitab="qcm">Générer QCM</button>
              <button type="button" class="${UIState.tab === 'cards' ? 'active' : ''}" data-aitab="cards">Fiches & Flashcards</button>
              <button type="button" class="${UIState.tab === 'plan' ? 'active' : ''}" data-aitab="plan">Planning IA</button>
              <button type="button" class="${UIState.tab === 'tutor' ? 'active' : ''}" data-aitab="tutor">Tuteur Socratique</button>
            </div>
            ${hasKey
              ? `<span class="ai-badge ai-badge-ok">● ${esc(LocalConfig.model)}</span>`
              : `<span class="ai-badge ai-badge-warn">Clé API requise (BYOK)</span>`}
          </div>
          <button type="button" class="ai-btn ai-btn-sm" id="ai-toggle-key">${showKey ? 'Masquer clé API' : '⚙ Clé API (BYOK)'}</button>
        </div>
      </div>
    `;

    if (showKey) {
      html += `
        <div class="ai-card">
          <div class="ai-between" style="margin-bottom:0.75rem;">
            <div>
              <strong style="font-size:0.95rem;">Connexion IA locale (BYOK — Bring Your Own Key)</strong>
              <div class="ai-muted">Ta clé est enregistrée uniquement sur cet appareil (<code>localStorage</code>), jamais dans Supabase.</div>
            </div>
            <a href="${esc(provInfo.helpUrl)}" target="_blank" rel="noopener noreferrer" class="ai-btn ai-btn-sm">Obtenir une clé API ↗</a>
          </div>
          <div class="ai-grid-3" style="margin-bottom:0.75rem;">
            <div>
              <label class="ai-label">Fournisseur IA</label>
              <select class="ai-select" id="ai-prov">
                ${Object.entries(PROVIDERS).map(([k, v]) => `<option value="${k}" ${k === LocalConfig.provider ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="ai-label">Modèle</label>
              <select class="ai-select" id="ai-model">
                ${provInfo.models.map(m => `<option value="${esc(m.id)}" ${m.id === LocalConfig.model ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="ai-label">Clé API</label>
              <input type="password" class="ai-input" id="ai-key" placeholder="${esc(provInfo.keyHint)}" value="${esc(LocalConfig.apiKey)}">
            </div>
          </div>
          <div class="ai-row">
            <button type="button" class="ai-btn ai-btn-primary ai-btn-sm" id="ai-save-key">Enregistrer la clé en local</button>
            <button type="button" class="ai-btn ai-btn-sm" id="ai-test-key" ${UIState.busy ? 'disabled' : ''}>Tester la connexion</button>
            ${hasKey ? `<button type="button" class="ai-btn ai-btn-danger ai-btn-sm" id="ai-clear-key">Effacer la clé</button>` : ''}
          </div>
        </div>
      `;
    }

    if (UIState.tab === 'qcm') {
      const bank = State.lastQcmBank;
      html += `
        <div class="ai-card">
          <div class="ai-between" style="margin-bottom:0.75rem;">
            <strong style="font-size:0.96rem;">Transformer un cours en banque QCM Centralstud</strong>
            ${renderCoursePicker('ai-qcm-pick')}
          </div>
          <div class="ai-grid-3" style="margin-bottom:0.75rem;">
            <div><label class="ai-label">Matière</label><input type="text" class="ai-input" id="ai-qcm-sub" value="${esc(UIState.qcmSubject)}"></div>
            <div><label class="ai-label">Chapitre / Titre</label><input type="text" class="ai-input" id="ai-qcm-chap" value="${esc(UIState.qcmChapter)}"></div>
            <div class="ai-grid-2" style="gap:0.5rem;">
              <div><label class="ai-label">Questions</label><input type="number" min="3" max="25" class="ai-input" id="ai-qcm-cnt" value="${UIState.qcmCount}"></div>
              <div>
                <label class="ai-label">Difficulté</label>
                <select class="ai-select" id="ai-qcm-diff">
                  <option value="facile" ${UIState.qcmDiff === 'facile' ? 'selected' : ''}>Facile</option>
                  <option value="mixte" ${UIState.qcmDiff === 'mixte' ? 'selected' : ''}>Mixte</option>
                  <option value="difficile" ${UIState.qcmDiff === 'difficile' ? 'selected' : ''}>Partiel</option>
                </select>
              </div>
            </div>
          </div>
          <label class="ai-label">Texte du cours à transformer</label>
          <textarea class="ai-textarea" id="ai-qcm-src" placeholder="Colle ici ton cours, tes notes ou sélectionne une fiche dans Matières & Cours…">${esc(UIState.qcmSource)}</textarea>
          <div class="ai-between" style="margin-top:0.75rem;">
            <span class="ai-muted">${UIState.busy ? esc(UIState.statusText) : 'Génère un .json 100 % compatible avec QCM & Examens.'}</span>
            <button type="button" class="ai-btn ai-btn-primary" id="ai-run-qcm" ${UIState.busy ? 'disabled' : ''}>${UIState.busy ? '⏳ Génération…' : '✦ Générer le QCM'}</button>
          </div>
        </div>
      `;

      if (bank && Array.isArray(bank.questions)) {
        html += `
          <div class="ai-card">
            <div class="ai-between" style="margin-bottom:0.85rem;">
              <div>
                <strong>${esc(bank.banque?.titre || 'QCM généré')}</strong>
                <span class="ai-badge ai-badge-info" style="margin-left:0.4rem;">${bank.questions.length} questions</span>
              </div>
              <div class="ai-row">
                <button type="button" class="ai-btn ai-btn-ok ai-btn-sm" id="ai-dl-qcm">⬇ Télécharger .json (pour QCM & Examens)</button>
                <button type="button" class="ai-btn ai-btn-sm" id="ai-copy-qcm">Copier JSON</button>
              </div>
            </div>
            ${bank.questions.map((q, i) => `
              <div class="ai-q-item">
                <div style="font-weight:700;font-size:0.9rem;">${i + 1}. ${esc(q.enonce)}</div>
                ${(q.propositions || []).map(p => `<div class="ai-prop ${p.correct ? 'ok' : ''}">${p.correct ? '✓ ' : '• '}${esc(p.texte)}</div>`).join('')}
                ${q.explication ? `<div class="ai-muted" style="margin-top:0.45rem;font-size:0.79rem;">💡 ${esc(q.explication)}</div>` : ''}
              </div>
            `).join('')}
          </div>
        `;
      }
    } else if (UIState.tab === 'cards') {
      html += `
        <div class="ai-card">
          <div class="ai-between" style="margin-bottom:0.75rem;">
            <div class="ai-row">
              <strong style="font-size:0.96rem;">Créer des</strong>
              <select class="ai-select" id="ai-cards-mode" style="width:auto;">
                <option value="flashcards" ${UIState.cardsMode === 'flashcards' ? 'selected' : ''}>Flashcards (Recto / Verso)</option>
                <option value="sheet" ${UIState.cardsMode === 'sheet' ? 'selected' : ''}>Fiche de révision Markdown</option>
              </select>
            </div>
            ${renderCoursePicker('ai-cards-pick')}
          </div>
          <div class="ai-grid-2" style="margin-bottom:0.75rem;">
            <div><label class="ai-label">Titre</label><input type="text" class="ai-input" id="ai-cards-title" value="${esc(UIState.cardsTitle)}"></div>
            ${UIState.cardsMode === 'flashcards'
              ? `<div><label class="ai-label">Nombre de flashcards</label><input type="number" min="4" max="30" class="ai-input" id="ai-cards-cnt" value="${UIState.cardsCount}"></div>`
              : `<div style="display:flex;align-items:flex-end;"><span class="ai-muted">Tu pourras l'enregistrer directement dans Matières & Cours.</span></div>`}
          </div>
          <label class="ai-label">Texte du cours</label>
          <textarea class="ai-textarea" id="ai-cards-src" placeholder="Colle ici ton cours à synthétiser…">${esc(UIState.cardsSource)}</textarea>
          <div class="ai-between" style="margin-top:0.75rem;">
            <span class="ai-muted">${UIState.busy ? esc(UIState.statusText) : ''}</span>
            <button type="button" class="ai-btn ai-btn-primary" id="ai-run-cards" ${UIState.busy ? 'disabled' : ''}>${UIState.busy ? '⏳ Génération…' : '✦ Générer'}</button>
          </div>
        </div>
      `;

      if (UIState.cardsMode === 'flashcards' && Array.isArray(State.lastFlashcards) && State.lastFlashcards.length > 0) {
        html += `
          <div class="ai-card">
            <div class="ai-between" style="margin-bottom:0.8rem;">
              <strong>${State.lastFlashcards.length} flashcards générées</strong>
              <div class="ai-row">
                <button type="button" class="ai-btn ai-btn-ok ai-btn-sm" id="ai-dl-anki">⬇ Export CSV (Anki)</button>
                <button type="button" class="ai-btn ai-btn-sm" id="ai-dl-cards-json">⬇ Export JSON</button>
              </div>
            </div>
            ${State.lastFlashcards.map((c, i) => `
              <div class="ai-q-item">
                <div style="font-weight:700;font-size:0.88rem;color:#7dd3fc;">Q${i + 1} : ${esc(c.question)}</div>
                <div style="margin-top:0.35rem;font-size:0.86rem;color:#e2e8f0;">R : ${esc(c.answer)}</div>
              </div>
            `).join('')}
          </div>
        `;
      } else if (UIState.cardsMode === 'sheet' && State.lastSheetMd) {
        html += `
          <div class="ai-card">
            <div class="ai-between" style="margin-bottom:0.75rem;">
              <strong>${esc(State.lastSheetTitle || 'Fiche générée')}</strong>
              <div class="ai-row">
                <button type="button" class="ai-btn ai-btn-ok ai-btn-sm" id="ai-save-sheet">💾 Enregistrer dans Matières & Cours</button>
                <button type="button" class="ai-btn ai-btn-sm" id="ai-dl-sheet">⬇ Télécharger .md</button>
              </div>
            </div>
            <div class="ai-md-out">${esc(State.lastSheetMd)}</div>
          </div>
        `;
      }
    } else if (UIState.tab === 'plan') {
      html += `
        <div class="ai-card">
          <div class="ai-between" style="margin-bottom:0.75rem;">
            <strong style="font-size:0.96rem;">Rétro-planning de révisions intelligent</strong>
            <button type="button" class="ai-btn ai-btn-sm" id="ai-import-ues">📊 Importer mes UE (Analytique)</button>
          </div>
          <div class="ai-grid-2" style="margin-bottom:0.75rem;">
            <div><label class="ai-label">Date des partiels</label><input type="date" class="ai-input" id="ai-plan-date" value="${esc(UIState.planExamDate)}"></div>
            <div><label class="ai-label">Heures de révision / jour</label><input type="number" min="0.5" max="12" step="0.5" class="ai-input" id="ai-plan-hrs" value="${UIState.planHoursPerDay}"></div>
          </div>
          <label class="ai-label">Matières, chapitres et difficultés (une ligne par matière)</label>
          <textarea class="ai-textarea" id="ai-plan-topics" placeholder="Ex :
- Microéconomie (coef 5, difficile) : Chap 1 à 4
- Statistiques (coef 4, moyen) : Lois de probabilité
- Droit constitutionnel (coef 3, facile) : Ve République">${esc(UIState.planTopics)}</textarea>
          <div class="ai-between" style="margin-top:0.75rem;">
            <span class="ai-muted">${UIState.busy ? esc(UIState.statusText) : 'Applique automatiquement l’entrelacement et la répétition espacée.'}</span>
            <button type="button" class="ai-btn ai-btn-primary" id="ai-run-plan" ${UIState.busy ? 'disabled' : ''}>${UIState.busy ? '⏳ Calcul…' : '✦ Créer mon planning'}</button>
          </div>
        </div>
      `;
      if (State.lastPlanMd) {
        html += `
          <div class="ai-card">
            <div class="ai-between" style="margin-bottom:0.75rem;">
              <strong>Planning généré</strong>
              <div class="ai-row">
                <button type="button" class="ai-btn ai-btn-ok ai-btn-sm" id="ai-save-plan">💾 Sauvegarder dans Matières & Cours</button>
                <button type="button" class="ai-btn ai-btn-sm" id="ai-dl-plan">⬇ Télécharger .md</button>
              </div>
            </div>
            <div class="ai-md-out">${esc(State.lastPlanMd)}</div>
          </div>
        `;
      }
    } else if (UIState.tab === 'tutor') {
      html += `
        <div class="ai-card">
          <div class="ai-between" style="margin-bottom:0.6rem;">
            <strong style="font-size:0.96rem;">Tuteur Socratique (Mode Oral & Questions guidées)</strong>
            <div class="ai-row">
              ${renderCoursePicker('ai-tutor-pick')}
              <button type="button" class="ai-btn ai-btn-primary ai-btn-sm" id="ai-tutor-start" ${UIState.busy ? 'disabled' : ''}>▶ Démarrer / Nouvelle séance</button>
            </div>
          </div>
          <textarea class="ai-textarea" id="ai-tutor-ctx" style="min-height:86px;margin-bottom:0.85rem;" placeholder="Indique un sujet (ex : L'article 49.3) ou colle un passage de cours sur lequel tu veux être interrogé…">${esc(UIState.tutorContext)}</textarea>

          <div class="ai-chat-box" id="ai-chat-box">
            ${UIState.tutorMessages.length === 0
              ? `<div class="ai-muted" style="margin:auto;text-align:center;">Clique sur <strong>▶ Démarrer</strong> pour que le tuteur te pose ta première question.</div>`
              : UIState.tutorMessages.map(m => `<div class="ai-msg ${m.role}">${esc(m.content)}</div>`).join('')}
          </div>

          <div class="ai-row" style="flex-wrap:nowrap;">
            <input type="text" class="ai-input" id="ai-tutor-in" placeholder="Tape ta réponse ici et appuie sur Entrée…" value="${esc(UIState.tutorInput)}" ${UIState.busy ? 'disabled' : ''}>
            <button type="button" class="ai-btn ai-btn-primary" id="ai-tutor-send" ${UIState.busy ? 'disabled' : ''}>Envoyer</button>
          </div>
        </div>
      `;
    }

    Host.rootEl.innerHTML = html;
    const chatBox = Host.rootEl.querySelector('#ai-chat-box');
    if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;
    bindEvents();
  }

  function bindEvents() {
    const r = Host.rootEl;
    if (!r) return;

    r.querySelectorAll('[data-aitab]').forEach(btn => {
      btn.addEventListener('click', () => { UIState.tab = btn.dataset.aitab; render(); });
    });
    r.querySelector('#ai-toggle-key')?.addEventListener('click', () => { UIState.showKeyPanel = !UIState.showKeyPanel; render(); });

    // Config BYOK
    r.querySelector('#ai-prov')?.addEventListener('change', (e) => {
      LocalConfig.provider = e.target.value;
      LocalConfig.model = PROVIDERS[LocalConfig.provider].models[0].id;
      saveLocalKeyConfig();
      render();
    });
    r.querySelector('#ai-model')?.addEventListener('change', (e) => { LocalConfig.model = e.target.value; saveLocalKeyConfig(); });
    r.querySelector('#ai-save-key')?.addEventListener('click', () => {
      LocalConfig.apiKey = (r.querySelector('#ai-key')?.value || '').trim();
      saveLocalKeyConfig();
      UIState.showKeyPanel = false;
      Host.options.onToast?.('Clé API enregistrée en local (BYOK).', 'ok');
      render();
    });
    r.querySelector('#ai-clear-key')?.addEventListener('click', () => {
      LocalConfig.apiKey = '';
      saveLocalKeyConfig();
      Host.options.onToast?.('Clé API effacée.', 'info');
      render();
    });
    r.querySelector('#ai-test-key')?.addEventListener('click', async () => {
      const k = r.querySelector('#ai-key')?.value;
      if (k !== undefined) { LocalConfig.apiKey = k.trim(); saveLocalKeyConfig(); }
      UIState.busy = true; render();
      try {
        await callLLM([{ role: 'user', content: 'Réponds uniquement par OK.' }], { temperature: 0 });
        Host.options.onToast?.(`Connexion ${LocalConfig.provider} réussie !`, 'ok');
        UIState.showKeyPanel = false;
      } catch (err) {
        Host.options.onToast?.(`Échec : ${err.message}`, 'error');
      }
      UIState.busy = false; render();
    });

    // Import fiche depuis Matières & Cours
    const wirePicker = (selId, setter) => {
      r.querySelector(`#${selId}`)?.addEventListener('change', async (e) => {
        const id = e.target.value;
        if (!id) return;
        const txt = await readCourseFileText(id);
        setter(txt);
        Host.options.onToast?.('Contenu de la fiche importé.', 'ok');
        render();
      });
    };
    wirePicker('ai-qcm-pick', t => { UIState.qcmSource = t; });
    wirePicker('ai-cards-pick', t => { UIState.cardsSource = t; });
    wirePicker('ai-tutor-pick', t => { UIState.tutorContext = t; });

    // Onglet QCM
    r.querySelector('#ai-qcm-sub')?.addEventListener('input', e => { UIState.qcmSubject = e.target.value; });
    r.querySelector('#ai-qcm-chap')?.addEventListener('input', e => { UIState.qcmChapter = e.target.value; });
    r.querySelector('#ai-qcm-cnt')?.addEventListener('change', e => { UIState.qcmCount = Math.max(3, Math.min(25, Number(e.target.value) || 8)); });
    r.querySelector('#ai-qcm-diff')?.addEventListener('change', e => { UIState.qcmDiff = e.target.value; });
    r.querySelector('#ai-qcm-src')?.addEventListener('input', e => { UIState.qcmSource = e.target.value; });
    r.querySelector('#ai-run-qcm')?.addEventListener('click', generateQcm);
    r.querySelector('#ai-dl-qcm')?.addEventListener('click', () => {
      if (!State.lastQcmBank) return;
      const name = (State.lastQcmBank.banque?.titre || 'qcm-ia').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      downloadFile(`${name}.json`, JSON.stringify(State.lastQcmBank, null, 2), 'application/json');
      Host.options.onToast?.('JSON téléchargé — importe-le dans QCM & Examens !', 'ok');
    });
    r.querySelector('#ai-copy-qcm')?.addEventListener('click', async () => {
      if (!State.lastQcmBank) return;
      await navigator.clipboard.writeText(JSON.stringify(State.lastQcmBank, null, 2));
      Host.options.onToast?.('JSON copié dans le presse-papiers.', 'ok');
    });

    // Onglet Fiches & Flashcards
    r.querySelector('#ai-cards-mode')?.addEventListener('change', e => { UIState.cardsMode = e.target.value; render(); });
    r.querySelector('#ai-cards-title')?.addEventListener('input', e => { UIState.cardsTitle = e.target.value; });
    r.querySelector('#ai-cards-cnt')?.addEventListener('change', e => { UIState.cardsCount = Math.max(4, Math.min(30, Number(e.target.value) || 10)); });
    r.querySelector('#ai-cards-src')?.addEventListener('input', e => { UIState.cardsSource = e.target.value; });
    r.querySelector('#ai-run-cards')?.addEventListener('click', generateCardsOrSheet);
    r.querySelector('#ai-dl-anki')?.addEventListener('click', () => {
      if (!State.lastFlashcards) return;
      const lines = State.lastFlashcards.map(c => `${(c.question || '').replace(/;/g, ',').replace(/\n/g, ' ')};${(c.answer || '').replace(/;/g, ',').replace(/\n/g, ' ')}`);
      downloadFile('flashcards-anki.csv', '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
    });
    r.querySelector('#ai-dl-cards-json')?.addEventListener('click', () => {
      if (State.lastFlashcards) downloadFile('flashcards-centralstud.json', JSON.stringify({ cards: State.lastFlashcards }, null, 2), 'application/json');
    });
    r.querySelector('#ai-save-sheet')?.addEventListener('click', () => saveMarkdownToCourses(State.lastSheetTitle, State.lastSheetMd));
    r.querySelector('#ai-dl-sheet')?.addEventListener('click', () => downloadFile(`${(State.lastSheetTitle || 'fiche').replace(/\s+/g, '_')}.md`, State.lastSheetMd, 'text/markdown'));

    // Onglet Planning
    r.querySelector('#ai-plan-date')?.addEventListener('change', e => { UIState.planExamDate = e.target.value; });
    r.querySelector('#ai-plan-hrs')?.addEventListener('change', e => { UIState.planHoursPerDay = Number(e.target.value) || 2; });
    r.querySelector('#ai-plan-topics')?.addEventListener('input', e => { UIState.planTopics = e.target.value; });
    r.querySelector('#ai-run-plan')?.addEventListener('click', generatePlan);
    r.querySelector('#ai-save-plan')?.addEventListener('click', () => saveMarkdownToCourses(`Planning_Revisions_${UIState.planExamDate || 'Partiels'}`, State.lastPlanMd));
    r.querySelector('#ai-dl-plan')?.addEventListener('click', () => downloadFile('planning-revisions.md', State.lastPlanMd, 'text/markdown'));
    r.querySelector('#ai-import-ues')?.addEventListener('click', async () => {
      try {
        if (window.AnalyticsModule) {
          await window.AnalyticsModule.initSilent();
          const p = window.AnalyticsModule.getPayload();
          if (p && Array.isArray(p.ues) && p.ues.length > 0) {
            UIState.planTopics = p.ues.map(u => `- ${u.name} (${u.code || 'UE'}, coef ${u.coef}, ${u.ects} ECTS)`).join('\n');
            Host.options.onToast?.(`${p.ues.length} UE importées !`, 'ok');
            render();
            return;
          }
        }
        Host.options.onToast?.('Aucune UE trouvée dans Analytique & Notes.', 'info');
      } catch {}
    });

    // Onglet Tuteur
    r.querySelector('#ai-tutor-ctx')?.addEventListener('input', e => { UIState.tutorContext = e.target.value; });
    r.querySelector('#ai-tutor-start')?.addEventListener('click', () => sendTutorMessage(true));
    r.querySelector('#ai-tutor-in')?.addEventListener('input', e => { UIState.tutorInput = e.target.value; });
    r.querySelector('#ai-tutor-in')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendTutorMessage(false); } });
    r.querySelector('#ai-tutor-send')?.addEventListener('click', () => sendTutorMessage(false));
  }

  const AIModule = {
    async initSilent() {
      loadLocalKeyConfig();
      if (!Host.initialized) { await Storage.init(); Host.initialized = true; }
      return this.getSummary();
    },

    async mount(target, options = {}) {
      const container = typeof target === 'string' ? document.querySelector(target) : target;
      if (!container) throw new Error('AIModule.mount : conteneur introuvable.');
      injectStyles();
      loadLocalKeyConfig();
      Host.options = { ...Host.options, ...options };
      Host.container = container;
      if (!Host.initialized) { await Storage.init(); Host.initialized = true; }
      await loadTextCoursesList();

      container.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'ai-mod';
      container.appendChild(wrap);
      Host.rootEl = wrap;
      Host.mounted = true;
      render();
      return this;
    },

    unmount() {
      if (Host.container) Host.container.innerHTML = '';
      Host.rootEl = null;
      Host.mounted = false;
    },

    getSummary() {
      return {
        configured: Boolean(LocalConfig.apiKey && LocalConfig.apiKey.trim().length > 8),
        provider: LocalConfig.provider,
        model: LocalConfig.model,
        historyCount: State.historyCount
      };
    },

    // La clé API n'est JAMAIS incluse dans la synchro cloud
    getPayload() {
      return {
        historyCount: State.historyCount,
        lastPlanMd: State.lastPlanMd,
        lastSheetTitle: State.lastSheetTitle,
        lastSheetMd: State.lastSheetMd
      };
    },

    async loadPayload(data) {
      if (!data) return;
      if (!Host.initialized) { await Storage.init(); Host.initialized = true; }
      if (data.historyCount) State.historyCount = Math.max(State.historyCount, Number(data.historyCount) || 0);
      if (data.lastPlanMd && !State.lastPlanMd) State.lastPlanMd = data.lastPlanMd;
      if (data.lastSheetMd && !State.lastSheetMd) { State.lastSheetTitle = data.lastSheetTitle || ''; State.lastSheetMd = data.lastSheetMd; }
      await Storage.save();
    }
  };

  global.AIModule = AIModule;
})(window);
