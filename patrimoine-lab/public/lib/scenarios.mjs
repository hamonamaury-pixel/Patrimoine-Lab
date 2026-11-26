export const SCHEMA_VERSION = '1.0';

const base = {
  schemaVersion: SCHEMA_VERSION,
  synthetic: true,
  id: 'camille',
  title: 'Audacieux… en apparence',
  description: 'Un achat immobilier proche et une aversion aux pertes à découvrir.',
  identity: { displayName: 'Camille', age: 32 },
  household: {
    monthlyIncome: 3000, monthlyExpenses: 2100,
    incomeStability: 'stable', dependants: 0, debtServiceMonthly: 0
  },
  assets: { liquidSavings: 70000, otherAssets: 0, debts: 0, emergencyReserve: 15000 },
  experience: 'novice',
  riskAttitude: {
    declared: 'dynamique', reaction10: 'sell', reaction20: 'sell',
    confirmed: true
  },
  goals: [
    { id: 'logement', label: 'Apport immobilier', capital: 40000, horizonYears: 2,
      targetAmount: 40000, monthlyContribution: 0, priority: 'essential' },
    { id: 'long-terme', label: 'Patrimoine à long terme', capital: 15000, horizonYears: 15,
      targetAmount: 35000, monthlyContribution: 50, priority: 'flexible' }
  ],
  constraints: { taxResidence: 'France', preferences: 'Aucune exclusion exprimée' }
};

const copy = () => structuredClone(base);
const camille = copy();
const alex = copy();
Object.assign(alex, { id: 'alex', title: 'Un horizon de vingt ans',
  description: 'Revenus stables, réserve constituée et pertes acceptées.' });
alex.identity = { displayName: 'Alex', age: 38 };
alex.household.monthlyIncome = 4800;
alex.household.monthlyExpenses = 2600;
alex.assets = { liquidSavings: 95000, otherAssets: 0, debts: 0, emergencyReserve: 20000 };
alex.riskAttitude = { declared: 'dynamique', reaction10: 'buy', reaction20: 'buy', confirmed: true };
alex.experience = 'intermediaire';
alex.goals = [{ id: 'retraite', label: 'Complément de retraite', capital: 75000,
  horizonYears: 20, targetAmount: 200000, monthlyContribution: 150, priority: 'flexible' }];

const lou = copy();
Object.assign(lou, { id: 'lou', title: 'L’envie dépasse les moyens',
  description: 'Revenus variables et réserve limitée : le risque doit être plafonné.' });
lou.identity = { displayName: 'Lou', age: 29 };
lou.household = { monthlyIncome: 2200, monthlyExpenses: 1900, incomeStability: 'variable',
  dependants: 0, debtServiceMonthly: 100 };
lou.assets = { liquidSavings: 15000, otherAssets: 0, debts: 3000, emergencyReserve: 2000 };
lou.riskAttitude = { declared: 'dynamique', reaction10: 'buy', reaction20: 'buy', confirmed: true };
lou.goals = [{ id: 'capital', label: 'Constituer un capital', capital: 13000, horizonYears: 10,
  targetAmount: 20000, monthlyContribution: 50, priority: 'flexible' }];

const sam = copy();
Object.assign(sam, { id: 'sam', title: 'Des moyens, peu d’appétit',
  description: 'Un patrimoine confortable ne remplace pas la volonté de prendre des risques.' });
sam.identity = { displayName: 'Sam', age: 52 };
sam.household = { monthlyIncome: 7000, monthlyExpenses: 3500, incomeStability: 'stable',
  dependants: 1, debtServiceMonthly: 0 };
sam.assets = { liquidSavings: 420000, otherAssets: 350000, debts: 0, emergencyReserve: 40000 };
sam.riskAttitude = { declared: 'prudent', reaction10: 'sell', reaction20: 'sell', confirmed: true };
sam.experience = 'experimente';
sam.goals = [{ id: 'transmission', label: 'Transmission à quinze ans', capital: 380000,
  horizonYears: 15, targetAmount: 430000, monthlyContribution: 0, priority: 'flexible' }];

const noor = copy();
Object.assign(noor, { id: 'noor', title: 'Un objectif à revoir',
  description: 'Doubler le capital en deux ans : le rendement nécessaire déclenche une alerte.' });
noor.identity = { displayName: 'Noor', age: 35 };
noor.riskAttitude = { declared: 'dynamique', reaction10: 'buy', reaction20: 'buy', confirmed: true };
noor.goals = [{ id: 'projet', label: 'Projet à deux ans', capital: 55000,
  horizonYears: 2, targetAmount: 110000, monthlyContribution: 0, priority: 'essential' }];

const incomplete = copy();
Object.assign(incomplete, { id: 'incomplet', title: 'Savoir demander une précision',
  description: 'Charges inconnues : aucun profil final ne doit être attribué.' });
incomplete.identity = { displayName: 'Morgan', age: 40 };
incomplete.household.monthlyExpenses = null;

export const SCENARIOS = [camille, alex, lou, sam, noor, incomplete];
export const getScenario = id => structuredClone(SCENARIOS.find(s => s.id === id) || camille);

function seedNumber(value) {
  let n = 2166136261;
  for (const char of String(value)) n = Math.imul(n ^ char.charCodeAt(0), 16777619);
  return n >>> 0;
}

// Seeded synthetic data, not a statistical representation of the population.
export function generateClient(seed = 'Paris1-2026') {
  let state = seedNumber(seed);
  const rand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const scenario = structuredClone(SCENARIOS[Math.floor(rand() * 5)]);
  const scale = [0.8, 1, 1.2, 1.5][Math.floor(rand() * 4)];
  scenario.id = 'synthetic-' + seedNumber(seed).toString(16);
  scenario.identity.displayName = ['Charlie', 'Sacha', 'Robin', 'Alix', 'Dominique'][Math.floor(rand() * 5)];
  scenario.identity.age = 27 + Math.floor(rand() * 31);
  for (const key of ['monthlyIncome', 'monthlyExpenses', 'debtServiceMonthly']) {
    scenario.household[key] = Math.round(scenario.household[key] * scale);
  }
  for (const key of Object.keys(scenario.assets)) scenario.assets[key] = Math.round(scenario.assets[key] * scale);
  for (const goal of scenario.goals) {
    for (const key of ['capital', 'targetAmount', 'monthlyContribution']) goal[key] = Math.round(goal[key] * scale);
  }
  scenario.title = 'Client synthétique · ' + seed;
  scenario.generation = { seed: String(seed), generator: 'seeded-archetypes-v1', scale };
  return scenario;
}
