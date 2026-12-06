# Monstres

Les monstres sont automatisés : leur carte capacité, ajoutée à leur carte de statistiques (points de vie,
mouvement, attaque, bonus, immunités), indique ce qu'ils font.

## Cible prioritaire

Au début de son tour, un monstre choisit sa **cible prioritaire** : l'ennemi qu'il peut attaquer avec le **moins de
points de déplacement** (les terrains difficiles et glacés comptent ; la ligne de vue n'est pas nécessaire).

1. Égalité : l'ennemi le plus proche en portée.
2. Encore égalité : l'ennemi qui agit le plus tôt dans l'ordre d'initiative.

Les monstres choisissent toujours le chemin qui déclenche le **moins de cases négatives** (pièges, terrains
dangereux), même s'il est beaucoup plus long. Un monstre sans attaque (ou désarmé) choisit sa cible comme pour une
seule attaque au corps à corps. Un monstre sans cible atteignable ne se déplace pas et n'attaque pas, mais effectue
ses autres capacités.

Avec plusieurs cibles, il détermine d'abord sa cible prioritaire principale, puis le chemin qui lui permet de
l'attaquer ainsi que le plus possible d'autres cibles.

## Déplacement

Un monstre ne se déplace que si sa carte indique « Mouvement ± X » (sa valeur de mouvement modifiée de X). Il
utilise le moins de points de déplacement nécessaires pour tirer le meilleur parti de ses attaques ce tour ; s'il
ne peut pas attaquer, il se déplace seulement pour se rapprocher de sa cible. Un monstre à distance s'écarte d'abord
d'une cible adjacente pour éviter le désavantage.

## Attaques des monstres

Tous les monstres partagent un même paquet de modificateurs d'attaque. Avec l'avantage, un monstre utilise toujours
le meilleur modificateur.

## Alliés

Certains scénarios ajoutent des alliés (standees de monstres ou jetons numérotés). Ils suivent les règles des
monstres, ne sont contrôlés par personne et tirent dans le paquet de modificateurs d'attaque des alliés.
