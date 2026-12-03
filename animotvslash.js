const TMDB_KEY = "c606b61c87f5919f28347174b44fcdb5";
const BASE = "https://animotvslash.org";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

const norm = s => (s || "").toLowerCase()
  .replace(/\(.*?\)/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
const slugify = s => norm(s).replace(/ /g, "-");
const opts = { headers: { "User-Agent": UA } };

function getStreams(tmdbId, mediaType, season, episode) {
  return fetch(`https://api.themoviedb.org/3/tv/${tmdbId}?api_key=${TMDB_KEY}`)
    .then(r => r.json())
    .then(meta => {
      if (!meta || !meta.name) throw new Error("tmdb: no title");
      return fetch(BASE + "/?s=" + encodeURIComponent(meta.name), opts)
        .then(r => r.text())
        .then(html => {
          const slug = pickSlug(html, meta.name);
          if (!slug) throw new Error("search: no match for " + meta.name);
          return fetch(`${BASE}/${slug}-episode-${episode}/`, opts);
        })
        .then(r => {
          if (!r.ok) throw new Error("episode page " + r.status);
          return r.text();
        })
        .then(extract);
    })
    .catch(e => { console.error("[animotvslash]", e.message); return []; });
}

function pickSlug(html, title) {
  const want = norm(title);
  const tokens = want.split(" ").filter(t => t.length > 2);
  const re = /<a[^>]*href="(?:https?:\/\/animotvslash\.org)?\/([a-z0-9-]+)\/?"[^>]*>([\s\S]{0,300}?)<\/a>/gi;
  let best = null, bestScore = 0, m;
  while ((m = re.exec(html))) {
    const slug = m[1];
    if (/^(search|api|page|genre|az|movies|ongoing|completed|status)$/.test(slug)) continue;
    const text = norm(m[2].replace(/<[^>]+>/g, " "));
    if (!text) continue;
    let score = tokens.length ? tokens.filter(t => text.includes(t)).length / tokens.length : 0;
    if (slug === slugify(title)) score += 0.5;
    else if (text === want) score += 0.3;
    if (score > bestScore) { bestScore = score; best = slug; }
  }
  return bestScore >= 0.6 ? best : null;
}

function extract(html) {
  const out = [];
  const re = /<iframe[^>]+src="(https?:[^"]+)"/gi;
  let m;
  while ((m = re.exec(html))) {
    const url = m[1];
    if (/\.m3u8|\.mp4/i.test(url)) {
      out.push({ name: "Animotvslash", title: "direct", url, quality: "auto", headers: opts.headers });
    } else {
      out.push({ name: "Animotvslash", title: "embed (external player)", url });
    }
  }
  return out;
}

module.exports = { getStreams };
