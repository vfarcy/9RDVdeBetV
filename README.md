# B. & V. — Les neuf rendez-vous

Adaptation romantique et entièrement locale du moteur de **Schotten Totten**.

Vous incarnez **B.** et affrontez **V.**, contrôlé par une intelligence artificielle qui tourne dans votre navigateur. Le jeu n'est pas coopératif : chaque camp tente de conquérir au moins cinq rendez-vous ou trois rendez-vous consécutifs.

## Jouer en ligne

La version publiée est disponible ici :

**https://vfarcy.github.io/9RDVdeBetV/**

Le site est hébergé par GitHub Pages. Chaque push sur `main` déclenche la publication automatique de la racine du dépôt.

Il s'agit d'un jeu **solo contre une IA**, pas d'un jeu multijoueur en ligne : aucune partie ni donnée de jeu n'est transmise à un serveur.

## Fonctionnalités

- Duel entre B., contrôlé par le joueur, et V., contrôlé par l'IA.
- Plateau responsive de neuf rendez-vous nommés.
- 54 cartes réparties en six émotions, chacune disponible de 1 à 9.
- Main de six cartes avec pioche automatique lorsque des cartes restent.
- Revendication et scellement mathématique des rendez-vous.
- Victoire par cinq rendez-vous ou trois rendez-vous consécutifs.
- Trois temps de réflexion pour l'IA : 400 ms, 900 ms ou 1,8 s.
- Web Worker pour garder l'interface réactive pendant les simulations.
- Règles intégrées avec résumé rapide, tutoriel du premier coup, comparaisons et glossaire.
- Écran de résultat avec score B./V., explication de la victoire, revanche et consultation du plateau final.
- Pied de page indiquant le numéro de build ainsi que les dates de génération et de déploiement.

## Règles essentielles

1. B. sélectionne une émotion dans sa main.
2. Il place cette carte du côté inférieur d'un rendez-vous qui accepte encore une de ses cartes.
3. Une nouvelle carte est automatiquement piochée si possible.
4. Dès que B. possède trois cartes sur un rendez-vous, il peut le sceller si V. ne peut plus former une preuve plus forte.
5. V. répond avec une carte choisie par l'IA.

Chaque rendez-vous accepte au maximum trois cartes de B. et trois cartes de V. Une fois scellé, il ne peut plus recevoir de carte.

### Classement des preuves

De la plus forte à la plus faible :

1. **Harmonie parfaite** — suite de trois intensités consécutives dans la même émotion.
2. **Évidence** — trois intensités identiques.
3. **Un même élan** — trois cartes de la même émotion.
4. **Progression** — trois intensités consécutives.
5. **Émotions libres** — addition des trois intensités.

À rang identique, la somme des intensités départage les preuves. En cas d'égalité parfaite, le camp ayant complété sa preuve de trois cartes en premier remporte le rendez-vous.

## Intelligence artificielle

L'IA ne reçoit pas la main de B. Elle connaît uniquement :

- sa propre main ;
- les cartes visibles sur le plateau ;
- le nombre de cartes restant dans la pioche ;
- la taille de la main adverse.

Elle crée des répartitions possibles des cartes inconnues, effectue des simulations Monte-Carlo et évalue les coups selon les formations, les rendez-vous déjà scellés, les victoires possibles et les menaces adverses. Le calcul est exécuté dans `ai.worker.js`.

## Installation et lancement local

Aucune dépendance ni installation de paquet n'est nécessaire.

Comme le projet utilise des modules ES et un Web Worker, lancez-le depuis un serveur HTTP plutôt que directement avec une URL `file:` :

```powershell
py -m http.server 8000
```

Puis ouvrez :

```text
http://localhost:8000
```

## Publication et version de build

Avant chaque publication, exécutez :

```powershell
node generate-build-info.mjs
```

Le script :

- incrémente le numéro de build dans `build-info.js` ;
- met à jour les dates de génération et de déploiement ;
- ajoute le numéro de version aux URLs de `build-info.js` et `app.js` pour éviter les caches anciens.

Puis committez et poussez :

```powershell
git add .
git commit -m "Description de la mise à jour"
git push origin main
```

GitHub Pages publie automatiquement la nouvelle version depuis `main`.

## Structure du projet

```text
.
├── .nojekyll
├── README.md
├── index.html
├── app.js
├── ai.worker.js
├── build-info.js
└── generate-build-info.mjs
```

- `index.html` : interface, styles, règles et écran final.
- `app.js` : état de partie, arbitrage, interface et fin de duel.
- `ai.worker.js` : déterminisation, simulation et choix des coups de V.
- `build-info.js` : numéro et horodatages du build publié.
- `generate-build-info.mjs` : préparation automatique d'une publication.
- `.nojekyll` : désactive le traitement Jekyll sur GitHub Pages.

## Technologies

- HTML5 et CSS responsive
- JavaScript natif avec modules ES
- Web Workers
- API HTML `<dialog>`
- GitHub Pages
- Tests manuels automatisés par navigateur

## Portée actuelle

Le projet implémente une partie solo complète contre l'IA. Il ne propose pas :

- de multijoueur réseau ;
- de sauvegarde distante ;
- de compte utilisateur ;
- de variantes supplémentaires ;
- de backend ou de base de données.
