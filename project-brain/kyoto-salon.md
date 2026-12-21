# Du seuil au jardin de thé

Le salon de Kyoto est un décor fictif. Cette scène ne constitue ni le relevé d’une adresse, ni un témoignage. Aucune personne réelle n’est identifiée. Les recettes et les images restent en développement, sous réserve de la revue des droits avant publication.

## Parcours

Dans [la rue de Kyoto](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=free&at=curtain&look=-90), chercher la façade à la lanterne rouge. Passer sous le rideau clair. À gauche, deux clientes ont pris place sur l’estrade. À droite, regarder [le service derrière le comptoir](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=free&at=tea). Aller jusqu’au jardin puis se retourner vers la rue.

La même scène porte la façade, la pièce et le jardin. Le panneau de la façade conserve ses montants et son rideau. Une ouverture dans son canal alpha laisse voir les vraies surfaces du décor derrière lui. La traversée ne déclenche aucun échange de panorama. Les coordonnées en mètres sont locales à la maquette. La marche suit deux couloirs contigus, du seuil à la baie. La circulation derrière le comptoir et dans le jardin reste fermée.

| Repère | x (est) | s (nord) |
| --- | ---: | ---: |
| Rue | 0 | 8 |
| Seuil | −3,25 | 8 |
| Entrée | −3,80 | 8 |
| Vue sur les tables et le comptoir | −6,30 | 8 |
| Vue sur le jardin | −7,90 | 8 |
| Limite de marche | −8,80 | 7,30 à 8,60 |

## Fabrication

Depuis la racine du dépôt, avec Node et Sharp, reconstruire le jeu de textures et la géométrie par `node world/tools/build_kyoto_street.cjs --web`. L’exporteur `kyoto-export.cjs` applique `kyoto-tearoom.cjs` uniquement à l’édition de marche libre. Le manifeste `world/media/kyoto/free/set.json` transporte les seuils et limites dans `rooms`. En cas de reconstruction, régénérer aussi le manifeste et la provenance de l’atelier cinéma de Kyoto avec la [fabrique](cinema-factory.md).

Les sources proviennent du dépôt. Les illustrations préexistantes de la série `detail` fournissent les personnes et accessoires (`tea`, `tea-south`, `door-south`, `door`), le jardin (`tea-west`) et les textures du plancher et du comptoir (`door`). Les atlas `room-tea` et `room-shop` fournissent le bois, les cloisons, les rayonnages et un rocher. Les azalées et la mousse sont documentées dans les [crédits du jardin](../world/media/kyoto/garden-credits.txt). La mousse est issue de la texture Moss002 d’ambientCG sous CC0. Les vues sources restent intactes.

Le plancher et le comptoir utilisent un échantillonnage perspectif et des reflets précalculés. L’éclairage des tatamis contient les ombres de contact. Les tabourets, la table et les poutres ont un volume. Les assises, les objets, la végétation et les personnes incluent des silhouettes détourées. Les deux clientes sont statiques et orientées vers la caméra, avec une position distincte pour chacune. Le service utilise un panneau fixe que le moteur peut remplacer par le geste animé. Les clientes et la cascade ne sont pas animées. Le jardin se compose de plusieurs plans. Les limites de la technique sont visibles aux angles rasants, sur les bordures ou en regardant très bas.

## Contrôle reproductible

Lancer `python3 pilot/server.py --port 3000` puis ces commandes avec Playwright.

```sh
python3 world/tools/test_kyoto_tearoom.py
python3 world/tools/test_kyoto_tearoom.py --webkit
```

La variable `WIGG_SHOTS` peut désigner un dossier existant pour conserver les captures. Le test charge le moteur WebGL de la visite, vérifie la transparence à plusieurs hauteurs du seuil et l’opacité du montant et du rideau. Il compare neuf vues à chaque niveau de qualité, vérifie les erreurs WebGL et exige un retour pixel pour pixel au même cadre. Ce contrôle isole l’architecture sans les couches d’animation. Il ne mesure pas les performances sur un téléphone physique.

Les neuf vues et le retour sont passés dans Chromium et WebKit sous Linux, à 640 × 380 puis 288 × 512 pixels. Une seconde vérification sous Chromium à 858 × 530 et 390 × 844 pixels, avec réduction des mouvements, a confirmé la présence de la personne au comptoir dans la visite intégrée, sans exception JavaScript.

Le jeu complet rue et salon comprend 60 textures et 1 073 panneaux. Les 26 nouvelles textures du salon représentent 952 954 octets en taille normale et 137 340 octets en version légère. Ces volumes sont ceux des fichiers WebP sur disque. Le moteur de la visite peut demander le service en pleine définition sur un écran étroit pour conserver la précision du geste.
