// ====== CONFIGURAÇÃO DO SUPABASE ======
const SUPABASE_URL = 'https://wvmbpqfalgiobntjtmko.supabase.co';
const SUPABASE_KEY = 'sb_publishable_ENI496UTzDkuAn1ZPbnKxQ_bLFPogii';
// ======================================
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const app = $('#app');
const fatal = m => { document.body.classList.add('auth'); app.innerHTML = `<div class="card" style="max-width:520px;margin:60px auto"><h2>Não foi possível iniciar</h2><p class="pre meta">${esc(m)}</p></div>`; };
window.addEventListener('error', e => fatal(e.message));
window.addEventListener('unhandledrejection', e => fatal(e.reason?.message || e.reason));

let recovering = /[#&]type=recovery/.test(location.hash), linkErr = /[#&]error(_code)?=/.test(location.hash);
let sb, me = null, isT = false, tab, chatWith = null, armed = null, chan = null, booting = null;
const S = {lessons:[], tips:[], agenda:[], students:[], msgs:[], acts:[], videos:[], avail:[], reqs:[], busy:[]};
let calM = new Date(new Date().getFullYear(), new Date().getMonth(), 1), calSel = new Date().toLocaleDateString('sv'), playing = null;
const nameOf = id => (S.students.find(s => s.id === id) || {}).name || 'Aluno';
const IC = {
  profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  up:'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  acts:'<path d="M6 2h8l5 5v15H6z"/><path d="M14 2v5h5M9 13h6M9 17h4"/>',
  videos:'<rect x="2" y="6" width="14" height="12" rx="2"/><path d="M22 8l-6 4 6 4z"/>',
  resched:'<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>',
  play:'<path d="M8 5v14l11-7z"/>',
  home:'<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>',
  agenda:'<path d="M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14H3z"/><path d="M3 10h18M8 2v4M16 2v4"/>',
  lessons:'<path d="M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M8 9h8M8 13h5"/>',
  tips:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  chat:'<path d="M21 12a8 8 0 0 1-11.5 7.2L4 21l1.8-5A8 8 0 1 1 21 12z"/>',
  video:'<rect x="2" y="6" width="14" height="12" rx="2"/><path d="M22 8l-6 4 6 4z"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6M17 5a3.5 3.5 0 0 1 0 7M22 20c0-3-2-5-4-5.5"/>'
};
const ico = k => `<svg class="ic" viewBox="0 0 24 24">${IC[k]}</svg>`;
const todayS = () => new Date().toLocaleDateString('sv');
const cmp = (x, y) => (x.date + (x.time || '')).localeCompare(y.date + (y.time || ''));
const dBlock = d => { const x = new Date(d + 'T12:00'); return `<div class="dt"><b>${String(x.getDate()).padStart(2,'0')}</b><span>${x.toLocaleDateString('pt-BR',{month:'short'}).replace('.','')}</span></div>`; };
const dLabel = (d, t) => { const w = new Date(d + 'T12:00').toLocaleDateString('pt-BR', {weekday:'long'}); return w.charAt(0).toUpperCase() + w.slice(1) + (t ? ' · ' + String(t).slice(0,5) : ''); };
const LV = {'Iniciante':'var(--green)', 'Intermediário':'var(--gold)', 'Avançado':'var(--pink)'};

if (typeof supabase === 'undefined') fatal('A biblioteca do Supabase não carregou. Verifique sua conexão com a internet.');
else if (!/^https:\/\/[^\/\s]+\.supabase\.(co|in)\/?$/.test(SUPABASE_URL) || SUPABASE_KEY.length < 20) fatal('Confira SUPABASE_URL e SUPABASE_KEY no topo do script.');
else { sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY); init(); }

// ---------- Login / cadastro ----------
// Frases que "passam" pelas linhas do caderno no painel rosa do login
const DRIFT = ['Good morning', "How's it going?", 'Nice to meet you', 'Take your time', 'Try again', 'Almost there!', 'Well done!', 'Mistakes are welcome', "Let's practice", 'See you next class', 'What do you think?', 'No worries', "I'd like to…", 'Could you repeat that?', 'Keep going', 'Once upon a time'];
function driftRows() {
  let h = '';
  for (let i = 0; i < 32; i++) {
    if (i % 2) { h += '<div class="dr e"></div>'; continue; }
    const k = i / 2;
    const ph = DRIFT.map((_, j) => DRIFT[(j + k * 5) % DRIFT.length]).map((p, j) => j % 5 === 2 ? `<b>${esc(p)}</b>` : esc(p)).join(' · ') + ' · ';
    h += `<div class="dr" style="--t:${80 + (k * 37) % 70}s;animation-delay:-${(k * 23) % 60}s${k % 2 ? ';animation-direction:reverse' : ''}"><span>${ph}</span><span>${ph}</span></div>`;
  }
  return h;
}

function authView(mode = 'in') {
  document.body.classList.add('auth');
  const up = mode === 'up', fg = mode === 'forgot';
  app.innerHTML = `<div class="split"><div class="hero"><div class="drift" aria-hidden="true">${driftRows()}</div><div class="brand"><span class="lg">E</span><span>Malibu <em>English</em></span></div><div><h1>Um espaço seguro para praticar inglês sem medo de errar.</h1><p>Aulas feitas pro seu ritmo e pro seu dia a dia, com materiais feitos por mim, para você.</p><ul><li>Aulas ao vivo pelo Google Meet</li><li>Lições e dicas organizadas por nível</li><li>Mensagens diretas comigo</li></ul></div><span class="meta" style="color:#f8c6da">Espaço dedicado aos meus alunos.</span></div>
  <div class="formside"><div class="formbox"><h2>${up ? 'Criar conta' : fg ? 'Recuperar senha' : 'Entrar'}</h2><p class="meta" style="margin:0 0 20px">${up ? 'Cadastro para novos alunos.' : fg ? 'Informe seu e-mail e enviaremos um link para criar uma nova senha.' : 'Acesse com seu e-mail e senha.'}</p>
    ${up ? '<label>Nome</label><input id="au-n" placeholder="Seu nome completo">' : ''}
    <label>E-mail</label><input id="au-e" type="email" placeholder="voce@email.com" autocomplete="email">
    ${fg ? '' : `<label>Senha</label><input id="au-p" type="password" placeholder="Mínimo de 6 caracteres" autocomplete="${up ? 'new-password' : 'current-password'}">`}
    <button class="btn" id="au-go">${up ? 'Cadastrar' : fg ? 'Enviar link' : 'Entrar'}</button>
    <p class="meta" id="au-m" style="min-height:20px"></p>
    ${!up && !fg ? '<p class="meta" style="margin:0 0 8px"><button class="link" id="au-fg">Esqueci minha senha</button></p>' : ''}
    <p class="meta">${fg ? 'Lembrou da senha?' : up ? 'Já tem conta?' : 'Primeiro acesso?'} <button class="link" id="au-sw">${fg || up ? 'Entrar' : 'Criar conta de aluno'}</button></p></div></div></div>`;
  $('#au-sw').onclick = () => authView(fg || up ? 'in' : 'up');
  if ($('#au-fg')) $('#au-fg').onclick = () => authView('forgot');
  const go = async () => {
    const email = $('#au-e').value.trim(), password = $('#au-p')?.value || '', m = $('#au-m');
    if (!email || (!fg && !password)) return;
    m.textContent = 'Aguarde…';
    if (fg) {
      const rr = await sb.auth.resetPasswordForEmail(email, {redirectTo: location.origin + location.pathname});
      m.textContent = rr.error ? rr.error.message : 'Se este e-mail estiver cadastrado, você receberá um link para criar uma nova senha.';
      return;
    }
    let r;
    if (up) {
      const name = $('#au-n').value.trim();
      if (!name) { m.textContent = 'Informe seu nome.'; return; }
      r = await sb.auth.signUp({email, password, options: {data: {name}}});
      if (!r.error && !r.data.session) { m.textContent = 'Conta criada! Confirme seu e-mail, depois entre. Seu acesso será liberado quando a professora aprovar.'; return; }
    } else r = await sb.auth.signInWithPassword({email, password});
    if (r.error) m.textContent = r.error.message;
  };
  $('#au-go').onclick = go;
  app.onkeydown = e => { if (e.key === 'Enter' && e.target.id?.startsWith('au-')) go(); };
}

function newPassView() {
  document.body.classList.add('auth');
  app.innerHTML = `<div class="card" style="max-width:440px;margin:60px auto"><h2>Criar nova senha</h2><p class="meta" style="margin:0 0 16px">Escolha uma nova senha para entrar na plataforma.</p><label>Nova senha</label><input id="np-1" type="password" autocomplete="new-password" placeholder="Mínimo de 6 caracteres"><label>Repita a senha</label><input id="np-2" type="password" autocomplete="new-password"><button class="btn" id="np-go">Salvar senha</button><p class="meta" id="np-m" style="min-height:20px"></p></div>`;
  const go = async () => {
    const a = $('#np-1').value, b = $('#np-2').value, m = $('#np-m');
    if (a.length < 6) { m.textContent = 'A senha precisa ter pelo menos 6 caracteres.'; return; }
    if (a !== b) { m.textContent = 'As senhas não são iguais.'; return; }
    m.textContent = 'Salvando…';
    const r = await sb.auth.updateUser({password: a});
    if (r.error) { m.textContent = r.error.message; return; }
    recovering = false; history.replaceState(null, '', location.pathname + location.search);
    booting = null; boot(r.data.user);
  };
  $('#np-go').onclick = go;
  app.onkeydown = e => { if (e.key === 'Enter' && e.target.id?.startsWith('np-')) go(); };
}

async function init() {
  sb.auth.onAuthStateChange((ev, session) => setTimeout(() => {
    if (ev === 'PASSWORD_RECOVERY') { recovering = true; newPassView(); }
    else if (ev === 'SIGNED_OUT') { me = null; booting = null; if (chan) { sb.removeChannel(chan); chan = null; } authView(); }
    else if (ev === 'SIGNED_IN' && session && !recovering) boot(session.user);
  }, 0));
  const {data} = await sb.auth.getSession();
  if (recovering && data.session) newPassView();
  else {
    recovering = false;
    if (data.session) boot(data.session.user);
    else {
      authView();
      if (linkErr) { $('#au-m').textContent = 'Este link expirou ou já foi usado. Peça um novo em "Esqueci minha senha".'; history.replaceState(null, '', location.pathname + location.search); }
    }
  }
}
$('#out').onclick = () => sb.auth.signOut();

function pendingView(p) {
  document.body.classList.add('auth');
  app.innerHTML = `<div class="card" style="max-width:520px;margin:60px auto;text-align:center"><h2>Cadastro em análise</h2><p class="meta">Olá, ${esc(p.name)}! Recebemos seu cadastro e ele está aguardando a aprovação da professora. Assim que for aprovado, você poderá acessar a plataforma.</p><button class="btn" id="pend-re">Verificar novamente</button> <button class="btn ghost" id="pend-out">Sair</button></div>`;
  $('#pend-re').onclick = () => location.reload();
  $('#pend-out').onclick = () => sb.auth.signOut();
}

async function boot(user) {
  if (booting === user.id) return; booting = user.id;
  app.innerHTML = '<div class="card empty">Carregando…</div>';
  const {data: p, error} = await sb.from('profiles').select('*').eq('id', user.id).single();
  if (error || !p) { booting = null; fatal('Não foi possível carregar seu perfil. ' + (error?.message || '')); return; }
  if (!p.approved) { pendingView(p); return; }
  me = p; isT = p.role === 'teacher';
  document.body.classList.remove('auth');
  $('#who').textContent = p.name; $('#role').textContent = isT ? 'Professora · Admin' : 'Aluno(a)';
  chatWith = isT ? null : me.id;
  chan = sb.channel('msgs').on('postgres_changes', {event: '*', schema: 'public', table: 'messages'}, () => loadMsgs()).subscribe();
  await load();
  showTab('home');
}

// ---------- Dados ----------
async function load() {
  const q = t => sb.from(t).select('*').order('created_at', {ascending: false});
  const d1 = new Date().toLocaleDateString('sv'), d2 = new Date(Date.now() + 45 * 864e5).toLocaleDateString('sv');
  const [l, t, a, s, ac, vd, av, rq, bz] = await Promise.all([q('lessons'), q('tips'), q('agenda'),
    isT ? sb.from('profiles').select('*').eq('role', 'student').order('name') : Promise.resolve({data: []}),
    q('activities'), Promise.resolve({}), q('availability'), q('requests'), sb.rpc('busy_times', {d1, d2})]);
  S.lessons = l.data || []; S.tips = t.data || []; S.agenda = a.data || []; S.students = (s.data || []).filter(x => x.approved); S.pending = (s.data || []).filter(x => !x.approved);
  S.acts = ac.data || []; S.avail = av.data || []; S.reqs = rq.data || []; S.busy = bz.data || [];
  if (!isT) S.teacher = ((await sb.rpc('teacher_info')).data || [])[0] || null;
  await loadAvatars();
  await loadMsgs();
}
async function loadMsgs() {
  if (!me) return;
  if (!chatWith) S.msgs = [];
  else { const {data} = await sb.from('messages').select('*').eq('student_id', chatWith).order('created_at'); S.msgs = data || []; }
  update();
}

// ---------- Componentes ----------
const del = (c, id) => `<button class="btn ghost" data-del="${c}:${id}">${armed === c + ':' + id ? 'Confirmar?' : 'Excluir'}</button>`;
const empty = (i, t, d) => `<div class="card empty"><span class="si">${ico(i)}</span><b>${t}</b><p class="meta">${d}</p></div>`;
const meetBtn = x => /^https:\/\/meet\.google\.com\//.test(x.meet_link || '') ? `<a class="btn sm" href="${esc(x.meet_link)}" target="_blank" rel="noopener">${ico('video')}Entrar na aula</a>` : '';
const aCard = (x, past) => `<div class="card item${past ? ' past' : ''}">${dBlock(x.date)}<div class="grow"><h3>${esc(dLabel(x.date, x.time))}</h3>${x.date === todayS() ? '<span class="tag">Hoje</span>' : ''}${isT ? `<span class="tag">${esc(nameOf(x.student_id))}</span>` : ''}${x.note ? `<div class="meta pre">${esc(x.note)}</div>` : ''}${past ? '' : `<div style="margin-top:8px">${meetBtn(x)}</div>`}</div>${isT ? del('agenda', x.id) : ''}</div>`;
const upc = () => S.agenda.filter(x => x.date >= todayS()).sort(cmp);

const pendCards = () => '<div class="sec">Cadastros aguardando aprovação</div>' + S.pending.map(x => `<div class="card item"><div class="grow"><h3>${esc(x.name)}</h3><span class="meta">Novo aluno pedindo acesso</span></div><button class="btn sm" data-act="approveStudent" data-id="${x.id}">Aceitar</button> <button class="btn ghost" data-act="rejectStudent" data-id="${x.id}">Recusar</button></div>`).join('');

function home() {
  const h = new Date().getHours(), g = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const u = upc(), n = u[0], first = esc(me.name.split(' ')[0]);
  const sub = n ? `Próxima aula: ${esc(dLabel(n.date, n.time).toLowerCase())}${isT ? ' com ' + esc(nameOf(n.student_id)) : ''}.` : 'Nenhuma aula agendada por enquanto.';
  const act = n && meetBtn(n) ? meetBtn(n).replace('btn sm', 'btn light') : `<button class="btn light" data-tab="agenda">${isT ? 'Agendar aula' : 'Ver agenda'}</button>`;
  const st = (i, v, l) => `<div class="card st"><span class="si">${ico(i)}</span><div><b>${v}</b><span>${l}</span></div></div>`;
  return `<div class="hero2"><div><span class="eyebrow">${new Date().toLocaleDateString('pt-BR', {weekday:'long', day:'numeric', month:'long'})}</span><h1>${g}, ${first}!</h1><p>${sub}</p></div>${act}</div>
  ${isT && S.pending?.length ? pendCards() : ''}
  <div class="stats">${isT ? st('users', S.students.length, 'Alunos') : ''}${st('agenda', u.length, 'Próximas aulas')}${st('acts', S.acts.length, 'Atividades')}${st('tips', S.tips.length, 'Dicas')}</div>
  <div class="g2"><div><div class="sec">Próximas aulas</div>${u.length ? u.slice(0, 3).map(x => aCard(x)).join('') : empty('agenda', 'Sem aulas por aqui', 'Quando uma aula for agendada, ela aparece neste painel.')}</div>
  <div><div class="sec">${isT ? 'Solicitações de reposição' : 'Atividades recentes'}</div>${homeSide()}</div></div>`;
}

// ---------- Telas ----------
function showTab(t) {
  tab = t; playing = null;
  const tabs = isT ? [['home','Início'],['agenda','Agenda'],['resched','Reposições'],['acts','Atividades'],['videos','Vídeos'],['tips','Dicas'],['chat','Mensagens'],['profile','Meu perfil']]
                   : [['home','Início'],['acts','Atividades'],['videos','Vídeos'],['tips','Dicas'],['agenda','Minha agenda'],['resched','Reposição'],['chat','Mensagens'],['profile','Meu perfil']];
  $('#nav').innerHTML = tabs.map(x => `<button class="nv ${x[0] === t ? 'on' : ''}" data-tab="${x[0]}">${ico(x[0])}${x[1]}</button>`).join('');
  const heads = {
    profile: ['Meu perfil', ''],
    acts: ['Atividades', isT ? '' : ''],
    videos: ['Vídeos', isT ? 'Vídeos disponíveis para os alunos' : 'Vídeos escolhidos pela professora'],
    resched: [isT ? 'Reposições' : 'Reposição', isT ? 'Aceite ou sugira outro horário para os pedidos dos alunos' : 'Escolha o dia e o horário que prefere. A professora responde'],
    agenda: ['Agenda', isT ? 'Aulas marcadas com seus alunos' : 'Suas próximas aulas'],
    lessons: ['Lições', isT ? 'Material de estudo publicado' : 'Material de estudo preparado para você'],
    tips: ['Dicas', 'Pequenos conselhos para evoluir no inglês'],
    chat: ['Mensagens','']
  };
  const forms = {
    profile: `<div class="card prof"><div class="pavatar"><div id="pv">${avEl(me.name, me.avatar_path, 'xl')}</div><div><input type="file" id="p-f" accept="image/*" hidden><label class="btn sm" for="p-f">Escolher foto</label> <button class="btn ghost" data-act="rmAvatar">Remover</button><p class="meta" style="margin:8px 0 0"></p></div></div><label>Nome</label><input id="p-n" value="${esc(me.name)}" maxlength="60"><label>Bio</label><textarea id="p-b" maxlength="300" placeholder="Conte um pouco sobre você…">${esc(me.bio || '')}</textarea><button class="btn" data-act="saveProfile">Salvar perfil</button></div>`,
    acts: isT ? `<div class="card"><h2>Nova atividade (PDF)</h2><div class="row"><div><label>Título</label><input id="c-t"></div><div><label>Para</label><select id="c-s"></select></div></div>${dropZone('c-f', 'Escolher arquivo PDF', 'application/pdf', 'PDF · até 20 MB')}<label>Descrição (opcional)</label><input id="c-d"><button class="btn" id="c-b" data-act="addAct">Publicar atividade</button></div>` : '',
    videos: isT ? `<div class="card"><h2>Novo vídeo</h2><label>Título</label><input id="v-t">${dropZone('v-f', 'Escolher vídeo do celular ou computador', 'video/*', 'MP4, MOV ou WebM · até 50 MB')}<label>Descrição (opcional)</label><input id="v-d"><div class="prog" id="v-p" hidden><i></i></div><button class="btn" id="v-b" data-act="addVideo">Publicar vídeo</button></div>` : '',
    resched: isT ? '' : `<div class="card"><h2>Solicitar reposição</h2><label>Aula a repor</label><select id="q-a"></select><div class="row"><div><label>Data</label><input type="date" id="q-d" min="${todayS()}"></div><div><label>Horário</label><input type="time" id="q-t"></div></div><label>Observação (opcional)</label><input id="q-n" placeholder="Motivo ou detalhe"><button class="btn" data-act="addReq">Enviar solicitação</button></div>`,
    agenda: isT ? `<div class="card"><h2>Agendar aula</h2><div class="row"><div><label>Data</label><input type="date" id="a-d"></div><div><label>Horário</label><input type="time" id="a-t"></div><div><label>Duração</label><select id="a-du"><option value="30">30 min</option><option value="45">45 min</option><option value="60" selected>1 hora</option><option value="90">1h30</option></select></div><div><label>Aluno</label><select id="a-s"></select></div></div><label>Observação</label><input id="a-n" placeholder="Tema da aula, material necessário…"><label>Link da aula (Google Meet)</label><input id="a-l" placeholder="Cole aqui o link da chamada (opcional)"><button class="btn" data-act="addAgenda">Agendar</button></div>` : '',
    lessons: isT ? `<div class="card"><h2>Nova lição</h2><label>Título</label><input id="l-t"><div class="row"><div><label>Nível</label><select id="l-l"><option>Iniciante</option><option>Intermediário</option><option>Avançado</option></select></div><div><label>Para</label><select id="l-s"></select></div></div><label>Conteúdo</label><textarea id="l-b"></textarea><button class="btn" data-act="addLesson">Publicar lição</button></div>` : '',
    tips: isT ? `<div class="card"><h2>Nova dica</h2><label>Título</label><input id="p-t"><label>Texto</label><textarea id="p-b"></textarea><button class="btn" data-act="addTip">Publicar dica</button></div>` : '',
    chat: `<div class="card"><div class="chips" id="chips"></div><div id="msgs"></div><div class="send"><input id="m-i" placeholder="Escreva uma mensagem…"><button class="btn" data-act="send">Enviar</button></div></div>`
  };
  app.innerHTML = (t === 'home' ? '' : `<div class="ph"><h1>${heads[t][0]}</h1><p>${heads[t][1]}</p></div>`) + (forms[t] || '') + '<div id="list"></div>';
  update();
}
function fillSel(id, all) {
  const el = $(id); if (!el) return; const v = el.value;
  el.innerHTML = (all ? '<option value="">Todos os alunos</option>' : '') + S.students.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
  if (v) el.value = v;
}
function update() {
  const L = $('#list'); if (!L) return;
  if (tab === 'home') L.innerHTML = home();
  else if (tab === 'agenda') {
    fillSel('#a-s');
    L.innerHTML = calHTML() + dayHTML();
  } else if (tab === 'lessons') {
    fillSel('#l-s', true);
    L.innerHTML = S.lessons.length ? S.lessons.map(x => `<div class="card item"><span class="si">${ico('lessons')}</span><div class="grow"><div class="top"><div><h3>${esc(x.title)}</h3><span class="tag lv" style="--c:${LV[x.level] || 'var(--pink)'}">${esc(x.level)}</span>${isT ? `<span class="tag">${x.student_id ? esc(nameOf(x.student_id)) : 'Todos os alunos'}</span>` : ''}</div>${isT ? del('lessons', x.id) : ''}</div><p class="pre" style="margin:6px 0 0">${esc(x.body)}</p></div></div>`).join('') : empty('lessons', 'Nenhuma lição ainda', isT ? 'Publique a primeira lição no formulário acima.' : 'Novas lições aparecerão aqui.');
  } else if (tab === 'tips') {
    L.innerHTML = S.tips.length ? '<div class="cols">' + S.tips.map(x => `<div class="card"><div class="top"><span class="si" style="background:var(--gsoft);color:var(--gold)">${ico('tips')}</span>${isT ? del('tips', x.id) : ''}</div><h3 style="margin-top:10px">${esc(x.title)}</h3><p class="pre meta" style="margin:4px 0 0;font-size:14px">${esc(x.body)}</p></div>`).join('') + '</div>' : empty('tips', 'Nenhuma dica publicada', isT ? 'Compartilhe uma dica rápida com seus alunos.' : 'As dicas da professora aparecerão aqui.');
  } else if (tab === 'profile') {
    renderProfile(L);
  } else if (tab === 'acts') {
    renderActs(L);
  } else if (tab === 'videos') {
    renderVideos(L);
  } else if (tab === 'resched') {
    renderResched(L);
  } else if (tab === 'chat') {
    const ch = $('#chips');
    if (isT) ch.innerHTML = S.students.length ? S.students.map(s => `<button data-chat="${esc(s.id)}" class="${s.id === chatWith ? 'on' : ''}">${esc(s.name)}</button>`).join('') : '<span class="meta">Nenhum aluno cadastrado ainda.</span>';
    else ch.hidden = true;
    const box = $('#msgs'), mine = isT ? 'teacher' : 'student';
    const who = m => m.sender === 'teacher' ? 'Professora' : (isT ? nameOf(chatWith) : me.name);
    box.innerHTML = chatWith ? (S.msgs.length ? S.msgs.map(m => `<div class="b ${m.sender === mine ? 'me' : ''}"><small>${esc(who(m))} · ${new Date(m.created_at).toLocaleString('pt-BR', {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit'})}</small>${esc(m.text)}</div>`).join('') : '<div class="meta">Nenhuma mensagem ainda.</div>') : '<div class="meta">Selecione um aluno para ver a conversa.</div>';
    box.scrollTop = box.scrollHeight;
  }
}

// ---------- Ações ----------
async function act(a, rid) {
  const v = id => ($(id)?.value || '').trim();
  if (a === 'approveStudent' || a === 'rejectStudent') {
    if (a === 'rejectStudent' && !confirm('Recusar e remover este cadastro?')) return;
    const r0 = await sb.rpc(a === 'approveStudent' ? 'approve_student' : 'reject_student', {p_id: rid});
    if (r0.error) return alert('Erro: ' + r0.error.message);
    await load(); return;
  }
  if (await act2(a, rid, v)) return;
  let r;
  if (a === 'addAgenda') {
    const d = v('#a-d'), s = v('#a-s'), t = v('#a-t'); if (!d || !s) return;
    if (v('#a-l') && !/^https:\/\//.test(v('#a-l'))) return alert('O link precisa começar com https://');
    const meet = v('#a-l') ? {meet_link: v('#a-l')} : {};
    r = await sb.from('agenda').insert({date:d, time:t || null, student_id:s, note:v('#a-n'), ...meet});
    if (!r.error) { $('#a-n').value = ''; $('#a-l').value = ''; }
  }
  if (a === 'addLesson') { if (!v('#l-t')) return; r = await sb.from('lessons').insert({title: v('#l-t'), level: v('#l-l'), student_id: v('#l-s') || null, body: $('#l-b').value}); if (!r.error) { $('#l-t').value = ''; $('#l-b').value = ''; } }
  if (a === 'addTip') { if (!v('#p-t')) return; r = await sb.from('tips').insert({title: v('#p-t'), body: $('#p-b').value}); if (!r.error) { $('#p-t').value = ''; $('#p-b').value = ''; } }
  if (a === 'send') { const t = v('#m-i'); if (!t || !chatWith) return; r = await sb.from('messages').insert({student_id: chatWith, sender: isT ? 'teacher' : 'student', text: t}); if (!r.error) { $('#m-i').value = ''; loadMsgs(); return; } }
  if (r?.error) return alert('Erro: ' + r.error.message);
  await load();
}
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-tab],[data-act],[data-del],[data-chat],[data-cal],[data-day],[data-open],[data-play]'); if (!t) return;
  if (t.dataset.tab) showTab(t.dataset.tab);
  else if (t.dataset.cal) calNav(t.dataset.cal);
  else if (t.dataset.day) { calSel = t.dataset.day; update(); }
  else if (t.dataset.open) openPdf(t.dataset.open);
  else if (t.dataset.play) { playing = t.dataset.play; update(); }
  else if (t.dataset.act) act(t.dataset.act, t.dataset.id);
  else if (t.dataset.chat) { chatWith = t.dataset.chat; loadMsgs(); }
  else if (t.dataset.del) {
    if (armed === t.dataset.del || t.dataset.now) {
      const [c, id] = t.dataset.del.split(':'); armed = null;
      if (c === 'activities') { const p = S.acts.find(x => x.id === id)?.file_path; if (p) await sb.storage.from('materials').remove([p]); }
      if (c === 'videos') { const p = S.videos.find(x => x.id === id)?.file_path; if (p) await sb.storage.from('videos').remove([p]); }
      const {error} = await sb.from(c).delete().eq('id', id);
      if (error) alert('Erro: ' + error.message); else { await load(); if (c === 'videos') loadVideos(true); }
    } else { armed = t.dataset.del; update(); setTimeout(() => { armed = null; update(); }, 3000); }
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'm-i') act('send'); });

// ====== Calendário, atividades (PDF), vídeos e reposição ======
const WD = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = t => String(t || '').slice(0, 5);
const fdate = d => { const [, m, dd] = d.split('-'); return `${dd}/${m}`; };
const setOpts = (id, html) => { const el = $(id); if (!el) return; const v = el.value; el.innerHTML = html; if (v && [...el.options].some(o => o.value === v)) el.value = v; };

// ---------- calendário ----------
function calHTML() {
  const y = calM.getFullYear(), m = calM.getMonth(), first = new Date(y, m, 1);
  const weeks = Math.ceil((first.getDay() + new Date(y, m + 1, 0).getDate()) / 7);
  const by = {}; S.agenda.forEach(x => (by[x.date] = by[x.date] || []).push(x));
  let cells = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(w => `<div class="wd">${w}</div>`).join('');
  for (let i = 0; i < weeks * 7; i++) {
    const d = new Date(y, m, 1 - first.getDay() + i), k = ymd(d), ev = (by[k] || []).sort(cmp);
    cells += `<button class="d${d.getMonth() !== m ? ' out' : ''}${k === todayS() ? ' today' : ''}${k === calSel ? ' sel' : ''}" data-day="${k}"><span class="n">${d.getDate()}</span>${ev.slice(0, 2).map(x => `<span class="ev">${hm(x.time)} ${isT ? esc(nameOf(x.student_id).split(' ')[0]) : 'Aula'}</span>`).join('')}${ev.length > 2 ? `<span class="more">+${ev.length - 2} mais</span>` : ''}</button>`;
  }
  const title = calM.toLocaleDateString('pt-BR', {month: 'long', year: 'numeric'});
  return `<div class="card"><div class="calh"><h2>${title}</h2><div class="nav"><button data-cal="prev">‹</button><button data-cal="today">Hoje</button><button data-cal="next">›</button></div></div><div class="cal">${cells}</div></div>`;
}
function dayHTML() {
  const l = S.agenda.filter(x => x.date === calSel).sort(cmp), [y, m, d] = calSel.split('-');
  return `<div class="sec">Aulas em ${d}/${m}/${y}</div>` + (l.length ? l.map(x => aCard(x, x.date < todayS())).join('') : empty('agenda', 'Nenhuma aula neste dia', isT ? 'Escolha outro dia ou agende uma aula acima.' : 'Escolha outro dia no calendário.'));
}
function calNav(a) {
  if (a === 'today') { calM = new Date(); calM.setDate(1); calSel = todayS(); }
  else calM = new Date(calM.getFullYear(), calM.getMonth() + (a === 'next' ? 1 : -1), 1);
  update();
}

// ---------- atividades (PDF) ----------
const actCard = x => `<div class="card item"><span class="si">${ico('acts')}</span><div class="grow"><h3>${esc(x.title)}</h3>${isT ? `<span class="tag">${x.student_id ? esc(nameOf(x.student_id)) : 'Todos os alunos'}</span>` : ''}${x.description ? `<div class="meta pre">${esc(x.description)}</div>` : ''}<div style="margin-top:10px"><button class="btn sm" data-open="${esc(x.file_path)}">${ico('acts')}Abrir PDF</button></div></div>${isT ? del('activities', x.id) : ''}</div>`;
function renderActs(L) {
  fillSel('#c-s', true);
  L.innerHTML = S.acts.length ? S.acts.map(actCard).join('') : empty('acts', 'Nenhuma atividade', isT ? 'Publique o primeiro PDF no formulário acima.' : 'As atividades da professora aparecerão aqui.');
}
async function openPdf(path) {
  const w = window.open('about:blank', '_blank');
  const {data, error} = await sb.storage.from('materials').createSignedUrl(path, 120);
  if (error || !data) { w?.close(); return alert('Não foi possível abrir o PDF: ' + (error?.message || '')); }
  if (w) w.location.href = data.signedUrl; else location.href = data.signedUrl;
}

// ---------- vídeos (envio do aparelho + rolagem infinita) ----------
const vidCard = x => `<div class="card vcard">${x.src ? `<video controls preload="metadata" playsinline src="${esc(x.src)}#t=0.1"></video>` : (x.url ? `<a class="btn sm" href="${esc(x.url)}" target="_blank" rel="noopener" style="margin-bottom:12px">Abrir vídeo</a>` : '')}<div class="top"><div><h3>${esc(x.title)}</h3>${x.description ? `<div class="meta">${esc(x.description)}</div>` : ''}<div class="meta">${new Date(x.created_at).toLocaleDateString('pt-BR')}</div></div>${isT ? del('videos', x.id) : ''}</div></div>`;
async function loadVideos(reset) {
  if (vidBusy) return; vidBusy = true;
  if (reset) { S.videos = []; vidDone = false; }
  const from = S.videos.length;
  const {data} = await sb.from('videos').select('*').order('created_at', {ascending: false}).range(from, from + 5);
  const rows = data || [], paths = rows.filter(x => x.file_path).map(x => x.file_path);
  if (paths.length) {
    const {data: u} = await sb.storage.from('videos').createSignedUrls(paths, 7200);
    rows.forEach(x => { x.src = (u || []).find(s => s.path === x.file_path)?.signedUrl; });
  }
  S.videos = S.videos.concat(rows); if (rows.length < 6) vidDone = true;
  vidBusy = false; vidDirty = true; update();
}
function renderVideos(L) {
  if (!vidInit) { vidInit = true; loadVideos(true); }
  if (L.dataset.vr && !vidDirty) return;
  L.dataset.vr = 1; vidDirty = false;
  L.innerHTML = S.videos.length
    ? '<div class="cols vids">' + S.videos.map(vidCard).join('') + `</div><div id="more" class="meta" style="text-align:center;padding:22px">${vidDone ? 'Você chegou ao fim' : 'Carregando mais…'}</div>`
    : (vidDone ? empty('videos', 'Nenhum vídeo ainda', isT ? 'Envie o primeiro vídeo no formulário acima.' : 'Os vídeos da professora aparecerão aqui.') : '<div class="card empty">Carregando…</div>');
  if (vobs) vobs.disconnect();
  const m = $('#more');
  if (m && !vidDone) { vobs = new IntersectionObserver(es => { if (es[0].isIntersecting) loadVideos(); }, {rootMargin: '500px'}); vobs.observe(m); }
}
const upload = (bucket, path, file, onp) => new Promise(async (res, rej) => {
  const {data: {session}} = await sb.auth.getSession();
  const x = new XMLHttpRequest(), fd = new FormData();
  fd.append('cacheControl', '3600'); fd.append('', file);
  x.open('POST', `${SUPABASE_URL}/storage/v1/object/${bucket}/${path}`);
  x.setRequestHeader('Authorization', 'Bearer ' + session.access_token);
  x.setRequestHeader('apikey', SUPABASE_KEY);
  x.upload.onprogress = e => e.lengthComputable && onp(e.loaded / e.total);
  x.onload = () => x.status < 300 ? res() : rej(new Error((JSON.parse(x.responseText || '{}')).message || 'Erro ' + x.status));
  x.onerror = () => rej(new Error('Falha de conexão'));
  x.send(fd);
});

// ---------- reposição (o aluno propõe; a professora aceita ou sugere outro horário) ----------
const ST = {pending: ['Aguardando', 'var(--gold)'], suggested: ['Nova sugestão', 'var(--blue)'], approved: ['Confirmada', 'var(--green)'], declined: ['Recusada', 'var(--pink)']};
// Reposição confirmada cujo horário ainda não passou, mas a aula já não está na agenda = cancelada (some da lista)
const reqStatus = x => x.status === 'approved' && x.date >= todayS() && !S.agenda.some(a => a.student_id === x.student_id && a.date === x.date && hm(a.time) === hm(x.time)) ? 'canceled' : x.status;
const whenL = (d, t) => `${WD[new Date(d + 'T12:00').getDay()]}, ${fdate(d)} · ${hm(t)}`;
const reqCard = x => {
  const s = ST[reqStatus(x)] || ST.pending, ag = S.agenda.find(a => a.id === x.agenda_id), sg = x.status === 'suggested';
  const btns = isT && x.status === 'pending'
    ? (sugFor === x.id
      ? `<div class="row" style="margin-top:12px"><div><label>Data sugerida</label><input type="date" id="sg-d" min="${todayS()}"></div><div><label>Horário</label><input type="time" id="sg-t"></div></div><div class="acts"><button class="btn sm" data-act="sendSug" data-id="${x.id}">Enviar sugestão</button><button class="btn ghost" data-act="sugClose">Cancelar</button></div>`
      : `<div class="acts"><button class="btn sm" data-act="approve" data-id="${x.id}">Aceitar</button><button class="btn ghost" data-act="sugOpen" data-id="${x.id}">Sugerir outro horário</button><button class="btn ghost" data-act="decline" data-id="${x.id}">Recusar</button></div>`)
    : (!isT && sg ? `<div class="acts"><button class="btn sm" data-act="acceptSug" data-id="${x.id}">Aceitar sugestão</button><button class="btn ghost" data-act="declineSug" data-id="${x.id}">Recusar</button></div>` : '');
  return `<div class="card"><div class="top"><div><h3>${whenL(x.date, x.time)}</h3><span class="tag lv" style="--c:${s[1]}">${s[0]}</span>${isT ? `<span class="tag">${esc(nameOf(x.student_id))}</span>` : ''}</div>${!isT && x.status === 'pending' ? del('requests', x.id) : ''}</div>${ag ? `<div class="meta">Repor a aula de ${fdate(ag.date)} · ${hm(ag.time)}</div>` : ''}${x.note ? `<div class="meta pre">${esc(x.note)}</div>` : ''}${sg ? `<div class="meta" style="margin-top:6px"><b>${isT ? 'Você sugeriu' : 'A professora sugeriu'}:</b> ${whenL(x.sug_date, x.sug_time)}</div>` : ''}${btns}</div>`;
};
function renderResched(L) {
  const f = s => S.reqs.filter(x => s.includes(reqStatus(x)));
  const sec = (t, l) => l.length ? `<div class="sec">${t}</div>` + l.map(reqCard).join('') : '';
  if (isT) {
    L.innerHTML = (f(['pending']).length ? sec('Aguardando sua resposta', f(['pending'])) : '<div class="sec">Aguardando sua resposta</div>' + empty('resched', 'Nenhuma solicitação', 'Os pedidos de reposição dos alunos aparecem aqui.')) + sec('Sugestões enviadas', f(['suggested'])) + sec('Anteriores', f(['approved', 'declined']).slice(0, 8));
  } else {
    const mine = S.agenda.filter(x => x.date >= ymd(new Date(Date.now() - 30 * 864e5))).sort(cmp);
    setOpts('#q-a', '<option value="">Sem aula específica</option>' + mine.map(x => `<option value="${x.id}">${fdate(x.date)} · ${hm(x.time)}</option>`).join(''));
    const vis = S.reqs.filter(x => reqStatus(x) !== 'canceled');
    L.innerHTML = vis.length ? sec('Minhas solicitações', vis) : empty('resched', 'Nenhuma solicitação', 'Quando você pedir uma reposição, ela aparece aqui.');
  }
}
function homeSide() {
  if (isT) {
    const n = S.reqs.filter(x => x.status === 'pending').length;
    return n ? `<div class="card"><h3>${n} pedido${n > 1 ? 's' : ''} de reposição</h3><p class="meta">Aguardando a sua resposta.</p><button class="btn sm" data-tab="resched">Ver solicitações</button></div>` : empty('resched', 'Tudo em dia', 'Nenhum pedido de reposição pendente.');
  }
  return S.acts.length ? S.acts.slice(0, 3).map(actCard).join('') : empty('acts', 'Sem atividades', 'As atividades da professora aparecerão aqui.');
}

// ---------- ações novas (retorna true quando tratou a ação) ----------
async function act2(a, id, v) {
  let r;
  if (a === 'addAct') {
    const f = $('#c-f').files[0], t = v('#c-t');
    if (!t || !f) return alert('Informe o título e escolha um PDF.'), true;
    if (f.type !== 'application/pdf') return alert('O arquivo precisa ser um PDF.'), true;
    if (f.size > 20 * 1048576) return alert('O PDF pode ter no máximo 20 MB.'), true;
    const btn = $('#c-b'); btn.disabled = true; btn.textContent = 'Enviando…';
    const path = crypto.randomUUID() + '.pdf';
    const up = await sb.storage.from('materials').upload(path, f, {contentType: 'application/pdf'});
    if (up.error) { btn.disabled = false; btn.textContent = 'Publicar atividade'; return alert('Erro no envio: ' + up.error.message), true; }
    r = await sb.from('activities').insert({title: t, description: v('#c-d'), student_id: v('#c-s') || null, file_path: path});
    if (r.error) await sb.storage.from('materials').remove([path]);
    else ['#c-t', '#c-d', '#c-f'].forEach(i => $(i).value = '');
    btn.disabled = false; btn.textContent = 'Publicar atividade';
  } else if (a === 'addVideo') {
    const f = $('#v-f').files[0], t = v('#v-t');
    if (!t || !f) return alert('Informe o título e escolha um vídeo.'), true;
    if (!/^video\//.test(f.type)) return alert('O arquivo precisa ser um vídeo.'), true;
    if (f.size > 50 * 1048576) return alert('No plano gratuito o limite é 50 MB por vídeo. Reduza ou comprima o vídeo.'), true;
    const btn = $('#v-b'), bar = $('#v-p'), path = crypto.randomUUID() + '.' + (f.name.split('.').pop() || 'mp4').toLowerCase();
    btn.disabled = true; bar.hidden = false;
    try { await upload('videos', path, f, p => { bar.firstElementChild.style.width = Math.round(p * 100) + '%'; btn.textContent = 'Enviando… ' + Math.round(p * 100) + '%'; }); }
    catch (e) { btn.disabled = false; btn.textContent = 'Publicar vídeo'; bar.hidden = true; return alert('Erro no envio: ' + e.message), true; }
    r = await sb.from('videos').insert({title: t, description: v('#v-d'), file_path: path});
    if (r.error) await sb.storage.from('videos').remove([path]);
    else { ['#v-t', '#v-d', '#v-f'].forEach(i => $(i).value = ''); resetDrop('v-f'); }
    btn.disabled = false; btn.textContent = 'Publicar vídeo'; bar.hidden = true;
    if (r.error) return alert('Erro: ' + r.error.message), true;
    await loadVideos(true); return true;
  } else if (a === 'addReq') {
    const d = v('#q-d'), t = v('#q-t');
    if (!d || !t) return alert('Escolha a data e o horário.'), true;
    if (d < todayS()) return alert('Escolha uma data a partir de hoje.'), true;
    if (S.busy.some(b => b.d === d && hm(b.t) === t)) return alert('Esse horário já está ocupado. Escolha outro.'), true;
    r = await sb.from('requests').insert({student_id: me.id, date: d, time: t, agenda_id: v('#q-a') || null, note: v('#q-n')});
    if (!r.error) ['#q-d', '#q-t', '#q-n'].forEach(i => $(i).value = '');
  } else if (a === 'sugOpen') { sugFor = id; update(); return true;
  } else if (a === 'sugClose') { sugFor = null; update(); return true;
  } else if (a === 'sendSug') {
    const d = v('#sg-d'), t = v('#sg-t');
    if (!d || !t) return alert('Escolha a data e o horário.'), true;
    if (S.agenda.some(x => x.date === d && hm(x.time) === t)) return alert('Já existe uma aula nesse horário.'), true;
    r = await sb.from('requests').update({status: 'suggested', sug_date: d, sug_time: t}).eq('id', id); sugFor = null;
  } else if (a === 'approve' || a === 'decline') {
    const q = S.reqs.find(x => x.id === id); if (!q) return true;
    if (a === 'approve') {
      if (S.agenda.some(x => x.date === q.date && hm(x.time) === hm(q.time))) return alert('Já existe uma aula nesse horário. Use "Sugerir outro horário".'), true;
      r = await sb.from('agenda').insert({date: q.date, time: q.time, student_id: q.student_id, note: 'Reposição' + (q.note ? ' · ' + q.note : '')});
      if (r.error) return alert('Erro: ' + r.error.message), true;
    }
    r = await sb.from('requests').update({status: a === 'approve' ? 'approved' : 'declined'}).eq('id', id);
  } else if (a === 'acceptSug') { r = await sb.rpc('accept_suggestion', {rid: id});
  } else if (a === 'declineSug') { r = await sb.from('requests').update({status: 'declined'}).eq('id', id);
  } else if (a === 'saveProfile' || a === 'rmAvatar') {
    const old = me.avatar_path || null; let path = old;
    if (a === 'rmAvatar') { path = null; pendAvatar = null; }
    else if (pendAvatar) {
      path = `${me.id}/${Date.now()}.jpg`;
      const up = await sb.storage.from('avatars').upload(path, pendAvatar, {contentType: 'image/jpeg'});
      if (up.error) return alert('Erro no envio da foto: ' + up.error.message), true;
    }
    r = await sb.rpc('update_profile', {p_name: v('#p-n'), p_bio: $('#p-b').value, p_avatar: path});
    if (r.error) return alert('Erro: ' + r.error.message), true;
    if (old && old !== path) await sb.storage.from('avatars').remove([old]);
    pendAvatar = null;
    const {data: p} = await sb.from('profiles').select('*').eq('id', me.id).single(); if (p) me = p;
    await loadAvatars(); showTab('profile'); toast('Perfil salvo');
    return true;
  } else return false;
  if (r?.error) alert('Erro: ' + r.error.message);
  await load();
  return true;
}

// ---------- seletor de arquivo ----------
let vidDone = false, vidBusy = false, vidInit = false, vidDirty = true, vobs = null, sugFor = null;
const dropZone = (id, text, accept, hint) => `<label class="drop" for="${id}"><span class="si">${ico('up')}</span><span><b id="${id}-n" data-d="${text}">${text}</b><small>${hint}</small></span></label><input type="file" id="${id}" accept="${accept}" hidden>`;
const resetDrop = id => { const n = $('#' + id + '-n'); if (n) { n.textContent = n.dataset.d; n.closest('.drop').classList.remove('has'); } };
document.addEventListener('change', e => {
  if (e.target.type !== 'file') return;
  const n = $('#' + e.target.id + '-n'), f = e.target.files[0];
  if (n && f) { n.textContent = f.name; n.closest('.drop').classList.add('has'); }
});
['dragover', 'drop'].forEach(ev => document.addEventListener(ev, e => {
  const d = e.target.closest?.('.drop'); if (!d) return;
  e.preventDefault();
  if (ev === 'drop') { const i = $('#' + d.getAttribute('for')); i.files = e.dataTransfer.files; i.dispatchEvent(new Event('change', {bubbles: true})); }
}));

// ---------- perfil e fotos ----------
let pendAvatar = null;
const AV = {};
const avEl = (name, path, cls = '') => AV[path] ? `<img class="av ${cls}" src="${esc(AV[path])}" alt="">` : `<span class="av ${cls}">${esc((name || '?').trim().charAt(0).toUpperCase())}</span>`;
function renderUser() {
  if (!me) return;
  if (!$('#av')) $('.user').insertAdjacentHTML('afterbegin', '<span id="av"></span>');
  $('#av').innerHTML = avEl(me.name, me.avatar_path); $('#who').textContent = me.name;
}
async function loadAvatars() {
  const ps = [...new Set([me?.avatar_path, S.teacher?.avatar_path, ...S.students.map(s => s.avatar_path)].filter(p => p && !AV[p]))];
  if (ps.length) {
    const {data} = await sb.storage.from('avatars').createSignedUrls(ps, 86400);
    (data || []).forEach(x => { if (x.signedUrl) AV[x.path] = x.signedUrl; });
  }
  renderUser();
}
function renderProfile(L) {
  const card = (n, b, p, tag) => `<div class="card item">${avEl(n, p, 'lg')}<div class="grow"><h3>${esc(n)}</h3>${tag ? `<span class="tag">${tag}</span>` : ''}<div class="meta pre">${esc(b || 'Ainda sem bio.')}</div></div></div>`;
  L.innerHTML = isT
    ? (S.students.length ? '<div class="sec">Meus alunos</div>' + S.students.map(s => card(s.name, s.bio, s.avatar_path)).join('') : '')
    : (S.teacher ? '<div class="sec">Sua professora</div>' + card(S.teacher.name, S.teacher.bio, S.teacher.avatar_path, 'Professora') : '');
}
const cropAvatar = file => new Promise((res, rej) => {
  const img = new Image(), u = URL.createObjectURL(file);
  img.onload = () => {
    const s = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = 320;
    c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 320, 320);
    URL.revokeObjectURL(u); c.toBlob(b => b ? res(b) : rej(), 'image/jpeg', .88);
  };
  img.onerror = rej; img.src = u;
});
const toast = m => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2400); };
document.addEventListener('change', async e => {
  if (e.target.id !== 'p-f' || !e.target.files[0]) return;
  try { pendAvatar = await cropAvatar(e.target.files[0]); $('#pv').innerHTML = `<img class="av xl" src="${URL.createObjectURL(pendAvatar)}" alt="">`; }
  catch (x) { alert('Não foi possível ler essa imagem. Tente um arquivo JPG ou PNG.'); }
});