# B. & V. — Les neuf rendez-vous

Adaptation romantique de **Schotten Totten** : le moteur du jeu et l'IA s'exécutent dans votre navigateur.

Vous incarnez **B.** ; **V.**, interprété par une intelligence artificielle dans votre navigateur, vous répond. Les neuf rendez-vous sont les chapitres d'une histoire à deux voix, où chacun dépose ses émotions et compose sa version des souvenirs.

## Jouer en ligne

La version publiée est disponible ici :

**https://vfarcy.github.io/9RDVdeBetV/**

Le site est hébergé par GitHub Pages et publié depuis la racine de `main`.

Il s'agit d'une expérience **solo**, où V. est incarné localement par une IA, et non d'un jeu multijoueur en ligne : aucune partie ni donnée de jeu n'est transmise à un serveur. Les polices Cormorant Garamond et Inter sont toutefois chargées depuis Google Fonts.

## Fonctionnalités

- Histoire romantique à deux voix : B. et V. composent chacun leur version des neuf rendez-vous.
- Plateau responsive de neuf rendez-vous nommés.
- 54 cartes réparties en six émotions, chacune disponible de 1 à 9.
- Main de six cartes avec pioche automatique lorsque des cartes restent.
- Revendication et scellement mathématique des rendez-vous.
- Dénouement lorsque cinq rendez-vous ou trois rendez-vous consécutifs sont scellés.
- Trois temps de réflexion pour l'IA : 400 ms, 900 ms ou 1,8 s.
- Web Worker pour garder l'interface réactive pendant les simulations.
- Commandes utilisables au clavier pour sélectionner une carte, la placer et sceller un rendez-vous.
- Règles intégrées avec résumé rapide, exemple du premier coup, classement et comparaisons des preuves.
- Écran de résultat avec score B./V., explication de la victoire, revanche et consultation du plateau final.
- Pied de page indiquant le numéro de build et les horodatages enregistrés dans `build-info.js`.

## Règles essentielles

1. B. sélectionne une émotion dans sa main.
2. Il place cette carte du côté inférieur d'un rendez-vous qui accepte encore une de ses cartes.
3. Une nouvelle carte est automatiquement piochée si possible.
4. Dès que B. possède trois cartes sur un rendez-vous, il peut en sceller le souvenir si V. ne peut pas former une preuve gagnante : plus forte, ou à égalité si V. a complété sa preuve en premier.
5. V. ajoute à son tour une émotion choisie par l'IA.

Chaque rendez-vous accepte au maximum trois cartes de B. et trois cartes de V. Une fois scellé, il ne peut plus recevoir de carte.

### Classement des preuves

De la plus forte à la plus faible :

1. **Harmonie parfaite** — suite de trois intensités consécutives dans la même émotion.
2. **Évidence** — trois intensités identiques.
3. **Un même élan** — trois cartes de la même émotion.
4. **Progression** — trois intensités consécutives.
5. **Émotions libres** — addition des trois intensités.

À rang identique, la somme des intensités départage les preuves. En cas d'égalité parfaite, le souvenir est associé au côté ayant complété sa preuve de trois cartes en premier.

## Intelligence artificielle

L'IA ne reçoit pas la main de B. Elle connaît uniquement :

- sa propre main ;
- les cartes visibles sur le plateau ;
- le nombre de cartes restant dans la pioche ;
- la taille de la main adverse.

Elle crée des répartitions possibles des cartes inconnues et compare les coups par simulations Monte-Carlo. Les simulations évaluent les formations partielles, les rendez-vous déjà scellés et les menaces sur les séquences de rendez-vous. Le calcul est exécuté dans `ai.worker.js`.

## Installation et lancement local

Le jeu ne dépend d'aucun paquet npm. Python 3 est nécessaire pour lancer un serveur local.

Comme le projet utilise des modules ES et un Web Worker, lancez-le depuis un serveur HTTP plutôt que directement avec une URL `file:` :

```powershell
python -m http.server 8000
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
- initialise `generatedAt` et `deployedAt` à l'heure d'exécution du script. Comme il est lancé avant le push, `deployedAt` ne représente pas l'heure réelle de publication par GitHub Pages ;
- ajoute le numéro de version aux URLs de `build-info.js` et `app.js` ; le Web Worker reprend ce numéro depuis `build-info.js`.

Puis ajoutez les fichiers modifiés, committez et poussez :

```powershell
git add README.md index.html app.js ai.worker.js build-info.js generate-build-info.mjs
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
- `app.js` : état de partie, arbitrage, interface et dénouement.
- `ai.worker.js` : déterminisation, simulation et choix des coups de V.
- `build-info.js` : numéro et horodatages du build publié.
- `generate-build-info.mjs` : préparation automatique d'une publication.
- `.nojekyll` : désactive le traitement Jekyll sur GitHub Pages.

## Technologies

- HTML5 et CSS responsive
- JavaScript natif avec modules ES
- Web Workers
- API HTML `<dialog>`
- Google Fonts pour les polices Cormorant Garamond et Inter
- Node.js pour la génération des informations de build
- Python 3 pour le serveur local
- GitHub Pages

Aucune suite de tests automatisée n'est configurée dans le dépôt.

## Portée actuelle

Le projet permet de parcourir les neuf rendez-vous en solo, avec V. animé par l'IA. Il ne propose pas :

- de multijoueur réseau ;
- de sauvegarde distante ;
- de compte utilisateur ;
- de variantes supplémentaires ;
- de backend ou de base de données.
