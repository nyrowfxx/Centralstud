/**
 * MailModule — Boîte de réception universitaire par transfert auto (Supabase) + secours .eml local
 * API publique (window.MailModule) :
 *   - initSilent(options)
 *   - mount(target, options)
 *   - unmount()
 *   - refreshNow()
 *   - getSummary()
 *   - getPayload()
 *   - loadPayload(data, options)
 */
(function (global) {
  'use strict';

  const STYLE_ID = 'mail-module-styles';
  const DB_NAME = 'centralstud_mail_db';

  const MODULE_CSS = `
    .ml-mod {
      --ml-surface: rgba(15, 23, 42, 0.78);
      --ml-surface-alt: rgba(10, 17, 30, 0.78);
      --ml-border: rgba(148, 179, 214, 0.16);
      --ml-border-glow: rgba(56, 189, 248, 0.45);
      --ml-text: #f1f5f9;
      --ml-text-sec: #cbd5e1;
      --ml-muted: #8ca0bc;
      --ml-primary: #38bdf8;
      --ml-primary-soft: rgba(56, 189, 248, 0.14);
      --ml-grad: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
      --ml-ok: #34d399;
      --ml-ok-bg: rgba(16, 185, 129, 0.16);
      --ml-warn-bg: rgba(245, 158, 11, 0.14);
      color: var(--ml-text);
      font-family: inherit;
    }
    .ml-mod * { box-sizing: border-box; }
    .ml-hidden { display: none !important; }

    .ml-card {
      background: var(--ml-surface);
      backdrop-filter: blur(16px);
      border: 1px solid var(--ml-border);
      border-radius: 16px;
      padding: 1rem 1.15rem;
      margin-bottom: 1rem;
    }
    .ml-row { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
    .ml-between { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; }
    .ml-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }

    .ml-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 0.38rem;
      min-height: 36px; padding: 0.38rem 0.82rem; border-radius: 10px;
      border: 1px solid var(--ml-border); background: var(--ml-surface-alt);
      color: var(--ml-text); font-family: inherit; font-size: 0.83rem; font-weight: 600;
      cursor: pointer; text-decoration: none; transition: all 0.14s;
    }
    .ml-btn:hover:not(:disabled) { border-color: var(--ml-border-glow); background: var(--ml-primary-soft); }
    .ml-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .ml-btn-primary { background: var(--ml-grad); border-color: rgba(147,197,253,0.38); color: #fff; }
    .ml-btn-danger { background: rgba(244, 63, 94, 0.15); border-color: rgba(251,113,133,0.4); color: #fda4af; }
    .ml-btn-sm { min-height: 30px; padding: 0.22rem 0.62rem; font-size: 0.78rem; }

    .ml-badge {
      display: inline-flex; align-items: center; gap: 0.32rem; padding: 0.18rem 0.58rem;
      border-radius: 999px; font-size: 0.73rem; font-weight: 700; border: 1px solid transparent;
    }
    .ml-badge-ok { background: var(--ml-ok-bg); color: #6ee7b7; border-color: rgba(52,211,153,0.35); }
    .ml-badge-info { background: var(--ml-primary-soft); color: #7dd3fc; border-color: var(--ml-border-glow); }
    .ml-badge-warn { background: var(--ml-warn-bg); color: #fcd34d; border-color: rgba(251,191,36,0.35); }
    .ml-badge-neutral { background: var(--ml-surface-alt); color: var(--ml-text-sec); border-color: var(--ml-border); }

    .ml-input {
      width: 100%; min-height: 36px; padding: 0.45rem 0.72rem;
      border-radius: 10px; border: 1px solid var(--ml-border);
      background: rgba(7, 13, 25, 0.82); color: var(--ml-text);
      font-family: inherit; font-size: 0.86rem;
    }
    .ml-input:focus { outline: none; border-color: var(--ml-primary); }
    .ml-muted { color: var(--ml-muted); font-size: 0.82rem; }

    .ml-addr-box {
      display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap;
      padding: 0.78rem 0.95rem; border-radius: 12px;
      background: rgba(7, 13, 25, 0.82); border: 1px solid var(--ml-border-glow);
      margin: 0.65rem 0;
    }
    .ml-addr-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.95rem; font-weight: 800; color: #7dd3fc; word-break: break-all;
    }

    .ml-tabs { display: flex; gap: 0.4rem; flex-wrap: wrap; margin: 0.65rem 0; }
    .ml-tab {
      padding: 0.28rem 0.68rem; border-radius: 8px; border: 1px solid var(--ml-border);
      background: rgba(7, 13, 25, 0.65); color: var(--ml-text-sec);
      font-size: 0.78rem; font-weight: 600; cursor: pointer;
    }
    .ml-tab.active { background: var(--ml-primary-soft); border-color: var(--ml-border-glow); color: #7dd3fc; }
    .ml-steps { margin: 0.5rem 0 0; padding-left: 1.2rem; color: var(--ml-text-sec); font-size: 0.84rem; line-height: 1.55; }
    .ml-steps li { margin-bottom: 0.28rem; }
    .ml-steps strong { color: #fff; }

    .ml-shell {
      display: grid;
      grid-template-columns: 350px minmax(0, 1fr);
      gap: 1rem;
      min-height: 520px;
      align-items: start;
    }
    .ml-list-pane {
      background: var(--ml-surface); border: 1px solid var(--ml-border);
      border-radius: 16px; overflow: hidden; display: flex; flex-direction: column;
      max-height: 74vh;
    }
    .ml-list-head { padding: 0.8rem; border-bottom: 1px solid var(--ml-border); background: rgba(10,17,30,0.65); }
    .ml-list-scroll { overflow-y: auto; flex: 1; }

    .ml-item {
      padding: 0.78rem 0.9rem; border-bottom: 1px solid rgba(148,179,214,0.1);
      cursor: pointer; transition: background 0.12s; position: relative;
    }
    .ml-item:hover { background: rgba(56, 189, 248, 0.08); }
    .ml-item.active { background: rgba(56, 189, 248, 0.16); border-left: 3px solid #38bdf8; }
    .ml-item.unread .ml-item-subj { font-weight: 800; color: #fff; }
    .ml-item.unread::after {
      content: ''; position: absolute; right: 10px; top: 14px;
      width: 8px; height: 8px; border-radius: 50%; background: #38bdf8;
    }
    .ml-item-from { font-size: 0.78rem; color: var(--ml-text-sec); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-right: 16px; }
    .ml-item-subj { font-size: 0.88rem; font-weight: 600; color: #e2e8f0; margin: 0.18rem 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ml-item-snip { font-size: 0.76rem; color: var(--ml-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .ml-reader {
      background: var(--ml-surface); border: 1px solid var(--ml-border);
      border-radius: 16px; min-height: 520px; display: flex; flex-direction: column; overflow: hidden;
    }
    .ml-reader-head { padding: 1rem 1.2rem; border-bottom: 1px solid var(--ml-border); background: rgba(10,17,30,0.62); }
    .ml-reader-body { padding: 1.2rem; flex: 1; overflow-y: auto; line-height: 1.65; font-size: 0.92rem; color: #e2e8f0; white-space: pre-wrap; word-break: break-word; }
    .ml-iframe { width: 100%; min-height: 440px; flex: 1; border: none; background: #fff; }

    .ml-dropzone {
      border: 1.5px dashed rgba(148, 189, 230, 0.32); border-radius: 12px;
      padding: 0.9rem; text-align: center; background: rgba(7, 13, 25, 0.5);
    }

    @media (max-width: 960px) {
      .ml-shell, .ml-grid-2 { grid-template-columns: 1fr; }
      .ml-list-pane { max-height: 360px; }
    }
  `;

  const FORWARD_GUIDES = {
    roundcube: `
      <ol class="ml-steps">
        <li>Ouvre le webmail de ta fac (<strong>Roundcube</strong>).</li>
        <li>Va dans <strong>Paramètres → Filtres</strong> (ou <strong>Redirection</strong>).</li>
        <li>Crée un filtre nommé <em>Centralstud</em>, choisis <strong>Tous les messages</strong> (ou filtre sur les mails des profs/scolarité).</li>
        <li>En action, choisis <strong>Envoyer une copie du message à</strong> et colle ton adresse Centralstud ci-dessus.</li>
      </ol>
    `,
    zimbra: `
      <ol class="ml-steps">
        <li>Ouvre ton webmail universitaire (<strong>Partage / Zimbra</strong>).</li>
        <li>Va dans <strong>Préférences → Mail → Réception des mails</strong>.</li>
        <li>Dans <strong>Faire suivre une copie à</strong>, colle ton adresse Centralstud ci-dessus.</li>
        <li>Laisse <em>Ne pas conserver une copie locale</em> décoché, puis clique sur <strong>Enregistrer</strong>.</li>
      </ol>
    `,
    outlook: `
      <ol class="ml-steps">
        <li>Ouvre ton <strong>Outlook Web universitaire</strong>.</li>
        <li>Clique sur <strong>⚙</strong> en haut à droite → <strong>Courrier → Transfert</strong>.</li>
        <li>Active le transfert, colle ton adresse Centralstud et coche <strong>Conserver une copie des messages transférés</strong>.</li>
      </ol>
    `
  };

  const State = {
    alias: '',
    webmailUrl: '',
    localMessages: [],
    cloudMessages: []
  };

  const UIState = {
    folder: 'inbox',
    search: '',
    selectedId: null,
    showSetup: false,
    guideTab: 'roundcube',
    loading: false,
    infoMsg: ''
  };

  const Host = {
    container: null,
    rootEl: null,
    mounted: false,
    initialized: false,
    options: {
      getSupabase: () => null,
      getUser: () => null,
      getMailDomain: () => 'mail.centralstud.fr',
      onOpenCloudSettings: null,
      onToast: null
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

  function fmtDateShort(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      const now = new Date();
      if (d.toDateString() === now.toDateString()) {
        return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      }
      return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
    } catch { return ''; }
  }

  function fmtDateFull(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('fr-FR', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch { return iso; }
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
        const req = tx.objectStore('store').get('mail_state');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
      if (saved) {
        State.webmailUrl = saved.webmailUrl || '';
        State.localMessages = Array.isArray(saved.localMessages) ? saved.localMessages : [];
      }
    },
    async save() {
      if (!this.db) await this.init();
      return new Promise((resolve) => {
        const tx = this.db.transaction('store', 'readwrite');
        tx.objectStore('store').put({
          id: 'mail_state',
          webmailUrl: State.webmailUrl,
          localMessages: State.localMessages
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
  };

  const EmlParser = {
    decodeHeader(val) {
      return String(val || '').replace(/=\?([^?]+)\?([BQ])\?([^?]+)\?=/gi, (_, cs, enc, txt) => {
        try {
          if (enc.toUpperCase() === 'B') {
            const bin = atob(txt);
            const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
            return new TextDecoder(cs || 'utf-8').decode(bytes);
          }
          const q = txt.replace(/_/g, ' ').replace(/=([0-9A-F]{2})/gi, (__, h) => String.fromCharCode(parseInt(h, 16)));
          const bytes = Uint8Array.from(q, c => c.charCodeAt(0));
          return new TextDecoder(cs || 'utf-8').decode(bytes);
        } catch { return txt; }
      }).trim();
    },
    parse(raw, fileName) {
      const norm = String(raw || '').replace(/\r\n/g, '\n');
      const splitIdx = norm.indexOf('\n\n');
      const headRaw = splitIdx > -1 ? norm.slice(0, splitIdx) : norm;
      const bodyRaw = splitIdx > -1 ? norm.slice(splitIdx + 2) : '';

      const unfolded = headRaw.replace(/\n[ \t]+/g, ' ');
      const headers = {};
      for (const line of unfolded.split('\n')) {
        const idx = line.indexOf(':');
        if (idx > 0) headers[line.slice(0, idx).toLowerCase().trim()] = line.slice(idx + 1).trim();
      }

      const sender = this.decodeHeader(headers.from || 'Expéditeur inconnu');
      const subject = this.decodeHeader(headers.subject || fileName || '(Sans objet)');
      const dateObj = headers.date ? new Date(headers.date) : new Date();
      const receivedAt = isNaN(dateObj.getTime()) ? new Date().toISOString() : dateObj.toISOString();

      let text = bodyRaw;
      const ct = headers['content-type'] || '';
      const bMatch = ct.match(/boundary="?([^";\n]+)"?/i);
      if (bMatch) {
        const parts = bodyRaw.split('--' + bMatch[1]);
        const plainPart = parts.find(p => /text\/plain/i.test(p));
        if (plainPart) {
          const pSplit = plainPart.indexOf('\n\n');
          if (pSplit > -1) text = plainPart.slice(pSplit + 2).trim();
        }
      }

      text = text.replace(/=\n/g, '').replace(/=([0-9A-F]{2})/gi, (_, h) => {
        try { return String.fromCharCode(parseInt(h, 16)); } catch { return ''; }
      });

      return {
        id: 'local_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
        sender,
        subject,
        body_text: text.trim().slice(0, 80000),
        body_html: '',
        is_read: false,
        is_starred: false,
        folder: 'inbox',
        source: 'eml',
        received_at: receivedAt
      };
    }
  };

  function getAllMessages() {
    return [...State.cloudMessages, ...State.localMessages]
      .sort((a, b) => String(b.received_at || '').localeCompare(String(a.received_at || '')));
  }

  async function ensureAliasAndFetchCloud() {
    const sb = Host.options.getSupabase?.();
    const user = Host.options.getUser?.();
    if (!sb || !user) {
      State.alias = '';
      State.cloudMessages = [];
      return;
    }

    UIState.loading = true;
    if (Host.mounted) render();

    try {
      const { data: mb, error: mbErr } = await sb
        .from('centralstud_mailboxes')
        .select('alias')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!mbErr && mb && mb.alias) {
        State.alias = mb.alias;
      } else if (!mbErr) {
        const generated = 'etu-' + (Math.random().toString(36) + '000000').slice(2, 8);
        const { data: ins } = await sb
          .from('centralstud_mailboxes')
          .upsert({ user_id: user.id, alias: generated }, { onConflict: 'user_id' })
          .select('alias')
          .single();
        if (ins && ins.alias) State.alias = ins.alias;
      }

      const { data: msgs, error: msgErr } = await sb
        .from('centralstud_inbox')
        .select('*')
        .eq('user_id', user.id)
        .order('received_at', { ascending: false })
        .limit(100);

      if (!msgErr && Array.isArray(msgs)) {
        State.cloudMessages = msgs.map(m => ({ ...m, _cloud: true }));
      }
    } catch (err) {
      UIState.infoMsg = err.message || 'Erreur de lecture Supabase.';
    }

    UIState.loading = false;
    if (Host.mounted) render();
  }

  async function updateMessage(msg, patch) {
    Object.assign(msg, patch);
    if (msg._cloud) {
      const sb = Host.options.getSupabase?.();
      if (sb) await sb.from('centralstud_inbox').update(patch).eq('id', msg.id);
    } else {
      await Storage.save();
    }
    if (Host.mounted) render();
  }

  async function deleteMessage(msg) {
    if (!confirm(`Supprimer le message « ${msg.subject} » ?`)) return;
    if (UIState.selectedId === msg.id) UIState.selectedId = null;
    if (msg._cloud) {
      const sb = Host.options.getSupabase?.();
      if (sb) await sb.from('centralstud_inbox').delete().eq('id', msg.id);
      State.cloudMessages = State.cloudMessages.filter(m => m.id !== msg.id);
    } else {
      State.localMessages = State.localMessages.filter(m => m.id !== msg.id);
      await Storage.save();
    }
    if (Host.mounted) render();
  }

  async function sendTestMessage() {
    const sb = Host.options.getSupabase?.();
    const user = Host.options.getUser?.();
    const sample = {
      sender: 'Scolarité UFR <scolarite@universite.fr>',
      subject: '[INFO EXAMEN] Changement de salle — Partiel de Microéconomie',
      body_text: "Bonjour,\n\nVeuillez noter que l'examen de Microéconomie prévu vendredi matin est déplacé en Amphi B (bâtiment principal).\n\nMerci de vous présenter 15 minutes avant le début de l'épreuve muni de votre carte étudiante.\n\nCordialement,\nLe secrétariat pédagogique.",
      body_html: '',
      is_read: false,
      is_starred: false,
      folder: 'inbox',
      source: 'test'
    };

    if (sb && user) {
      const { data, error } = await sb
        .from('centralstud_inbox')
        .insert({ ...sample, user_id: user.id })
        .select('*')
        .single();
      if (error) {
        Host.options.onToast?.(`Erreur Supabase : ${error.message}`, 'error');
        return;
      }
      if (data) {
        State.cloudMessages.unshift({ ...data, _cloud: true });
        UIState.selectedId = data.id;
      }
      Host.options.onToast?.('Mail de test ajouté dans ta boîte Supabase !', 'ok');
    } else {
      const localMsg = { ...sample, id: 'test_' + Date.now().toString(36), received_at: new Date().toISOString() };
      State.localMessages.unshift(localMsg);
      UIState.selectedId = localMsg.id;
      await Storage.save();
      Host.options.onToast?.('Mail de test ajouté en local.', 'ok');
    }
    render();
  }

  function render() {
    if (!Host.mounted || !Host.rootEl) return;
    const user = Host.options.getUser?.();
    const domain = (Host.options.getMailDomain?.() || 'mail.centralstud.fr').trim();
    const forwardEmail = State.alias ? `${State.alias}@${domain}` : '';

    const all = getAllMessages();
    const unreadCnt = all.filter(m => !m.is_read && m.folder !== 'archive').length;
    const q = UIState.search.trim().toLowerCase();

    const filtered = all.filter(m => {
      if (UIState.folder === 'starred' && !m.is_starred) return false;
      if (UIState.folder === 'archive' && m.folder !== 'archive') return false;
      if (UIState.folder === 'inbox' && m.folder === 'archive') return false;
      if (!q) return true;
      return `${m.sender} ${m.subject} ${m.body_text}`.toLowerCase().includes(q);
    });

    const selected = all.find(m => m.id === UIState.selectedId) || null;
    const showSetup = UIState.showSetup || (!user && all.length === 0);

    let html = `
      <div class="ml-card">
        <div class="ml-between">
          <div class="ml-row">
            ${user
              ? `<span class="ml-badge ml-badge-ok">● Transfert Cloud actif</span>`
              : `<span class="ml-badge ml-badge-warn">Mode local (connecte Supabase pour le transfert auto)</span>`}
            <span class="ml-muted"><strong>${unreadCnt}</strong> non lu${unreadCnt > 1 ? 's' : ''} • ${all.length} message${all.length > 1 ? 's' : ''}</span>
          </div>
          <div class="ml-row">
            ${State.webmailUrl ? `<a href="${esc(State.webmailUrl)}" target="_blank" rel="noopener noreferrer" class="ml-btn ml-btn-sm">Ouvrir mon webmail ↗</a>` : ''}
            ${user ? `<button type="button" class="ml-btn ml-btn-primary ml-btn-sm" id="ml-refresh" ${UIState.loading ? 'disabled' : ''}>↻ Actualiser</button>` : ''}
            <button type="button" class="ml-btn ml-btn-sm" id="ml-test-btn">+ Simuler un mail</button>
            <button type="button" class="ml-btn ml-btn-sm" id="ml-toggle-setup">${showSetup ? 'Masquer config' : '⚙ Configurer transfert'}</button>
          </div>
        </div>
      </div>
    `;

    if (showSetup) {
      html += `
        <div class="ml-card">
          <div class="ml-grid-2">
            <div>
              <strong style="font-size:0.95rem;">1. Ton adresse de transfert automatique (Option 2)</strong>
              ${user ? `
                <p class="ml-muted" style="margin:0.4rem 0 0;">
                  Active une règle de transfert dans le webmail de ta fac vers cette adresse dédiée. Tes mots de passe ENT ne sont <strong>jamais</strong> demandés.
                </p>
                <div class="ml-addr-box">
                  <span class="ml-addr-code">${esc(forwardEmail || 'Génération…')}</span>
                  <button type="button" class="ml-btn ml-btn-primary ml-btn-sm" id="ml-copy-addr">Copier</button>
                </div>
                <div class="ml-tabs">
                  <button type="button" class="ml-tab ${UIState.guideTab === 'roundcube' ? 'active' : ''}" data-mtab="roundcube">Roundcube</button>
                  <button type="button" class="ml-tab ${UIState.guideTab === 'zimbra' ? 'active' : ''}" data-mtab="zimbra">Zimbra / Partage</button>
                  <button type="button" class="ml-tab ${UIState.guideTab === 'outlook' ? 'active' : ''}" data-mtab="outlook">Outlook Fac</button>
                </div>
                ${FORWARD_GUIDES[UIState.guideTab]}
              ` : `
                <p class="ml-muted" style="margin:0.5rem 0 0.85rem;">
                  Pour obtenir ton adresse personnelle de transfert automatique (ex. <code>etu-xxxx@${esc(domain)}</code>), connecte d'abord ton compte <strong>Supabase</strong>.
                </p>
                <button type="button" class="ml-btn ml-btn-primary" id="ml-goto-cloud">Se connecter / Créer un compte Supabase →</button>
              `}
            </div>

            <div style="display:flex;flex-direction:column;gap:0.85rem;">
              <div>
                <strong style="font-size:0.95rem;">2. Raccourci Webmail universitaire</strong>
                <p class="ml-muted" style="margin:0.35rem 0 0.5rem;">Enregistre l'URL de ton webmail fac pour l'ouvrir en 1 clic.</p>
                <div class="ml-row" style="flex-wrap:nowrap;">
                  <input type="url" class="ml-input" id="ml-wm-url" placeholder="https://webmail.univ-..." value="${esc(State.webmailUrl)}">
                  <button type="button" class="ml-btn ml-btn-sm" id="ml-save-wm" style="white-space:nowrap;">Enregistrer</button>
                </div>
              </div>

              <div class="ml-dropzone" id="ml-dz">
                <div style="font-weight:700;font-size:0.86rem;margin-bottom:0.35rem;">Secours hors-ligne : importer des fichiers .eml</div>
                <div class="ml-muted" style="margin-bottom:0.55rem;">Glisse-dépose un mail enregistré depuis ton webmail (.eml)</div>
                <label class="ml-btn ml-btn-sm">
                  Choisir un .eml
                  <input type="file" id="ml-eml-in" accept=".eml,message/rfc822" multiple class="ml-hidden">
                </label>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    html += `
      <div class="ml-shell">
        <div class="ml-list-pane">
          <div class="ml-list-head">
            <div class="ml-row" style="margin-bottom:0.55rem;">
              <button type="button" class="ml-tab ${UIState.folder === 'inbox' ? 'active' : ''}" data-mfolder="inbox">Réception</button>
              <button type="button" class="ml-tab ${UIState.folder === 'starred' ? 'active' : ''}" data-mfolder="starred">★ Favoris</button>
              <button type="button" class="ml-tab ${UIState.folder === 'archive' ? 'active' : ''}" data-mfolder="archive">Archives</button>
            </div>
            <input type="text" class="ml-input" id="ml-search" placeholder="Rechercher un prof, un objet…" value="${esc(UIState.search)}">
          </div>
          <div class="ml-list-scroll">
            ${filtered.length === 0 ? `
              <div style="padding:2rem 1rem;text-align:center;" class="ml-muted">
                Aucun message dans ce dossier.<br>Clique sur <strong>+ Simuler un mail</strong> pour tester l'affichage.
              </div>
            ` : filtered.map(m => `
              <div class="ml-item ${!m.is_read ? 'unread' : ''} ${selected && selected.id === m.id ? 'active' : ''}" data-open-mail="${esc(m.id)}">
                <div class="ml-between" style="gap:0.4rem;">
                  <div class="ml-item-from">${m.is_starred ? '★ ' : ''}${esc(m.sender)}</div>
                  <span class="ml-muted" style="font-size:0.72rem;flex-shrink:0;">${esc(fmtDateShort(m.received_at))}</span>
                </div>
                <div class="ml-item-subj">${esc(m.subject)}</div>
                <div class="ml-item-snip">${esc((m.body_text || '').replace(/\s+/g, ' ').slice(0, 95) || 'Message HTML')}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="ml-reader">
          ${selected ? `
            <div class="ml-reader-head">
              <div class="ml-between" style="margin-bottom:0.55rem;">
                <h3 style="margin:0;font-size:1.05rem;line-height:1.35;">${esc(selected.subject)}</h3>
                <div class="ml-row">
                  <button type="button" class="ml-btn ml-btn-sm" id="ml-act-star">${selected.is_starred ? '★ Favori' : '☆ Favori'}</button>
                  <button type="button" class="ml-btn ml-btn-sm" id="ml-act-read">${selected.is_read ? 'Marquer non lu' : 'Marquer lu'}</button>
                  <button type="button" class="ml-btn ml-btn-sm" id="ml-act-arch">${selected.folder === 'archive' ? 'Désarchiver' : 'Archiver'}</button>
                  <button type="button" class="ml-btn ml-btn-danger ml-btn-sm" id="ml-act-del">Supprimer</button>
                </div>
              </div>
              <div class="ml-between">
                <div style="font-size:0.84rem;color:#cbd5e1;"><strong>De :</strong> ${esc(selected.sender)}</div>
                <span class="ml-muted">${esc(fmtDateFull(selected.received_at))}</span>
              </div>
            </div>
            ${selected.body_html
              ? `<iframe class="ml-iframe" sandbox="" srcdoc="${esc(selected.body_html)}" title="Contenu du mail"></iframe>`
              : `<div class="ml-reader-body">${esc(selected.body_text || '(Message vide)')}</div>`}
          ` : `
            <div style="margin:auto;text-align:center;padding:2.5rem 1.5rem;max-width:400px;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">✉️</div>
              <div style="font-weight:700;margin-bottom:0.35rem;">Sélectionne un message à lire</div>
              <div class="ml-muted">Les mails transférés depuis ton webmail universitaire apparaîtront automatiquement ici.</div>
            </div>
          `}
        </div>
      </div>
    `;

    Host.rootEl.innerHTML = html;
    bindEvents(selected, forwardEmail);
  }

  function bindEvents(selected, forwardEmail) {
    const r = Host.rootEl;
    if (!r) return;

    r.querySelector('#ml-refresh')?.addEventListener('click', ensureAliasAndFetchCloud);
    r.querySelector('#ml-test-btn')?.addEventListener('click', sendTestMessage);
    r.querySelector('#ml-toggle-setup')?.addEventListener('click', () => { UIState.showSetup = !UIState.showSetup; render(); });
    r.querySelector('#ml-goto-cloud')?.addEventListener('click', () => Host.options.onOpenCloudSettings?.());

    r.querySelector('#ml-copy-addr')?.addEventListener('click', async () => {
      if (!forwardEmail) return;
      try {
        await navigator.clipboard.writeText(forwardEmail);
        Host.options.onToast?.('Adresse de transfert copiée !', 'ok');
      } catch {
        Host.options.onToast?.(forwardEmail, 'info');
      }
    });

    r.querySelector('#ml-save-wm')?.addEventListener('click', async () => {
      State.webmailUrl = (r.querySelector('#ml-wm-url')?.value || '').trim();
      await Storage.save();
      Host.options.onToast?.('Raccourci webmail enregistré.', 'ok');
      render();
    });

    r.querySelectorAll('[data-mtab]').forEach(btn => {
      btn.addEventListener('click', () => { UIState.guideTab = btn.dataset.mtab; render(); });
    });
    r.querySelectorAll('[data-mfolder]').forEach(btn => {
      btn.addEventListener('click', () => { UIState.folder = btn.dataset.mfolder; render(); });
    });

    const searchEl = r.querySelector('#ml-search');
    searchEl?.addEventListener('input', (e) => {
      const pos = e.target.selectionStart;
      UIState.search = e.target.value;
      render();
      const next = Host.rootEl?.querySelector('#ml-search');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    });

    r.querySelectorAll('[data-open-mail]').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.dataset.openMail;
        UIState.selectedId = id;
        const found = getAllMessages().find(m => m.id === id);
        if (found && !found.is_read) updateMessage(found, { is_read: true });
        else render();
      });
    });

    if (selected) {
      r.querySelector('#ml-act-star')?.addEventListener('click', () => updateMessage(selected, { is_starred: !selected.is_starred }));
      r.querySelector('#ml-act-read')?.addEventListener('click', () => updateMessage(selected, { is_read: !selected.is_read }));
      r.querySelector('#ml-act-arch')?.addEventListener('click', () => updateMessage(selected, { folder: selected.folder === 'archive' ? 'inbox' : 'archive' }));
      r.querySelector('#ml-act-del')?.addEventListener('click', () => deleteMessage(selected));
    }

    const handleEmlFiles = async (fileList) => {
      const files = Array.from(fileList || []);
      for (const f of files) {
        const text = await f.text();
        State.localMessages.unshift(EmlParser.parse(text, f.name));
      }
      if (files.length > 0) {
        await Storage.save();
        UIState.selectedId = State.localMessages[0].id;
        Host.options.onToast?.(`${files.length} fichier(s) .eml importé(s).`, 'ok');
        render();
      }
    };

    r.querySelector('#ml-eml-in')?.addEventListener('change', (e) => handleEmlFiles(e.target.files));
    const dz = r.querySelector('#ml-dz');
    if (dz) {
      dz.ondragover = (e) => { e.preventDefault(); dz.style.borderColor = '#38bdf8'; };
      dz.ondragleave = () => { dz.style.borderColor = ''; };
      dz.ondrop = (e) => { e.preventDefault(); dz.style.borderColor = ''; handleEmlFiles(e.dataTransfer?.files); };
    }
  }

  const MailModule = {
    async initSilent(options = {}) {
      Host.options = { ...Host.options, ...options };
      if (!Host.initialized) { await Storage.init(); Host.initialized = true; }
      await ensureAliasAndFetchCloud();
      return this.getSummary();
    },

    async mount(target, options = {}) {
      const container = typeof target === 'string' ? document.querySelector(target) : target;
      if (!container) throw new Error('MailModule.mount : conteneur introuvable.');
      injectStyles();
      Host.options = { ...Host.options, ...options };
      Host.container = container;
      if (!Host.initialized) { await Storage.init(); Host.initialized = true; }
      container.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'ml-mod';
      container.appendChild(wrap);
      Host.rootEl = wrap;
      Host.mounted = true;

      render();
      await ensureAliasAndFetchCloud();
      return this;
    },

    unmount() {
      if (Host.container) Host.container.innerHTML = '';
      Host.rootEl = null;
      Host.mounted = false;
    },

    refreshNow() { return ensureAliasAndFetchCloud(); },

    getSummary() {
      const all = getAllMessages();
      return {
        totalCount: all.length,
        unreadCount: all.filter(m => !m.is_read && m.folder !== 'archive').length,
        alias: State.alias
      };
    },

    getPayload() {
      return { webmailUrl: State.webmailUrl };
    },

    async loadPayload(data) {
      if (!data) return;
      if (!Host.initialized) { await Storage.init(); Host.initialized = true; }
      if (data.webmailUrl) State.webmailUrl = data.webmailUrl;
      await Storage.save();
      if (Host.mounted) render();
    }
  };

  global.MailModule = MailModule;
})(window);
