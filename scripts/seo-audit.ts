/**
 * Audit SEO + GEO gratuit, sans dépendance : lit le sitemap d'un site puis contrôle chaque page.
 *
 *   npm run seo:audit                         # site en production (https://blackwire.ma)
 *   npm run seo:audit -- http://localhost:3000 # après « npm run build && npm start »
 *
 * Note sur 100 par page et note globale. Code de sortie 1 si une erreur bloquante est trouvée,
 * pour pouvoir l'utiliser en CI. Complète (sans les remplacer) Search Console, PageSpeed
 * Insights et le test des résultats enrichis de Google : voir docs/seo-geo.md.
 */

type Level = "error" | "warn" | "ok";
type Check = { level: Level; label: string; detail?: string };

const BASE = (process.argv[2] || "https://blackwire.ma").replace(/\/$/, "");
const UA = "Mozilla/5.0 (compatible; BlackwireSEOAudit/1.0)";
const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended"];

async function get(url: string) {
  const t0 = Date.now();
  const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow" });
  const text = await res.text();
  return { res, text, ms: Date.now() - t0 };
}

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").trim();

function meta(html: string, attr: "name" | "property", key: string) {
  const re = new RegExp(`<meta[^>]+${attr}="${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^>]*>`, "i");
  const tag = html.match(re)?.[0];
  return tag ? decode(tag.match(/content="([^"]*)"/i)?.[1] ?? "") : null;
}

function between(n: number, min: number, max: number, label: string, value: string | null): Check {
  if (!value) return { level: "error", label: `${label} absent` };
  if (n < min || n > max) return { level: "warn", label: `${label} : ${n} caractères (idéal ${min}-${max})`, detail: value };
  return { level: "ok", label: `${label} : ${n} caractères` };
}

function auditPage(url: string, html: string, status: number, ms: number, seenTitles: Map<string, string>): Check[] {
  const c: Check[] = [];
  c.push(status === 200 ? { level: "ok", label: "HTTP 200" } : { level: "error", label: `HTTP ${status}` });
  c.push(ms < 1500 ? { level: "ok", label: `Réponse serveur ${ms} ms` } : { level: "warn", label: `Réponse serveur lente : ${ms} ms` });

  const lang = html.match(/<html[^>]*\slang="([^"]+)"/i)?.[1];
  c.push(lang ? { level: "ok", label: `Langue déclarée : ${lang}` } : { level: "error", label: "Attribut lang absent sur <html>" });

  const title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "") || null;
  c.push(between(title?.length ?? 0, 30, 65, "Titre", title));
  if (title) {
    const dup = seenTitles.get(title);
    if (dup) c.push({ level: "warn", label: "Titre identique à une autre page", detail: dup });
    else seenTitles.set(title, url);
  }

  const desc = meta(html, "name", "description");
  c.push(between(desc?.length ?? 0, 70, 160, "Meta description", desc));

  const robots = meta(html, "name", "robots") ?? "";
  c.push(/noindex/i.test(robots) ? { level: "error", label: "Page en noindex", detail: robots } : { level: "ok", label: "Page indexable" });

  const canonical = html.match(/<link[^>]+rel="canonical"[^>]*>/i)?.[0]?.match(/href="([^"]+)"/i)?.[1];
  if (!canonical) c.push({ level: "warn", label: "Pas de balise canonical" });
  else {
    const norm = (u: string) => u.replace(/\/$/, "");
    const expected = new URL(url).pathname;
    const got = new URL(canonical, url).pathname;
    c.push(norm(got) === norm(expected) ? { level: "ok", label: "Canonical cohérente" } : { level: "warn", label: "Canonical pointe ailleurs", detail: canonical });
  }

  const h1 = html.match(/<h1[\s>]/gi)?.length ?? 0;
  c.push(h1 === 1 ? { level: "ok", label: "Un seul H1" } : { level: h1 === 0 ? "error" : "warn", label: `${h1} balise(s) H1 dans le HTML initial (idéal : 1)` });

  for (const k of ["og:title", "og:description", "og:image"]) {
    c.push(meta(html, "property", k) ? { level: "ok", label: `${k} présent` } : { level: "warn", label: `${k} absent (aperçu de partage dégradé)` });
  }

  const imgs = html.match(/<img\b[^>]*>/gi) ?? [];
  const noAlt = imgs.filter((t) => !/\salt=/i.test(t)).length;
  c.push(noAlt ? { level: "warn", label: `${noAlt}/${imgs.length} image(s) sans attribut alt` } : { level: "ok", label: `Images : ${imgs.length}, toutes avec alt` });

  const blocks = [...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  const types = new Set<string>();
  let invalid = 0;
  for (const b of blocks) {
    try {
      const walk = (o: unknown) => {
        if (Array.isArray(o)) return o.forEach(walk);
        if (o && typeof o === "object") {
          const t = (o as Record<string, unknown>)["@type"];
          if (typeof t === "string") types.add(t);
          if (Array.isArray(t)) t.forEach((x) => types.add(String(x)));
        }
      };
      walk(JSON.parse(b));
    } catch {
      invalid++;
    }
  }
  if (invalid) c.push({ level: "error", label: `${invalid} bloc(s) JSON-LD invalide(s)` });
  c.push(types.size ? { level: "ok", label: `Données structurées : ${[...types].join(", ")}` } : { level: "warn", label: "Aucune donnée structurée JSON-LD (GEO)" });

  // GEO : contenu réellement lisible sans JavaScript (les robots IA n'exécutent souvent pas le JS).
  const text = decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");
  const words = text.split(" ").filter((w) => w.length > 1).length;
  c.push(words >= 250 ? { level: "ok", label: `Texte servi dans le HTML : ~${words} mots` } : { level: "warn", label: `Peu de texte dans le HTML initial : ~${words} mots (contenu rendu en JavaScript ?)` });

  return c;
}

function score(checks: Check[]) {
  const pts = checks.reduce((s, c) => s + (c.level === "ok" ? 1 : c.level === "warn" ? 0.5 : 0), 0);
  return Math.round((pts / checks.length) * 100);
}

const icon = { ok: "  ✓", warn: "  !", error: "  ✗" } as const;

function print(title: string, checks: Check[], verbose: boolean) {
  console.log(`\n${title}  —  ${score(checks)}/100`);
  for (const c of checks) {
    if (c.level === "ok" && !verbose) continue;
    console.log(`${icon[c.level]} ${c.label}${c.detail ? `\n      ${c.detail}` : ""}`);
  }
}

async function main() {
  const verbose = process.argv.includes("--verbose");
  console.log(`Audit SEO + GEO de ${BASE}${verbose ? "" : "  (seuls les points à corriger sont listés ; --verbose pour tout voir)"}`);
  const all: Check[] = [];

  // Fichiers du site
  const site: Check[] = [];
  const robots = await get(`${BASE}/robots.txt`).catch(() => null);
  if (!robots || !robots.res.ok) site.push({ level: "error", label: "robots.txt introuvable" });
  else {
    site.push({ level: "ok", label: "robots.txt présent" });
    site.push(/sitemap:/i.test(robots.text) ? { level: "ok", label: "Sitemap déclaré dans robots.txt" } : { level: "warn", label: "Sitemap non déclaré dans robots.txt" });
    if (/^\s*disallow:\s*\/\s*$/im.test(robots.text) && /user-agent:\s*\*/i.test(robots.text)) site.push({ level: "warn", label: "robots.txt contient « Disallow: / » : vérifier qu'il ne bloque pas tout le site" });
    const missing = AI_BOTS.filter((b) => !robots.text.includes(b));
    site.push(missing.length ? { level: "warn", label: `Robots IA non cités explicitement : ${missing.join(", ")}` } : { level: "ok", label: "Robots IA explicitement autorisés (GEO)" });
  }
  const llms = await get(`${BASE}/llms.txt`).catch(() => null);
  site.push(llms?.res.ok && llms.text.startsWith("#") ? { level: "ok", label: "llms.txt présent (GEO)" } : { level: "warn", label: "llms.txt absent (GEO)" });

  const sm = await get(`${BASE}/sitemap.xml`).catch(() => null);
  let urls: string[] = [];
  if (!sm || !sm.res.ok) site.push({ level: "error", label: "sitemap.xml introuvable" });
  else {
    urls = [...sm.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
    site.push(urls.length ? { level: "ok", label: `sitemap.xml : ${urls.length} URL` } : { level: "error", label: "sitemap.xml vide" });
    site.push(/<lastmod>/.test(sm.text) ? { level: "ok", label: "Dates lastmod renseignées" } : { level: "warn", label: "Pas de lastmod dans le sitemap" });
  }
  const notFound = await get(`${BASE}/page-qui-n-existe-pas-${Date.now()}`).catch(() => null);
  site.push(notFound?.res.status === 404 ? { level: "ok", label: "Les pages inexistantes renvoient 404" } : { level: "warn", label: `Page inexistante : HTTP ${notFound?.res.status ?? "?"} (attendu 404)` });
  print("Fichiers du site", site, verbose);
  all.push(...site);

  // Les URL du sitemap pointent vers le domaine de production : on les réécrit vers BASE.
  const titles = new Map<string, string>();
  for (const u of urls.length ? urls : [`${BASE}/`]) {
    const path = new URL(u).pathname;
    const target = `${BASE}${path}`;
    try {
      const { res, text, ms } = await get(target);
      const checks = auditPage(target, text, res.status, ms, titles);
      print(path, checks, verbose);
      all.push(...checks);
    } catch (e) {
      const checks: Check[] = [{ level: "error", label: `Inaccessible : ${(e as Error).message}` }];
      print(path, checks, verbose);
      all.push(...checks);
    }
  }

  const errors = all.filter((c) => c.level === "error").length;
  const warns = all.filter((c) => c.level === "warn").length;
  console.log(`\nNote globale : ${score(all)}/100 · ${errors} erreur(s) · ${warns} avertissement(s)`);
  console.log("Pour aller plus loin (gratuit) : PageSpeed Insights, Search Console, Rich Results Test, Bing Webmaster Tools. Voir docs/seo-geo.md.");
  process.exit(errors ? 1 : 0);
}

main();
