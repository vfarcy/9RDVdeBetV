# B. & V. — Les neuf rendez-vous

Adaptation romantique de **Schotten Totten** : le moteur du jeu et l'IA s'exécutent dans votre navigateur.

Vous incarnez **B.** ; **V.**, interprété par une intelligence artificielle dans votre navigateur, vous répond. Les neuf rendez-vous sont les chapitres d'une histoire à deux voix, où chacun dépose des fragments de lettres et compose sa version des souvenirs. Chaque fragment exprime une émotion et son intensité.

## Jouer en ligne

La version publiée est disponible ici :

**https://vfarcy.github.io/9RDVdeBetV/**

Le site est hébergé par GitHub Pages et publié depuis la racine de `main`.

Il s'agit d'une expérience **solo**, où V. est incarné localement par une IA, et non d'un jeu multijoueur en ligne : aucune partie ni donnée de jeu n'est transmise à un serveur. Les polices Cormorant Garamond et Inter sont toutefois chargées depuis Google Fonts.

## Fonctionnalités

- Histoire romantique à deux voix : B. et V. composent chacun leur version des neuf rendez-vous.
- Plateau responsive de neuf rendez-vous nommés : jusqu'à 900 px, ils sont regroupés par trois dans l'ordre des numéros, y compris d'une ligne à l'autre ; la main et les actions du tour restent accessibles pendant le défilement.
- 54 fragments de lettres répartis en six émotions, chacune disponible à neuf intensités.
- Fond des cartes légèrement teinté selon la couleur de leur émotion.
- Courtes phrases narratives propres aux rendez-vous et aux souvenirs scellés.
- Main de six fragments, complétée après la phase de scellement lorsque des fragments restent dans la réserve.
- Après sélection d'un fragment, rendez-vous jouables mis en évidence et motif indiqué pour les rendez-vous indisponibles.
- Revendication et scellement mathématique des rendez-vous.
- Dénouement lorsque cinq rendez-vous ou trois rendez-vous consécutifs sont scellés.
- Trois temps de réflexion dans les options avancées : 400 ms, 900 ms (par défaut) ou 1,8 s.
- Trois niveaux de difficulté indépendants du temps de réflexion, et un conseil facultatif pour B avec un motif tactique lié au coup suggéré.
- Web Worker pour garder l'interface réactive pendant les simulations.
- Navigation au clavier avec les commandes natives des boutons : Tabulation, Entrée et Espace.
- Règles intégrées avec résumé rapide, exemple du premier coup, classement et comparaisons des preuves.
- Écran de résultat avec score B./V., explication de la victoire, revanche et consultation du plateau final.
- Pied de page indiquant le numéro de build et les horodatages enregistrés dans `build-info.js`.

## Règles essentielles

1. B. sélectionne un fragment de lettre dans sa main.
2. Elle le dépose du côté inférieur d'un rendez-vous qui accepte encore un de ses fragments.
3. Après avoir déposé son fragment et avant de piocher, B. peut sceller les rendez-vous où elle a posé trois fragments et où sa preuve l'emporte. Les boutons de scellement apparaissent à ce moment-là, pas au début du tour. Si V. n'a pas encore posé les siens, le jeu vérifie qu'aucune complétion possible ne peut battre B., en ne tenant compte que des fragments visibles sur le plateau : comme dans la règle originale, les fragments de votre propre main restent considérés comme possibles pour V. Si aucune complétion ne peut battre B., le souvenir peut être scellé ; à égalité, la première preuve de trois fragments achevée l'emporte. Exemple : Passion 8-9-10 est imbattable et peut être scellée aussitôt ; Tendresse 4-5-6 contre Tendresse 7 ne peut pas l'être tant que Tendresse 8 et 9 sont absents du plateau, même si l'un d'eux est dans votre main.
4. B. pioche automatiquement un fragment si la réserve n'est pas vide, puis V. joue selon le même ordre.

Si un côté ne peut pas déposer de fragment, il passe son tour. Si aucun côté ne peut jouer et que personne n'a atteint une condition de victoire, l'application conclut à une égalité.

En cas d'erreur de l'IA, la partie est interrompue sans être déclarée nulle ; une nouvelle histoire peut être lancée.

Chaque rendez-vous accepte au maximum trois fragments de B. et trois fragments de V. Une fois scellé, il ne peut plus recevoir de fragment.

### Jouer au clavier

- Utilisez **Tabulation** pour passer d'une commande à l'autre et **Maj + Tabulation** pour revenir en arrière.
- Appuyez sur **Entrée** ou **Espace** pour sélectionner un fragment ou activer un bouton.
- Après sélection d'un fragment, le focus passe au premier bouton « Déposer ici ». Utilisez Tabulation pour choisir un autre rendez-vous, puis activez son bouton.
- Après le dépôt, utilisez Tabulation pour atteindre les boutons « Sceller ce souvenir » disponibles et, si nécessaire, « Terminer mon tour ».
- Après un dépôt ou un scellement, le focus peut être réinitialisé : reprenez la navigation avec Tabulation.
- Pour fermer les règles, atteignez le bouton « Fermer » et activez-le.

Il n'y a pas de raccourcis clavier dédiés aux numéros de rendez-vous ou aux fragments.

### Classement des preuves

De la plus forte à la plus faible :

1. **Déclaration en harmonie** — trois intensités consécutives dans la même émotion.
2. **Trois cœurs à l'unisson** — trois fragments d'intensité identique.
3. **Un même sentiment** — trois fragments de la même émotion.
4. **Élan grandissant** — trois intensités consécutives, quelle que soit l'émotion.
5. **Paroles sincères** — aucune formation précédente ; les trois intensités sont additionnées.

À rang identique, la somme des intensités départage les preuves. En cas d'égalité parfaite, le souvenir est associé au côté ayant complété sa preuve de trois fragments en premier.

## Intelligence artificielle

L'IA ne reçoit pas la main de B. Elle connaît uniquement :

- sa propre main ;
- les fragments visibles sur le plateau ;
- le nombre de fragments restant dans la réserve ;
- la taille de la main adverse.

Elle crée des répartitions possibles des fragments inconnus et compare les coups par simulations Monte-Carlo. Les simulations évaluent les formations partielles, les rendez-vous déjà scellés et les menaces sur les séquences de rendez-vous. Le calcul est exécuté dans `ai.worker.js`.

Le niveau de V. peut être modifié indépendamment du temps de réflexion :

- **Découverte** : V. choisit au hasard parmi les coups autorisés.
- **Équilibré** : V. choisit au hasard parmi les cinq meilleurs coups évalués, ou moins s'il y en a moins.
- **Confirmé** (par défaut) : V. choisit son meilleur coup évalué.

Le temps de réflexion se règle dans **Options avancées**. Un temps plus long permet davantage de simulations, sans garantir un meilleur coup ; en Découverte, le choix de V. reste aléatoire.

Le bouton **Conseil** suggère un fragment de B. et un rendez-vous, sans jouer à sa place. Il indique aussi un motif tactique observable : formation complétée, combinaison amorcée ou rendez-vous contesté. Il utilise le temps de réflexion choisi et le niveau Confirmé, sans connaître la main de V. Le conseil et son motif restent une estimation et ne garantissent pas la victoire.

## Installation et lancement local

Le jeu ne dépend d'aucun paquet npm. La commande de serveur local ci-dessous nécessite Python 3.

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
git add README.md index.html app.js ai.worker.js build-info.js generate-build-info.mjs tests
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
├── generate-build-info.mjs
└── tests
    └── game.test.cjs
```

- `index.html` : interface, styles, règles et écran final.
- `app.js` : état de partie, arbitrage, interface et dénouement.
- `ai.worker.js` : déterminisation, simulation et choix des coups de V.
- `build-info.js` : numéro et horodatages du build publié.
- `generate-build-info.mjs` : préparation automatique d'une publication.
- `tests/game.test.cjs` : tests du moteur, de l'arbitrage et des tours.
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

## Tests

Avec Node.js 18 ou plus récent :

```powershell
node --test tests\game.test.cjs
```

Les tests vérifient notamment les 24 804 combinaisons possibles, les revendications et l'ordre des tours, les niveaux et les conseils, ainsi que l'interruption en cas d'erreur de l'IA.

## Portée actuelle

Le projet permet de parcourir les neuf rendez-vous en solo, avec V. animé par l'IA. Il ne propose pas :

- de multijoueur réseau ;
- de sauvegarde distante ;
- de compte utilisateur ;
- de variantes supplémentaires ;
- de backend ou de base de données.
