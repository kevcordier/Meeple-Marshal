# Solo : l'Automa

En solo, vous affrontez l'**Automa**, une adversaire artificielle aux règles simplifiées (règles solo de David Studley
et Lines J. Hutter). Vous suivez les règles normales ; la partie se joue comme à 2 joueurs, sauf là où elle y déroge.

## Mise en place

- Installez une partie normale à 2 joueurs, mais l'Automa ne reçoit **ni** carte Nid normale **ni** cartes de départ.
- Les cartes Objectif sont **obligatoires**. Retirez d'abord les 2 cartes Objectif marquées comme incompatibles avec
  elle : « plus de points que tous les oiseaux à sa gauche / plus grande envergure que tous les oiseaux à sa gauche »
  et « capacité d'œufs non remplie / limite d'œufs de exactement 1 ».
- Posez la carte Nid de l'Automa dans sa zone avec **1 œuf**, de la place à sa droite pour sa Volée et un petit
  espace pour sa Réserve de cartes nourriture.
- Mélangez les cartes Automa **1 à 8** face cachée pour former sa pioche (rangez les autres dans la boîte), puis
  mettez la **carte du dessus de côté, face cachée, sans la regarder**.
- Tirez le premier joueur au hasard ; l'Automa et vous jouez en alternance.

## Difficulté

- **Plus facile :** n'utilisez que les cartes 1 à 6 et ne mettez jamais de carte de côté.
- **Plus difficile :** utilisez les cartes 1 à 8 mais remplacez les cartes 1, 2 et 3 par **1 HARD**, **2 HARD** et
  **3 HARD**. Pour doser, remplacez seulement la carte 1, ou les cartes 1 et 2.

## Le tour de l'Automa

Si sa pioche est vide, mélangez **toutes** ses cartes en une nouvelle pioche et mettez de nouveau la carte du dessus
de côté sans la regarder. Révélez ensuite la carte du dessus et résolvez ses 3 phases.

### 1. Gagner des cartes

Pour chaque icône : **gagner de la nourriture** place la carte du dessus de la pioche de nourriture correspondante
dans sa Réserve ; **glisser un oiseau** prend l'oiseau visible correspondant de la Réserve commune et le glisse sous
sa carte Nid.

### 2. Jouer un oiseau

Si sa Réserve contient au moins autant de cartes nourriture que le coût de la carte :

1. Elle défausse autant de cartes nourriture de sa Réserve.
2. Elle retire son premier œuf, en regardant son Nid puis ses oiseaux de gauche à droite. Elle joue l'oiseau même
   sans œuf.
3. Elle ajoute un oiseau de la Réserve commune à droite de sa Volée :
   - **Choix selon les objectifs :** un oiseau remplissant les deux objectifs, sinon l'un des deux, sinon n'importe
     quel oiseau. Tout oiseau dont le pouvoir peut glisser une carte remplit l'objectif « au moins 1 carte glissée
     dessous ». Entre plusieurs oiseaux, prenez celui qui a la **plus grande limite d'œufs** ; en cas d'égalité, le
     premier dans le **sens de la flèche**.
   - **Choix selon la position :** prenez l'oiseau à la position de la Réserve commune indiquée sur la carte.

### 3. Pondre des œufs

Pour chaque icône œuf (1 ou 2), elle pond 1 œuf sur le premier oiseau qui a de la place, en partant de son oiseau le
**plus à droite** (le plus récent). Si aucun n'a de place, l'œuf va sur son Nid ; si son Nid est plein, il est perdu.

## Les pouvoirs et l'Automa

Les pouvoirs de ses oiseaux ne se déclenchent jamais et ne vous affectent pas. Vos pouvoirs qui regardent la Volée
d'un autre joueur peuvent utiliser la sienne. Quand l'un de vos pouvoirs donne quelque chose à **tous les joueurs**,
elle glisse à la place 1 carte de la défausse sous son Nid (rien si la défausse est vide).

## Son score

La fin est déclenchée comme d'habitude. Retournez sa carte Nid :

| Quoi | Points |
| --- | --- |
| Chaque oiseau de sa Volée | 3 |
| Chaque œuf sur son Nid | 3 |
| Chaque œuf sur ses oiseaux | 1 |
| Chaque carte glissée sous son Nid | 1 |
| Chaque carte Objectif | 1 par œuf sur le type d'oiseau indiqué |

Pour l'objectif des cartes glissées, chacun de ses oiseaux dont le pouvoir peut glisser une carte compte comme en
ayant une.

## Dans l'application

Le panneau de l'Automa remplace sa pioche et affiche chaque carte en entier. Les pioches de nourriture et les
emplacements d'oiseau de la Réserve commune sont numérotés de 1 à 4 depuis la gauche. Ignorez la **dernière carte**
tirée par l'application avant chaque nouveau mélange : elle joue le rôle de la carte mise de côté. Choisissez le
nombre de cartes HARD avant de commencer ; le niveau facile se joue avec les cartes physiques.
