# Contrat d’intégration de l’équipe

Format : 1.0. Moteur initial : pedagogique-1.0.0.

## Trois façons de brancher le module

**Importer la fonction dans votre site.** Copier public/lib/engine.mjs dans votre projet. Ce module fonctionne dans un navigateur moderne ou dans Node.

~~~js
import { evaluateClient } from './lib/engine.mjs';
const decision = evaluateClient(client);
~~~

**Appeler l’API depuis un autre module serveur.**

~~~js
const response = await fetch('http://127.0.0.1:4173/api/profile', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ client })
});
const decision = await response.json();
~~~

Depuis le navigateur du même site, utiliser simplement /api/profile. Le serveur écoute uniquement en local et refuse les autres origines de navigateur. Pour un autre front-end, intégrer les routes dans son serveur ou utiliser un proxy de développement maîtrisé. Ne pas exposer directement Ollama à Internet.

**Échanger les fichiers JSON.** L’interface exporte client et rapport. Ce transfert peut rester manuel entre les modules, sans aucune conversation ChatGPT.

## Routes

| Méthode | Route | Entrée | Sortie |
|---|---|---|---|
| GET | /api/health | — | Disponibilité du serveur, modèle et empreinte |
| GET | /api/scenarios | — | Six dossiers |
| GET | /api/rules | — | Seuils et version |
| POST | /api/simulate | objet avec seed | Dossier reproductible généré par code |
| POST | /api/profile | objet avec client | Décision déterministe |
| POST | /api/stability | objet avec client | 20 répétitions et contrôle du prénom |
| POST | /api/runs | objet avec client | HTTP 202 et identifiant du parcours IA |
| GET | /api/runs/:id | — | Progression et résultat |
| DELETE | /api/runs/:id | — | Annulation |

Les parcours sont conservés en mémoire, au maximum dix. Un arrêt du serveur les efface. Exporter les rapports utiles. Un seul comité tourne à la fois pour limiter la consommation du Mac.

Erreurs : 400 JSON invalide ; 403 origine/hôte refusé ; 409 comité actif ; 413 taille excessive ; 415 mauvais type de contenu ; 422 dossier incomplet ou incohérent.

## Dossier client

Voir examples/client-camille.json. Le validateur de référence est validateClient dans engine.mjs.

- schemaVersion : "1.0".
- synthetic : obligatoirement true pour ce prototype.
- id : identifiant stable à transmettre entre modules.
- identity : prénom fictif et âge.
- household : revenus, dépenses, stabilité, personnes à charge et mensualités de dettes. Ces dernières sont déjà incluses dans les dépenses : ne pas les déduire deux fois.
- assets : épargne liquide, autres actifs, dettes restant dues et réserve affectée.
- experience : novice, intermediaire ou experimente.
- riskAttitude : déclaration, réactions aux deux baisses et confirmation.
- goals : identifiant, capital affecté, horizon, cible, versement mensuel et priorité de chaque objectif.
- constraints : résidence fiscale et préférences.

Les montants sont des nombres en euros, pas du texte formaté. Une valeur numérique null signifie inconnue et bloque le profil : elle ne vaut pas zéro.

L’horizon représente un nombre entier de mois divisé par douze. Les cibles sont nominales. Réserve + capitaux des objectifs ne doivent pas dépasser l’épargne liquide. Les versements ne doivent pas dépasser le surplus mensuel.

## Sortie vers le module d’allocation

Transmettre clientId, ruleVersion, status et goals. Chaque objectif contient notamment :

~~~json
{
  "goalId": "logement",
  "label": "Apport immobilier",
  "capital": 40000,
  "horizonYears": 2,
  "capacityLevel": 1,
  "toleranceLevel": 1,
  "riskCeiling": 1,
  "riskCeilingLabel": "Prudent",
  "profile": "Prudent",
  "status": "profile_available",
  "requiredAnnualReturn": 0,
  "needLevel": 1
}
~~~

Les vrais rapports incluent aussi reasons, qui détaille les règles appliquées.

**Traiter les statuts avant le profil :**

- profile_available : profil pédagogique calculé, sans validation de l’adéquation d’un produit.
- goal_review_required : objectif à revoir ; profile vaut null. Le plafond éventuel sert à expliquer la limite.
- clarification_required : données à compléter/confirmer ; pas de profil final.

Le statut global peut être « objectif à revoir » alors qu’un autre objectif possède un profil calculable.

Un parcours IA ajoute reviewRequired, disagreements, analysts, critic, synthesis, model, modelDigest et promptVersion. Si reviewRequired est vrai, le module suivant doit demander une relecture. Cette alerte ne modifie pas le calcul déterministe. Aucun avis du comité ne constitue une approbation humaine.

## Lancer un parcours IA

~~~js
const start = await fetch('/api/runs', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ client })
});
if (!start.ok) throw new Error((await start.json()).error);
const { id } = await start.json();
// Lire ensuite GET /api/runs/{id} toutes les 1 à 2 secondes.
// Arrêter à complete, error ou cancelled.
~~~

## Organisation du groupe

Proposition à adapter aux responsabilités déjà convenues :

| Rôle | Livraison |
|---|---|
| Ton module : simulation et profilage | Dossier et résultat par objectif |
| Allocation | Proposition selon les profils et contraintes |
| Données | Hypothèses et données de marché datées |
| Simulation financière | Trajectoires et stress |
| Interface/restitution | Site commun et rapport |

Un dépôt peut contenir modules/profilage, modules/allocation, modules/simulation, web et docs. Cette livraison est autonome à la racine : si vous la déplacez, adapter les chemins des workflows.

Convenir ensemble des identifiants, du format monétaire, des statuts, des versions et de la personne qui intègre les modifications. Chacun travaille sur une branche et propose ses modifications au dépôt commun.

## Instruction à donner à ChatGPT ou Claude

> Lis INTEGRATION.md et les exemples JSON avant de coder la partie suivante. Conserve les identifiants de client et d’objectif, le format 1.0 et les statuts. Ne transforme pas un plafond de risque en recommandation de produit. Ne poursuis pas automatiquement un objectif dont profile vaut null ; traite reviewRequired comme une demande de relecture. Si un champ manque, propose une modification du contrat plutôt qu’un format incompatible.
