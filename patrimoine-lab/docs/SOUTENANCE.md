# Démonstration — 6 à 8 minutes

## Avant le cours

- Télécharger le modèle et tester sur le Mac prévu.
- Exécuter le vrai comité sur un dossier complet, vérifier son texte et exporter le rapport.
- Mesurer le temps réel sur ce Mac. Prévoir un rapport enregistré comme secours, explicitement présenté comme tel.
- Ne pas annoncer un gain du comité avant de l’avoir mesuré.

## Déroulé

**45 secondes — Le problème.**  
« Un client peut vouloir un rendement élevé mais avoir besoin de son argent bientôt. Nous distinguons besoin, capacité et tolérance. »

**1 minute — Camille.**  
Montrer les 70 000 € : 15 000 € de réserve, 40 000 € d’apport à deux ans, 15 000 € à quinze ans. Un client a plusieurs objectifs.

**1 minute — Le calcul.**  
Lancer le mode sans modèle. Apport : prudent. Objectif à quinze ans : à revoir, car son rendement nécessaire est d’environ 3,07 % alors que la tolérance donne un plafond prudent dans notre barème. Ouvrir les règles appliquées. Les seuils 2 %, 5 % et 8 % sont pédagogiques, pas des prévisions.

**2 à 3 minutes, selon le Mac — La vraie IA.**  
Lancer le mode local. Montrer client, trois analystes, contradicteur, rapporteur. Les analyses initiales sont séparées. Expliquer la différence entre recommandation du comité et calcul déterministe. Si nécessaire, lancer cette étape en début d’exposé pour laisser le temps au modèle.

**1 minute — Les limites.**  
Tester la stabilité ×20 : cela vérifie seulement le calcul. Choisir Morgan pour montrer qu’un dossier incomplet bloque le profil.

**45 secondes — Le groupe.**  
Exporter le JSON et montrer clientId, goalId, status et profile. Les autres modules peuvent l’utiliser indépendamment de ChatGPT ou Claude.

## Questions à préparer

**Pourquoi plusieurs rôles avec le même modèle ?** Pour faire émerger des objections ; cela ne crée pas des experts statistiquement indépendants.

**Pourquoi des règles ?** Pour exprimer les hypothèses et reproduire le calcul. Une règle stable peut être mal calibrée.

**Pourquoi pas un vote ?** Une majorité peut ignorer une contrainte fondamentale. Les désaccords sont conservés et les plafonds restent explicites.

**Où est l’IA dans la simulation ?** Le modèle incarne un client dont les faits sont générés de façon reproductible. Ce n’est pas encore un entretien adaptatif avec découverte de faits cachés.

**Est-ce utilisable pour de vrais clients ?** Non : c’est une démonstration pédagogique, sans validation réglementaire ni sélection de produits.
