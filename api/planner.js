// 2026-12-23 Year Code 2027 laukiančiųjų sąrašas: /planner/ forma -> ši funkcija -> MailerLite grupė LT arba EN (be Make).
// Vercel aplinkos kintamasis: MAILERLITE_KEY (tas pats raktas kaip knygos). Grupių ID nėra paslaptis.
// Raktas niekada nerašomas į kodą.

const KEY = process.env.MAILERLITE_KEY || "";
const GRUPES = { lt: "207653103036531954", en: "207653116437333238" };
const PASTAS = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LANGAS_MS = 10 * 60 * 1000;
const RIBA_IP = 5;
const pagalIp = new Map();
const matytiPastai = new Map();

function perDaug(ip, dabar) {
  const laikai = (pagalIp.get(ip) || []).filter(t => dabar - t < LANGAS_MS);
  laikai.push(dabar);
  pagalIp.set(ip, laikai);
  return laikai.length > RIBA_IP;
}

module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ ok: false }); return; }
  const b = req.body || {};
  const dabar = Date.now();
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "?";

  if (b.svetaine) { res.status(200).json({ ok: true }); return; }
  const laikas = Number(b.laikas);
  if (!laikas || laikas < 2500) { res.status(200).json({ ok: true }); return; }

  const pastas = String(b.email || "").trim().toLowerCase();
  if (!PASTAS.test(pastas) || pastas.length > 120) { res.status(400).json({ ok: false, klaida: "pastas" }); return; }
  if (perDaug(ip, dabar)) { res.status(429).json({ ok: false, klaida: "daug" }); return; }
  const kada = matytiPastai.get(pastas);
  if (kada && dabar - kada < 24 * 60 * 60 * 1000) { res.status(200).json({ ok: true }); return; }
  const GROUP = b.lang === "en" ? GRUPES.en : GRUPES.lt;
  if (!KEY) { res.status(503).json({ ok: false, klaida: "nenustatyta" }); return; }

  try {
    const r = await fetch("https://connect.mailerlite.com/api/subscribers", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json", "Authorization": "Bearer " + KEY },
      body: JSON.stringify({ email: pastas, groups: [GROUP] })
    });
    if (!r.ok) { res.status(502).json({ ok: false, klaida: "mailerlite" }); return; }
    if (matytiPastai.size > 5000) matytiPastai.clear();
    matytiPastai.set(pastas, dabar);
    res.status(200).json({ ok: true });
  } catch (e) {
    res.status(502).json({ ok: false, klaida: "mailerlite" });
  }
};
