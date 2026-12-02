import JSZip from 'jszip';
import './style.css';

const GITHUB = 'https://api.github.com';
const MAX_ZIP_BYTES = 100 * 1024 * 1024;
const MAX_FILES = 500;
const MAX_FILE_BYTES = 90 * 1024 * 1024;
const $ = (selector) => document.querySelector(selector);
const app = $('#app');

app.innerHTML = `
  <div class="shell">
    <aside class="sidebar">
      <a class="brand" href="#" aria-label="ARA 421 início"><img src="/assets/ara-421-logo.png" alt="Ara 421" /></a>
      <div class="side-label">WORKSPACE</div>
      <button class="nav-item active"><span class="nav-icon">↗</span> Publicar projeto <span class="nav-arrow">›</span></button>
      <div class="side-bottom"><span class="status-dot"></span><span>API do GitHub conectada</span></div>
      <div class="side-version">ARA 421 <span>v1.1.0</span></div>
    </aside>
    <main class="main">
      <header class="topbar"><div class="breadcrumb">Workspace <span>/</span> <b>Novo deploy</b></div><div class="secure"><span>⌑</span> CONEXÃO CRIPTOGRAFADA</div></header>
      <section class="welcome"><div><div class="eyebrow"><i></i> PUBLICADOR DE PROJETOS NA NUVEM</div><h1>Seu projeto,<br /><em>no GitHub.</em></h1><p>Envie um arquivo ZIP. O ARA 421 prepara os arquivos e cria um commit no repositório escolhido.</p></div><div class="hero-mark"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="hero-core">421<span>↗</span></div><div class="orbit-dot"></div></div></section>
      <div class="layout-grid">
        <section class="card setup-card">
          <div class="card-heading"><div><span class="step">01</span><h2>Destino do projeto</h2></div><span class="required">CAMPOS OBRIGATÓRIOS</span></div>
          <div class="form-grid">
            <label class="field"><span>USUÁRIO DO GITHUB</span><div class="input-wrap"><span class="prefix">@</span><input id="username" autocomplete="username" placeholder="seu-usuario" /></div></label>
            <label class="field"><span>PERSONAL ACCESS TOKEN</span><div class="input-wrap"><span class="prefix">⌑</span><input id="token" type="password" autocomplete="off" placeholder="ghp_••••••••••••••••" /><button class="reveal" id="toggle-token" type="button" aria-label="Mostrar token">◉</button></div><small>Usado apenas nesta sessão. Nunca é salvo.</small></label>
            <label class="field"><span>NOME DO REPOSITÓRIO</span><div class="input-wrap"><span class="prefix">⌘</span><input id="repo" placeholder="meu-projeto" /></div></label>
            <label class="field"><span>BRANCH DE DESTINO</span><div class="input-wrap"><span class="prefix">⑂</span><input id="branch" value="main" placeholder="main" /></div></label>
          </div>
          <div class="repo-options">
            <label class="create-option"><input id="create-repo" type="checkbox" checked /><span><b>Criar o repositório se ele ainda não existir</b><small>O ARA 421 usa a conta autenticada para criar o destino automaticamente.</small></span></label>
            <label class="visibility-field" for="repo-visibility"><span>VISIBILIDADE</span><select id="repo-visibility"><option value="private">Privado</option><option value="public">Público</option></select></label>
          </div>
          <div class="repo-note"><span class="note-icon">i</span><span>Arquivos com o mesmo caminho serão atualizados; arquivos adicionais no repositório serão mantidos. Para criar repositórios, o token precisa permitir administração de repositórios.</span></div>
        </section>
        <section class="card upload-card">
          <div class="card-heading"><div><span class="step">02</span><h2>Arquivo do projeto</h2></div><span class="zip-badge">ZIP</span></div>
          <label class="dropzone" id="dropzone" for="zip-file"><input id="zip-file" type="file" accept=".zip,application/zip" hidden /><div class="upload-symbol"><span>↑</span></div><strong>Arraste seu ZIP para cá</strong><span class="or">ou <u>escolha um arquivo</u></span><span class="file-limit">Até 100 MB · máximo de 500 arquivos</span><div class="file-selected" id="file-selected" hidden></div></label>
          <div class="zip-checks"><span><i>✓</i> Estrutura validada</span><span><i>✓</i> Caminhos protegidos</span></div>
        </section>
      </div>
      <section class="card publish-card"><div class="publish-info"><div class="publish-icon">↗</div><div><strong>Pronto para publicar?</strong><span>Revise os dados antes de iniciar o envio.</span></div></div><button class="publish-button" id="publish" disabled>Publicar no GitHub <span>↗</span></button></section>
      <section class="card progress-card" id="progress-card" hidden><div class="progress-head"><div><span class="step">03</span><h2 id="progress-title">Preparando publicação</h2></div><span class="progress-count" id="progress-count">0%</span></div><div class="progress-track"><div id="progress-bar"></div></div><div class="progress-message" id="progress-message">Aguardando início…</div><div class="progress-steps"><span data-step="validate">Validar ZIP</span><span data-step="connect">Conectar ao GitHub</span><span data-step="upload">Enviar arquivos</span><span data-step="commit">Criar commit</span></div><div class="result-link" id="result-link"></div></section>
      <footer><span>© 2026 ARA 421</span><span>PUBLICAÇÃO SEGURA <i>●</i></span><a href="https://docs.github.com/en/rest" target="_blank" rel="noreferrer">GitHub REST API ↗</a></footer>
    </main>
  </div>
  <div class="toast" id="toast" role="status"></div>`;

const state = { file: null, busy: false };
const tokenInput = $('#token');
const zipInput = $('#zip-file');
const dropzone = $('#dropzone');
const publishBtn = $('#publish');

function toast(message, error = false) {
  const el = $('#toast'); el.textContent = message; el.classList.toggle('error', error); el.classList.add('visible');
  window.clearTimeout(toast.timer); toast.timer = window.setTimeout(() => el.classList.remove('visible'), 4200);
}
function updateButton() {
  publishBtn.disabled = state.busy || !state.file || !$('#username').value.trim() || !tokenInput.value.trim() || !$('#repo').value.trim() || !$('#branch').value.trim();
}
function humanSize(bytes) { return bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`; }
function setFile(file) {
  if (!file) return;
  if (!file.name.toLowerCase().endsWith('.zip')) return toast('Selecione um arquivo .zip.', true);
  if (file.size > MAX_ZIP_BYTES) return toast('O ZIP excede o limite de 100 MB.', true);
  state.file = file;
  const selected = $('#file-selected'); selected.hidden = false;
  selected.innerHTML = `<span class="file-icon">ZIP</span><span><b>${escapeHtml(file.name)}</b><small>${humanSize(file.size)}</small></span><button type="button" id="remove-file" aria-label="Remover arquivo">×</button>`;
  $('#remove-file').onclick = () => { state.file = null; zipInput.value = ''; selected.hidden = true; updateButton(); };
  dropzone.classList.add('has-file'); updateButton();
}
function escapeHtml(value) { return value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function setProgress(percent, message, active) {
  $('#progress-card').hidden = false; $('#progress-bar').style.width = `${percent}%`; $('#progress-count').textContent = `${percent}%`; $('#progress-message').textContent = message;
  document.querySelectorAll('.progress-steps span').forEach((el) => { const order = ['validate','connect','upload','commit']; el.classList.toggle('done', order.indexOf(el.dataset.step) < order.indexOf(active)); el.classList.toggle('current', el.dataset.step === active); });
}
function ghHeaders(token) { return { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' }; }
async function gh(path, token, options = {}) {
  let response;
  try {
    response = await fetch(`${GITHUB}${path}`, { ...options, headers: { ...ghHeaders(token), ...(options.headers || {}) } });
  } catch {
    throw new Error('Falha de conexão com o GitHub. Verifique sua internet e tente novamente.');
  }
  let body = {}; try { body = await response.json(); } catch { /* empty response */ }
  if (!response.ok) {
    const githubMessage = body.message || '';
    let reason = githubMessage || `GitHub respondeu com HTTP ${response.status}`;
    if (response.status === 401) reason = 'Token inválido ou expirado. Confira o Personal Access Token.';
    else if (response.status === 403 && /rate limit/i.test(githubMessage)) reason = 'Limite de requisições do GitHub atingido. Aguarde alguns minutos e tente novamente.';
    else if (response.status === 403) reason = path === '/user/repos' ? 'O token não pode criar repositórios. Autorize a permissão de administração de repositórios e tente novamente.' : 'O token não tem permissão para publicar neste repositório. Verifique o acesso de Contents (read and write).';
    else if (response.status === 404 && path.startsWith('/repos/')) reason = 'Repositório não encontrado ou sem acesso. Confira usuário, nome do repositório e permissões do token.';
    const error = new Error(reason); error.status = response.status; error.githubMessage = githubMessage; error.requestPath = path; throw error;
  }
  return body;
}
function isPotentialSecretPath(path) {
  const basename = path.split('/').pop().toLowerCase();
  const safeEnvExamples = new Set(['.env.example', '.env.sample', '.env.template']);
  if (safeEnvExamples.has(basename)) return false;
  return /^(?:\.env(?:\..+)?|secrets?\..+|credentials?\..+|id_rsa|.+\.pem)$/i.test(basename);
}
function safePath(name) {
  const normalized = name.replaceAll('\\', '/');
  if (normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized) || normalized.split('/').some(part => part === '..' || part === '.')) throw new Error(`Caminho inseguro no ZIP: ${name}`);
  if (normalized.split('/').some(part => part === '.git')) return null;
  return normalized.replace(/^\.\//, '');
}
async function readZip(file) {
  const zip = await JSZip.loadAsync(file, { checkCRC32: true });
  const entries = Object.values(zip.files).filter(entry => !entry.dir);
  if (!entries.length) throw new Error('O ZIP não contém arquivos.');
  if (entries.length > MAX_FILES) throw new Error(`O ZIP contém ${entries.length} arquivos. O limite é ${MAX_FILES}.`);
  const output = [];
  for (const entry of entries) {
    const path = safePath(entry.name); if (!path) continue;
    if (!path) continue;
    const unixMode = (entry.unixPermissions || 0) & 0o170000;
    if (unixMode === 0o120000) throw new Error(`Links simbólicos não são aceitos: ${path}`);
    const data = await entry.async('uint8array');
    if (data.byteLength > MAX_FILE_BYTES) throw new Error(`${path} excede o limite de 90 MB por arquivo.`);
    output.push({ path, data });
  }
  if (!output.length) throw new Error('O ZIP contém apenas arquivos da pasta .git.');
  const duplicates = new Set();
  for (const file of output) { if (duplicates.has(file.path)) throw new Error(`Arquivo duplicado no ZIP: ${file.path}`); duplicates.add(file.path); }
  return output;
}
function utf8Base64(bytes) {
  let binary = ''; const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  return btoa(binary);
}
async function publish() {
  if (state.busy) return;
  state.busy = true; updateButton(); $('#result-link').innerHTML = ''; publishBtn.innerHTML = 'Publicando… <span class="spinner"></span>';
  const username = $('#username').value.trim().replace(/^@/, ''), repo = $('#repo').value.trim(), branch = $('#branch').value.trim(), token = tokenInput.value.trim();
  const createIfMissing = $('#create-repo').checked;
  try {
    if (!/^[A-Za-z0-9-]{1,39}$/.test(username) || username.startsWith('-') || username.endsWith('-')) throw new Error('Informe um nome de usuário GitHub válido.');
    if (!/^[A-Za-z0-9_.-]{1,100}$/.test(repo) || repo === '.' || repo === '..') throw new Error('Informe um nome de repositório válido.');
    if (!branch || branch.startsWith('/') || branch.endsWith('/') || branch.includes('..') || branch.includes('\\') || branch.includes(' ')) throw new Error('Informe o nome de uma branch válida.');
    setProgress(5, 'Verificando e extraindo o arquivo ZIP…', 'validate');
    const files = await readZip(state.file);
    const suspicious = files.filter(f => isPotentialSecretPath(f.path));
    if (suspicious.length && !window.confirm(`O ZIP contém possíveis arquivos secretos (${suspicious.slice(0, 4).map(f => f.path).join(', ')}). Deseja publicar mesmo assim?`)) throw new Error('Publicação cancelada para revisar arquivos potencialmente secretos.');
    setProgress(15, 'Conferindo usuário e repositório…', 'connect');
    const user = await gh(`/users/${encodeURIComponent(username)}`, token);
    if (user.login.toLowerCase() !== username.toLowerCase()) throw new Error(`O usuário informado não corresponde ao token (${user.login}).`);
    let repository;
    try {
      repository = await gh(`/repos/${encodeURIComponent(username)}/${encodeURIComponent(repo)}`, token);
    } catch (error) {
      if (!(createIfMissing && error.status === 404)) throw error;
      setProgress(20, `Criando o repositório ${repo}…`, 'connect');
      try {
        repository = await gh('/user/repos', token, { method: 'POST', body: JSON.stringify({ name: repo, private: $('#repo-visibility').value === 'private', auto_init: false }) });
      } catch (createError) {
        if (createError.status === 422) {
          // A repository can become visible between the lookup and create request.
          repository = await gh(`/repos/${encodeURIComponent(username)}/${encodeURIComponent(repo)}`, token);
        } else {
          throw createError;
        }
      }
    }
    if (repository.owner.login.toLowerCase() !== user.login.toLowerCase()) throw new Error('O repositório não pertence ao usuário autenticado.');
    if (repository.archived) throw new Error('Este repositório está arquivado e não aceita novos commits.');
    setProgress(25, `Preparando ${files.length} arquivos para ${user.login}/${repo}…`, 'upload');
    const refPath = `/repos/${encodeURIComponent(username)}/${encodeURIComponent(repo)}/git/ref/heads/${encodeURIComponent(branch)}`;
    let parentSha = null, baseTree = null, refExists = false;
    try {
      const ref = await gh(refPath, token); refExists = true; parentSha = ref.object.sha;
      const commit = await gh(`/repos/${username}/${repo}/git/commits/${parentSha}`, token); baseTree = commit.tree.sha;
    } catch (error) {
      const rawMessage = String(error.githubMessage || error.message);
      // GitHub may return an empty-repository response before repository.size
      // reflects the empty state (and its wording varies between API versions).
      const explicitlyEmpty = /git repository is empty|repository is empty|empty repository/i.test(rawMessage);
      const emptyRepository = explicitlyEmpty || (repository.size === 0 && (error.status === 404 || error.status === 409));
      if (!emptyRepository) {
        if ((error.status === 404 || /not found/i.test(rawMessage)) && repository.size > 0) {
          throw new Error(`A branch “${branch}” não existe. Branch padrão do repositório: ${repository.default_branch || 'não identificada'}.`);
        }
        throw error;
      }
      refExists = false; parentSha = null; baseTree = null;
      setProgress(26, 'Repositório vazio detectado. Inicializando o GitHub com o primeiro arquivo…', 'upload');
      // GitHub documents that Git Database endpoints return 409 for an empty
      // repository. Initialize it through Contents API before creating blobs,
      // trees and the final project commit.
      const initialBranch = repository.default_branch || branch;
      const firstFile = files[0];
      const contentPath = firstFile.path.split('/').map(encodeURIComponent).join('/');
      const seeded = await gh(`/repos/${encodeURIComponent(username)}/${encodeURIComponent(repo)}/contents/${contentPath}`, token, {
        method: 'PUT',
        body: JSON.stringify({ message: 'Initialize repository with ARA 421', content: utf8Base64(firstFile.data), branch: initialBranch })
      });
      parentSha = seeded.commit.sha;
      const initialCommit = await gh(`/repos/${encodeURIComponent(username)}/${encodeURIComponent(repo)}/git/commits/${parentSha}`, token);
      baseTree = initialCommit.tree.sha;
      refExists = branch === initialBranch;
      setProgress(28, `Repositório inicializado. Preparando ${files.length} arquivos…`, 'upload');
    }
    const entries = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const blob = await gh(`/repos/${username}/${repo}/git/blobs`, token, { method: 'POST', body: JSON.stringify({ content: utf8Base64(file.data), encoding: 'base64' }) });
      entries.push({ path: file.path, mode: '100644', type: 'blob', sha: blob.sha });
      const pct = 27 + Math.round(((i + 1) / files.length) * 60);
      setProgress(pct, `Enviando arquivo ${i + 1} de ${files.length}: ${file.path}`, 'upload');
    }
    setProgress(90, 'Montando árvore de arquivos…', 'commit');
    const treeBody = { tree: entries }; if (baseTree) treeBody.base_tree = baseTree;
    const tree = await gh(`/repos/${username}/${repo}/git/trees`, token, { method: 'POST', body: JSON.stringify(treeBody) });
    const commit = await gh(`/repos/${username}/${repo}/git/commits`, token, { method: 'POST', body: JSON.stringify({ message: `Publish project with ARA 421`, tree: tree.sha, parents: parentSha ? [parentSha] : [] }) });
    if (refExists) await gh(refPath, token, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) });
    else await gh(`/repos/${username}/${repo}/git/refs`, token, { method: 'POST', body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: commit.sha }) });
    setProgress(100, `Publicado com sucesso: ${files.length} arquivos enviados.`, 'commit');
    $('#progress-title').textContent = 'Publicação concluída';
    $('#result-link').innerHTML = `<a href="${repository.html_url}/tree/${branch.split('/').map(encodeURIComponent).join('/')}" target="_blank" rel="noreferrer">Abrir ${escapeHtml(username)}/${escapeHtml(repo)} no GitHub ↗</a>`;
    toast('Projeto publicado com sucesso.');
  } catch (error) {
    $('#progress-title').textContent = 'Não foi possível concluir';
    $('#progress-message').textContent = error.message;
    toast(error.message, true);
  } finally {
    state.busy = false; updateButton(); publishBtn.innerHTML = 'Publicar no GitHub <span>↗</span>';
  }
}

zipInput.addEventListener('change', (event) => setFile(event.target.files[0]));
dropzone.addEventListener('dragover', (event) => { event.preventDefault(); dropzone.classList.add('dragging'); });
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragging'));
dropzone.addEventListener('drop', (event) => { event.preventDefault(); dropzone.classList.remove('dragging'); setFile(event.dataTransfer.files[0]); });
document.querySelectorAll('input').forEach(input => input.addEventListener('input', updateButton));
$('#toggle-token').addEventListener('click', () => { tokenInput.type = tokenInput.type === 'password' ? 'text' : 'password'; });
publishBtn.addEventListener('click', publish);
