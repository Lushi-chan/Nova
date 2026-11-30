(() => {
  const $ = (sel, root=document) => root.querySelector(sel);
  const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const asNumber = (value, fallback=0) => { const n = Number(value); return Number.isFinite(n) ? n : fallback; };
  const demo = () => ({
    sets:[{id:'starter-party',name:'The Wayfarers',turn:1}],
    templates:[
      {id:'starter-poison',name:'Venom',image:null,description:'A slow-acting toxin. Each turn it deals 2 HP damage before its duration decreases.',defaultPotency:2,defaultInstance:3,hpPerTurn:-2,spPerTurn:0},
      {id:'starter-regeneration',name:'Renewal',image:null,description:'Restores 3 HP each turn while the effect remains active.',defaultPotency:3,defaultInstance:3,hpPerTurn:3,spPerTurn:0}
    ],
    subjects:[{id:'starter-mira',name:'Mira Voss',image:null,hp:28,maxHp:36,sp:0,setId:'starter-party',effects:[{id:'starter-mira-venom',templateId:'starter-poison',potency:2,instance:3}]}]
  });
  const api = window.subjectManager || {
    load: async () => { try { return JSON.parse(localStorage.getItem('subject-manager-db')) || demo(); } catch { return demo(); } },
    save: async s => { localStorage.setItem('subject-manager-db', JSON.stringify(s)); return true; }
  };
  let state = {sets:[],subjects:[],templates:[]};
  let view = 'subjects';
  let toastTimer;

  function notify(message) {
    const toast = $('#toast'); toast.textContent = message; toast.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2300);
  }
  async function save() {
    try { await api.save(state); }
    catch (err) { console.error(err); notify('Could not save this change. Please try again.'); }
  }
  function setNav() {
    $$('.nav-link').forEach(btn => btn.classList.toggle('active', btn.dataset.view === view));
    $('#subjectCount').textContent = state.subjects.length;
    $('#effectCount').textContent = state.templates.length;
  }
  function initials(name) {
    const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
    return (parts.length > 1 ? parts[0][0] + parts[parts.length-1][0] : (parts[0] || '?').slice(0,2)).toUpperCase();
  }
  function getSetName(id) { return state.sets.find(s => s.id === id)?.name || 'No set'; }
  function imageMarkup(src, alt='') { return src ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}">` : ''; }
  function setTurns() {
    if (!state.sets.length) return `<section class="turn-strip"><div class="turn-sigil">↻</div><div class="turn-copy"><strong>No turn sets yet</strong><span>Create a set to enable turn-based effect ticks.</span></div><button class="button small" data-action="add-set">Create a set</button></section>`;
    return state.sets.map(s => {
      const members = state.subjects.filter(x => x.setId === s.id).length;
      return `<section class="turn-strip"><div class="turn-sigil">↻</div><div class="turn-copy"><strong>${escapeHtml(s.name)}</strong><span>${members} ${members===1?'subject':'subjects'} · effects tick only for members of this set</span></div><span class="turn-number">TURN ${Math.max(1,Math.floor(asNumber(s.turn,1)))}</span><div class="turn-actions"><button class="button primary small" data-action="next-turn" data-set="${escapeHtml(s.id)}"><span>Next turn</span><span aria-hidden="true">→</span></button></div></section>`;
    }).join('');
  }
  function renderSubject(s) {
    const hp = asNumber(s.hp,0), max = asNumber(s.maxHp,0);
    const pct = max > 0 ? Math.max(0,Math.min(100,(hp/max)*100)) : 0;
    const hpColor = pct > 60 ? 'var(--green)' : pct >= 30 ? 'var(--yellow)' : 'var(--red)';
    const sp = Math.max(-45,Math.min(45,asNumber(s.sp,0)));
    const spSize = Math.abs(sp)/90*100;
    const spLeft = sp < 0 ? (50-spSize) : 50;
    const effects = s.effects.map(e => {
      const t = state.templates.find(x => x.id === e.templateId);
      if (!t) return '';
      const desc = t.description || 'No description provided.';
      return `<div class="effect-token" title="${escapeHtml(desc)}">
        <div class="effect-values">
          <input class="effect-value" aria-label="${escapeHtml(t.name)} potency" type="number" step="any" value="${escapeHtml(e.potency)}" data-edit="potency" data-subject="${escapeHtml(s.id)}" data-effect="${escapeHtml(e.id)}">
          <button class="effect-icon" type="button" aria-label="${escapeHtml(t.name)} — ${escapeHtml(desc)}"><span>${t.image ? imageMarkup(t.image,t.name) : escapeHtml(initials(t.name).slice(0,1))}</span></button>
          <input class="effect-value" aria-label="${escapeHtml(t.name)} instance" type="number" step="any" value="${escapeHtml(e.instance)}" data-edit="instance" data-subject="${escapeHtml(s.id)}" data-effect="${escapeHtml(e.id)}">
        </div>
        <span class="effect-name">${escapeHtml(t.name)}</span>
        <span class="effect-tooltip" role="tooltip"><strong>${escapeHtml(t.name)}</strong>${escapeHtml(desc)}<br><span style="color:#9aabba">HP/turn ${asNumber(t.hpPerTurn,0)>=0?'+':''}${escapeHtml(t.hpPerTurn)} · SP/turn ${asNumber(t.spPerTurn,0)>=0?'+':''}${escapeHtml(t.spPerTurn)}</span></span>
        <button class="effect-remove" aria-label="Remove ${escapeHtml(t.name)}" title="Remove effect" data-action="remove-effect" data-subject="${escapeHtml(s.id)}" data-effect="${escapeHtml(e.id)}">×</button>
      </div>`;
    }).join('');
    return `<article class="subject-card">
      <div class="subject-card-head">
        <div class="portrait" aria-label="${escapeHtml(s.name)} portrait">${s.image ? imageMarkup(s.image,s.name) : escapeHtml(initials(s.name))}</div>
        <div class="subject-intro"><div class="subject-meta"><span class="subject-tag">SUBJECT</span><span class="dot-sep">·</span><span class="subject-set-tag">${escapeHtml(getSetName(s.setId))}</span></div><h2 class="subject-name">${escapeHtml(s.name)}</h2></div>
        <div class="card-actions"><button class="icon-button" aria-label="Edit ${escapeHtml(s.name)}" title="Edit subject" data-action="edit-subject" data-id="${escapeHtml(s.id)}">✎</button><button class="icon-button delete" aria-label="Delete ${escapeHtml(s.name)}" title="Delete subject" data-action="delete-subject" data-id="${escapeHtml(s.id)}">⌫</button></div>
      </div>
      <div class="card-rule"></div>
      <section class="vitals" aria-label="${escapeHtml(s.name)} health points">
        <div class="vital-head"><span class="vital-label"><span class="mini-icon" style="color:${hpColor}">♥</span> HEALTH</span><span class="hp-numbers"><input class="number-input" aria-label="Current HP" type="number" step="any" value="${escapeHtml(hp)}" data-edit="hp" data-subject="${escapeHtml(s.id)}"><span>/</span><input class="number-input max" aria-label="Maximum HP" type="number" step="any" value="${escapeHtml(max)}" data-edit="maxHp" data-subject="${escapeHtml(s.id)}"><span>HP</span></span></div>
        <div class="health-track" role="meter" aria-label="Health" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><div class="health-fill" style="width:${pct}%;background:${hpColor}"></div></div>
        <div class="hp-controls"><button class="mini-control" title="Decrease HP by 1" aria-label="Decrease HP by 1" data-action="hp-step" data-delta="-1" data-id="${escapeHtml(s.id)}">−</button><button class="mini-control" title="Increase HP by 1" aria-label="Increase HP by 1" data-action="hp-step" data-delta="1" data-id="${escapeHtml(s.id)}">+</button></div>
        <div class="vital-head sp-vital"><span class="vital-label"><span class="mini-icon" style="color:var(--blue)">◉</span> SANITY</span><span class="hp-numbers"><button class="mini-control" title="Decrease SP by 1" aria-label="Decrease SP by 1" data-action="sp-step" data-delta="-1" data-id="${escapeHtml(s.id)}">−</button><input class="number-input" aria-label="Sanity points" type="number" min="-45" max="45" step="any" value="${escapeHtml(sp)}" data-edit="sp" data-subject="${escapeHtml(s.id)}"><button class="mini-control" title="Increase SP by 1" aria-label="Increase SP by 1" data-action="sp-step" data-delta="1" data-id="${escapeHtml(s.id)}">+</button><span class="sp-range">/ ±45</span></span></div>
        <div class="sp-track" role="meter" aria-label="Sanity points" aria-valuemin="-45" aria-valuemax="45" aria-valuenow="${sp}"><div class="sp-fill ${sp<0?'negative':''}" style="left:${spLeft}%;width:${spSize}%"></div></div>
      </section>
      <div class="card-rule"></div>
      <section class="effects-section"><div class="effects-heading"><span>Status effects · ${s.effects.length}</span><button class="text-action" data-action="attach-effect" data-id="${escapeHtml(s.id)}">＋ Add effect</button></div><div class="effect-list">${effects || '<span class="empty-effects">No active effects. Add one from your library.</span>'}</div></section>
    </article>`;
  }
  function subjectsView() {
    return `<div class="page-heading"><div><div class="eyebrow">CAMPAIGN OVERVIEW</div><h1>Your roster</h1><p class="page-subtitle">Keep every subject’s vitality, sanity, and active effects in one place.</p></div><button class="button primary" data-action="add-subject"><span class="button-icon">＋</span> New subject</button></div>
      ${setTurns()}${state.subjects.length ? `<div class="subject-grid">${state.subjects.map(renderSubject).join('')}</div>` : `<div class="empty-state"><div class="empty-orb">◈</div><h2>Your roster is ready</h2><p>Create a subject to track independent HP, sanity points, portraits, and status effects.</p><button class="button primary" data-action="add-subject">＋ Create your first subject</button></div>`}`;
  }
  function templateCard(t) {
    const assigned = state.subjects.reduce((n,s)=>n+s.effects.filter(e=>e.templateId===t.id).length,0);
    return `<article class="template-card"><div class="template-top"><div class="template-icon">${t.image?imageMarkup(t.image,t.name):escapeHtml(initials(t.name).slice(0,1))}</div><div class="template-info"><strong>${escapeHtml(t.name)}</strong><small>${assigned} active ${assigned===1?'instance':'instances'}</small></div></div><p class="template-desc">${escapeHtml(t.description || 'No description provided.')}</p><div class="template-stats"><span class="stat-chip">Default potency ${escapeHtml(t.defaultPotency)}</span><span class="stat-chip">Default instance ${escapeHtml(t.defaultInstance)}</span><span class="stat-chip">HP/turn ${asNumber(t.hpPerTurn)>=0?'+':''}${escapeHtml(t.hpPerTurn)}</span><span class="stat-chip">SP/turn ${asNumber(t.spPerTurn)>=0?'+':''}${escapeHtml(t.spPerTurn)}</span></div><div class="template-actions"><span class="usage-note">Reusable template</span><div><button class="icon-button" aria-label="Edit ${escapeHtml(t.name)}" data-action="edit-template" data-id="${escapeHtml(t.id)}">✎</button><button class="icon-button delete" aria-label="Delete ${escapeHtml(t.name)}" data-action="delete-template" data-id="${escapeHtml(t.id)}">⌫</button></div></div></article>`;
  }
  function effectsView() {
    return `<div class="page-heading"><div><div class="eyebrow">CUSTOM LIBRARY</div><h1>Effect library</h1><p class="page-subtitle">Build reusable templates. Potency and duration stay independently editable on each subject.</p></div><button class="button primary" data-action="add-template"><span class="button-icon">＋</span> Create effect</button></div>
      <div class="info-callout"><strong>Turn behavior:</strong> HP/turn and SP/turn apply to subjects in a set when you advance that set. Values can be positive (restore) or negative (drain). The effect’s instance decreases after each tick.</div>
      ${state.templates.length ? `<div class="library-grid" style="margin-top:18px">${state.templates.map(templateCard).join('')}</div>` : `<div class="empty-state"><div class="empty-orb">✳</div><h2>No effects in your library</h2><p>Create a reusable effect with an icon, tooltip description, default potency, duration, and per-turn HP/SP changes.</p><button class="button primary" data-action="add-template">＋ Create an effect</button></div>`}`;
  }
  function setsView() {
    const setCards = state.sets.map(s => {
      const members=state.subjects.filter(x=>x.setId===s.id);
      return `<article class="set-card"><div class="set-card-top"><div class="set-mark">▦</div><div class="card-actions"><button class="icon-button" aria-label="Rename ${escapeHtml(s.name)}" data-action="edit-set" data-id="${escapeHtml(s.id)}">✎</button><button class="icon-button delete" aria-label="Delete ${escapeHtml(s.name)}" data-action="delete-set" data-id="${escapeHtml(s.id)}">⌫</button></div></div><h2 class="set-title">${escapeHtml(s.name)}</h2><div class="set-members">${members.length ? members.map(m=>escapeHtml(m.name)).join(' · ') : 'No subjects assigned'} · ${members.length} ${members.length===1?'member':'members'}</div><div class="set-footer"><span class="set-turn">TURN ${Math.max(1,Math.floor(asNumber(s.turn,1)))}</span><button class="button primary small" data-action="next-turn" data-set="${escapeHtml(s.id)}">Next turn →</button></div></article>`;
    }).join('');
    return `<div class="page-heading"><div><div class="eyebrow">TURN ORDER</div><h1>Sets & turns</h1><p class="page-subtitle">Group subjects so each set advances its own turn and effects.</p></div><button class="button primary" data-action="add-set"><span class="button-icon">＋</span> New set</button></div>
      ${state.sets.length ? `<div class="set-grid">${setCards}</div>` : `<div class="empty-state"><div class="empty-orb">▦</div><h2>No sets created yet</h2><p>Subjects can belong to one set. Unassigned subjects’ effects never tick automatically.</p><button class="button primary" data-action="add-set">＋ Create a set</button></div>`}
      <div class="info-callout"><strong>Turn sequence:</strong> Each member’s HP and SP changes apply first, then every active effect loses 1 instance. Effects reaching 0 are removed. Subjects without a set are not affected.</div>`;
  }
  function render() {
    setNav();
    const content = view==='effects' ? effectsView() : view==='sets' ? setsView() : subjectsView();
    $('#mainContent').innerHTML = content;
  }
  function modal(title, subtitle, body, wide=false) {
    $('#modalLayer').innerHTML = `<div class="modal-backdrop" data-action="close-modal"><section class="modal ${wide?'wide':''}" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><header class="modal-head"><div><h2 id="modalTitle">${escapeHtml(title)}</h2><p>${escapeHtml(subtitle)}</p></div><button class="icon-button" aria-label="Close" data-action="close-modal">×</button></header><div class="modal-body">${body}</div></section></div>`;
    const focusable = $('input:not([type=hidden]),select,textarea,button', $('#modalLayer'));
    if (focusable) focusable.focus();
  }
  function closeModal() { $('#modalLayer').innerHTML=''; }
  function imageField(current, label='Portrait image', id='portrait') {
    const preview = current ? imageMarkup(current,label) : '<span>Preview</span>';
    return `<div class="field full"><div class="image-field-row"><div class="image-preview" id="${id}Preview">${preview}</div><div class="field"><label for="${id}File">${label} <span class="field-hint">· optional, stored in this app’s local database</span></label><input id="${id}File" type="file" accept="image/*" data-image-input="${id}"><input type="hidden" name="${id}Data" value="${escapeHtml(current||'')}"><span class="field-hint">Choose an image from this PC. You can replace it later.</span></div></div></div>`;
  }
  function openSubjectForm(subject=null) {
    const s=subject||{name:'',image:null,hp:20,maxHp:20,sp:0,setId:state.sets[0]?.id||''};
    const options = `<option value="">No set — effects do not tick</option>`+state.sets.map(x=>`<option value="${escapeHtml(x.id)}" ${x.id===s.setId?'selected':''}>${escapeHtml(x.name)}</option>`).join('');
    modal(subject?'Edit subject':'Create a subject','Portrait, health, sanity, and turn set can be changed at any time.',`
      <form data-form="subject" data-id="${escapeHtml(subject?.id||'')}"><div class="form-grid">
      ${imageField(s.image,'Subject portrait','portrait')}
      <div class="field full"><label for="subjectName">Subject name</label><input id="subjectName" name="name" required maxlength="80" placeholder="e.g. Mira Voss" value="${escapeHtml(s.name)}"></div>
      <div class="field"><label for="subjectHp">Current HP</label><input id="subjectHp" name="hp" type="number" step="any" value="${escapeHtml(s.hp)}"></div>
      <div class="field"><label for="subjectMaxHp">Maximum HP</label><input id="subjectMaxHp" name="maxHp" type="number" step="any" value="${escapeHtml(s.maxHp)}"></div>
      <div class="field"><label for="subjectSp">Sanity points <span class="field-hint">(−45 to 45)</span></label><input id="subjectSp" name="sp" type="number" step="any" min="-45" max="45" value="${escapeHtml(s.sp)}"></div>
      <div class="field"><label for="subjectSet">Turn set</label><select id="subjectSet" name="setId">${options}</select></div>
      </div><div class="modal-foot"><span class="help-line">Each subject has independent vitals and effect values.</span><div class="modal-foot-right"><button type="button" class="button quiet" data-action="close-modal">Cancel</button><button type="submit" class="button primary">${subject?'Save changes':'Create subject'}</button></div></div></form>`,true);
  }
  function openTemplateForm(template=null) {
    const t=template||{name:'',image:null,description:'',defaultPotency:1,defaultInstance:3,hpPerTurn:0,spPerTurn:0};
    modal(template?'Edit effect template':'Create a status effect','The core effect has an image, name, potency, instance, and description. Per-turn HP/SP are additional turn settings.',`
      <form data-form="template" data-id="${escapeHtml(template?.id||'')}"><div class="form-grid">
      ${imageField(t.image,'Effect image or icon','effectImage')}
      <div class="field full"><label for="effectName">Name</label><input id="effectName" name="name" required maxlength="60" placeholder="e.g. Poisoned" value="${escapeHtml(t.name)}"></div>
      <div class="field full"><label for="effectDescription">Description <span class="field-hint">shown when hovering or focusing the icon</span></label><textarea id="effectDescription" name="description" maxlength="700" placeholder="Describe what this effect does…">${escapeHtml(t.description)}</textarea></div>
      <div class="form-section">Default values · copied when attached to a subject</div>
      <div class="field"><label for="effectPotency">Default potency</label><input id="effectPotency" name="defaultPotency" type="number" step="any" value="${escapeHtml(t.defaultPotency)}"></div>
      <div class="field"><label for="effectInstance">Default instance</label><input id="effectInstance" name="defaultInstance" type="number" step="any" value="${escapeHtml(t.defaultInstance)}"></div>
      <div class="form-section">Effect-driven changes · applied before instance decreases</div>
      <div class="field"><label for="effectHpTurn">HP change / turn</label><input id="effectHpTurn" name="hpPerTurn" type="number" step="any" value="${escapeHtml(t.hpPerTurn)}"><span class="field-hint">Negative damages; positive heals.</span></div>
      <div class="field"><label for="effectSpTurn">SP change / turn</label><input id="effectSpTurn" name="spPerTurn" type="number" step="any" value="${escapeHtml(t.spPerTurn)}"><span class="field-hint">SP is clamped between −45 and 45.</span></div>
      </div><div class="modal-foot"><span class="help-line">Editing a template won’t change existing potency or instance values.</span><div class="modal-foot-right"><button type="button" class="button quiet" data-action="close-modal">Cancel</button><button type="submit" class="button primary">${template?'Save template':'Create effect'}</button></div></div></form>`,true);
  }
  function openSetForm(set=null) {
    modal(set?'Rename set':'Create a set',set?'Update this set name. Its subjects and turn count stay unchanged.':'A new set starts at turn 1.',`
      <form data-form="set" data-id="${escapeHtml(set?.id||'')}"><div class="form-grid"><div class="field full"><label for="setName">Set name</label><input id="setName" name="name" required maxlength="60" placeholder="e.g. The Wayfarers" value="${escapeHtml(set?.name||'')}"></div></div><div class="modal-foot"><span class="help-line">A subject can belong to one set.</span><div class="modal-foot-right"><button type="button" class="button quiet" data-action="close-modal">Cancel</button><button type="submit" class="button primary">${set?'Save set':'Create set'}</button></div></div></form>`);
  }
  function openAttachForm(subjectId) {
    const available=state.templates;
    if (!available.length) { notify('Create an effect in the library first.'); view='effects';render();return; }
    const opts=available.map(t=>`<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)} · potency ${escapeHtml(t.defaultPotency)}, instance ${escapeHtml(t.defaultInstance)}</option>`).join('');
    modal('Add an existing effect','Choose a template. You can customize potency and instance independently afterward.',`<form data-form="attach" data-subject="${escapeHtml(subjectId)}"><div class="form-grid"><div class="field full"><label for="attachTemplate">Effect template</label><select id="attachTemplate" name="templateId">${opts}</select></div></div><div class="modal-foot"><span class="help-line">This creates an independent instance for this subject.</span><div class="modal-foot-right"><button type="button" class="button quiet" data-action="close-modal">Cancel</button><button type="submit" class="button primary">Add effect</button></div></div></form>`);
  }
  async function prepareImage(file, maxDimension) {
    if (!file || !file.type.startsWith('image/')) throw new Error('Choose a valid image file.');
    if (file.size > 15 * 1024 * 1024) throw new Error('Choose an image smaller than 15 MB.');
    const bitmap = await createImageBitmap(file);
    const ratio = Math.min(1,maxDimension/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas'); canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
    const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
    return canvas.toDataURL('image/webp',.84);
  }
  function doNextTurn(setId) {
    const set=state.sets.find(s=>s.id===setId); if (!set) return;
    for (const subject of state.subjects.filter(s=>s.setId===setId)) {
      const keep=[];
      for (const effect of subject.effects) {
        const t=state.templates.find(x=>x.id===effect.templateId);
        if (!t) continue;
        let remaining=asNumber(effect.instance,0);
        if (remaining > 0) {
          subject.hp=asNumber(subject.hp,0)+asNumber(t.hpPerTurn,0);
          subject.sp=Math.max(-45,Math.min(45,asNumber(subject.sp,0)+asNumber(t.spPerTurn,0)));
          remaining-=1;
        }
        if (remaining > 0) { effect.instance=remaining; keep.push(effect); }
      }
      subject.effects=keep;
    }
    set.turn=Math.max(1,Math.floor(asNumber(set.turn,1)))+1;
    save().then(()=>{render();notify(`${set.name} advanced to turn ${set.turn}.`);});
  }
  function onClick(event) {
    const nav=event.target.closest('[data-view]');
    if (nav) { view=nav.dataset.view;closeModal();render();return; }
    const btn=event.target.closest('[data-action]'); if (!btn) return;
    const action=btn.dataset.action;
    if (action==='close-modal') { if (btn.classList.contains('modal-backdrop') ? event.target===btn : true) closeModal(); return; }
    if (action==='add-subject') return openSubjectForm();
    if (action==='edit-subject') return openSubjectForm(state.subjects.find(s=>s.id===btn.dataset.id));
    if (action==='add-template') return openTemplateForm();
    if (action==='edit-template') return openTemplateForm(state.templates.find(t=>t.id===btn.dataset.id));
    if (action==='add-set') return openSetForm();
    if (action==='edit-set') return openSetForm(state.sets.find(s=>s.id===btn.dataset.id));
    if (action==='attach-effect') return openAttachForm(btn.dataset.id);
    if (action==='next-turn') return doNextTurn(btn.dataset.set);
    if (action==='hp-step' || action==='sp-step') {
      const s=state.subjects.find(x=>x.id===btn.dataset.id);if(!s)return;
      const key=action==='hp-step'?'hp':'sp';s[key]=asNumber(s[key],0)+asNumber(btn.dataset.delta,0);
      if (key==='sp')s.sp=Math.max(-45,Math.min(45,s.sp));save().then(render);return;
    }
    if (action==='remove-effect') {
      const s=state.subjects.find(x=>x.id===btn.dataset.subject);if(!s)return;
      s.effects=s.effects.filter(e=>e.id!==btn.dataset.effect);save().then(render);return;
    }
    if (action==='delete-subject') {
      const s=state.subjects.find(x=>x.id===btn.dataset.id);if(!s)return;
      if(confirm(`Delete “${s.name}” and its active effects?`)){state.subjects=state.subjects.filter(x=>x.id!==s.id);save().then(render);notify('Subject deleted.');}return;
    }
    if (action==='delete-template') {
      const t=state.templates.find(x=>x.id===btn.dataset.id);if(!t)return;
      if(confirm(`Delete “${t.name}” from the library and remove its instances from subjects?`)){state.templates=state.templates.filter(x=>x.id!==t.id);state.subjects.forEach(s=>s.effects=s.effects.filter(e=>e.templateId!==t.id));save().then(render);notify('Effect template deleted.');}return;
    }
    if (action==='delete-set') {
      const s=state.sets.find(x=>x.id===btn.dataset.id);if(!s)return;
      if(confirm(`Delete set “${s.name}”? Its subjects will become unassigned and their effects will stop ticking.`)){state.sets=state.sets.filter(x=>x.id!==s.id);state.subjects.forEach(x=>{if(x.setId===s.id)x.setId=null;});save().then(render);notify('Set deleted.');}return;
    }
  }
  function onChange(event) {
    const imageInput=event.target.closest('[data-image-input]');
    if(imageInput) {
      const file=imageInput.files?.[0]; if(!file)return;
      const key=imageInput.dataset.imageInput, max=key==='portrait'?1200:300;
      prepareImage(file,max).then(data=>{
        const form=imageInput.closest('form');const hidden=$(`[name="${key}Data"]`,form);hidden.value=data;
        const preview=$(`#${key}Preview`);preview.innerHTML=imageMarkup(data,file.name);
      }).catch(err=>notify(err.message||'Could not read this image.'));
      return;
    }
    const input=event.target.closest('[data-edit]');if(!input)return;
    const subject=state.subjects.find(s=>s.id===input.dataset.subject);if(!subject)return;
    const value=asNumber(input.value,0);
    if(input.dataset.edit==='potency'||input.dataset.edit==='instance'){
      const effect=subject.effects.find(e=>e.id===input.dataset.effect);if(!effect)return;effect[input.dataset.edit]=value;
    }else if(input.dataset.edit==='sp')subject.sp=Math.max(-45,Math.min(45,value));
    else subject[input.dataset.edit]=value;
    save().then(render);
  }
  async function onSubmit(event) {
    const form=event.target.closest('form[data-form]');if(!form)return;
    event.preventDefault();const data=new FormData(form);const type=form.dataset.form;
    if(type==='subject') {
      const id=form.dataset.id;const existing=state.subjects.find(s=>s.id===id);
      const next={id:id||uid(),name:String(data.get('name')||'').trim(),image:data.get('portraitData')||null,hp:asNumber(data.get('hp'),20),maxHp:asNumber(data.get('maxHp'),20),sp:Math.max(-45,Math.min(45,asNumber(data.get('sp'),0))),setId:data.get('setId')||null,effects:existing?.effects||[]};
      if(!next.name){notify('Add a name for the subject.');return;}
      if(existing)Object.assign(existing,next);else state.subjects.push(next);
      await save();closeModal();view='subjects';render();notify(existing?'Subject updated.':'Subject created.');return;
    }
    if(type==='template') {
      const id=form.dataset.id;const existing=state.templates.find(t=>t.id===id);
      const next={id:id||uid(),name:String(data.get('name')||'').trim(),image:data.get('effectImageData')||null,description:String(data.get('description')||'').trim(),defaultPotency:asNumber(data.get('defaultPotency'),1),defaultInstance:asNumber(data.get('defaultInstance'),3),hpPerTurn:asNumber(data.get('hpPerTurn'),0),spPerTurn:asNumber(data.get('spPerTurn'),0)};
      if(!next.name){notify('Add a name for the effect.');return;}
      if(existing)Object.assign(existing,next);else state.templates.push(next);
      await save();closeModal();view='effects';render();notify(existing?'Effect template updated.':'Effect added to the library.');return;
    }
    if(type==='set') {
      const id=form.dataset.id;const existing=state.sets.find(s=>s.id===id);const name=String(data.get('name')||'').trim();if(!name){notify('Add a name for the set.');return;}
      if(existing)existing.name=name;else state.sets.push({id:uid(),name,turn:1});await save();closeModal();render();notify(existing?'Set renamed.':'Set created at turn 1.');return;
    }
    if(type==='attach') {
      const subject=state.subjects.find(s=>s.id===form.dataset.subject);const template=state.templates.find(t=>t.id===data.get('templateId'));if(!subject||!template)return;
      subject.effects.push({id:uid(),templateId:template.id,potency:asNumber(template.defaultPotency,1),instance:asNumber(template.defaultInstance,3)});
      await save();closeModal();render();notify(`${template.name} added to ${subject.name}.`);
    }
  }
  document.addEventListener('click',onClick);
  document.addEventListener('change',onChange);
  document.addEventListener('submit',onSubmit);
  $('#modalLayer').addEventListener('click',event=>{ if(event.target.classList.contains('modal-backdrop'))closeModal(); });
  (async()=>{try{state=await api.load();if(!state||!Array.isArray(state.subjects))state=demo();}catch(err){console.error(err);state=demo();notify('Could not load saved data; showing starter data.');}render();})();
})();
