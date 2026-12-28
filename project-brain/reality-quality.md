# Contrôle photographique de WiggMap Reality

Ce contrôle local prépare le visionnage humain. Il n'autorise aucune diffusion. Le rapport reste privé et `releaseApproval` vaut toujours `false`. Le script n'envoie rien, ne télécharge rien, ne recopie aucune photo et ne change aucun manifeste.

## Lancer le contrôle

Depuis la racine du dépôt avec Python 3.11+, Pillow avec WebP et NumPy, utiliser un répertoire privé hors du site pour la sortie JSON.

```sh
python3 -B world/tools/test_reality_quality.py
python3 -B world/tools/reality-quality.py > ../quality.json
python3 -B world/tools/reality-quality.py paris lyon > ../selection.json
```

Le contrôle reprend les validations des graphes de `reality-build.py`, vérifie les empreintes des manifestes, plans, WebP et variantes légères et décode les deux fichiers de chaque vue disponible. Il s'ajoute aux contrôles de construction, de droits et de publication déjà en place. Le code de sortie 1 indique notamment une étude invalide ou un catalogue vide. Lire `errors` et vérifier `summary.measured` avant toute interprétation. Une étude volontairement retenue peut rester dans le catalogue sans ses photos. Ses vues portent alors `withheld` et ne reçoivent aucune mesure visuelle. Un seul fichier WebP manquant dans un dossier partiellement installé invalide l'étude.

Pour une étude dont on possède légalement les originaux privés et les empreintes correspondantes, utiliser `python3 -B world/tools/reality-quality.py --raw /chemin/prive paris > ../sources.json`. Le dossier doit contenir exactement un fichier `.jpg` ou `.webp` par nom de vue, comme dans `reality-import.py`. L'empreinte doit correspondre à `originalSha256` ou `sourceSha256` du manifeste avant lecture des dimensions. Les fichiers d'origine restent hors du dépôt.

## Interpréter le rapport

Chaque étude contient l'empreinte du manifeste et de l'inventaire, le mode de capture déclaré par le catalogue, les mesures dans l'ordre des nœuds et chaque liaison une seule fois. Les indices commencent à zéro. `inspectFirst` donne la priorité aux vues signalées directement, puis aux extrémités des liaisons cumulant le plus de points à vérifier. Les seuils ci-dessous sont des hypothèses de tri modifiables. Aucune note de qualité globale n'est calculée.

| Mesure | Lecture et limites |
|---|---|
| `hd`, `lite`, `hdBytes`, `liteBytes` | Dimensions décodées en pixels et poids sur disque en octets. `sourcePxDeclared` provient de champs explicites ou des mentions « resized from » et « JPEG » du manifeste. Une valeur inconnue reste nulle. Seul `sourcePxVerified` signale un original local identifié par son empreinte. Une grande largeur ne garantit aucun détail optique. |
| `sharp`, `sectors` | Bande centrale de ±33,75° autour de l'équateur de l'image HD, ramenée à 2 048 × 1 024 par Lanczos. Huit secteurs de 45° de gauche à droite, avec raccord horizontal circulaire. Racine de la moyenne des carrés du laplacien à quatre voisins sur la luminance de chaque secteur. La médiane donne `sharp`. Revoir une médiane inférieure à 4 ou à 65 % de la médiane de l'étude. Le bruit, les feuillages et les façades détaillées amplifient la mesure. Elle ne sert pas à classer des villes entre elles. |
| `luma`, `dark`, `white` | Percentiles 5, 50, 95 de luminance sur 255 dans la même bande. Fractions de pixels ≤ 5 et ≥ 250. Revoir si l'une dépasse 8 %, si la médiane sort de [45, 210] ou si l'écart entre les deux percentiles extrêmes est inférieur à 55. |
| `seam` | Écart moyen entre première et dernière colonnes rapporté à la médiane des écarts entre colonnes voisines, avec dénominateur minimal de 1. Contrôler le raccord si le rapport dépasse 4 et l'écart absolu 15. Une arête de bâtiment peut suffire à déclencher le signal. |
| `repeat` | Identités exactes par empreinte des HD et des sources connues. Pour les vues détaillées, comparaison de 256 signes de gradients horizontaux avec 32 rotations. Rapprocher les vues à 16 bits d'écart ou moins, dans la même cellule cartésienne de 50 m ou une cellule voisine. Seul le meilleur candidat antérieur est conservé. Ce filtre local peut manquer un doublon recadré ou mal géolocalisé. Aucun extrait ni empreinte visuelle dans le rapport. |
| `links` | Distance en mètres estimée entre coordonnées, écart signé en secondes de capture et écart signé de luminance médiane. Revoir les pas de plus de 20 m, incertitudes GPS déclarées qui se recouvrent, changements de séquence ou de date locale déclarée, écarts supérieurs à 60 s, horodatages identiques, contradictions entre ordre de prise de vue et rang, écarts de luminance supérieurs à 35. Un retour en arrière est normal. Sans heure et décalage UTC explicites, la durée reste nulle au sens JSON. Les dates de capture ne datent pas les informations du quartier. |

## Validation humaine de chaque vue

1. Observer en HD et en mode léger sur téléphone et ordinateur. Faire un tour complet, vérifier l'horizon, les raccords, les zones masquées et la composition à hauteur du regard.
2. Avancer puis revenir par chaque branche. Comparer les vitrines, passages et façades visibles dans les deux sens. Vérifier les obstacles et le sens des flèches. Deux GPS voisins ne suffisent jamais pour justifier une rue praticable.
3. Décrire ce qu'apporte la scène à la vie locale et au récit. Vérifier les sources indépendantes et distinguer marche, vélo, taxi, voiture et prise de vue inconnue. Une photo prise à vélo ne prouve pas l'accessibilité piétonne.
4. Contrôler sur les deux versions visages, enfants, plaques, fenêtres et espaces privés. Vérifier provenance, licence, attribution, transformations, procédure de retrait et droits des personnes. En cas de doute, maintenir le blocage et documenter le cas dans le registre privé. L'outil ne détecte pas les personnes.
5. Conserver la décision avec les empreintes de l'étude, la date et la personne ayant relu. Reprendre le contrôle après tout changement de photo ou de liaison. Aucun signal automatique ne remplace la revue éditoriale.

## Mesure de référence avant extension du Marais

Sur le lot privé initial de dix études avec 22 vues à Paris, la commande complète a pris 52,3 secondes sur la machine de développement partagée. Les 187 paires HD et légères ont été décodées. La HD comprend 106 vues de 4 096 × 2 048, 76 de 3 840 × 1 920 et 5 de 3 456 × 1 728. La résolution d'origine est déclarée pour 103 vues. Aucun original n'a été vérifié sur cette passe. Le catalogue classe 75 vues à pied, 43 à vélo, 35 en taxi et 34 en voiture.

Sur 178 liaisons, 104 déclenchent au moins une demande de revue, dont 41 pas de plus de 20 m, 37 recouvrements d'incertitudes GPS, 19 horaires non documentés, 6 écarts de plus d'une minute, 4 changements de luminosité et 4 changements de séquence. Ces catégories se recoupent. À Paris, revoir les ombres de `557.webp`, `604.webp` et `617.webp`, puis les transitions 557–559, 561–563 et 617–620. Les seuils de répétition et de faible détail n'ont sélectionné aucune vue. Cette référence ne vaut que pour le lot initial.
