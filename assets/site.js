/* PropSeek landing page — everything on the page is rendered from content (Admin → Landing page) */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // only http(s) links, data images, or files inside this site
  const url = u => { u = String(u || '').trim(); return /^(https?:\/\/|data:image\/)/i.test(u) || (u && !/^[a-z][a-z0-9+.-]*:/i.test(u)) ? u : ''; };
  const list = a => Array.isArray(a) ? a : [];
  const stars = n => '★'.repeat(Math.max(0, Math.min(5, Math.round(+n || 0))));
  const preview = /[?&]preview=1/.test(location.search);
  let C, shown = '', timer = null;

  /* ---------------- video ---------------- */
  function videoInfo(u) {
    u = url(u); if (!u) return null;
    let m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
    if (m) return { embed: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0`, thumb: `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` };
    m = u.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([\da-f]+))?/);
    if (m) return { embed: `https://player.vimeo.com/video/${m[1]}?autoplay=1${m[2] ? '&h=' + m[2] : ''}` };
    if (/facebook\.com|fb\.watch/.test(u)) return { embed: 'https://www.facebook.com/plugins/video.php?autoplay=true&show_text=false&href=' + encodeURIComponent(u) };
    return { file: u };
  }
  function videoHtml() {
    const v = C.video, info = videoInfo(v.url), poster = url(v.poster) || (info && info.thumb) || '';
    let inner;
    if (!info) inner = poster ? `<img src="${esc(poster)}" alt="">` : `<div class="soon"><i aria-hidden="true">▷</i>${esc(v.placeholder)}</div>`;
    else if (info.file) inner = `<video controls preload="metadata" playsinline src="${esc(info.file)}" ${poster ? `poster="${esc(poster)}"` : ''}></video>`;
    else inner = `<button type="button" class="play" data-embed="${esc(info.embed)}" aria-label="Play video" style="${poster ? `background-image:url('${esc(poster.replace(/'/g, '%27'))}')` : ''}"><i></i></button>`;
    return `<div class="video-wrap"><div class="video">${inner}</div>${v.caption ? `<p class="cap">${esc(v.caption)}</p>` : ''}</div>`;
  }

  // **word** = emphasis; everything else is plain text
  const rich = (s, tag = 'strong') => esc(s).replace(/\*\*(.+?)\*\*/g, `<${tag}>$1</${tag}>`);
  const rgb = (hex, d) => { const c = /^#[0-9a-f]{6}$/i.test(hex) ? hex : d; return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); };

  // background photos with the dark theme colour over them, so the text stays readable
  const pct = v => Math.max(0, Math.min(100, +v || 0)) / 100;
  function bgPhoto(src, cls, shade) {
    src = url(src); if (!src) return '';
    const c = rgb(C.theme.deep, '#0a2036').join(',');
    const safe = src.replace(/["'()\\\s]/g, x => '%' + x.charCodeAt(0).toString(16).padStart(2, '0'));
    return `<div class="bg ${cls}" style="background-image:linear-gradient(${shade(a => `rgba(${c},${a})`)}),url('${esc(safe)}')"></div>`;
  }
  function heroBg() {
    const h = C.hero, a = pct(h.overlay), m = pct(h.overlayMobile), phone = url(h.backgroundMobile) || url(h.background);
    return bgPhoto(h.background, 'wide', k => url(h.image) ? `${k(a)},${k(a)}` : `90deg,${k(a)} 0%,${k(a)} 38%,${k(a * .25)} 80%`)
      + bgPhoto(phone, 'phone-only', k => `${k(m)},${k(m)}`);
  }

  /* ---------------- sections ---------------- */
  const kick = t => t ? `<div class="kicker">${esc(t)}</div>` : '';
  const head = s => `${kick(s.eyebrow)}<h2>${rich(s.title)}</h2>${s.text ? `<p class="lead">${rich(s.text)}</p>` : ''}`;
  const pic = (src, alt, cls = '') => url(src) ? `<img class="${cls}" src="${esc(url(src))}" alt="${esc(alt)}" loading="lazy">` : '';
  const tel = p => 'tel:' + String(p || '').replace(/[^\d+]/g, '');
  const ext = 'target="_blank" rel="noopener"';
  // booking buttons go to the form, or straight to the calendar when the form is switched off
  const book = () => { const b = !C.form.enabled && /^https?:\/\//i.test(C.form.bookingUrl) ? C.form.bookingUrl : ''; return b ? `href="${esc(b)}" ${ext}` : 'href="#register"'; };
  const btn = (label, cls = '') => label ? `<a class="btn ${cls}" ${book()}>${esc(label)}</a>` : '';

  function field(name, label, type, extra) {
    return `<div class="field"><label for="${name}">${esc(label)}</label><input id="${name}" name="${name}" type="${type}" ${extra}><span class="msg"></span></div>`;
  }
  function select(name, label, options) {
    return `<div class="field"><label for="${name}">${esc(label)}</label><select id="${name}" name="${name}"><option value="">Select…</option>${list(options).map(o => `<option>${esc(o)}</option>`).join('')}</select><span class="msg"></span></div>`;
  }

  function render() {
    const H = C.header, h = C.hero, F = C.form, L = F.labels, O = F.options, f = C.footer;
    const logoHtml = `<a href="#top" class="logo">${url(H.logo) ? `<img src="${esc(url(H.logo))}" alt="PropSeek Buyers Agency">` : 'PropSeek'}</a>`;
    let out = `
<header class="topbar${H.sticky ? ' sticky' : ''}"><div class="wrap">${logoHtml}
  <div class="top-r">${H.phone ? `<a class="phone" href="${esc(tel(H.phone))}">${esc(H.phone)}</a>` : ''}${btn(H.button, 'nav-cta')}</div></div></header>
<main>
<section class="hero${url(h.image) ? '' : ' solo'}" id="hero">${heroBg()}<div class="wrap"><div>
  ${kick(h.eyebrow)}<h1>${rich(h.title, 'em')}</h1><p>${rich(h.text)}</p>${btn(h.button)}${h.fine ? `<p class="fine">${esc(h.fine)}</p>` : ''}</div>
  ${url(h.image) ? `<div><div class="image-wrap"><img class="hero-photo" src="${esc(url(h.image))}" alt=""></div>${h.imageNote ? `<div class="image-note">${esc(h.imageNote)}</div>` : ''}</div>` : ''}
</div></section>`;

    const sec = {}, N = C.stats;
    if (N.show && list(N.items).length) sec.stats = `<section class="stats" aria-label="PropSeek experience"><div class="wrap">${list(N.items).map(x => `<div class="stat${x.highlight ? ' hot' : ''}"><strong${/^★+$/.test(x.value) ? ` class="rating" aria-label="${x.value.length} stars"` : ''}>${esc(x.value)}</strong><span>${esc(x.label)}</span></div>`).join('')}</div></section>`;

    const S = C.story, V = C.video;
    if (S.show) sec.story = `<section class="section story" id="about"><div class="wrap">${kick(S.eyebrow)}<h2>${rich(S.title)}</h2><div class="founder-grid"><div>
      ${V.show ? videoHtml() : ''}
      ${list(S.metrics).length ? `<div class="metrics">${list(S.metrics).map(x => `<div><strong>${esc(x.value)}</strong><span>${esc(x.label)}</span></div>`).join('')}</div>` : ''}</div>
      <div class="founder-copy"><div class="founder">${pic(S.photo, S.name, 'portrait')}<p class="signature">${esc(S.name)}<span>${esc(S.role)}</span></p></div>
      ${String(S.text || '').split(/\n\s*\n/).map(p => `<p class="lead">${rich(p)}</p>`).join('')}${btn(S.button)}</div></div></div></section>`;

    const P = C.pains;
    if (P.show) sec.pains = `<section class="section"><div class="wrap two"><div>${head(P)}</div><div class="pains">${list(P.items).map(x => `<div class="pain"><span class="check" aria-hidden="true">✓</span>${esc(x)}</div>`).join('')}</div></div></section>`;

    const T = C.strategy;
    if (T.show) sec.strategy = `<section class="section pale"><div class="wrap">${head(T)}<div class="grid">${list(T.items).map(x => `<article class="step"><h3>${esc(x.title)}</h3><p>${rich(x.text)}</p></article>`).join('')}</div></div></section>`;

    const E = C.events;
    if (E.show && list(E.items).length) sec.events = `<section class="section line" id="events"><div class="wrap">${head(E)}<div class="event-grid">${list(E.items).map(x => `<figure class="event">${pic(x.image, x.caption)}${x.caption || x.detail ? `<figcaption><strong>${esc(x.caption)}</strong><span>${esc(x.detail)}</span></figcaption>` : ''}</figure>`).join('')}</div></div></section>`;

    const W = C.why, B = C.purchases, cases = list(B.items);
    if (W.show) sec.why = `<section class="section" id="why"><div class="wrap">${head(W)}
      ${url(W.image) || W.imageTitle ? `<div class="sold${url(W.image) ? '' : ' nopic'}">${pic(W.image, W.imageText)}<div class="sold-copy">${kick(W.imageEyebrow)}<h3>${esc(W.imageTitle)}</h3><p>${esc(W.imageText)}</p></div></div>` : ''}
      <div class="proof-row">${list(W.links).map(x => `<div class="proof"><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p>${url(x.url) ? `<a href="${esc(url(x.url))}" ${ext}>${esc(x.link)}</a>` : ''}</div>`).join('')}</div>
    </div></section>`;
    if (B.show && cases.length) sec.purchases = `<section class="section" id="purchases"><div class="wrap">${cases.map(x => `<article class="case${url(x.image) ? '' : ' nopic'}"><div class="case-copy">${kick(B.eyebrow)}<h3>${esc(x.place)}</h3><dl>${list(x.rows).map(r => { const i = r.indexOf(':'); return i < 0 ? `<div><dd>${esc(r)}</dd></div>` : `<div><dt>${esc(r.slice(0, i).trim())}</dt><dd>${esc(r.slice(i + 1).trim())}</dd></div>`; }).join('')}</dl>${x.note ? `<p class="note">${esc(x.note)}</p>` : ''}</div>${pic(x.image, 'Property purchased in ' + x.place)}</article>`).join('')}
    </div></section>`;

    const R = C.reviews;
    if (R.show && list(R.items).length) sec.reviews = `<section class="section pale" id="reviews"><div class="wrap center">
      <h2>${esc(R.title)}</h2>
      ${R.summary ? `<p><span class="stars">★★★★★</span> ${url(R.pageUrl) ? `<a href="${esc(url(R.pageUrl))}" ${ext}>${esc(R.summary)}</a>` : esc(R.summary)}</p>` : ''}
      <div class="slider"><div class="track" id="track">${list(R.items).map((x, i) => `<button type="button" class="review" data-review="${i}"><span class="stars">${stars(x.stars)}</span><span>“${esc(x.text)}”</span><b>${esc(x.name)}</b>${url(x.facebookUrl) ? '<small>View on Facebook →</small>' : ''}</button>`).join('')}</div>
      <div class="slide-nav"><button type="button" class="arrow" data-slide="-1" aria-label="Previous review">‹</button><div class="dots" id="dots"></div><button type="button" class="arrow" data-slide="1" aria-label="Next review">›</button></div></div>
    </div></section>`;

    const K = C.booking, points = list(K.points).length ? `<ul>${list(K.points).map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
    sec.booking = `<section class="section booking" id="register">${bgPhoto(K.background, '', k => `${k(pct(K.overlay))},${k(pct(K.overlay))}`)}<div class="wrap two"><div>${head(K)}${F.enabled ? points : ''}</div><div class="booking-card" id="formCard"><h3>${esc(K.cardTitle)}</h3>${F.enabled ? `
    <form id="leadForm" novalidate>
      <div class="fields">
        ${field('first_name', L.firstName, 'text', 'autocomplete="given-name" maxlength="100" placeholder="Your first name"')}
        ${field('mobile', L.mobile, 'tel', 'autocomplete="tel" inputmode="tel" placeholder="04xx xxx xxx"')}
        ${field('email', L.email, 'email', 'autocomplete="email" maxlength="190" placeholder="name@example.com"')}
        ${select('state', L.state, O.state)}
        ${select('looking_to', L.lookingTo, O.lookingTo)}
        ${select('super_balance', L.equity, O.equity)}
        ${select('buy_timeline', L.timeline, O.timeline)}
        ${select('preapproval', L.preapproval, O.preapproval)}
      </div>
      <div class="hp" aria-hidden="true"><label>Company<input name="company" tabindex="-1" autocomplete="off"></label></div>
      <label class="consent" id="consentWrap"><input type="checkbox" id="consent" name="consent"><span>${esc(F.consent)}</span></label>
      <button type="submit" class="btn" id="submitBtn">${esc(F.button)}</button>
      <p class="fine">${esc(F.privacy)}</p>
      <div class="form-status" id="formStatus" role="alert"></div>
    </form>
    <div class="success" aria-live="polite" id="success"></div>` : `${points}${btn(K.directButton)}<p class="fine">${esc(K.directNote)}</p>`}</div></div></section>`;

    const Q = C.faq, qs = list(Q.items).filter(x => x.q && x.a); // questions without an answer stay hidden
    if (Q.show && qs.length) sec.faq = `<section class="section pale"><div class="wrap faq"><h2>${esc(Q.title)}</h2>${qs.map(x => `<details><summary>${esc(x.q)}</summary><p>${esc(x.a)}</p></details>`).join('')}</div></section>`;

    const site = f.website ? (/^https?:/i.test(f.website) ? f.website : 'https://' + f.website) : '';
    out += LP_sectionOrder(C.layout.order).map(k => sec[k] || '').join('');
    out += `</main><footer class="foot"><div class="wrap"><div class="foothead">${logoHtml}<div>${[
      f.phone && `<a href="${esc(tel(f.phone))}">${esc(f.phone)}</a>`,
      f.email && `<a href="mailto:${esc(f.email)}">${esc(f.email)}</a>`,
      url(site) && `<a href="${esc(site)}" ${ext}>${esc(f.websiteLabel || f.website)}</a>`].filter(Boolean).join('')}</div></div><p>${esc(f.disclaimer)}</p><p>${esc(f.company)}</p></div></footer>`;
    if (C.mobileBar.show) out += `<div class="mcta" id="mcta">${btn(C.mobileBar.button)}</div>`;

    $('#page').innerHTML = out;
    document.title = C.seo.title;
    const md = $('meta[name="description"]'); if (md) md.content = C.seo.description;
    for (const k of ['deep', 'navy', 'gold', 'paper']) if (/^#[0-9a-f]{6}$/i.test(C.theme[k])) document.documentElement.style.setProperty('--' + k, C.theme[k]);
    if (F.enabled) bindForm();
    bindSlider(); headerSize();
    document.documentElement.classList.toggle('has-sticky', !!H.sticky);
    // the sticky mobile button gets out of the way while the form is on screen
    const bar = $('#mcta');
    if (bar && 'IntersectionObserver' in window) new IntersectionObserver(e => bar.classList.toggle('off', e[e.length - 1].isIntersecting)).observe($('#register'));
  }

  // sticky header gets smaller after scrolling (two limits, so it never flickers between sizes)
  function headerSize() {
    const t = $('.topbar.sticky'); if (!t) return;
    if (scrollY > 90) t.classList.add('small'); else if (scrollY < 10) t.classList.remove('small');
  }
  window.addEventListener('scroll', headerSize, { passive: true });

  /* ---------------- review slideshow ---------------- */
  function bindSlider() {
    clearInterval(timer);
    const track = $('#track'); if (!track) return;
    const dots = $('#dots');
    const per = () => Math.max(1, Math.round(track.clientWidth / (track.firstElementChild.offsetWidth || 1)));
    const pages = () => Math.max(1, Math.ceil(track.children.length / per()));
    const max = () => track.scrollWidth - track.clientWidth;
    const cur = () => max() <= 0 ? 0 : track.scrollLeft >= max() - 4 ? pages() - 1 : Math.round(track.scrollLeft / (track.clientWidth + 14));
    const go = i => track.scrollTo({ left: ((i + pages()) % pages()) * (track.clientWidth + 14), behavior: 'smooth' });
    function draw() {
      if (dots.children.length !== pages()) {
        dots.innerHTML = Array.from({ length: pages() }, (_, i) => `<button type="button" aria-label="Slide ${i + 1}"></button>`).join('');
        [...dots.children].forEach((d, i) => d.onclick = () => go(i));
      }
      [...dots.children].forEach((d, i) => d.classList.toggle('on', i === cur()));
    }
    document.querySelectorAll('[data-slide]').forEach(b => b.onclick = () => go(cur() + +b.dataset.slide));
    track.addEventListener('scroll', () => requestAnimationFrame(draw), { passive: true });
    window.onresize = draw; draw();
    const secs = +C.reviews.seconds;
    let hold = false;
    const box = track.parentElement;
    box.onmouseenter = box.onfocusin = box.ontouchstart = () => hold = true;
    box.onmouseleave = box.onfocusout = () => hold = false;
    if (secs > 0 && !matchMedia('(prefers-reduced-motion:reduce)').matches)
      timer = setInterval(() => { if (!hold && !document.hidden && $('#modal').hidden) go(cur() + 1); }, secs * 1000);
  }

  /* ---------------- popup (Facebook review, event photo) ---------------- */
  const modal = $('#modal'), mbody = $('#modalBody');
  let lastFocus = null;
  function openModal(html, wide) {
    lastFocus = document.activeElement;
    mbody.innerHTML = html; modal.firstElementChild.classList.toggle('wide', !!wide);
    modal.hidden = false; document.body.style.overflow = 'hidden'; $('.modal-x').focus();
  }
  function closeModal() { modal.hidden = true; mbody.innerHTML = ''; document.body.style.overflow = ''; lastFocus && lastFocus.focus(); }
  modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('.modal-x')) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

  document.addEventListener('click', e => {
    const play = e.target.closest('.play');
    if (play) {
      const fr = document.createElement('iframe');
      fr.src = play.dataset.embed; fr.title = 'Video'; fr.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media'; fr.allowFullscreen = true;
      play.replaceWith(fr); return;
    }
    const rv = e.target.closest('[data-review]');
    if (rv) {
      const r = C.reviews.items[+rv.dataset.review], link = url(r.facebookUrl), page = url(C.reviews.pageUrl);
      const w = Math.min(500, window.innerWidth - 64);
      openModal(link
        ? `<iframe title="Facebook review by ${esc(r.name)}" src="https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(link)}&show_text=true&width=${w}" allow="encrypted-media"></iframe>
           <p><a class="btn sm" href="${esc(link)}" target="_blank" rel="noopener">Open on Facebook</a></p>`
        : `<blockquote><span class="stars">${stars(r.stars)}</span><br>“${esc(r.text)}”<br><br><b>${esc(r.name)}</b></blockquote>
           ${page ? `<p><a class="btn sm" href="${esc(page)}" target="_blank" rel="noopener">See our reviews on Facebook</a></p>` : ''}`);
      window.LPTrack && LPTrack.track('cta_click', 'Review · ' + r.name);
      return;
    }
    const photo = e.target.closest('.event img');
    if (photo) openModal(`<img src="${esc(photo.getAttribute('src'))}" alt="${esc(photo.alt)}"><p>${esc(photo.alt)}</p>`, true);
  });

  /* ---------------- lead form ---------------- */
  const RULES = {
    first_name: [v => v.trim().length >= 1, 'Please enter your first name'],
    mobile: [v => /^04\d{8}$/.test(v.replace(/\D/g, '')), 'Enter an Australian mobile (04xx xxx xxx)'],
    email: [v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), 'Please enter a valid email'],
    state: [v => !!v, 'Please choose one'], looking_to: [v => !!v, 'Please choose one'], super_balance: [v => !!v, 'Please choose one'],
    buy_timeline: [v => !!v, 'Please choose one'], preapproval: [v => !!v, 'Please choose one']
  };
  function bindForm() {
    const form = $('#leadForm'), btn = $('#submitBtn'), status = $('#formStatus'), mob = form.elements.mobile;
    mob.addEventListener('input', () => {
      let v = mob.value.replace(/[^\d+]/g, '');
      if (v.startsWith('+61')) v = '0' + v.slice(3);
      v = v.replace(/\D/g, '').slice(0, 10);
      mob.value = v.replace(/^(\d{4})(\d{0,3})(\d{0,3}).*/, (m, a, b, c) => [a, b, c].filter(Boolean).join(' '));
    });
    const check = k => {
      const el = form.elements[k], box = el.closest('.field'), ok = RULES[k][0](el.value);
      box.classList.toggle('err', !ok); box.querySelector('.msg').textContent = ok ? '' : RULES[k][1];
      return ok;
    };
    for (const k in RULES) form.elements[k].addEventListener('input', () => { if (form.elements[k].closest('.field').classList.contains('err')) check(k); });
    form.elements.consent.addEventListener('change', e => { if (e.target.checked) $('#consentWrap').classList.remove('err'); });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      status.classList.remove('show');
      if (form.elements.company.value) return; // honeypot
      const bad = Object.keys(RULES).filter(k => !check(k)), agreed = form.elements.consent.checked;
      $('#consentWrap').classList.toggle('err', !agreed);
      if (bad.length || !agreed) { form.elements[bad[0] || 'consent'].focus(); window.LPTrack && LPTrack.track('form_error'); return; }
      window.LPTrack && LPTrack.track('form_submit');
      const qs = new URLSearchParams(location.search), val = k => form.elements[k].value.trim();
      const data = {
        first_name: val('first_name'), email: val('email').toLowerCase(), mobile: val('mobile').replace(/\D/g, ''),
        state: val('state'), looking_to: val('looking_to'), super_balance: val('super_balance'),
        buy_timeline: val('buy_timeline'), preapproval: val('preapproval'),
        event_name: 'Free 30-min strategy session with San',
        page_url: location.href.slice(0, 500), referrer: (document.referrer || '').slice(0, 500),
        visitor_id: (window.LPTrack && LPTrack.vid) || '',
        event_id: 'lead_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10),
        user_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || ''
      };
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid'].forEach(k => data[k] = qs.get(k) || '');

      if (preview) return success(data); // preview never creates a real lead
      btn.disabled = true; btn.textContent = 'Sending…';
      let sent = false, message = '';
      try {
        const r = await LP_DB.post('leads', data);
        sent = r.ok;
        if (!r.ok) { const j = await r.json().catch(() => ({})); if (/Too many/.test(j.message || '')) message = j.message; }
      } catch (err) { /* network error: shown below */ }
      btn.disabled = false; btn.textContent = C.form.button;
      if (!sent) { status.textContent = message || 'Sorry, something went wrong sending your details. Please try again in a moment.'; status.classList.add('show'); return; }
      success(data);
      if (window.fbq) fbq('track', 'Lead', { content_name: data.event_name }, { eventID: data.event_id });
      if (window.gtag) gtag('event', 'generate_lead');
    });
  }

  function success(data) {
    const F = C.form;
    let book = /^https?:\/\//i.test(F.bookingUrl) ? F.bookingUrl : '';
    let frame = '';
    if (book) {
      try {
        const u = new URL(book);
        u.searchParams.set('name', data.first_name); u.searchParams.set('email', data.email);
        book = u.href;
        // only calendar services that allow being shown inside a page
        if (/(^|\.)calendly\.com$|(^|\.)cal\.com$|^calendar\.google\.com$/.test(u.hostname)) frame = `<iframe title="Booking calendar" src="${esc(book)}"></iframe>`;
      } catch (e) { book = ''; }
    }
    $('#success').innerHTML = book
      ? `<h3>${esc(F.bookingTitle)}</h3>${frame}<p><a class="btn" href="${esc(book)}" target="_blank" rel="noopener">${esc(F.bookingButton)}</a></p>`
      : `<h3>${esc(F.successTitle)}, ${esc(data.first_name)}</h3><p>${esc(F.successText)}</p>`;
    $('#formCard').classList.add('done');
    $('#formCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------------- load content ---------------- */
  function show(saved) {
    const next = LP_mergeContent(LP_DEFAULT_CONTENT, LP_upgradeContent(saved)), sig = JSON.stringify(next);
    document.body.classList.remove('loading');
    if (sig === shown) return;
    // don't wipe the form while someone is filling it in
    const form = $('#leadForm');
    if (form && ([...form.querySelectorAll('input:not([type=checkbox]),select')].some(el => el.value) || $('#formCard').classList.contains('done'))) return;
    shown = sig; C = next; render();
    if (location.hash.length > 1) { const t = document.getElementById(location.hash.slice(1)); t && t.scrollIntoView(); }
  }

  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  if (preview) {
    show(read('lp_preview'));
  } else {
    const cached = read('lp_content');
    if (cached) show(cached);
    const fallback = setTimeout(() => show(cached), 1500);
    window.LP_onRemote = remote => {
      clearTimeout(fallback);
      if (remote) { try { localStorage.setItem('lp_content', JSON.stringify(remote)); } catch (e) {} show(remote); }
      else show(cached);
    };
    if (window.LP_remote !== undefined) LP_onRemote(window.LP_remote);
  }
})();
