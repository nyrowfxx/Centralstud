/**
 * Relais Vercel pour la réception d'e-mails transférés (Option 2)
 * Endpoint : POST /api/mail-inbound
 * Variables d'environnement Vercel requises :
 *   - SUPABASE_URL
 *   - SUPABASE_SECRET_KEY (ta NOUVELLE clé sb_secret_...)
 *   - INBOUND_MAIL_SECRET (un mot de passe long inventé par toi)
 */
module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-inbound-secret');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode POST uniquement.' });

  const secret = process.env.INBOUND_MAIL_SECRET;
  const supaUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supaUrl || !serviceKey || !secret) {
    return res.status(500).json({
      error: 'Variables serveur Vercel manquantes (SUPABASE_URL, SUPABASE_SECRET_KEY, INBOUND_MAIL_SECRET).'
    });
  }

  const providedSecret = req.headers['x-inbound-secret'] || (req.query && req.query.secret);
  if (providedSecret !== secret) {
    return res.status(401).json({ error: 'Clé webhook invalide.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const data = (body && body.data) ? body.data : (body || {});

  const rawTo = Array.isArray(data.to) ? data.to[0] : (data.to || data.recipient || '');
  const toMatch = String(rawTo).match(/([a-zA-Z0-9._+-]+)@/);
  const alias = toMatch ? toMatch[1].toLowerCase().trim() : '';

  if (!alias) {
    return res.status(400).json({ error: 'Destinataire (alias) introuvable dans le payload.' });
  }

  // Les nouvelles clés sb_secret_... s'envoient uniquement dans l'en-tête apikey
  const headers = serviceKey.startsWith('sb_')
    ? {
        'apikey': serviceKey,
        'Content-Type': 'application/json',
        'User-Agent': 'Centralstud-MailInbound/1.0'
      }
    : {
        'apikey': serviceKey,
        'Authorization': `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        'User-Agent': 'Centralstud-MailInbound/1.0'
      };

  try {
    // 1. Retrouver l'étudiant propriétaire de cet alias dans centralstud_mailboxes
    const lookupRes = await fetch(
      `${supaUrl}/rest/v1/centralstud_mailboxes?alias=eq.${encodeURIComponent(alias)}&select=user_id`,
      { headers }
    );
    if (!lookupRes.ok) {
      return res.status(502).json({ error: 'Erreur lors de la recherche de la boîte mail.' });
    }
    const rows = await lookupRes.json();
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(404).json({ error: `Aucun compte Centralstud associé à l'alias "${alias}".` });
    }

    const userId = rows[0].user_id;
    const sender = String(data.from || data.sender || 'Expéditeur inconnu').slice(0, 240);
    const subject = String(data.subject || '(Sans objet)').slice(0, 300);
    const bodyText = String(data.text || data.body_text || '').slice(0, 120000);
    const bodyHtml = String(data.html || data.body_html || '').slice(0, 200000);

    // 2. Enregistrer le mail dans centralstud_inbox
    const insRes = await fetch(`${supaUrl}/rest/v1/centralstud_inbox`, {
      method: 'POST',
      headers: { ...headers, 'Prefer': 'return=minimal' },
      body: JSON.stringify({
        user_id: userId,
        sender,
        subject,
        body_text: bodyText,
        body_html: bodyHtml,
        is_read: false,
        is_starred: false,
        folder: 'inbox',
        source: 'forward'
      })
    });

    if (!insRes.ok) {
      const errTxt = await insRes.text().catch(() => '');
      return res.status(502).json({ error: `Échec insertion Supabase : ${errTxt}` });
    }

    return res.status(200).json({ ok: true, alias });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Erreur interne.' });
  }
};
