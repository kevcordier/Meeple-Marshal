# Déplacement et bruit

Personnages et Intrus ne se tiennent que dans des **Salles**. Les Couloirs relient les Salles ; personne ne s'arrête
jamais dans un Couloir. Deux Salles sont voisines si un Couloir les relie, sauf si une Porte fermée le bloque.

## Se déplacer

En entrant dans une Salle :

1. Si elle était face cachée, retournez-la et révélez son jeton Exploration.
2. Si la Salle est **vide** (ni Personnage ni Intrus), faites un **jet de Bruit**. Entrer dans une Salle occupée n'en
   demande pas.

Les Salles spéciales (Hibernatorium, Cockpit, Moteurs) comptent comme explorées dès le départ.

## Jetons Exploration

Tournez la tuile pour que le nombre du jeton fasse face au compteur d'objets imprimé à côté : c'est le nombre d'objets
à fouiller (sauf dans le Nid et la Salle couverte de Mucus). Appliquez ensuite l'effet et retirez le jeton du jeu :

- **Silence** : pas de jet de Bruit. Un Personnage couvert de Mucus le traite comme Danger.
- **Danger** : pas de jet de Bruit. Les Intrus des Salles voisines (hors combat) entrent tous ; s'il n'y en a pas,
  posez un marqueur Bruit dans chaque Couloir libre de la Salle.
- **Mucus** : votre Personnage reçoit un marqueur Mucus.
- **Feu** : posez un marqueur Feu ici.
- **Panne** : posez un marqueur Panne ici.
- **Porte** : posez une Porte fermée dans le Couloir par lequel vous êtes arrivé.

## Jet de Bruit

Lancez un dé de Bruit :

- **1 à 4** : posez un marqueur Bruit dans le Couloir de ce numéro relié à votre Salle (une entrée de conduit technique
  renvoie à la case Conduits techniques). Si ce Couloir en a déjà un, il y a **Rencontre** à la place.
- **Danger** : comme le jeton Danger ci-dessus. Les Intrus déplacés par un Danger n'ignorent pas les Portes fermées.
- **Silence** : rien, sauf si vous êtes couvert de Mucus (alors Danger).

Un Couloir n'a jamais plus d'un marqueur Bruit. Un marqueur Bruit couvre tout le Couloir, porte ou pas.

## Conduits techniques

Les Personnages ne peuvent pas les emprunter (sauf avec la carte du Mécanicien ou les Plans des conduits). Un marqueur
Bruit sur la case Conduits techniques compte à chaque entrée. Un Intrus qui entre dans une entrée quitte le plateau :
ses Blessures sont défaussées et son jeton retourne au sac. Jamais de Porte dans les conduits.

## Marqueurs

- **Mucus** : un seul par Personnage. Retiré par les Vêtements ou la Salle de douche.
- **Feu** : un Personnage qui finit un tour ici subit 1 Blessure légère ; les Intrus ici subissent 1 Blessure en phase
  d'Événement. Un par Salle. Avoir besoin d'un 9e marqueur Feu fait exploser le vaisseau.
- **Panne** : bloque l'Action de la Salle (la Fouille reste possible) et tout Ordinateur. Jamais dans le Nid ni la
  Salle couverte de Mucus. Avoir besoin d'un 9e marqueur détruit le vaisseau. Elle ne change jamais l'état d'un Moteur.
- **Portes** : ouverte (sans jeton), fermée (debout) ou détruite (couchée, ne se referme plus sauf avec le Chalumeau
  plasma). Une Porte fermée bloque les déplacements et les grenades ; les Intrus qui veulent passer la détruisent et
  restent sur place. S'il ne reste plus de jeton Porte, déplacez-en un non détruit.

Si un Adulte doit être posé alors que les 8 sont sur le plateau, tous les Adultes hors combat partent (jetons remis
au sac), puis on pose le nouveau.
