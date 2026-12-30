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
  const SCHEMA = [
    ['Header', [['header.logo', 'Logo', 'image'], ['header.phone', 'Phone', 'text'], ['header.button', 'Button text', 'text']]],
    ['Hero', [['hero.background', 'Background image (optional)', 'image'], ['hero.overlay', 'Darkness over the image, 0-100 (higher = text easier to read)', 'num'], ['hero.image', 'Right side image (replaces the video in this section; remove it to show the video again)', 'image'], ['hero.eyebrow', 'Small heading', 'text'], ['hero.title', 'Main heading', 'area'], ['hero.text', 'Text', 'area'],
      ['hero.stats', 'Numbers', 'list', [['value', 'Number', 'text'], ['label', 'Label', 'text']]], ['hero.button', 'Button text', 'text'], ['hero.rating', 'Rating line', 'text']]],
    ['Video (hero + form section)', [['video.url', 'Video: YouTube, Vimeo or Facebook link, or upload an MP4', 'video'], ['video.poster', 'Cover image (optional)', 'image'],
      ['video.caption', 'Caption', 'area'], ['video.placeholder', 'Text shown while there is no video', 'text'], ['video.showInHero', 'Show the video in the hero (top) section', 'bool'], ['video.showInForm', 'Show the video in the second (form) section', 'bool'], ['video.fullWidthInForm', 'Second section: full-width video (untick = small, beside the form)', 'bool']]],
    ['Booking form', [['form.step', 'Small heading', 'text'], ...TT('form'), ['form.text', 'Text', 'area'], ['form.ticks', 'Tick points (one per line)', 'lines'],
      ...L.map(([k, n]) => ['form.labels.' + k, 'Field label: ' + n, 'text']),
      ...L.slice(3).map(([k, n]) => ['form.options.' + k, 'Choices for “' + n + '” (one per line)', 'lines']),
      ['form.consent', 'Consent text', 'area'], ['form.button', 'Button text', 'text'], ['form.privacy', 'Privacy note', 'text'],
      ['form.bookingUrl', 'Booking calendar link (Calendly, Cal.com…). Blank = thank-you message only', 'text'], ['form.bookingTitle', 'Step 2 heading', 'text'], ['form.bookingButton', 'Step 2 button text', 'text'],
      ['form.successTitle', 'Thank-you heading', 'text'], ['form.successText', 'Thank-you text', 'area']]],
    ['What happens in the session', [SHOW('session'), ...TT('session'), ['session.items', 'Cards', 'list', TEXTS]]],
    ['Who we help', [SHOW('audience'), ...TT('audience'), ['audience.text', 'Text', 'area'], ['audience.items', 'Cards', 'list', TEXTS]]],
    ['What we do', [SHOW('services'), ...TT('services'), ['services.items', 'Services', 'list', TEXTS]]],
    ['About San', [SHOW('advocate'), ['advocate.photo', 'Photo', 'image'], ['advocate.eyebrow', 'Small heading', 'text'], ...TT('advocate'), ['advocate.text', 'Story (blank line = new paragraph)', 'area'], ['advocate.signature', 'Signature', 'text']]],
    ['Recent purchases', [SHOW('purchases'), ...TT('purchases'), ['purchases.text', 'Text', 'area'], ['purchases.items', 'Purchases', 'list', [['image', 'Photo', 'image'], ['price', 'Price', 'text'], ['detail', 'Details', 'text']]]]],
    ['Events', [SHOW('events'), ...TT('events'), ['events.text', 'Text', 'area'], ['events.items', 'Event photos', 'list', [['image', 'Photo', 'image'], ['caption', 'Caption', 'text']], 'photos']]],
    ['Six steps', [SHOW('steps'), ...TT('steps'), ['steps.items', 'Steps', 'list', TEXTS]]],
    ['Client reviews', [SHOW('reviews'), ...TT('reviews'), ['reviews.summary', 'Rating line', 'text'], ['reviews.pageUrl', 'Your Facebook reviews page link', 'text'], ['reviews.seconds', 'Slide every … seconds (0 = off)', 'num'],
      ['reviews.items', 'Reviews', 'list', [['name', 'Name', 'text'], ['stars', 'Stars (1-5)', 'num'], ['text', 'Review', 'area'], ['facebookUrl', 'Link to this review on Facebook (opens in a popup)', 'text']]]]],
    ['Questions (FAQ)', [SHOW('faq'), ...TT('faq'), ['faq.items', 'Questions (blank answer = hidden)', 'list', [['q', 'Question', 'text'], ['a', 'Answer', 'area']]]]],
    ['Bottom banner', [SHOW('cta'), ...TT('cta'), ['cta.text', 'Text', 'area'], ['cta.button', 'Button text', 'text']]],
    ['Footer', [['footer.company', 'Company line', 'text'], ['footer.phone', 'Phone', 'text'], ['footer.email', 'Email', 'text'], ['footer.website', 'Website', 'text'], ['footer.disclaimer', 'Disclaimer', 'area']]],
    ['Colours & SEO', [['theme.navy', 'Dark colour', 'color'], ['theme.gold', 'Accent colour', 'color'], ['theme.cream', 'Light background', 'color'], ['seo.title', 'Browser tab / search title', 'text'], ['seo.description', 'Search description', 'area']]]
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
    } else if (type === 'list') wrap.append(listEditor(obj[key], extra[0], extra[1]));
    else wrap.append(h('input', { value: obj[key] || '', oninput: e => set(e.target.value) }));
    return wrap;
  }

  function listEditor(items, fields, mode) {
    const box = h('div', { className: 'ed-list' });
    const blank = () => Object.fromEntries(fields.map(([k, , t]) => [k, t === 'num' ? 5 : '']));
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
        for (const f of files) { items.push({ image: await upload(f), caption: '' }); changed(); }
        draw(); A.toast(files.length + ' photo(s) added. Add captions, then “Save & publish”.');
      }));
      box.append(add);
    }
    draw();
    return box;
  }

  const current = () => merge(clone(DEF), A.settings().site_content || {});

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
    const prev = current();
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
