/* PropSeek admin — "Landing page" content editor and "Updates" */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const DEF = window.LP_DEFAULT_CONTENT, merge = window.LP_mergeContent;
  const clone = o => JSON.parse(JSON.stringify(o));
  const h = (tag, props, ...kids) => {
    const el = document.createElement(tag);
    Object.assign(el, props || {});
    kids.flat().forEach(k => k != null && el.append(k));
    return el;
  };
  let A; // { sb, settings(), save(k,v), toast, fail }
  let draft = null, dirty = false;

  /* ---------------- what can be edited ----------------
     [path, label, type, extra]  types: text, area, color, bool, num, image, video, lines, list */
  const SHOW = k => [k + '.show', 'Show this section', 'bool'];
  const TT = k => [[k + '.title', 'Heading', 'text']];
  const TEXTS = [['title', 'Title', 'text'], ['text', 'Text', 'area']];
  const L = [['firstName', 'First name'], ['mobile', 'Mobile'], ['email', 'Email'], ['state', 'State'], ['lookingTo', 'Looking to do'], ['equity', 'Equity / savings'], ['timeline', 'Timeline'], ['preapproval', 'Pre-approval']];
  const EY = k => [k + '.eyebrow', 'Small heading', 'text'], TX = k => [k + '.text', 'Text', 'area'];
  const SECTION_NAMES = { stats: 'Numbers bar', story: 'About San + video', pains: 'Problems we solve', strategy: 'Strategy cards', events: 'Masterclasses / events', reviews: 'Client reviews (What our clients say)', why: 'Why PropSeek', purchases: 'Client purchases', booking: 'Booking section + form', faq: 'Questions (FAQ)' };
  const SCHEMA = [
    ['Section order', [['layout.order', 'Use ↑ ↓ or drag to change the order on the page. The header and hero stay at the top, the footer at the bottom.', 'order']]],
    ['Header', [['header.logo', 'Logo (light logo: the header is dark)', 'image'], ['header.phone', 'Phone (blank = hidden)', 'text'], ['header.button', 'Button text', 'text'], ['header.sticky', 'Keep the header at the top while scrolling', 'bool']]],
    ['Hero (top section)', [['hero.background', 'Background image: computer', 'image'], ['hero.overlay', 'Computer: darkness over the background, 0-100 (higher = text easier to read)', 'num'], ['hero.backgroundMobile', 'Background image: mobile (use a tall photo; blank = same as computer)', 'image'], ['hero.overlayMobile', 'Mobile: darkness over the background, 0-100', 'num'], ['hero.image', 'Right side image (optional)', 'image'], ['hero.imageNote', 'Small note under the right side image', 'text'],
      EY('hero'), ['hero.title', 'Main heading (**word** = gold)', 'area'], TX('hero'), ['hero.button', 'Button text', 'text'], ['hero.fine', 'Small line under the button', 'text']]],
    ['Numbers bar', [SHOW('stats'), ['stats.items', 'Numbers', 'list', [['value', 'Number (or ★★★★★)', 'text'], ['label', 'Label', 'text'], ['highlight', 'Highlight this one', 'bool']]]]],
    ['About San + video', [SHOW('story'), ['story.photo', 'San’s photo', 'image'], ['video.show', 'Show the video box', 'bool'], ['video.url', 'Video: YouTube, Vimeo or Facebook link, or upload an MP4', 'video'], ['video.poster', 'Video cover image (optional)', 'image'], ['video.caption', 'Video caption', 'text'], ['video.placeholder', 'Text shown while there is no video', 'text'],
      EY('story'), ...TT('story'), ['story.name', 'Name', 'text'], ['story.role', 'Role', 'text'], ['story.text', 'Story (blank line = new paragraph)', 'area'], ['story.metrics', 'Numbers under the video', 'list', [['value', 'Number', 'text'], ['label', 'Label', 'text']]], ['story.button', 'Button text', 'text']]],
    ['Problems we solve', [SHOW('pains'), EY('pains'), ...TT('pains'), TX('pains'), ['pains.items', 'Points (one per line)', 'lines']]],
    ['Strategy cards', [SHOW('strategy'), EY('strategy'), ...TT('strategy'), TX('strategy'), ['strategy.items', 'Cards (**word** = bold)', 'list', TEXTS]]],
    ['Masterclasses / events', [SHOW('events'), ...TT('events'), TX('events'), ['events.items', 'Event photos', 'list', [['image', 'Photo', 'image'], ['caption', 'Title', 'text'], ['detail', 'Details', 'text']], 'photos']]],
    ['Why PropSeek', [SHOW('why'), ['why.image', 'Photo', 'image'], EY('why'), ...TT('why'), TX('why'), ['why.imageEyebrow', 'Beside the photo: small heading', 'text'], ['why.imageTitle', 'Beside the photo: heading', 'text'], ['why.imageText', 'Beside the photo: text', 'area'],
      ['why.links', 'Link boxes', 'list', [['title', 'Title', 'text'], ['text', 'Text', 'area'], ['link', 'Link text', 'text'], ['url', 'Link address', 'text']]]]],
    ['Client purchases', [SHOW('purchases'), EY('purchases'), ['purchases.items', 'Purchases', 'list', [['image', 'Photo', 'image'], ['place', 'Place', 'text'], ['rows', 'Details, one per line, like “Land: 648 m²”', 'lines'], ['note', 'Small note (optional)', 'text']]]]],
    ['Client reviews', [SHOW('reviews'), ...TT('reviews'), ['reviews.summary', 'Rating line', 'text'], ['reviews.pageUrl', 'Your Facebook reviews page link', 'text'], ['reviews.seconds', 'Slide every … seconds (0 = off)', 'num'],
      ['reviews.items', 'Reviews', 'list', [['name', 'Name', 'text'], ['stars', 'Stars (1-5)', 'num'], ['text', 'Review', 'area'], ['facebookUrl', 'Link to this review on Facebook (opens in a popup)', 'text']]]]],
    ['Booking section + form', [['booking.background', 'Background image (remove = plain dark blue)', 'image'], ['booking.overlay', 'Darkness over the background, 0-100 (higher = text easier to read)', 'num'], EY('booking'), ...TT('booking'), TX('booking'), ['booking.points', 'Points (one per line)', 'lines'], ['booking.cardTitle', 'Heading of the white box', 'text'],
      ['form.enabled', 'Ask for details first (saved in Leads). Untick = all buttons open the calendar directly and no leads are saved here', 'bool'],
      ['form.bookingUrl', 'Booking calendar link (Calendly, Cal.com…). Blank = thank-you message only', 'text'],
      ...L.map(([k, n]) => ['form.labels.' + k, 'Field label: ' + n, 'text']),
      ...L.slice(3).map(([k, n]) => ['form.options.' + k, 'Choices for “' + n + '” (one per line)', 'lines']),
      ['form.consent', 'Consent text', 'area'], ['form.button', 'Form button text', 'text'], ['form.privacy', 'Privacy note', 'text'],
      ['form.bookingTitle', 'After the form: calendar heading', 'text'], ['form.bookingButton', 'After the form: calendar button', 'text'],
      ['form.successTitle', 'Thank-you heading (no calendar link)', 'text'], ['form.successText', 'Thank-you text (no calendar link)', 'area'],
      ['booking.directButton', 'Calendar button (when the form is off)', 'text'], ['booking.directNote', 'Note under it (when the form is off)', 'text']]],
    ['Questions (FAQ)', [SHOW('faq'), ...TT('faq'), ['faq.items', 'Questions (blank answer = hidden)', 'list', [['q', 'Question', 'text'], ['a', 'Answer', 'area']]]]],
    ['Footer + mobile button', [['footer.website', 'Website address', 'text'], ['footer.websiteLabel', 'Website link text', 'text'], ['footer.phone', 'Phone', 'text'], ['footer.email', 'Email', 'text'], ['footer.disclaimer', 'Disclaimer', 'area'], ['footer.company', 'Company line', 'text'], ['mobileBar.show', 'Show the sticky booking button on phones', 'bool'], ['mobileBar.button', 'Sticky button text', 'text']]],
    ['Colours & SEO', [['theme.deep', 'Darkest colour (header, hero, booking, footer)', 'color'], ['theme.navy', 'Dark blue (About San)', 'color'], ['theme.gold', 'Gold (buttons)', 'color'], ['theme.paper', 'Light background', 'color'], ['seo.title', 'Browser tab / search title', 'text'], ['seo.description', 'Search description', 'area']]]
  ];

  /* ---------------- uploads ---------------- */
  async function shrink(file) {
    if (!/^image\/(jpe?g|png|webp)$/.test(file.type)) return file;
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = h('canvas', { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/webp', .85));
    return blob && blob.size < file.size ? blob : file;
  }
  async function upload(file) {
    const isVideo = file.type === 'video/mp4' || file.type === 'video/webm';
    if (!isVideo && !/^image\/(jpe?g|png|webp|gif)$/.test(file.type)) throw new Error('Use a JPG, PNG, WebP, GIF, MP4 or WebM file');
    const body = isVideo ? file : await shrink(file);
    if (body.size > 50 * 1048576) throw new Error('File is over 50 MB. Upload the video to YouTube and paste the link instead.');
    const ext = body.type.split('/')[1].replace('jpeg', 'jpg');
    const path = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
    const { error } = await A.sb.storage.from('media').upload(path, body, { contentType: body.type, cacheControl: '31536000' });
    if (error) throw error;
    return A.sb.storage.from('media').getPublicUrl(path).data.publicUrl;
  }
  function filePicker(label, accept, multiple, onFiles) {
    const input = h('input', { type: 'file', accept, multiple, hidden: true });
    const btn = h('button', { type: 'button', className: 'btn ghost sm', textContent: label, onclick: () => input.click() });
    input.onchange = async () => {
      if (!input.files.length) return;
      btn.disabled = true; btn.textContent = 'Uploading…';
      try { await onFiles([...input.files]); } catch (e) { A.fail(e); }
      btn.disabled = false; btn.textContent = label; input.value = '';
    };
    return h('span', {}, btn, input);
  }

  /* ---------------- form builder ---------------- */
  const changed = () => { dirty = true; $('#edState').textContent = 'Unsaved changes'; };
  const at = (obj, path) => path.split('.').reduce((o, k) => o[k], obj);
  const parentOf = (obj, path) => { const p = path.split('.'), key = p.pop(); return [p.reduce((o, k) => o[k], obj), key]; };

  function control(obj, key, label, type, extra) {
    const wrap = h('div', { className: 'ed-f' });
    const set = v => { obj[key] = v; changed(); };
    if (type === 'bool') {
      wrap.append(h('label', { className: 'ed-bool' }, h('input', { type: 'checkbox', checked: !!obj[key], onchange: e => set(e.target.checked) }), ' ' + label));
      return wrap;
    }
    wrap.append(h('label', { textContent: label }));
    if (type === 'area') wrap.append(h('textarea', { rows: 3, value: obj[key] || '', oninput: e => set(e.target.value) }));
    else if (type === 'lines') wrap.append(h('textarea', { rows: 4, value: (obj[key] || []).join('\n'), oninput: e => set(e.target.value.split('\n').map(s => s.trim()).filter(Boolean)) }));
    else if (type === 'num') wrap.append(h('input', { type: 'number', min: 0, value: obj[key] ?? 0, oninput: e => set(+e.target.value || 0) }));
    else if (type === 'color') wrap.append(h('input', { type: 'color', value: obj[key], oninput: e => set(e.target.value) }));
    else if (type === 'image' || type === 'video') {
      const thumb = h('img', { className: 'ed-thumb', alt: '' });
      const paint = () => { const v = obj[key]; thumb.hidden = type !== 'image' || !v; if (!thumb.hidden) thumb.src = /^(https?:|data:)/.test(v) ? v : '../' + v; };
      const text = h('input', { value: obj[key] || '', placeholder: type === 'image' ? 'Upload, or paste an image link' : 'https://youtu.be/…', oninput: e => { set(e.target.value.trim()); paint(); } });
      const put = v => { text.value = v; set(v); paint(); };
      paint();
      wrap.append(h('div', { className: 'ed-media' }, thumb, text,
        filePicker('Upload', type === 'image' ? 'image/*' : 'video/mp4,video/webm', false, async f => { put(await upload(f[0])); A.toast('Uploaded. Now click “Save & publish”.'); }),
        h('button', { type: 'button', className: 'x', title: 'Remove', textContent: '×', onclick: () => put('') })));
    } else if (type === 'order') wrap.append(orderEditor(obj, key));
    else if (type === 'list') wrap.append(listEditor(obj[key], extra[0], extra[1]));
    else wrap.append(h('input', { value: obj[key] || '', oninput: e => set(e.target.value) }));
    return wrap;
  }

  function orderEditor(obj, key) {
    const box = h('div', { className: 'ed-order' });
    let from = -1;
    const move = (a, b) => {
      const o = window.LP_sectionOrder(obj[key]);
      if (a < 0 || b < 0 || b >= o.length || a === b) return;
      o.splice(b, 0, o.splice(a, 1)[0]); obj[key] = o; changed(); draw();
    };
    function draw() {
      box.textContent = '';
      const o = window.LP_sectionOrder(obj[key]);
      o.forEach((k, i) => {
        const btn = (t, title, to) => h('button', { type: 'button', className: 'btn ghost sm', textContent: t, title, disabled: to < 0 || to >= o.length, onclick: () => move(i, to) });
        box.append(h('div', { className: 'ed-item ed-item-h', draggable: true, ondragstart: e => { from = i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', k); },
          ondragover: e => { if (from >= 0) e.preventDefault(); }, ondrop: e => { e.preventDefault(); const f = from; from = -1; move(f, i); }, ondragend: () => { from = -1; } },
          h('b', { textContent: '☰  ' + (i + 1) + '. ' + SECTION_NAMES[k] }), h('span', {}, btn('↑', 'Move up', i - 1), btn('↓', 'Move down', i + 1))));
      });
    }
    draw();
    return box;
  }

  function listEditor(items, fields, mode) {
    const box = h('div', { className: 'ed-list' });
    const blank = () => Object.fromEntries(fields.map(([k, , t]) => [k, t === 'num' ? 5 : t === 'lines' ? [] : t === 'bool' ? false : '']));
    function draw() {
      box.textContent = '';
      items.forEach((item, i) => {
        const move = d => { const j = i + d; if (j < 0 || j >= items.length) return; [items[i], items[j]] = [items[j], items[i]]; changed(); draw(); };
        const btn = (t, title, fn) => h('button', { type: 'button', className: 'btn ghost sm', textContent: t, title, onclick: fn });
        box.append(h('div', { className: 'ed-item' },
          h('div', { className: 'ed-item-h' }, h('b', { textContent: '#' + (i + 1) }),
            h('span', {}, btn('↑', 'Move up', () => move(-1)), btn('↓', 'Move down', () => move(1)), btn('Delete', 'Delete', () => { items.splice(i, 1); changed(); draw(); }))),
          fields.map(([k, label, t]) => control(item, k, label, t))));
      });
      const add = h('div', { className: 'ed-add' }, h('button', { type: 'button', className: 'btn ghost sm', textContent: '+ Add', onclick: () => { items.push(blank()); changed(); draw(); } }));
      if (mode === 'photos') add.append(filePicker('⬆ Upload several photos', 'image/*', true, async files => {
        for (const f of files) { items.push({ image: await upload(f), caption: '', detail: '' }); changed(); }
        draw(); A.toast(files.length + ' photo(s) added. Add captions, then “Save & publish”.');
      }));
      box.append(add);
    }
    draw();
    return box;
  }

  const current = () => merge(clone(DEF), window.LP_upgradeContent(A.settings().site_content));

  function build() {
    const root = $('#edSections'); root.textContent = '';
    SCHEMA.forEach(([title, fields]) => {
      const d = h('details', { className: 'card ed-sec' }, h('summary', { textContent: title }));
      fields.forEach(([path, label, type, extra, mode]) => { const [o, k] = parentOf(draft, path); d.append(control(o, k, label, type, [extra, mode])); });
      root.append(d);
    });
  }
  function render() {
    if (!dirty || !draft) { draft = clone(current()); dirty = false; build(); $('#edState').textContent = A.settings().site_content ? 'Published' : 'Showing the default content'; }
  }

  // save new content, keeping the previous version for "Undo"
  async function publish(next) {
    const prev = current(), raw = A.settings().site_content;
    if (raw && !raw.v) await A.save('site_content_old_design', raw); // first save on the new design
    await A.save('site_content_prev', prev);
    await A.save('site_content', next);
    dirty = false; draft = null;
  }

  /* ================= UPDATES ================= */
  const SKIP = /(^|\/)(\.git\/|__MACOSX\/|\.DS_Store$|Thumbs\.db$)|^config\.js$/;
  let pending = null;

  function contentPatch(json) {
    const c = json && (json.content || json);
    if (!c || typeof c !== 'object' || Array.isArray(c) || !Object.keys(c).some(k => k in DEF)) throw new Error('This file has no landing page content in it');
    return c;
  }

  async function readUpdate(file) {
    if (/\.json$/i.test(file.name)) return { content: contentPatch(JSON.parse(await file.text())), files: [], notes: [] };
    if (!/\.zip$/i.test(file.name)) throw new Error('Choose a .zip or .json update file');
    const zip = await window.JSZip.loadAsync(file);
    let entries = Object.values(zip.files).filter(f => !f.dir && !/__MACOSX|\.DS_Store/.test(f.name));
    // a zip of a folder: drop the folder name
    const top = entries[0] && entries[0].name.split('/')[0] + '/';
    const strip = entries.length && entries.every(e => e.name.startsWith(top)) && !/^(admin|assets|supabase)\/$/.test(top) ? top.length : 0;
    const out = { content: null, files: [], notes: [] };
    for (const e of entries) {
      const path = e.name.slice(strip);
      // unsafeOriginalName keeps "../" so it can be refused
      if (/(^|\/)\.\.(\/|$)|^\/|\\/.test(e.unsafeOriginalName || e.name)) throw new Error('Unsafe file path in the zip: ' + e.name);
      if (path === 'update.json') { out.content = contentPatch(JSON.parse(await e.async('string'))); continue; }
      if (SKIP.test(path)) { out.notes.push(path + ' is never overwritten (skipped).'); continue; }
      if (/\.sql$/i.test(path)) out.notes.push(path + ': database changes must be run by hand in Supabase → SQL Editor.');
      out.files.push({ path, data: await e.async('base64') });
    }
    if (!out.content && !out.files.length) throw new Error('Nothing to update in this file');
    return out;
  }

  const ghGet = () => ({ repo: $('#ghRepo').value.trim(), branch: $('#ghBranch').value.trim() || 'main', token: $('#ghToken').value.trim() });
  async function gh(cfg, path, method, body) {
    const r = await fetch(`https://api.github.com/repos/${cfg.repo}${path}`, {
      method: method || 'GET', cache: 'no-store',
      headers: { Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      body: body && JSON.stringify(body)
    });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw new Error(r.status === 401 ? 'GitHub token is wrong or expired' : `GitHub: ${j.message || r.status}`);
    }
    return r.json();
  }
  // all files go in ONE commit, so the site is never half-updated
  async function commit(cfg, files, progress) {
    const ref = await gh(cfg, '/git/ref/heads/' + encodeURIComponent(cfg.branch));
    const base = await gh(cfg, '/git/commits/' + ref.object.sha);
    const tree = [];
    for (let i = 0; i < files.length; i++) {
      progress(`Uploading ${i + 1} / ${files.length}: ${files[i].path}`);
      const b = await gh(cfg, '/git/blobs', 'POST', { content: files[i].data, encoding: 'base64' });
      tree.push({ path: files[i].path, mode: '100644', type: 'blob', sha: b.sha });
    }
    const t = await gh(cfg, '/git/trees', 'POST', { base_tree: base.tree.sha, tree });
    const c = await gh(cfg, '/git/commits', 'POST', { message: 'Landing page update from admin', tree: t.sha, parents: [ref.object.sha] });
    await gh(cfg, '/git/refs/heads/' + encodeURIComponent(cfg.branch), 'PATCH', { sha: c.sha });
  }

  function initUpdates() {
    const user = location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] : '';
    const parts = location.pathname.split('/').filter(Boolean);
    const guess = user ? user + '/' + (parts[0] && parts[0] !== 'admin' ? parts[0] : user + '.github.io') : '';
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem('lp_github')) || {}; } catch (e) {}
    $('#ghRepo').value = saved.repo || guess; $('#ghBranch').value = saved.branch || 'main'; $('#ghToken').value = saved.token || '';
    $('#ghRemember').checked = !!saved.token;

    const info = $('#upInfo'), apply = $('#upApply'), say = t => info.append(h('li', { textContent: t }));
    $('#upFile').onchange = async e => {
      pending = null; apply.disabled = true; info.textContent = '';
      if (!e.target.files[0]) return;
      try {
        pending = await readUpdate(e.target.files[0]);
        if (pending.content) say('Content changes for: ' + Object.keys(pending.content).join(', '));
        if (pending.files.length) say(pending.files.length + ' site file(s): ' + pending.files.map(f => f.path).join(', '));
        pending.notes.forEach(say);
        apply.disabled = false;
      } catch (er) { A.fail(er); say(er.message); }
    };
    apply.onclick = async () => {
      const cfg = ghGet();
      if (pending.files.length && (!/^[\w.-]+\/[\w.-]+$/.test(cfg.repo) || !cfg.token)) return A.toast('Fill in the GitHub repository and token to update site files', true);
      if (!confirm('Apply this update to the live landing page?')) return;
      apply.disabled = true;
      try {
        if (pending.files.length) {
          await commit(cfg, pending.files, say);
          try { localStorage.setItem('lp_github', JSON.stringify($('#ghRemember').checked ? cfg : { repo: cfg.repo, branch: cfg.branch })); } catch (e) {}
          say('Site files committed. GitHub Pages takes 1–2 minutes to publish them.');
        }
        if (pending.content) { await publish(merge(current(), pending.content)); say('Content published.'); }
        A.toast('Update applied'); pending = null; $('#upFile').value = '';
      } catch (er) { A.fail(er); say('Failed: ' + er.message); apply.disabled = false; }
    };
    $('#upBackup').onclick = () => {
      const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify({ content: current() }, null, 2)], { type: 'application/json' })), download: 'landing-content-backup.json' });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    $('#upUndo').onclick = async () => {
      const prev = A.settings().site_content_prev;
      if (!prev) return A.toast('There is no earlier version yet', true);
      if (!confirm('Put back the content from before the last save?')) return;
      try { await publish(prev); A.toast('Previous content restored'); } catch (e) { A.fail(e); }
    };
  }

  function init(api) {
    A = api;
    $('#edSave').onclick = async () => {
      const b = $('#edSave'); b.disabled = true;
      try { await publish(clone(draft)); render(); A.toast('Published — refresh the landing page to see it'); } catch (e) { A.fail(e); }
      b.disabled = false;
    };
    $('#edPreview').onclick = () => {
      try { localStorage.setItem('lp_preview', JSON.stringify(draft)); } catch (e) { return A.fail(e); }
      window.open('../?preview=1', 'lp_preview');
    };
    $('#edDiscard').onclick = () => { if (!dirty || confirm('Throw away your unsaved changes?')) { dirty = false; render(); } };
    window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
    initUpdates();
  }

  window.LPEditor = { init, render };
})();
