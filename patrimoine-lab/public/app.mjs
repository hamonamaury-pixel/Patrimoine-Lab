import { SCENARIOS, getScenario, generateClient } from './lib/scenarios.mjs';
import { evaluateClient, automaticChecks, stabilityCheck, validateClient, LEVELS, REACTIONS, RULE_VERSION } from './lib/engine.mjs';

const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const euros = value => value == null ? 'À préciser' : new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(value);
const pct = value => value == null ? '> 100 %' : new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 2 }).format(value);
const COLORS = ['#a8b9c3', '#1d786c', '#8abfa9', '#e5bb6d', '#78a8bc'];
let client = getScenario('camille');
let decision = null;
let committee = null;
let stability = null;
let health = null;
let running = false;
let jobId = null;
let currentAgent = 'synthesis';
let lastMode = null;
let activeSteps = [];
let runStart = 0;

$('scenario').innerHTML = SCENARIOS.map(s => '<option value="' + s.id + '">' + esc(s.identity.displayName + ' · ' + s.title) + '</option>').join('');

function notify(message, isError = false) {
  $('notice').hidden = !message;
  $('notice').textContent = message;
  $('notice').setAttribute('role', isError ? 'alert' : 'status');
}
function resetResults() {
  decision = committee = stability = null;
  lastMode = null;
  activeSteps = [];
  $('result-content').innerHTML = '<div class="empty-state"><div class="empty-symbol" aria-hidden="true">◈</div><h3>Le dossier est prêt à être exploré.</h3><p>Lancez le parcours pour calculer le profil de chaque objectif.</p></div>';
  for (const id of ['review-panel', 'actor-panel', 'report-actions', 'stability-panel']) $(id).hidden = true;
  for (const id of ['client', 'review', 'critic', 'decision']) $('stage-' + id).className = '';
  $('run-state').textContent = 'Prêt à explorer';
  $('progress-log').textContent = '';
  notify('');
}
function renderClient() {
  const a = client.assets;
  const h = client.household;
  const buckets = [{ label: 'Réserve de précaution', capital: a.emergencyReserve }, ...client.goals];
  const incomeName = h.incomeStability === 'stable' ? 'Revenus stables' : h.incomeStability === 'variable' ? 'Revenus variables' : 'Revenus à préciser';
  $('client-card').innerHTML = '<div class="client-identity"><div class="avatar">' + esc(client.identity.displayName[0]) + '</div><div><strong>' + esc(client.identity.displayName) + '</strong><span>' + esc(client.identity.age) + ' ans · ' + incomeName + '</span></div></div>' +
    '<p class="client-description">' + esc(client.description || 'Client synthétique importé par l’équipe.') + '</p>' +
    '<div class="client-numbers">' +
    [['Épargne liquide', a.liquidSavings], ['Revenus / mois', h.monthlyIncome], ['Dépenses / mois', h.monthlyExpenses], ['Réserve', a.emergencyReserve]]
      .map(([label, value]) => '<div><small>' + label + '</small><strong>' + euros(value) + '</strong></div>').join('') + '</div>' +
    '<div class="allocation-bar" aria-hidden="true">' + buckets.map((b, i) => '<span style="width:' + (a.liquidSavings ? Math.max(0, b.capital / a.liquidSavings * 100) : 0) + '%;background:' + COLORS[i % COLORS.length] + '"></span>').join('') + '</div>' +
    '<div class="allocation-legend">' + buckets.map((b, i) => '<div><span class="swatch" style="background:' + COLORS[i % COLORS.length] + '"></span><span>' + esc(b.label) + '</span><strong>' + euros(b.capital) + '</strong></div>').join('') + '</div>';
  $('client-json').textContent = JSON.stringify(client, null, 2);
}
function setBusy(value) {
  running = value;
  for (const id of ['scenario', 'generate', 'seed', 'import-client', 'run', 'refresh-runtime']) $(id).disabled = value;
  document.querySelectorAll('input[name=mode]').forEach(el => el.disabled = value);
  $('cancel').hidden = !value;
  $('run').textContent = value ? 'Parcours IA en cours…' : 'Exécuter le parcours';
}
function tracks(score) {
  return '<div class="score-track" aria-hidden="true">' + [1, 2, 3].map(i => '<i class="' + (i <= score ? 'filled' : '') + '"></i>').join('') + '</div>';
}
function renderDecision() {
  if (!decision) return;
  const valid = decision.validation.valid;
  let html = '';
  if (!valid) {
    html = '<div class="result-overview warning"><div><strong>Le dossier doit être complété.</strong><p>Aucun profil final n’est attribué.</p></div><span class="result-icon">!</span></div>' +
      '<ul class="reason-list">' + decision.validation.missing.map(p => '<li>Information manquante : <code>' + esc(p) + '</code></li>').join('') +
      decision.validation.errors.map(e => '<li>' + esc(e.message) + ' <code>' + esc(e.path) + '</code></li>').join('') + '</ul>';
  } else {
    const warning = decision.status !== 'profile_available';
    const title = decision.status === 'clarification_required' ? 'Une clarification est nécessaire.' :
      decision.status === 'goal_review_required' ? 'Au moins un objectif est à revoir.' : 'Un profil pour chaque objectif.';
    html = '<div class="result-overview' + (warning ? ' warning' : '') + '"><div><strong>' + title + '</strong><p>Décision du moteur de règles · dossier structuré · ' + RULE_VERSION + '</p></div><span class="result-icon">' + (warning ? '!' : '✓') + '</span></div>';
    html += decision.goals.map(g => {
      const goal = client.goals.find(c => c.id === g.goalId);
      const title = g.status === 'goal_review_required' ? 'Objectif à revoir' : g.status === 'clarification_required' ? 'À clarifier' : g.profile;
      return '<article class="goal-card"><div class="goal-head"><div><h3>' + esc(g.label) + '</h3><p>' + euros(g.capital) + ' · ' + g.horizonYears + ' ans · cible ' + euros(goal.targetAmount) + '</p></div><span class="profile-badge' + (g.status === 'profile_available' ? '' : ' warning') + '">' + esc(title) + '</span></div>' +
        '<div class="score-row"><div class="score-block"><small>Capacité financière</small><strong>' + LEVELS[g.capacityLevel] + '</strong>' + tracks(g.capacityLevel) + '</div><div class="score-block"><small>Tolérance aux pertes</small><strong>' + LEVELS[g.toleranceLevel] + '</strong>' + tracks(g.toleranceLevel) + '</div><div class="score-block"><small>Rendement nécessaire</small><strong>' + pct(g.requiredAnnualReturn) + ' / an</strong><div class="hint">' + euros(goal.monthlyContribution) + ' / mois</div></div></div>' +
        (g.status !== 'profile_available' ? '<p class="hint">Plafond de risque : ' + esc(g.riskCeilingLabel) + '. ' + (g.status === 'goal_review_required' ? 'Réexaminer le montant cible, la durée ou les versements avant de finaliser.' : 'Confirmer les réponses avant de finaliser.') + '</p>' : '') +
        '<details><summary>Pourquoi cette décision ?</summary><ul class="reason-list">' + g.reasons.map(r => '<li>' + esc(r.detail) + '</li>').join('') + '</ul></details></article>';
    }).join('');
    html += '<div class="alerts">' + decision.alerts.map(a => '<div class="alert">' + esc(a.text) + '</div>').join('') + '</div>';
  }
  $('result-content').innerHTML = html;
  $('report-actions').hidden = false;
  $('stability').disabled = !valid;
}
function renderRulesReview() {
  $('review-panel').hidden = false;
  $('review-heading').textContent = 'Les contrôles du dossier';
  $('review-badge').textContent = 'Règles · sans IA';
  $('review-content').innerHTML = automaticChecks(client, decision).map(c => '<div class="review-item"><h3><span class="review-icon">✓</span>' + esc(c.name) + '</h3><p>' + esc(c.finding) + '</p><div class="evidence">Données : ' + c.evidence.map(esc).join(' · ') + '</div></div>').join('');
}
function renderActor(actor) {
  $('actor-panel').hidden = false;
  $('actor-content').innerHTML = '<blockquote class="actor-opening">« ' + esc(actor.data.opening) + ' »</blockquote>' +
    actor.data.exchanges.map(e => '<div class="dialogue"><strong>Conseiller · ' + esc(e.question) + '</strong><p>' + esc(client.identity.displayName) + ' · ' + esc(e.answer) + '</p><div class="evidence">Faits cités : ' + e.factRefs.map(esc).join(' · ') + '</div></div>').join('');
}
function renderCommittee() {
  if (!committee) return;
  $('review-panel').hidden = false;
  $('review-heading').textContent = 'La revue du comité IA';
  $('review-badge').textContent = 'Ollama · modèle commun';
  const all = [committee.synthesis, ...committee.analysts, committee.critic];
  const selected = all.find(a => a.id === currentAgent) || all[0];
  const data = selected.data;
  const banner = committee.reviewRequired ?
    '<div class="alert">Relecture humaine requise : questions, objections ou écarts avec le calcul. Le rapport conserve ces désaccords.</div>' :
    '<p class="hint">La proposition du rapporteur concorde avec le calcul. Cela ne constitue pas une validation indépendante.</p>';
  $('review-content').innerHTML = banner + '<div class="agent-tabs" role="group" aria-label="Avis du comité">' +
    all.map(r => '<button class="agent-tab ' + (r.id === selected.id ? 'selected' : '') + '" data-agent="' + r.id + '" aria-pressed="' + (r.id === selected.id) + '">' + esc(r.name) + '</button>').join('') + '</div>' +
    '<p class="agent-summary">' + esc(data.summary) + '</p>' +
    data.findings.map(f => '<div class="finding"><p>' + esc(f.claim) + '</p><span class="evidence">' + esc(f.severity) + ' · ' + f.factRefs.map(esc).join(' · ') + '</span></div>').join('') +
    '<h3 style="margin-top:20px">Proposition de cet intervenant</h3><ul class="proposal-list">' +
    data.proposals.map(p => '<li><strong>' + esc(client.goals.find(g => g.id === p.goalId)?.label) + ' : ' + esc(p.profile) + '</strong><br>' + esc(p.reason) + '</li>').join('') + '</ul>' +
    (data.questions.length ? '<div class="agent-questions"><strong>Questions restant à traiter</strong><ul>' + data.questions.map(q => '<li>' + esc(q) + '</li>').join('') + '</ul></div>' : '') +
    '<p class="hint">' + esc(committee.model) + ' · ' + Math.round(selected.elapsedMs / 1000) + ' s · les références de faits sont vérifiées, leur interprétation reste à relire.</p>';
  document.querySelectorAll('[data-agent]').forEach(b => b.addEventListener('click', () => {
    currentAgent = b.dataset.agent;
    renderCommittee();
  }));
}
function renderProgress(steps) {
  activeSteps = steps;
  const complete = steps.filter(s => s.state === 'complete').length;
  const current = steps.find(s => s.state === 'running');
  $('progress-log').textContent = complete + '/6 étapes IA terminées' + (current ? ' · ' + current.name + ' en cours' : '') +
    ' · ' + Math.round((Date.now() - runStart) / 1000) + ' s';
  $('stage-client').className = steps.some(s => s.id === 'client' && s.state === 'complete') ? 'complete' : 'active';
  $('stage-review').className = complete >= 4 ? 'complete' : complete >= 1 ? 'active' : '';
  $('stage-critic').className = complete >= 5 ? 'complete' : complete >= 4 ? 'active' : '';
  $('stage-decision').className = complete >= 6 ? 'complete' : '';
  const actor = steps.find(s => s.id === 'client' && s.state === 'complete')?.detail;
  if (actor && $('actor-panel').hidden) renderActor(actor);
}
async function checkRuntime() {
  $('runtime-title').textContent = 'Vérification de l’IA locale…';
  try {
    const response = await fetch('./api/health', { signal: AbortSignal.timeout(5000), cache: 'no-store' });
    if (!response.ok) throw new Error('No server');
    const body = await response.json();
    if (body.service !== 'patrimoine-lab') throw new Error('No server');
    health = body;
    $('runtime-title').textContent = body.ollama.available ? 'IA locale prête' : 'Serveur prêt · IA à activer';
    $('runtime-detail').textContent = body.ollama.available ? body.ollama.model + ' · aucun appel à ChatGPT' : body.ollama.message;
    $('runtime-status').className = 'status-indicator' + (body.ollama.available ? ' online' : '');
  } catch {
    health = null;
    $('runtime-title').textContent = 'Version web · calcul autonome';
    $('runtime-detail').textContent = 'Pour le comité IA, ouvrir cette application sur le serveur local du Mac.';
    $('runtime-status').className = 'status-indicator';
  }
  updateModeHelp();
}
function updateModeHelp() {
  const mode = document.querySelector('input[name=mode]:checked').value;
  $('mode-help').textContent = mode === 'rules' ? 'Aucun texte n’est généré par une IA dans ce mode.' :
    health?.ollama.available ? 'Six appels au modèle local. Prévoir plusieurs minutes selon le Mac. Aucun coût d’API.' :
      'Le modèle local doit être activé. Voir « Intégration équipe ». Aucun remplacement automatique par de faux avis IA.';
}
function saveJSON(name, data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name.replace(/[^a-zA-Z0-9_.-]/g, '_') + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function report() {
  return {
    schemaVersion: '1.0', exportedAt: new Date().toISOString(),
    applicationVersion: '0.1.0', mode: lastMode,
    client, decision, committee, stability,
    limitations: ['Prototype pédagogique sur données fictives.', 'Les analyses IA ne constituent pas une décision réglementaire.',
      'Le texte simulé n’est pas une extraction vérifiée de données client.']
  };
}
async function run() {
  if (running) return;
  const mode = document.querySelector('input[name=mode]:checked').value;
  resetResults();
  if (mode === 'rules') {
    lastMode = 'rules-only';
    decision = evaluateClient(client);
    renderDecision();
    renderRulesReview();
    for (const id of ['client', 'review', 'critic', 'decision']) $('stage-' + id).className = 'complete';
    $('run-state').textContent = 'Calcul terminé';
    $('progress-log').textContent = 'Calcul et contrôles exécutés dans le navigateur. Aucun appel à une IA.';
    return;
  }
  if (!health?.ollama.available) {
    notify('Le mode IA nécessite Ollama et le modèle local. Ouvrir « Intégration équipe » pour les étapes d’installation, puis vérifier la connexion.', true);
    return;
  }
  const validation = validateClient(client);
  if (!validation.valid) {
    decision = evaluateClient(client);
    renderDecision();
    notify('Le dossier est incomplet ou incohérent. Les agents ne sont pas lancés.', true);
    return;
  }
  setBusy(true);
  runStart = Date.now();
  lastMode = 'ollama-local';
  $('run-state').textContent = 'IA locale en cours';
  try {
    const response = await fetch('./api/runs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ client }) });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || 'Impossible de lancer le comité.');
    jobId = body.id;
    while (true) {
      await new Promise(resolve => setTimeout(resolve, 1200));
      const response = await fetch('./api/runs/' + jobId, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error('Impossible de lire l’exécution.');
      const state = await response.json();
      renderProgress(state.steps);
      if (state.status === 'complete') {
        committee = state.result;
        decision = committee.decision;
        renderDecision();
        renderCommittee();
        renderActor(committee.actor);
        $('run-state').textContent = 'Comité terminé';
        $('progress-log').textContent = '6 appels IA terminés · ' + Math.round(committee.elapsedMs / 1000) + ' s · calcul final indépendant des avis.';
        break;
      }
      if (['error', 'cancelled'].includes(state.status)) throw new Error(state.error || 'Exécution interrompue.');
    }
  } catch (error) {
    if (jobId) fetch('./api/runs/' + jobId, { method: 'DELETE' }).catch(() => {});
    notify(error.message + ' Aucun résultat IA complet n’est présenté.', true);
    $('run-state').textContent = 'Parcours interrompu';
  } finally {
    setBusy(false);
    jobId = null;
  }
}

document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.view').forEach(v => v.hidden = v.id !== 'view-' + b.dataset.view);
  document.querySelectorAll('[data-view]').forEach(n => {
    n.classList.toggle('active', n === b);
    if (n === b) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current');
  });
  window.scrollTo({ top: 0, behavior: 'instant' });
}));
$('scenario').addEventListener('change', () => { client = getScenario($('scenario').value); resetResults(); renderClient(); });
$('generate').addEventListener('click', () => {
  client = generateClient($('seed').value.trim() || 'Paris1-2026');
  resetResults(); renderClient();
  $('scenario').value = '';
  notify('Nouveau dossier généré par le code à partir de l’identifiant. Le mode IA permettra au modèle d’incarner ce client.');
});
$('run').addEventListener('click', run);
$('refresh-runtime').addEventListener('click', checkRuntime);
document.querySelectorAll('input[name=mode]').forEach(r => r.addEventListener('change', updateModeHelp));
$('cancel').addEventListener('click', async () => {
  if (!jobId) return;
  $('cancel').disabled = true;
  try { await fetch('./api/runs/' + jobId, { method: 'DELETE' }); }
  finally { $('cancel').disabled = false; }
});
$('export-client').addEventListener('click', () => saveJSON('client-' + client.id, client));
$('export-report').addEventListener('click', () => saveJSON('rapport-' + client.id, report()));
$('print-report').addEventListener('click', () => window.print());
$('import-client').addEventListener('click', () => $('file-input').click());
$('file-input').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 65536) throw new Error('Le dossier est limité à 64 Ko.');
    const imported = JSON.parse(await file.text());
    const candidate = imported.client || imported;
    const validation = validateClient(candidate);
    if (validation.errors.length || !candidate.identity || !candidate.household || !candidate.assets || !Array.isArray(candidate.goals))
      throw new Error(validation.errors.map(e => e.message).join(' ') || 'Structure du client incomplète.');
    client = candidate;
    resetResults(); renderClient();
    $('scenario').value = '';
    notify('Dossier importé.' + (validation.missing.length ? ' Certaines informations restent à préciser.' : ''));
  } catch (error) { notify('Import refusé : ' + error.message, true); }
  event.target.value = '';
});
$('stability').addEventListener('click', () => {
  stability = stabilityCheck(client);
  $('stability-panel').hidden = false;
  $('stability-content').innerHTML = '<div class="stability-metrics"><div><strong>' + stability.identical + '/' + stability.repetitions + '</strong><span>Calculs identiques</span></div><div><strong>' + (stability.nameInvariant ? 'Identique' : 'Écart') + '</strong><span>Après changement du prénom</span></div></div><p class="hint">' + esc(stability.scope) + ' ' + esc(stability.note) + '</p>';
});

renderClient();
checkRuntime();
