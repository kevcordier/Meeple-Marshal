# Éclosions et panique

## Éclosions

Quand une ville qui a 3 cubes d'une couleur devrait en recevoir un autre de cette couleur, elle subit une
**éclosion** :

1. Avancez le marqueur d'éclosions d'une case.
2. Augmentez d'un le **niveau de panique** de la ville (autocollant de panique suivant).
3. Chaque personnage présent dans la ville reçoit une **cicatrice**.
4. Placez 1 cube de cette couleur sur chaque ville reliée. Une ville reliée qui a déjà 3 cubes de cette couleur
   subit à son tour une éclosion (réaction en chaîne), une fois l'éclosion en cours terminée.

Pendant la résolution d'une carte Propagation (ou d'une Épidémie), une ville ne subit qu'**une seule** éclosion : les
réactions en chaîne ignorent les villes qui en ont déjà subi une. Une ville peut contenir jusqu'à 3 cubes de
**chaque** couleur.

Si le marqueur d'éclosions atteint la **dernière case** de la piste, la partie est perdue. L'éclosion qui l'y amène
est quand même résolue entièrement, mais les réactions en chaîne suivantes n'ont jamais lieu ; quand plusieurs villes
devraient subir une éclosion en chaîne, les joueurs choisissent l'ordre.

## Niveaux de panique

Chaque éclosion augmente le niveau de panique de la ville. La première fois, collez l'autocollant de niveau 1 dans
la case de panique de la ville ; recouvrez-le ensuite à chaque fois par le niveau suivant. Les effets se cumulent.

| Niveau | État | Effet |
| --- | --- | --- |
| 1 | Instable | Aucun effet. |
| 2–3 | Émeutes | Ni Vol direct ni Vol charter vers ou depuis la ville. Son centre de recherche est détruit et on ne peut pas en construire. |
| 4 | En effondrement | Défaussez 1 carte de la couleur de la ville pour y entrer en Voiture/Transbordeur. |
| 5 | Tombée | Défaussez 2 cartes en tout de la couleur de la ville pour y entrer en Voiture/Transbordeur. |

- Quand une ville atteint le niveau 2, retirez son centre de recherche ; si elle avait un autocollant de centre de
  recherche de départ, recouvrez-le d'un autocollant **centre de recherche détruit**.
- Un personnage présent dans une ville au moment où elle **tombe** est perdu.
- Une ville déjà au niveau 5 qui subit une nouvelle éclosion ne reçoit pas d'autocollant, mais l'éclosion a lieu
  normalement.

## Cicatrices

Un personnage dans une ville qui subit une éclosion reçoit une **cicatrice** : le groupe choisit un autocollant de
cicatrice disponible et le colle dans un emplacement de cicatrice libre de la carte du personnage. Les cicatrices
sont des handicaps permanents (moins de cartes en main, un coût supplémentaire pour guérir, une action perdue dans
une région…). Un personnage peut avoir deux fois la même cicatrice.

## Personnages perdus

Un personnage est **perdu** s'il doit recevoir une cicatrice sans emplacement libre, ou s'il se trouve dans une ville
au moment où elle tombe. Détruisez (déchirez) la carte du personnage : il ne peut plus être joué dans cette partie ni
dans aucune autre. Son joueur, ensuite :

- défausse toute sa main ;
- prend la carte **Civil** correspondant à son pion : aucune capacité spéciale, aucune amélioration ;
- place son pion dans une ville avec un centre de recherche (Atlanta s'il n'y en a aucun) et poursuit son tour, en
  gardant ses actions restantes.

Un Civil qui devrait recevoir une cicatrice défausse plutôt sa main et se rend dans un centre de recherche.
