# Méthodologie et limites

## Cadre de référence

Le guide Investment Risk Profiling de CFA Institute distingue besoin de risque, capacité et tolérance comportementale aux pertes. Le standard III(C) insiste sur l’expérience, les objectifs, les contraintes et une politique d’investissement explicite.

- [CFA Institute — Investment Risk Profiling, 2020](https://www.cfainstitute.org/sites/default/files/-/media/documents/survey/investment-risk-profiling.pdf).
- [CFA Institute — Standard III(C), Suitability](https://www.cfainstitute.org/standards/professionals/code-ethics-standards/standards-of-practice-iii-c).
- [CFA Institute — Portfolio Management Process and IPS](https://www.cfainstitute.org/sites/default/files/-/media/documents/article/refresher-readings-free/rr-2018-l2v6r47.pdf).
- [AMF — Questionnaire client](https://www.amf-france.org/fr/pourquoi-mon-intermediaire-financier-me-demande-t-il-de-remplir-un-questionnaire-detaille-0).

**La grille chiffrée est une construction pédagogique de ce projet.** Ce n’est pas une grille officielle CFA, un questionnaire psychométrique validé ou une démonstration de conformité.

## Simulation

Six archétypes couvrent des situations contrastées. Un générateur fait varier les montants avec une graine fixe. Il ne représente pas la distribution réelle des épargnants.

En mode IA, le modèle incarne la fiche et produit un entretien illustratif. Les analystes reçoivent les faits de référence : cette version teste leur analyse, pas la découverte d’informations cachées. Le dialogue n’est pas adaptatif et son texte n’est pas utilisé pour alimenter le calcul.

La séparation protège les données de calcul d’une hallucination dans le dialogue. La prose reste à relire. Une version future d’entretien adaptatif devra mesurer les faits correctement retrouvés et vérifier l’extraction avant classement.

## Barème v1

### Capacité par objectif

1. Horizon ≤ 3 ans : niveau 1 ; plus de 3 à 8 ans : niveau 2 ; au-delà : niveau 3.
2. Réserve/dépenses < 3 mois : plafond 1 ; de 3 à moins de 6 mois : plafond 2.
3. Revenus variables : plafond 2.
4. Surplus mensuel ≤ 0 : plafond 1.
5. Mensualités de dette/revenus > 35 % : plafond 1.

Les plafonds se cumulent par minimum. Le seuil de 35 % est une hypothèse du projet, pas une application d’une règle réglementaire de crédit.

Si les dépenses valent zéro, le contrôle de réserve en mois est non applicable ; les autres règles restent actives. Les actifs non liquides ne sont pas supposés mobilisables. L’âge ne majore pas le score. Dépendants, fiscalité, préférences et priorité sont collectés pour la revue, mais ne deviennent pas des coefficients dans cette version.

### Tolérance

Réactions à une baisse de 10 % et de 20 % : vendre = 1, conserver = 2, renforcer = 3. On retient le minimum ; les réponses doivent être confirmées. La déclaration initiale est comparée aux réactions, sans les écraser.

Cette mesure est très simplifiée : renforcer n’est pas une preuve de sophistication financière, et deux questions ne constituent pas un test psychométrique validé.

### Besoin et décision

Le rendement nécessaire est résolu par dichotomie avec capital initial, versements en fin de mois, horizon et cible. Si la cible est atteinte à rendement nul, le besoin vaut zéro.

Hypothèses : taux nominal annuel constant, versements constants, fiscalité/frais/inflation exclus. Il ne s’agit pas d’une prévision de marché.

Grille de besoin : ≤ 2 % = niveau 1 ; > 2 % à 5 % = niveau 2 ; > 5 % à 8 % = niveau 3 ; au-delà = objectif à revoir.

Le plafond de risque est le minimum entre capacité et tolérance. Un besoin supérieur déclenche une révision d’objectif, sans profil final. Sinon l’étiquette représente ce plafond.

**Le plafond n’oblige pas à prendre tout le risque autorisé.** Un faible besoin peut justifier une allocation future moins risquée, à traiter par le module d’allocation.

## Comité et garde-fous

Le harnais, dans src/agents.mjs, organise : client, analyste financier, analyste comportemental, analyste des objectifs, contradicteur, rapporteur.

Les trois analyses initiales ont des contextes séparés. Le contradicteur les voit toutes ; le rapporteur confronte leurs conclusions aux objections. Les appels sont successifs pour la mémoire.

Le même modèle produit tous les avis : les erreurs peuvent être corrélées. Le programme vérifie le JSON, les identifiants et l’existence des références de faits. Il ne prouve pas que le texte associé à une référence est vrai.

Les prompts traitent le dossier comme des données, pas comme des instructions. Aucun texte IA n’est exécuté comme du code. Le navigateur échappe les textes avant affichage. Une erreur du modèle n’est pas remplacée silencieusement par un faux comité.

## Déterminisme

- Même graine et version du générateur : mêmes faits.
- Même dossier et version des règles : même calcul.
- Le moteur ne contient ni appel IA, ni tirage aléatoire, ni lecture de l’horloge.

Les avis IA, le dialogue et le rapport complet ne sont pas garantis identiques : le rapport inclut notamment des dates et durées. Température zéro et graine fixe ne sont pas une garantie de déterminisme du modèle.

Le rapport conserve modèle, empreinte disponible, version des prompts et version des règles. Stabilité ne signifie pas validité financière.

## Évaluation à réaliser par le groupe

Établir un lot de validation séparé, avec des réponses de référence relues par un humain à partir du cours.

Comparer, sur les mêmes dossiers :

- Une analyse unique.
- Une analyse unique avec auto-relecture, à budget de calcul comparable.
- Le comité.

Mesurer les faits inventés, contraintes oubliées, clarifications pertinentes, propositions dépassant les limites, variations entre répétitions, temps et tokens. Rapporter les échecs. Ne pas confier au même modèle, seul, la génération des tests et leur notation.

Tester des changements contrôlés de prénom, horizon, réserve et objectifs. Quelques invariances ne prouvent pas l’équité générale.

## Hors périmètre

Sélection de produits, ordres, connexion bancaire, conseil réel, calibration psychométrique, validation réglementaire, stockage multiutilisateur et serveur d’IA public.
