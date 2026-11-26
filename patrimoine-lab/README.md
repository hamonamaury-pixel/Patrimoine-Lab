# Patrimoine Lab

Module autonome pour un projet de M2 Banque & Finance : clients fictifs, profil de risque par objectif, revue contradictoire par IA locale et export des résultats.

**Il s’exécute hors de ChatGPT et de Claude.** Les conversations utilisées pour écrire le code ne sont pas nécessaires pour utiliser le programme.

## Ce qui est fourni

- Six dossiers fictifs et génération reproductible de variantes.
- Site de démonstration sans dépendance npm externe.
- Moteur financier importable dans un autre projet.
- API locale pour les échanges entre modules.
- Connecteur Ollama : client simulé, trois analystes, contradicteur et rapporteur.
- Export client/rapport en JSON et impression de la vue affichée.
- Tests du moteur, du connecteur et de l’API.
- Workflow de publication de la partie statique sur GitHub Pages.

## Commencer sur Mac

### Essayer sans modèle IA

1. Décompresser le dossier patrimoine-lab.
2. Installer [Node.js LTS](https://nodejs.org/en/download), version 22 ou supérieure, si nécessaire.
3. Ouvrir Terminal. Taper « cd » suivi d’un espace, glisser le dossier patrimoine-lab dans Terminal, puis appuyer sur Entrée.
4. Exécuter :

~~~sh
npm start
~~~

5. Ouvrir [le site local](http://127.0.0.1:4173).
6. Choisir un cas puis « Exécuter le parcours ».

Aucun « npm install » n’est nécessaire. Le fichier DEMARRER-MAC.command est aussi fourni comme raccourci, une fois Node installé.

Ce premier mode utilise du code et des scénarios : **il n’exécute pas d’IA**.

### Activer le vrai client IA et le comité

1. Installer [Ollama pour Mac](https://ollama.com/download/mac), puis ouvrir l’application. La documentation actuelle demande macOS Sonoma 14 ou plus récent.
2. Dans Terminal, télécharger le modèle :

~~~sh
ollama pull qwen3:4b-instruct
~~~

3. Laisser Ollama ouvert et lancer le site avec « npm start ».
4. Cliquer « Vérifier la connexion ».
5. Sélectionner « Client & comité IA locale », puis lancer le parcours.

Le modèle représente environ 2,5 Go de téléchargement. Il a été choisi pour une machine Apple Silicon, y compris M1. La vitesse et la mémoire restent à vérifier sur le Mac de présentation : « M1 » ne précise pas la RAM. Les six appels sont successifs pour limiter la mémoire. Prévoir plusieurs minutes pour un premier essai.

Alternative plus légère, à évaluer séparément :

~~~sh
ollama pull qwen3:1.7b
OLLAMA_MODEL=qwen3:1.7b npm start
~~~

Le serveur appelle uniquement Ollama sur 127.0.0.1:11434. Aucune clé API, aucun abonnement supplémentaire et aucun modèle cloud ne sont utilisés. Après les téléchargements, le modèle local peut fonctionner hors ligne.

## Bien distinguer les modes

| Mode | Client | Analyse | Exécution |
|---|---|---|---|
| Sans modèle | Fiche fixe ou générée par code | Barème et contrôles | Navigateur |
| IA locale | Le modèle incarne la fiche et produit un entretien illustratif | Trois analyses isolées, contradiction, synthèse | Mac avec Node + Ollama |

Le calcul utilise toujours le dossier structuré de référence. Le texte IA n’est pas réinterprété pour alimenter les montants : une reformulation inventée ne peut donc pas modifier le calcul. Ce n’est pas encore un entretien adaptatif entre deux agents, ni une extraction fiable depuis une conversation.

La recommandation du comité et la décision du moteur sont séparées. Un désaccord reste visible et appelle une relecture. Aucun consensus IA n’écrase une règle.

## GitHub et le site commun

GitHub conserve et partage le code. GitHub Pages publie le site et les calculs qui tournent dans le navigateur. **GitHub Pages n’exécute ni le serveur Node ni Ollama.**

Pour l’oral, présenter la copie locale du site sur le Mac est le chemin le plus direct. Pour un site public avec IA accessible aux visiteurs, il faudra choisir un hébergement d’inférence ou une autre architecture : ce prototype ne promet pas un tel service gratuit.

Les formats d’échange sont documentés dans [INTEGRATION.md](docs/INTEGRATION.md). Vos autres modules peuvent être développés avec ChatGPT, Claude ou un éditeur : ils utilisent le même contrat JSON.

### Publier la partie web

1. Créer un dépôt de groupe, par exemple robo-advisor-m2.
2. Y placer le contenu de ce dossier, y compris le dossier caché .github. Un dépôt public permet GitHub Pages avec GitHub Free.
3. Dans le dépôt : Settings → Pages → Source → GitHub Actions.
4. Dans Actions, lancer « Publier le laboratoire », ou pousser sur la branche main.
5. Le workflow teste puis publie le dossier public. L’adresse apparaît dans GitHub Pages.
6. Inviter vos quatre coéquipiers comme collaborateurs selon votre organisation.

L’envoi par navigateur peut omettre le dossier caché .github : vérifier sa présence ou utiliser GitHub Desktop/Git.

**La création de ces fichiers ne les publie pas sur GitHub. Aucun dépôt distant n’est encore configuré.**

## Tester

~~~sh
npm test
npm run check
~~~

Les tests utilisent des doublures explicites pour les appels IA. Ils ne prouvent pas la qualité d’un vrai modèle. Voir [VERIFICATION.md](docs/VERIFICATION.md).

Pour répéter le **vrai comité** après installation du modèle :

~~~sh
npm run evaluate:ai -- --scenario camille --runs 3
~~~

Cette commande lance 18 appels IA locaux et peut prendre du temps. Elle enregistre les avis, échecs, durées et variations dans reports/. La concordance avec le barème ne constitue pas une mesure de justesse financière.

## Les fichiers à connaître

~~~text
public/index.html          Interface
public/app.mjs             Interactions
public/lib/engine.mjs      Calcul et barème
public/lib/scenarios.mjs   Fiches et générateur
src/agents.mjs             Prompts, connecteur et comité
src/server.mjs             Serveur local et API
tests/                    Tests automatisés
examples/                 Dossiers et rapports sans IA
docs/INTEGRATION.md        Contrat pour l’équipe
docs/METHODOLOGIE.md       Hypothèses et limites
docs/SOUTENANCE.md         Déroulé de démonstration
~~~

## Dépannage

- Node/npm introuvable : installer Node.js, puis fermer et rouvrir Terminal.
- Commande ollama introuvable : ouvrir Ollama et terminer sa configuration de la commande CLI.
- Ollama ne répond pas : ouvrir l’application. Avec la version CLI seule, lancer « ollama serve » dans un autre Terminal.
- Modèle absent : télécharger le nom exact indiqué par l’application.
- Port 4173 occupé : une instance tourne peut-être déjà. Sinon lancer « PORT=4174 npm start ».
- Sortie IA refusée/délai dépassé : le modèle a échoué ; aucun faux résultat ne le remplace. Réessayer, fermer les applications lourdes ou tester l’alternative.
- Double-clic sur index.html : utiliser le serveur, pas une URL file://, car le site emploie des modules JavaScript.
- IA indisponible sur GitHub Pages : attendu ; ouvrir la copie locale.

Les clients sont fictifs. Le barème n’est pas une certification CFA ni un dispositif de conseil réglementaire. Aucun produit n’est sélectionné et aucun ordre n’est passé.
