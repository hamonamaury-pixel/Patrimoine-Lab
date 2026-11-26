import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateClient, validateClient, requiredReturn, futureValue, stabilityCheck } from '../public/lib/engine.mjs';
import { getScenario, generateClient } from '../public/lib/scenarios.mjs';

test('Camille : les poches à deux ans et quinze ans sont séparées', () => {
  const r = evaluateClient(getScenario('camille'));
  assert.equal(r.goals.length, 2);
  assert.equal(r.goals[0].profile, 'Prudent');
  assert.equal(r.goals[1].capacityLevel, 3);
  assert.equal(r.goals[1].toleranceLevel, 1);
  assert.equal(r.goals[1].profile, null);
  assert.equal(r.goals[1].status, 'goal_review_required');
});
test('Alex : horizon long, réserve et tolérance donnent un profil dynamique', () => {
  assert.equal(evaluateClient(getScenario('alex')).goals[0].profile, 'Dynamique');
});
test('Lou : faible réserve plafonne la volonté de prendre des risques', () => {
  const goal = evaluateClient(getScenario('lou')).goals[0];
  assert.equal(goal.toleranceLevel, 3);
  assert.equal(goal.riskCeiling, 1);
});
test('Sam : la richesse et l’expérience ne majorent pas la tolérance', () => {
  assert.equal(evaluateClient(getScenario('sam')).goals[0].profile, 'Prudent');
});
test('Noor : objectif irréaliste sans relever le plafond de risque', () => {
  const goal = evaluateClient(getScenario('noor')).goals[0];
  assert.equal(goal.status, 'goal_review_required');
  assert.equal(goal.profile, null);
  assert.equal(goal.riskCeiling, 1);
  assert.ok(Math.abs(goal.requiredAnnualReturn - (Math.sqrt(2) - 1)) < 1e-7);
});
test('dossier incomplet : aucun profil attribué', () => {
  const r = evaluateClient(getScenario('incomplet'));
  assert.equal(r.status, 'clarification_required');
  assert.deepEqual(r.goals, []);
  assert.ok(r.validation.missing.includes('household.monthlyExpenses'));
});
test('budget : réserve et objectifs ne peuvent dépasser l’épargne', () => {
  const c = getScenario('camille'); c.assets.emergencyReserve += 1;
  assert.equal(validateClient(c).valid, false);
});
test('budget : les versements ne peuvent dépasser le surplus', () => {
  const c = getScenario('camille'); c.goals[1].monthlyContribution = 901;
  assert.equal(validateClient(c).valid, false);
});
test('dette : mensualités incluses dans les dépenses', () => {
  const c = getScenario('camille'); c.household.debtServiceMonthly = 2101;
  assert.equal(validateClient(c).valid, false);
});
test('réponses non confirmées : seulement des plafonds provisoires', () => {
  const c = getScenario('alex'); c.riskAttitude.confirmed = false;
  const r = evaluateClient(c);
  assert.equal(r.status, 'clarification_required');
  assert.equal(r.goals[0].profile, null);
});
test('aucune donnée réelle admise par le contrat', () => {
  const c = getScenario('alex'); c.synthetic = false;
  assert.equal(validateClient(c).valid, false);
});
test('les nombres sous forme de texte et les NaN sont refusés', () => {
  for (const bad of ['3000', NaN, Infinity, -1]) {
    const c = getScenario('alex'); c.household.monthlyIncome = bad;
    assert.equal(validateClient(c).valid, false);
  }
});
test('un changement de prénom ne change pas le calcul', () => {
  assert.equal(stabilityCheck(getScenario('alex')).nameInvariant, true);
});
test('un changement d’âge seul ne change pas le calcul du barème', () => {
  const a = getScenario('alex'); const b = structuredClone(a); b.identity.age = 70;
  assert.deepEqual(evaluateClient(a), evaluateClient(b));
});
test('raccourcir l’horizon ne peut augmenter la capacité', () => {
  const c = getScenario('alex'); const before = evaluateClient(c).goals[0].capacityLevel;
  c.goals[0].horizonYears = 2;
  assert.ok(evaluateClient(c).goals[0].capacityLevel < before);
});
test('seuil exact à trois ans et juste au-dessus', () => {
  const c = getScenario('alex');
  c.goals[0].horizonYears = 3;
  assert.equal(evaluateClient(c).goals[0].capacityLevel, 1);
  c.goals[0].horizonYears = 3 + 1 / 12;
  assert.equal(evaluateClient(c).goals[0].capacityLevel, 2);
});
test('réserve exacte à trois et six mois', () => {
  const c = getScenario('alex');
  c.assets.emergencyReserve = 3 * c.household.monthlyExpenses;
  assert.equal(evaluateClient(c).goals[0].capacityLevel, 2);
  c.assets.emergencyReserve = 6 * c.household.monthlyExpenses;
  assert.equal(evaluateClient(c).goals[0].capacityLevel, 3);
});
test('charge de dette supérieure à 35 % : plafond prudent', () => {
  const c = getScenario('alex'); c.household.debtServiceMonthly = 1800; c.assets.debts = 100000;
  assert.equal(evaluateClient(c).goals[0].capacityLevel, 1);
});
test('revenus variables : plafond équilibré', () => {
  const c = getScenario('alex'); c.household.incomeStability = 'variable';
  assert.equal(evaluateClient(c).goals[0].capacityLevel, 2);
});
test('surplus nul : plafond prudent', () => {
  const c = getScenario('alex'); c.household.monthlyIncome = c.household.monthlyExpenses; c.goals[0].monthlyContribution = 0;
  assert.equal(evaluateClient(c).goals[0].capacityLevel, 1);
});
test('zéro dépense : pas de division non finie dans le rapport', () => {
  const c = getScenario('alex'); c.household.monthlyExpenses = 0;
  const r = evaluateClient(c);
  assert.equal(r.metrics.reserveMonths, null);
  assert.equal(JSON.stringify(r).includes('Infinity'), false);
});
test('intérêt composé et versements en fin de mois', () => {
  assert.equal(futureValue(100, 10, 1, 0), 220);
  assert.ok(Math.abs(futureValue(100, 0, 2, .1) - 121) < 1e-8);
  const g = { capital: 10000, monthlyContribution: 100, horizonYears: 10 };
  g.targetAmount = futureValue(g.capital, g.monthlyContribution, g.horizonYears, .04);
  assert.ok(Math.abs(requiredReturn(g) - .04) < 1e-7);
});
test('objectif atteint sans rendement : besoin nul', () => {
  assert.equal(requiredReturn({ capital: 1000, monthlyContribution: 100, horizonYears: 1, targetAmount: 2000 }), 0);
});
test('identifiants d’objectif uniques et horizon en mois entiers', () => {
  const c = getScenario('camille'); c.goals[1].id = c.goals[0].id;
  assert.equal(validateClient(c).valid, false);
  const b = getScenario('camille'); b.goals[0].horizonYears = 2.001;
  assert.equal(validateClient(b).valid, false);
});
test('générateur reproductible et budgets cohérents sur 100 identifiants', () => {
  assert.deepEqual(generateClient('Paris1'), generateClient('Paris1'));
  assert.notDeepEqual(generateClient('Paris1'), generateClient('Paris2'));
  for (let i = 0; i < 100; i++) assert.equal(validateClient(generateClient('test-' + i)).valid, true);
});
test('20 calculs strictement identiques et aucune mutation du client', () => {
  const c = getScenario('camille'); const before = structuredClone(c);
  assert.equal(stabilityCheck(c).identical, 20);
  assert.deepEqual(c, before);
});
test('objets malformés : une erreur de validation, pas de crash', () => {
  for (const value of [null, 42, [], {}, {goals:[null]}]) assert.equal(validateClient(value).valid, false);
});
