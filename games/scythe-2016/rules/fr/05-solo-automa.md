# Solo : l'Automa

Vous jouez avec les règles normales. L'Automa suit des règles allégées pilotées par un paquet de 19 cartes (dans l'onglet
*Solo* de l'application) : il n'a ni plateau Joueur, ni recrues, ni bâtiments, ni améliorations, ni objectifs, ne produit
jamais, ne paie aucun coût, ignore les tunnels et les capacités de faction et de méca, et sa popularité reste à 10.

## Difficulté : la piste d'étoiles

| Carte | Cases | Bloqué sur sa péninsule | Passage au plan II | Autres étoiles |
| --- | --- | --- | --- | --- |
| Autometta (facile, passe certains tours) | 24 | cases 1–5 | case 11 | 16, 19, 21, 23, 24 |
| Automa (normal) | 22 | cases 1–4 | case 10 | 15, 18, 20, 21, 22 |
| Automaszyna (difficile) | 19 | cases 1–3 | case 10 | 13, 15, 17, 18, 19 |
| Ultimaszyna (très difficile) | 18 | jamais | case 9 | 12, 14, 16, 17, 18 |

Tant que le cube est sur une case avec le symbole d'eau barré, les unités de l'Automa ne traversent pas les rivières et
n'entrent pas sur les lacs. Ensuite, elles traitent les lacs comme la terre et traversent toutes les rivières.

## Un tour de l'Automa

1. Tirez une carte. Avec l'Autometta, si le plan actif montre le symbole « passer », l'Automa ne fait rien ce tour.
2. Suivez le **plan actif** (Plan I au début) :
   - **Déplacement** : essayez les options de gauche à droite et faites seulement la première valide. Les options
     marquées d'une faction ne s'appliquent que si l'Automa la joue.
   - **Gains** : ouvriers et déploiements vont sur sa base (déploiement = son personnage s'il est encore sur le plateau,
     sinon un méca) ; pièces, puissance et cartes Combat face cachée.
   - **Votre bonus de recrue** : si vous avez enrôlé la recrue de ce bonus permanent, vous le gagnez.
3. **Piste d'étoiles** : avancez le cube d'une case, sauf si la carte dit le contraire. Atteindre une case étoile donne
   une étoile à l'Automa (posée à côté du plateau). La **première** fait passer au **Plan II** pour le reste de la
   partie : remélangez toutes les cartes (*Recommencer* dans l'application).

L'Automa pose aussi des étoiles pour ses 2 premières victoires au combat et la première fois qu'il atteint le haut de la
piste de Puissance.

## Comment l'Automa se déplace

L'Automa peut amener n'importe quelle unité près de n'importe quelle autre de ses unités : le **voisinage** d'une unité
est son territoire plus ceux qu'elle atteint en un pas ; le voisinage de sa base est formé de ses 2 territoires voisins.
Il choisit l'unité la plus proche de sa base et, entre destinations égales, la plus proche de l'Usine, puis la première
dans l'ordre de lecture (de haut en bas, de gauche à droite).

- **Déplacer un ouvrier** : vers un territoire libre (sans unité ennemie ni autre ouvrier de l'Automa) dans le voisinage
  du plus grand nombre d'unités de l'Automa, hors du voisinage de vos unités de combat.
- **Déplacer un méca / le personnage** : vers un territoire libre aussi proche que possible d'une de vos unités de
  combat.
- **Rencontre ou Usine** : le personnage va sur un jeton Rencontre atteignable, ou sur l'Usine s'il n'a pas de carte
  Usine. Il prend le jeton (sans piocher de carte) ou une carte Usine au hasard.
- **Attaquer une unité de combat (puissance ≥ X)** : seulement si sa puissance vaut au moins X ; son unité de combat la
  plus proche de sa base va sur un territoire atteignable avec le moins de vos unités de combat.
- **Attaquer un ouvrier** : vers un territoire atteignable avec vos ouvriers mais sans unité de combat, celui qui a le
  plus de ressources d'abord. Vos ouvriers rentrent à leur base et les ressources sont retirées.

## Combattre l'Automa

Choisissez votre puissance et vos cartes, puis tirez une carte Automa et lisez seulement sa ligne **Combat** : la
puissance qu'il dépense dépend de sa puissance actuelle (limitée à ce qu'il a) et il ajoute autant de cartes Combat au
hasard de sa main. S'il perd, son unité retourne sur son **plateau Faction**. Quand vous lui prenez un territoire, posez-y
autant de ressources de ce terrain que l'indique la ligne **Ressources** de la dernière carte tirée pour un tour (aucune
sur un lac, un village ou l'Usine). Quand il gagne, ou entre sur vos ouvriers ou vos ressources, les ressources de ce
territoire sont retirées.

## Décompte

L'Automa marque 4 $ par étoile (y compris celles à côté du plateau) et 3 $ par territoire. Vous marquez normalement, mais
avec au plus 6 ressources par territoire. Les ressources ne départagent pas les égalités.

## Ajuster le défi

Vous pouvez faire passer des tours comme l'Autometta sur les pistes plus dures, lui donner 1–2 pièces ou puissance de
plus ou de moins quand il en gagne, ou retourner une carte Combat chaque fois qu'il devrait se déplacer ou déployer et
l'annuler sur un 4 ou un 5. L'Ultimaszyna ignore l'eau dès le départ, fait **tous** les déplacements valides de la
ligne, retourne à sa base après un combat perdu et gagne 1 pièce et 1 puissance de plus quand il en gagne.

## Avec les extensions

- **Conquérants du lointain** : les cartes 5, 8, 18 et 19 sont remplacées par de nouvelles versions (l'application le
  fait). En Albion ou Togawa, l'Automa n'entre pas dans les tunnels tant que ses déplacements sont limités. Après un
  déplacement « rencontre ou Usine », il pose un Drapeau (Albion) ou un Piège armé au hasard (Togawa, caché pour vous)
  sur le territoire de son personnage ; sans déplacement « rencontre ou Usine » valide, un personnage Togawa va réarmer
  le Piège désarmé le plus proche de vos unités. Il subit les pénalités des Pièges sauf celle de popularité ; contre
  Togawa, il préfère les territoires avec un Piège armé en cas d'égalité.
- **Stratèges des cieux** : utilisez une carte Dirigeable de l'Automa et sa tuile agressive ; l'Automa n'utilise jamais
  les capacités passives. Son dirigeable se déplace après chaque déplacement de personnage qui n'est pas une attaque, et
  ses unités de combat préfèrent les territoires proches de son dirigeable. S'il n'a aucune unité terrestre sur le
  plateau et que vos unités tiennent tous les territoires voisins de sa base, il utilise une ligne spéciale donnée dans ce
  livret.
- **L'Éveil de Fenris** : voir le chapitre Fenris pour les règles de l'Automa propres à chaque module.
