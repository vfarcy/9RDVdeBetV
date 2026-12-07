# B. & V. — Les neuf rendez-vous

Adaptation romantique du moteur de **Schotten Totten**. Le joueur contrôle B. et affronte V., contrôlé par une intelligence artificielle utilisant des simulations Monte-Carlo. Ce duel n'est pas coopératif : les deux camps cherchent à remporter neuf rendez-vous.

## Jouer en ligne

La version publiée est disponible sur :

**https://vfarcy.github.io/9RDVdeBetV/**

Chaque mise à jour poussée sur la branche `main` est automatiquement publiée par GitHub Pages.

## Fonctionnalités

- Plateau de 9 rendez-vous avec gestion des preuves d'affection et des moments scellés.
- Main de 6 cartes et pioche de 54 cartes réparties en 6 couleurs de 1 à 9.
- IA exécutée dans un Web Worker afin de ne pas bloquer l'interface.
- Trois rythmes de réflexion pour V.
- Rendez-vous scellés avant ou après la pose d'une émotion.
- Détection de victoire par 5 rendez-vous scellés ou 3 rendez-vous consécutifs.
- Fiche de règles romantique avec exemples pédagogiques.

## Lancer le projet

Le projet ne nécessite aucune installation ni dépendance.

Cependant, les modules JavaScript et les Web Workers doivent être servis via HTTP. Depuis le dossier du projet, lancez par exemple :

```powershell
py -m http.server 8000
```

Puis ouvrez :

```text
http://localhost:8000
```

## Numéroter une publication

Avant chaque commit de publication, exécutez :

```powershell
node generate-build-info.mjs
```

Cette commande incrémente automatiquement le numéro de build, met à jour les dates de génération et de déploiement affichées dans le pied de page, puis versionne les fichiers JavaScript pour éviter les anciens caches du navigateur.

## Comment jouer

1. Sélectionnez une émotion dans la main de B.
2. Cliquez sur un rendez-vous libre contenant moins de 3 émotions de B.
3. Piochez automatiquement une nouvelle émotion si le livre n'est pas vide.
4. Scellez un rendez-vous lorsque la preuve de B. ne peut plus être dépassée.
5. Laissez V. répondre.

Le bouton **Règles du jeu** explique :

- les conditions pour gagner le duel ;
- le déroulement d'un tour ;
- le classement des formations ;
- la comparaison des formations ;
- les règles de revendication ;
- des exemples complets et commentés.

## Preuves d'affection

De la plus forte à la plus faible :

1. **Harmonie parfaite** : trois intensités consécutives de la même émotion.
2. **Évidence** : trois intensités identiques.
3. **Un même élan** : trois cartes de la même émotion.
4. **Progression** : trois intensités consécutives.
5. **Émotions libres** : les autres combinaisons.

À catégorie identique, la somme des trois valeurs départage les joueurs. En cas d'égalité parfaite, le joueur ayant complété sa formation le premier l'emporte.

## Structure du projet

```text
.
├── index.html    # Interface, styles et règles intégrées
├── app.js        # État de la partie, arbitre, rendu et interactions
├── ai.worker.js  # Évaluation, simulations Monte-Carlo et choix des coups
└── README.md     # Documentation du projet
```

## Fonctionnement de l'IA

L'IA ne connaît que :

- sa propre main ;
- les cartes posées sur le plateau ;
- la taille connue de la main adverse ;
- le nombre de cartes restantes dans la pioche.

Elle construit des répartitions possibles des cartes inconnues, simule plusieurs suites de coups et choisit le meilleur coup selon une heuristique tenant compte :

- des formations déjà construites ou possibles ;
- des rendez-vous déjà scellés ;
- des menaces de victoire de V. ou de B. sur trois rendez-vous consécutifs ;
- des priorités défensives ;
- du potentiel des cartes à venir.

Le calcul est isolé dans `ai.worker.js` afin que l'interface reste réactive.

## Technologies

- HTML5
- CSS
- JavaScript moderne
- Modules ES
- Web Workers
- API `<dialog>`

## Limites actuelles

Ce projet est un prototype destiné au jeu de base entre un joueur humain et l'IA. Il n'implique actuellement :

- ni partie en ligne ;
- ni sauvegarde des parties ;
- ni variantes tactiques ;
- ni interaction sur smartphone optimisée ;
- ni suite de tests automatisés.
