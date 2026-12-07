# Les bases

## Zones

- Un **Acteur** est un Survivant ou un Zombie.
- Une **Zone de bâtiment** est une pièce délimitée par des murs ; un bâtiment peut couvrir plusieurs pièces et dalles.
- Une **Zone de rue** est délimitée par des marquages linéaires, des murs et le bord du plateau, et peut chevaucher
  plusieurs dalles.

## Ligne de vue

- Dans la rue, les Acteurs voient en ligne droite parallèlement aux bords du plateau (jamais en diagonale), jusqu'à un
  mur ou au bord du plateau.
- Dans un bâtiment, un Acteur ne voit que les Zones qui partagent une ouverture avec sa pièce, à 1 Zone au plus.
- Depuis un bâtiment, un Survivant voit autant de Zones de rue que possible en ligne droite ; depuis la rue, la vue
  n'entre que d'1 Zone dans un bâtiment.
- Les **portes fermées** bloquent la Ligne de vue.

## Déplacement

Les Acteurs vont dans une Zone qui partage un bord avec la leur (les coins ne comptent pas). Passer d'un bâtiment à la
rue, ou d'une pièce à l'autre, demande une ouverture comme une porte ouverte. Une porte fermée doit d'abord être
ouverte.

## Cartes Équipement

- Les armes de **Mêlée** ont une Portée 0 et servent aux Actions de Mêlée. Les armes **à Distance** ont une Portée comme
  0-1 ou 1-3 et servent aux Actions à Distance (même à Portée 0).
- Les armes à Distance ne manquent jamais de munitions. Leur symbole **Balles** ou **Cartouches** indique quelle carte
  *Plein de…* leur offre des relances.
- Un symbole **Porte** signifie que l'Équipement ouvre les portes. Un symbole bruyant à côté du symbole de Combat ou de
  Porte signifie que cet usage fait du Bruit.
- Valeurs de Combat : **Portée** (Zones min–max), **Dés** lancés, **Précision** (chaque dé égal ou supérieur touche),
  **Dégâts** par touche (les touches ne s'additionnent pas sur une cible), et **Ambidextre** : deux armes Ambidextres
  identiques dans les deux Mains tirent ensemble pour une seule Action, sur la même Zone.

## Bruit

- Chaque attaque ou porte ouverte avec un Équipement bruyant ajoute **un** jeton Bruit dans la Zone du Survivant, quel
  que soit le nombre de dés ou d'armes. Le jeton reste dans cette Zone.
- **Chaque figurine de Survivant compte aussi pour 1 Bruit.**
- Tous les jetons Bruit sont retirés en Phase de Fin.

## Adrénaline et niveaux de Danger

Chaque Zombie éliminé rapporte 1 point d'Adrénaline (PA), 5 pour une Abomination ; les Objectifs et certains objets en
donnent davantage. La barre de Danger a quatre niveaux, chacun débloquant une Compétence (elles se cumulent) :

| Niveau | PA | Gain |
| --- | --- | --- |
| Bleu | 0 | Compétence de départ |
| Jaune | 7 | Une 4e Action |
| Orange | 19 | Une Compétence parmi 2 |
| Rouge | 43 | Une Compétence parmi 3 |

Le revers : les cartes Zombie se lisent au **niveau de Danger le plus élevé de tous les Survivants** ; des Survivants
plus forts attirent des hordes plus grandes.

## Inventaire

Un Survivant porte jusqu'à 5 cartes Équipement : **2 emplacements Main** et **3 emplacements Sac à dos**. Seules les
cartes en Main sont utilisables, sauf si une carte précise qu'elle fonctionne dans le Sac à dos (comme *Plein de
balles*). Les cartes peuvent être défaussées à tout moment, gratuitement, même pendant le tour d'un autre joueur.
