export const RULE_VERSION = 'pedagogique-1.0.0';
export const LEVELS = { 1: 'Prudent', 2: 'Équilibré', 3: 'Dynamique' };
export const REACTIONS = { sell: 'Vendre', wait: 'Conserver', buy: 'Renforcer' };
export const RULES = {
  version: RULE_VERSION,
  notice: 'Barème pédagogique non validé scientifiquement. Inspiré du cadre CFA, sans certification CFA.',
  horizon: { prudentMaxYears: 3, balancedMaxYears: 8 },
  reserve: { lowMonths: 3, comfortableMonths: 6 },
  debtServiceRatioLimit: 0.35,
  returnNeeds: { lowMax: 0.02, mediumMax: 0.05, highMax: 0.08 },
  tolerance: { sell: 1, wait: 2, buy: 3 }
};

export function validateClient(c) {
  const errors = [];
  const missing = [];
  const issue = (path, message) => errors.push({ path, message });
  if (!c || typeof c !== 'object' || Array.isArray(c)) {
    return { valid: false, errors: [{ path: '$', message: 'Un objet client est attendu.' }], missing };
  }
  if (c.schemaVersion !== '1.0') issue('schemaVersion', 'La version 1.0 est requise.');
  if (c.synthetic !== true) issue('synthetic', 'Ce prototype accepte uniquement des clients fictifs.');
  const number = (path, value, min = 0, max = 1e12) => {
    if (value == null) { missing.push(path); return; }
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
      issue(path, 'Nombre attendu entre ' + min + ' et ' + max + '.');
    }
  };
  const enumeration = (path, value, choices) => {
    if (value == null) { missing.push(path); return; }
    if (!choices.includes(value)) issue(path, 'Valeur attendue : ' + choices.join(', ') + '.');
  };
  const string = (path, value, max = 300) => {
    if (typeof value !== 'string' || !value.trim() || value.length > max) issue(path, 'Texte non vide attendu (maximum ' + max + ' caractères).');
  };
  string('id', c.id, 100);
  string('identity.displayName', c.identity?.displayName, 100);
  number('identity.age', c.identity?.age, 18, 110);
  for (const k of ['monthlyIncome', 'monthlyExpenses', 'debtServiceMonthly']) number('household.' + k, c.household?.[k]);
  number('household.dependants', c.household?.dependants, 0, 30);
  enumeration('household.incomeStability', c.household?.incomeStability, ['stable', 'variable']);
  for (const k of ['liquidSavings', 'otherAssets', 'debts', 'emergencyReserve']) number('assets.' + k, c.assets?.[k]);
  enumeration('experience', c.experience, ['novice', 'intermediaire', 'experimente']);
  enumeration('riskAttitude.declared', c.riskAttitude?.declared, ['prudent', 'equilibre', 'dynamique']);
  for (const k of ['reaction10', 'reaction20']) enumeration('riskAttitude.' + k, c.riskAttitude?.[k], ['sell', 'wait', 'buy']);
  if (typeof c.riskAttitude?.confirmed !== 'boolean') missing.push('riskAttitude.confirmed');
  string('constraints.taxResidence', c.constraints?.taxResidence, 100);
  string('constraints.preferences', c.constraints?.preferences, 500);
  if (!Array.isArray(c.goals) || !c.goals.length || c.goals.length > 10) issue('goals', 'Entre 1 et 10 objectifs sont requis.');
  else {
    const ids = new Set();
    c.goals.forEach((g, i) => {
      if (!g || typeof g !== 'object' || Array.isArray(g)) { issue('goals.' + i, 'Objectif invalide.'); return; }
      const p = 'goals.' + i + '.';
      string(p + 'id', g.id, 80);
      if (ids.has(g.id)) issue(p + 'id', 'Identifiant d’objectif dupliqué.');
      ids.add(g.id);
      string(p + 'label', g.label, 160);
      number(p + 'capital', g.capital, 0.01);
      number(p + 'horizonYears', g.horizonYears, 1 / 12, 80);
      if (typeof g.horizonYears === 'number' && Math.abs(g.horizonYears * 12 - Math.round(g.horizonYears * 12)) > 1e-6)
        issue(p + 'horizonYears', 'Utiliser un nombre entier de mois (années × 12).');
      number(p + 'targetAmount', g.targetAmount, 0);
      number(p + 'monthlyContribution', g.monthlyContribution);
      enumeration(p + 'priority', g.priority, ['essential', 'flexible']);
    });
  }
  if (errors.length === 0 && missing.length === 0) {
    const allocated = c.goals.reduce((s, g) => s + g.capital, 0) + c.assets.emergencyReserve;
    const contributions = c.goals.reduce((s, g) => s + g.monthlyContribution, 0);
    if (allocated > c.assets.liquidSavings + 0.001) issue('assets.liquidSavings', 'La réserve et les capitaux affectés dépassent l’épargne liquide.');
    if (contributions > Math.max(0, c.household.monthlyIncome - c.household.monthlyExpenses) + 0.001)
      issue('goals', 'Les versements prévus dépassent le surplus mensuel.');
    if (c.household.debtServiceMonthly > c.household.monthlyExpenses)
      issue('household.debtServiceMonthly', 'Les mensualités de dette doivent être comprises dans les dépenses.');
  }
  return { valid: errors.length === 0 && missing.length === 0, errors, missing };
}

export function futureValue(capital, monthly, years, annualRate) {
  const n = Math.round(years * 12);
  const r = Math.expm1(Math.log1p(annualRate) / 12);
  if (Math.abs(r) < 1e-12) return capital + monthly * n;
  const growth = Math.pow(1 + r, n);
  return capital * growth + monthly * (growth - 1) / r;
}

// Deterministic bisection; nominal rates, end-of-month payments, no tax/fees.
export function requiredReturn(goal) {
  if (futureValue(goal.capital, goal.monthlyContribution, goal.horizonYears, 0) >= goal.targetAmount) return 0;
  let lo = 0, hi = 1;
  if (futureValue(goal.capital, goal.monthlyContribution, goal.horizonYears, hi) < goal.targetAmount) return null;
  for (let i = 0; i < 90; i++) {
    const mid = (lo + hi) / 2;
    if (futureValue(goal.capital, goal.monthlyContribution, goal.horizonYears, mid) < goal.targetAmount) lo = mid;
    else hi = mid;
  }
  return Math.round(hi * 1e8) / 1e8;
}

export function evaluateClient(c) {
  const validation = validateClient(c);
  const output = {
    schemaVersion: '1.0', ruleVersion: RULE_VERSION, clientId: c?.id ?? null,
    scope: 'pedagogical-synthetic-only', validation,
    status: 'clarification_required', goals: [], alerts: [], metrics: null,
    limitations: [
      'Les seuils sont des hypothèses pédagogiques, pas un questionnaire psychométrique validé.',
      'Le rendement nécessaire ne constitue ni une prévision ni une promesse.',
      'Aucune allocation en produits financiers n’est produite.'
    ]
  };
  if (!validation.valid) return output;
  const surplus = c.household.monthlyIncome - c.household.monthlyExpenses;
  const reserveMonths = c.household.monthlyExpenses === 0 ? null : c.assets.emergencyReserve / c.household.monthlyExpenses;
  const debtRatio = c.household.monthlyIncome === 0 ? (c.household.debtServiceMonthly > 0 ? 1 : 0) : c.household.debtServiceMonthly / c.household.monthlyIncome;
  const tolerance = Math.min(RULES.tolerance[c.riskAttitude.reaction10], RULES.tolerance[c.riskAttitude.reaction20]);
  const declared = { prudent: 1, equilibre: 2, dynamique: 3 }[c.riskAttitude.declared];
  output.metrics = {
    surplusMonthly: surplus,
    reserveMonths: reserveMonths === null ? null : Math.round(reserveMonths * 100) / 100,
    debtServiceRatio: Math.round(debtRatio * 1e4) / 1e4,
    toleranceLevel: tolerance,
    unallocatedSavings: c.assets.liquidSavings - c.assets.emergencyReserve - c.goals.reduce((s, g) => s + g.capital, 0)
  };
  if (declared !== tolerance) output.alerts.push({ code: 'DECLARATION_GAP',
    text: 'Le profil déclaré diffère des réactions aux pertes. ' + (c.riskAttitude.confirmed ?
      'Les réponses sont indiquées comme confirmées dans ce dossier fictif.' : 'La confirmation des réponses est nécessaire.') });
  if (c.experience === 'novice') output.alerts.push({ code: 'KNOWLEDGE_CHECK',
    text: 'Client novice : vérifier la compréhension des risques avant toute sélection de produit.' });
  if (!c.riskAttitude.confirmed) output.alerts.push({ code: 'UNCONFIRMED',
    text: 'Les réactions aux pertes ne sont pas confirmées. Le profil reste provisoire.' });
  for (const g of c.goals) {
    let capacity = g.horizonYears <= RULES.horizon.prudentMaxYears ? 1 :
      g.horizonYears <= RULES.horizon.balancedMaxYears ? 2 : 3;
    const reasons = [{ rule: 'HORIZON', detail: 'Horizon de ' + g.horizonYears + ' ans : plafond ' + LEVELS[capacity] + '.' }];
    if (reserveMonths !== null && reserveMonths < RULES.reserve.lowMonths) {
      capacity = Math.min(capacity, 1);
      reasons.push({ rule: 'RESERVE_LOW', detail: 'Réserve inférieure à 3 mois de dépenses : plafond prudent.' });
    } else if (reserveMonths !== null && reserveMonths < RULES.reserve.comfortableMonths) {
      capacity = Math.min(capacity, 2);
      reasons.push({ rule: 'RESERVE_MEDIUM', detail: 'Réserve inférieure à 6 mois : plafond équilibré.' });
    }
    if (surplus <= 0) {
      capacity = 1;
      reasons.push({ rule: 'CASHFLOW', detail: 'Surplus mensuel nul ou négatif : plafond prudent.' });
    }
    if (c.household.incomeStability === 'variable') {
      capacity = Math.min(capacity, 2);
      reasons.push({ rule: 'INCOME_VARIABLE', detail: 'Revenus variables : plafond équilibré.' });
    }
    if (debtRatio > RULES.debtServiceRatioLimit) {
      capacity = 1;
      reasons.push({ rule: 'DEBT_SERVICE', detail: 'Mensualités de dette supérieures à 35 % des revenus : plafond prudent.' });
    }
    const ceiling = Math.min(capacity, tolerance);
    const need = requiredReturn(g);
    const needLevel = need === null || need > RULES.returnNeeds.highMax ? 4 :
      need <= RULES.returnNeeds.lowMax ? 1 : need <= RULES.returnNeeds.mediumMax ? 2 : 3;
    const status = !c.riskAttitude.confirmed ? 'clarification_required' :
      needLevel > ceiling ? 'goal_review_required' : 'profile_available';
    reasons.push({ rule: 'TOLERANCE', detail: 'Réactions aux deux scénarios : niveau ' + LEVELS[tolerance].toLowerCase() + '.' });
    reasons.push({ rule: 'CEILING', detail: 'Le plafond retenu est le minimum entre capacité et tolérance.' });
    output.goals.push({
      goalId: g.id, label: g.label, capital: g.capital, horizonYears: g.horizonYears,
      capacityLevel: capacity, toleranceLevel: tolerance,
      riskCeiling: ceiling, riskCeilingLabel: LEVELS[ceiling],
      profile: status === 'profile_available' ? LEVELS[ceiling] : null,
      status, requiredAnnualReturn: need, needLevel, reasons
    });
  }
  output.status = !c.riskAttitude.confirmed ? 'clarification_required' :
    output.goals.some(g => g.status === 'goal_review_required') ? 'goal_review_required' : 'profile_available';
  return output;
}

export function automaticChecks(client, result = evaluateClient(client)) {
  if (!result.validation.valid) return [
    { name: 'Complétude et cohérence', finding: 'Dossier à compléter ou corriger avant tout classement.',
      evidence: [...result.validation.missing, ...result.validation.errors.map(e => e.path)] }
  ];
  return [
    { name: 'Capacité financière', finding: 'Surplus mensuel : ' + result.metrics.surplusMonthly + ' €. Les plafonds sont calculés par objectif.',
      evidence: ['household.monthlyIncome', 'household.monthlyExpenses', 'assets.emergencyReserve'] },
    { name: 'Tolérance aux pertes', finding: 'Le barème retient un niveau ' + LEVELS[result.metrics.toleranceLevel].toLowerCase() + '.',
      evidence: ['riskAttitude.reaction10', 'riskAttitude.reaction20', 'riskAttitude.confirmed'] },
    { name: 'Faisabilité des objectifs', finding: result.status === 'goal_review_required' ?
      'Au moins un objectif demande un rendement incompatible avec le plafond du barème.' : 'Aucun dépassement détecté dans le cadre simplifié.',
      evidence: client.goals.map((_, i) => 'goals.' + i) }
  ];
}

export function stabilityCheck(client, repetitions = 20) {
  const reference = JSON.stringify(evaluateClient(client));
  let identical = 0;
  for (let i = 0; i < repetitions; i++) if (JSON.stringify(evaluateClient(structuredClone(client))) === reference) identical++;
  const renamed = structuredClone(client);
  renamed.identity.displayName = 'Prénom de contrôle';
  const nameInvariant = JSON.stringify(evaluateClient(renamed)) === reference;
  return {
    scope: 'Moteur de règles uniquement ; aucun appel à une IA.', repetitions, identical, nameInvariant,
    note: 'Un résultat stable peut rester méthodologiquement erroné. Ce test ne valide pas le barème.'
  };
}
