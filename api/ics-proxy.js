/**
 * Relais sécurisé Vercel pour les flux d'emploi du temps ENT (.ics / webcal)
 * Endpoint automatique sur Vercel : /api/ics-proxy?url=...
 */
module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Méthode non autorisée.' });

  const rawUrl = req.query && req.query.url;
  if (!rawUrl || typeof rawUrl !== 'string') {
    return res.status(400).json({ error: 'Paramètre "url" manquant.' });
  }

  let parsed;
  try {
    const normalized = rawUrl.trim().replace(/^webcal:\/\//i, 'https://');
    parsed = new URL(normalized);
  } catch {
    return res.status(400).json({ error: 'URL invalide.' });
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return res.status(400).json({ error: 'Protocole non autorisé (http/https uniquement).' });
  }

  // Protection basique contre les adresses locales / privées (SSRF)
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '::1' ||
    host.startsWith('127.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('169.254.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  ) {
    return res.status(403).json({ error: 'Hôte non autorisé.' });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(parsed.toString(), {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Centralstud-EDT/0.3 (+https://centralstud.vercel.app)',
        'Accept': 'text/calendar, text/plain, */*'
      }
    });
    clearTimeout(timeout);

    if (!response.ok) {
      return res.status(502).json({
        error: `Le serveur de l'université a répondu avec le code HTTP ${response.status}.`
      });
    }

    const text = await response.text();
    if (!text.includes('BEGIN:VCALENDAR')) {
      return res.status(422).json({
        error: "Le lien ne renvoie pas un calendrier .ics valide (l'ENT demande peut-être une connexion ou le lien a expiré)."
      });
    }

    // Cache Vercel de 5 min pour soulager l'ENT tout en restant en direct
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).send(text);
  } catch (err) {
    clearTimeout(timeout);
    const msg = err && err.name === 'AbortError'
      ? "Le serveur de l'université a mis trop de temps à répondre (timeout)."
      : `Impossible de joindre le serveur ENT : ${err.message}`;
    return res.status(502).json({ error: msg });
  }
};
