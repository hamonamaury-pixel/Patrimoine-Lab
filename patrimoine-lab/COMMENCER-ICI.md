# Utiliser Patrimoine Lab

## Ce que tu as reçu

Une petite application indépendante de ChatGPT et Claude :

- Le site : les boutons et les résultats que tu présentes au professeur.
- Le programme : les calculs, règles et contrôles.
- Le comité IA : six rôles exécutés par un modèle local via Ollama.

Les deux premières parties fonctionnent déjà. La troisième est programmée et testée avec une doublure technique, mais son exécution réelle reste à vérifier : les téléchargements du modèle ont échoué ou repris partiellement sur la connexion utilisée.

## Essayer tout de suite sur ton Mac

1. Ouvrir le dossier patrimoine-lab.
2. Double-cliquer sur DEMARRER-MAC.command. Laisser la fenêtre Terminal ouverte.
3. Ouvrir http://127.0.0.1:4173 dans Safari ou Chrome.
4. Choisir Camille et le mode « Calcul sans modèle ».
5. Cliquer « Exécuter le parcours ».

Si le double-clic ne lance pas le fichier, ouvrir Terminal, taper « zsh » suivi d’un espace, glisser le fichier DEMARRER-MAC.command dans la fenêtre, puis appuyer sur Entrée. Si Node est introuvable, installer Node.js LTS à partir de https://nodejs.org/en/download puis rouvrir Terminal.

## Les boutons à essayer

- Cas à explorer : choisir parmi six clients fictifs.
- Générer : créer une variante. Le même identifiant produit les mêmes faits.
- Exécuter le parcours : calculer la capacité, la tolérance et le profil de chaque objectif.
- Pourquoi cette décision ? : afficher les règles utilisées.
- Tester la stabilité ×20 : répéter le calcul, sans appeler d’IA.
- Exporter le client : sauvegarder les données du client.
- Exporter le rapport JSON : sauvegarder les données et résultats pour le groupe.

JSON désigne simplement un fichier de données que les programmes peuvent lire.

Commencer par Camille, puis Alex, puis Morgan. Camille illustre les objectifs multiples ; Alex un horizon long avec une forte tolérance ; Morgan un dossier incomplet qui doit bloquer le classement.

## Activer le comité IA

Fermer le serveur précédent avec Ctrl+C dans sa fenêtre Terminal. Lancer ensuite DEMARRER-IA-MAC.command, de la même manière.

Sur le Mac de préparation, ce lanceur retrouve le moteur Ollama téléchargé dans le dossier work voisin. Il tente de télécharger le modèle si nécessaire : environ 2,5 Go, avec une connexion stable. Sur un autre Mac, installer et ouvrir Ollama depuis https://ollama.com/download/mac avant de lancer ce fichier.

Après le téléchargement et le démarrage, ouvrir http://127.0.0.1:4173. Cliquer « Vérifier la connexion », choisir « Client & comité IA locale », puis exécuter le parcours.

Les rôles sont : client simulé, analyste financier, analyste comportemental, analyste des objectifs, contradicteur et rapporteur. Ils utilisent le même modèle ; ce ne sont pas six experts indépendants.

Une erreur explicite signifie que le parcours n’est pas terminé. Ne pas présenter les contrôles sans modèle comme des avis IA.

## Partager avec les quatre autres membres

Envoyer patrimoine-lab.zip. Chaque membre décompresse le dossier. Pour le premier essai sans IA, Node.js suffit. Une seule machine doit disposer d’Ollama pour votre démonstration collective.

Le document docs/INTEGRATION.md explique comment brancher ce module aux autres. Le plus simple pour commencer est d’échanger les rapports JSON. Ensuite, votre site commun pourra appeler la fonction evaluateClient ou l’API locale.

Le développement avec ChatGPT ou Claude ne change pas ces interfaces. Aucun compte ni conversation personnel n’est nécessaire à l’exécution.

## GitHub

Créer plus tard un dépôt commun. Il conservera votre code et ses versions. GitHub Pages peut publier l’interface et les calculs sans modèle ; il ne fait pas tourner Ollama.

Pour la soutenance, utiliser la copie locale sur le Mac permet au site d’appeler l’IA locale. Le guide README.md détaille la publication web. Aucun dépôt n’a encore été créé ou publié.

## Arrêter

Dans Terminal, appuyer sur Ctrl+C. Le lanceur IA arrête aussi Ollama s’il l’a démarré lui-même.

Le fonctionnement local n’appelle aucune API payante de ChatGPT ou Claude. Le barème est pédagogique, à discuter avec le professeur ; ce n’est pas une certification CFA.
