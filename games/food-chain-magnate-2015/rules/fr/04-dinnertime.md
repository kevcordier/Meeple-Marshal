# Heure du dîner

Aucune décision ici : suivez simplement les étapes. Les maisons sortent manger par numéro de maison croissant. Une maison sans
demande reste chez elle.

## Quel restaurant ?

Une chaîne peut servir une maison si elle a un restaurant relié à la maison par la route (en partant de n'importe quelle route
voisine de la maison ou de son jardin) **et** le stock pour servir **toute** la commande. Il n'y a pas de limite de portée.

Parmi ces chaînes, la maison choisit le plus bas **prix unitaire + distance**. La distance est le nombre de bordures de tuiles
franchies par la route jusqu'à l'entrée la plus proche ; un restaurant sur la même tuile compte 0. Le nombre d'articles commandés
n'a pas d'importance.

- Égalité : la chaîne avec **plus de serveuses** l'emporte.
- Toujours égalité : la chaîne **plus tôt dans l'ordre du tour** l'emporte.

## Prix unitaire

Base **10 $**, −1 $ par manager de prix, −3 $ par manager de remises, +10 $ par manager de luxe, −1 $ avec l'objectif *premier à
baisser les prix*. Exemple : 2 managers de prix et 1 manager de remises → 5 $. Les bonus (objectifs marketing, directeur
financier) ne changent jamais le prix unitaire.

## Être payé

La chaîne choisie vend toute la commande : les jetons de demande et les marchandises sont défaussés.

- Chaque article rapporte le prix unitaire, plus **5 $** si vous détenez l'objectif *premier … marketé* correspondant.
- Une maison avec **jardin** paie **le double du prix unitaire** ; le bonus n'est pas doublé. Exemple : un burger et 2 bières
  pour une maison avec jardin, à un prix de 20 $, avec le bonus burger : burger 2×20+5 = 45 $, bières 2×40 = 80 $, total **125 $**.
- Si une chaîne n'a plus de marchandises, les maisons suivantes choisissent parmi les autres.

Après toutes les maisons : chaque **serveuse** rapporte **3 $** (5 $ avec l'objectif serveuse). Puis le **directeur financier** (ou
l'objectif *premier à avoir 100 $*) ajoute **50 %** de tout ce que vous avez gagné ce tour, pourboires compris, arrondi au
supérieur.

## Faillite de la banque

Quand la banque ne peut pas payer, elle **fait faillite** :

- **Première fois** : chacun révèle sa carte de réserve. Ajoutez tout leur argent à la banque. Le nombre de postes du PDG
  indiqué le plus souvent devient la taille de tous les PDG à partir du tour suivant (égalité : le nombre le plus élevé).
  Gardez la carte de réserve sous votre PDG comme rappel.
- **Deuxième fois** : terminez de payer ce dîner (notez des reconnaissances de dette sur papier si besoin). Il n'y a pas de jour
  de paie : la partie est terminée.
