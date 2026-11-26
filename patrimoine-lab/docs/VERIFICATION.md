# État des vérifications — 25 novembre 2026

## Tests automatiques

43 tests passent avec Node.js 24.21.0 :

- Moteur : budgets, données manquantes, seuils, réactions aux pertes, rendements, six cas et 100 variantes synthétiques.
- Robustesse : données malformées, invariance au prénom, répétition et absence de mutation.
- Harnais IA : isolation des contextes, confrontation, références, refus d’un modèle absent et conservation des objections.
- HTTP : service des fichiers, simulation, profilage, contrôles d’origine, accès limités aux fichiers publics et exécution asynchrone.

Les tests de l’IA utilisent une doublure explicitement identifiée. Ils ne mesurent pas la qualité de Qwen.

Le contrôle de syntaxe et des ressources de l’interface passe également. Les deux lanceurs Mac ont été vérifiés syntaxiquement.

## Interface

Observations dans un vrai navigateur :

- Le site local s’ouvre et présente les six cas.
- Camille produit deux résultats distincts ; le second objectif appelle une révision.
- Le bouton de stabilité affiche 20/20 sur le moteur de règles.
- Morgan ne reçoit aucun profil final, car ses dépenses manquent.
- L’aide d’intégration est accessible.
- Disposition vérifiée aux largeurs de bureau et mobile ; pas de débordement horizontal constaté au test mobile.

## Modèle réel

Ollama 0.40.18 démarre et détecte Metal sur Apple M2 avec 8 Go de mémoire. Le vrai comité n’est pas validé : le téléchargement de Qwen 4b via Ollama a subi des reprises avec perte d’avancement, et une requête vers une autre source Hugging Face a expiré après 20 secondes. Les tentatives ont été arrêtées. Aucun résultat de doublure n’est présenté comme une vraie inférence.

Le lanceur IA peut reprendre l’installation sur une connexion stable. Il reste à réussir les six étapes avec un vrai modèle et à relire leurs résultats.

La vérification finale confirme HTTP 200 pour le site et l’API de profilage sur Camille. Les 43 tests automatiques précédemment exécutés passent ; ils ne prouvent pas la qualité de l’IA.

## Publication

Les workflows GitHub sont fournis mais n’ont pas été exécutés sur un dépôt distant : le groupe n’a pas encore de dépôt commun.

## Ce qui reste une évaluation académique

Validation des seuils avec le cours, qualité et stabilité des avis sur un lot de cas séparé, comparaison avec une analyse unique à budget égal, mesure sur le Mac de soutenance et intégration aux autres modules du groupe.
