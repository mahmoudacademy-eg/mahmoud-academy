/* Landing-page set pieces: the hero key-art scene, the composed bands and the about block.
   Shared by the home page and the local design harness so both stay identical. */

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* Backdrop layers: faint world map, wireframe globe, pyramid silhouettes, film grain.
   All decorative, all aria-hidden, all built in the page rather than pasted from the poster. */
function sceneArt() {
  return `<div class="scene-art" aria-hidden="true">
      <span class="sa-map"></span>
      <span class="sa-sun"></span>
      <svg class="sa-globe" viewBox="0 0 200 200" fill="none" aria-hidden="true">
        <circle cx="100" cy="100" r="97"/>
        <ellipse cx="100" cy="100" rx="49" ry="97"/>
        <ellipse cx="100" cy="100" rx="80" ry="97"/>
        <ellipse cx="100" cy="100" rx="97" ry="34"/>
        <ellipse cx="100" cy="100" rx="97" ry="68"/>
        <line x1="3" y1="100" x2="197" y2="100"/>
        <line x1="100" y1="3" x2="100" y2="197"/>
      </svg>
      <span class="sa-haze"></span>
      <span class="sa-ground"></span>
      <svg class="sa-pyr" viewBox="0 0 240 100" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="pyrF" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#16295a"/>
            <stop offset="1" stop-color="#060d20"/>
          </linearGradient>
        </defs>
        <path d="M6 100 L58 26 L114 100 Z" fill="url(#pyrF)"/>
        <path d="M96 100 L128 62 L162 100 Z" fill="url(#pyrF)"/>
        <path d="M150 100 L200 40 L240 100 Z" fill="url(#pyrF)"/>
        <path d="M6 100 L58 26 L114 100" stroke="#E9C46A" stroke-opacity=".30" stroke-width="1"/>
        <path d="M58 26 L70 100" stroke="#E9C46A" stroke-opacity=".10"/>
        <path d="M96 100 L128 62 L162 100" stroke="#E9C46A" stroke-opacity=".16"/>
        <path d="M150 100 L200 40 L240 100" stroke="#E9C46A" stroke-opacity=".26" stroke-width="1"/>
        <path d="M200 40 L212 100" stroke="#E9C46A" stroke-opacity=".09"/>
      </svg>
      <span class="sa-grain"></span>
    </div>`;
}

/* The subject slot. A still cut-out today; the same slot takes a video later
   (hero_video_file_id in site settings) with no layout change. */
function subject(o) {
  const alt = esc(o.alt || 'المايسترو محمود حمدي');
  if (o.video) {
    return `<div class="scene-subject">
      <video class="scene-cut is-video ma-video" poster="${esc(o.videoPoster || '')}" muted loop playsinline preload="none" data-src="${esc(o.video)}"${o.videoSm ? ' data-src-sm="' + esc(o.videoSm) + '"' : ''} aria-label="${alt}"></video>
      <picture class="scene-still">
        <source srcset="${esc(o.webp)}" type="image/webp">
        <img class="scene-cut" src="${esc(o.png)}" alt="${alt}" width="${o.w || 860}" height="${o.h || 1090}" ${o.priority ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
      </picture>
    </div>`;
  }
  return `<div class="scene-subject">
      <picture>
        <source srcset="${esc(o.webp)}" type="image/webp">
        <img class="scene-cut" src="${esc(o.png)}" alt="${alt}" width="${o.w || 860}" height="${o.h || 1090}" ${o.priority ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
      </picture>
    </div>`;
}

/* Hero visual: the key-art panel with the cut-out on it. */
function heroVisual(s) {
  const custom = s.hero_video_file_id ? '/file/' + s.hero_video_file_id : '';
  /* Two encodes of the same calm loop: a phone gets the 480x600 file, everything
     else the 720x900 one. The poster is frame 0, so nothing pops when it starts. */
  const video = custom || '/assets/hero-loop-720.mp4';
  const videoSm = custom ? '' : '/assets/hero-loop-480.mp4';
  const videoPoster = custom ? '' : '/assets/hero-loop-poster.webp';
  return `<div class="scene hero-scene${video ? ' has-video' : ''}" data-parallax>
    ${sceneArt()}
    <span class="scene-glow" aria-hidden="true"></span>
    <span class="scene-ground" aria-hidden="true"></span>
    ${subject({ webp: '/assets/hero-cut.webp', png: '/assets/hero-cut.png', video, videoSm, videoPoster, alt: 'المايسترو محمود حمدي', w: 860, h: 1090, priority: true })}
    <span class="scene-vignette" aria-hidden="true"></span>
  </div>`;
}

/* Soft portrait for the about block: no card, no rectangle, edges melt into the page. */
function aboutPortrait(o) {
  o = o || {};
  const still = `<picture class="scene-still${o.video ? '' : ' on'}">
        <source srcset="/assets/portrait-cut.webp" type="image/webp">
        <img class="about-cut" src="/assets/portrait-cut.png" alt="المايسترو محمود حمدي" width="760" height="1045" loading="lazy" decoding="async">
      </picture>`;
  const vid = o.video
    ? `<video class="about-video ma-video" poster="${esc(o.poster || '')}" muted loop playsinline preload="none" data-src="${esc(o.video)}" aria-label="المايسترو محمود حمدي بيتكلم"></video>`
    : '';
  return `<div class="about-portrait" data-parallax>
      <span class="scene-glow" aria-hidden="true"></span>
      <span class="scene-ground" aria-hidden="true"></span>
      ${vid}
      ${still}
    </div>`;
}

/* A band whose visual side is one of his own panel images, shown at native size
   with the warm glow behind it and nothing else in the visual column. */
function artBand(o) {
  return `<section class="band band-still rv" id="${esc(o.id)}">
  <div class="band-visual" data-parallax>
    <span class="bv-glow" aria-hidden="true"></span>
    <img class="band-art-img" src="${esc(o.image)}" width="${o.w}" height="${o.h}" alt="${esc(o.alt || '')}" loading="lazy" decoding="async">
  </div>
  <div class="band-copy">
    <p class="eyebrow2">${esc(o.eyebrow)}</p>
    <h2>${esc(o.title)}</h2>
    <p class="small">${esc(o.text)}</p>
    <a class="btn${o.ghost ? ' ghost' : ''}" href="${esc(o.href)}">${esc(o.cta)}</a>
  </div>
</section>`;
}

module.exports = { sceneArt, subject, heroVisual, aboutPortrait, artBand, esc };
