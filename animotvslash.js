const TMDB_KEY = "YOUR_TMDB_KEY";
const BASE = "https://animotvslash.org";
const SEARCH = BASE + "/search?q="; // verify against the live site

const slugify = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function getStreams(tmdbId, mediaType, season, episode) {
  return fetch(`https://api.themoviedb.org/3/tv/${tmdbId}?api_key=${TMDB_KEY}`)
    .then(r => r.json())
    .then(meta => fetch(SEARCH + encodeURIComponent(meta.name)))
    .then(r => r.text())
    .then(html => {
      const slug = slugify(""); // placeholder, see below
      return pickSlug(html);    // first href whose text ~ the title
    })
    .then(slug => fetch(`${BASE}/${slug}-episode-${episode}/`))
    .then(r => r.text())
    .then(html => extract(html))
    .catch(e => { console.error("[animotvslash]", e.message); return []; });
}

function pickSlug(html) {
  // cheap: first /xxx-episode-1/ link in the results
  const m = html.match(/href="(?:https?:\/\/[^"]+)?\/([a-z0-9-]+)-episode-1\/"/i);
  return m ? m[1] : null;
}

function extract(html) {
  const out = [];
  const re = /<iframe[^>]+src="(https?:[^"]+)"/gi;
  let m;
  while ((m = re.exec(html))) {
    const url = m[1];
    if (/\.m3u8|\.mp4/i.test(url)) {
      out.push({ name: "Animotvslash", title: "direct", url, quality: "auto",
        headers: { Referer: BASE + "/", "User-Agent": "Mozilla/5.0" } });
    } else {
      // embed host — Nuvio can't play these, hand to external player
      out.push({ name: "Animotvslash", title: "embed (external player)", url });
    }
  }
  return out;
}

module.exports = { getStreams };
