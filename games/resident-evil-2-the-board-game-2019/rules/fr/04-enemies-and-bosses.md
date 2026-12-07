# Ennemis et boss

## Cartes de référence des ennemis

Chaque type d'ennemi a une carte indiquant :

- son **niveau de menace** : plus il est élevé, plus l'ennemi est dangereux ; il décide qui attaque en premier ;
- ses **points de vie** ;
- sa valeur de **mouvement**, utilisée à chaque réaction de déplacement ;
- son **attaque de base** (portée et effets) et une **attaque spéciale** déclenchée par les cartes de tension ;
- ses éventuelles règles spéciales.

Exemples de la boîte de base : un **Zombie** a 1 point de vie et se déplace de 1 ; sa ruée ne peut pas être esquivée et
il meurt après avoir attaqué. Un **Licker** (menace 3, 3 points de vie, mouvement 3) fait une réaction de déplacement
chaque fois qu'un personnage de sa tuile ou d'une tuile liée se déplace, sauf si ce personnage commençait son
déplacement dans sa case.

## Poison

Une attaque avec l'effet poison empoisonne le personnage : retournez son marqueur de santé sur la face empoisonnée.
Chaque fois qu'une carte de tension ou un jet de rencontre montre un symbole **biohazard**, chaque personnage empoisonné
subit des dégâts. Guérir du poison, ou tomber inconscient, remet le marqueur sur sa face normale.

## Boss

Les boss sont des ennemis avec ces règles :

- les cartes de tension et les tables de rencontre ne les affectent pas, et ils ne font jamais de réaction ;
- ils ne peuvent pas être repoussés, ne quittent jamais leur tuile de départ et n'attaquent jamais une autre tuile. Un
  boss qui entre dans une case bloquée la prend et repousse toutes les autres figurines qui s'y trouvent ;
- leurs dégâts se notent sur le **cadran de santé de boss** ; à 0, le boss meurt ;
- un personnage placé sur la tuile d'un boss ne peut pas la quitter avant la mort du boss, et seuls les personnages de
  cette tuile peuvent l'attaquer ;
- un personnage tué par un boss ne fait pas perdre tant qu'un autre est conscient et que le scénario peut encore être
  gagné. Les boss ignorent les personnages inconscients et morts.

## Paquet de comportement

Chaque boss a son propre paquet de comportement. Un personnage sur la tuile d'un boss y pioche **au lieu du paquet de
tension** pendant sa phase de tension, et résout la carte de haut en bas :

- **déplacement** : le boss se déplace d'au plus sa valeur de mouvement vers le personnage actif ;
- **attaque** : le boss attaque le personnage actif, ou un autre personnage si l'actif est hors de portée ;
- **spécial** : règles supplémentaires.

Les attaques de boss indiquent leur propre **difficulté d'esquive**, le résultat minimum pour l'éviter. Une icône
**tous** signifie que chaque personnage à portée et en vue est attaqué. Les résultats **inconscient** et **tué** placent
le marqueur au-delà de Danger et appliquent les règles habituelles. Un paquet de comportement vide est remélangé.
