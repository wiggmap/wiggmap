# Globe et saisons miroirs

## Parcours vérifiable

Avec le pilote local sur le port 3000, ouvrir [le globe](http://localhost:3000/world/?lang=fr&view=globe). La ville de départ est un exemple modifiable. Aucun accès à la localisation.

- Paris et Vancouver se trouvent à environ 7 924 km. Leurs moyennes mensuelles diffèrent de 1,2 °C en moyenne sur les données du dépôt. Les chevrons parcourent les autres résultats par ordre d’écart croissant et dessinent le trajet. Faire pivoter le globe rend les autres repères accessibles.
- Choisir Lisbonne comme départ, puis « Saisons inversées ». Buenos Aires apparaît à environ 9 600 km. Les stations donnent un écart moyen de 0,8 °C avec six mois de décalage. Ouvrir le détail par le titre ou par l’écart. Le curseur affiche les deux mois et leurs températures sur une même échelle.
- [Survol Lisbonne → Buenos Aires](http://localhost:3000/world/?lang=fr&view=globe&id=lisbon&to=buenos-aires&band=mirror&m=0) permet de lire le trajet, le parcourir manuellement, l’inverser, changer d’arrivée ou copier son lien. Après avoir réglé le graphique sur janvier à Lisbonne, « Vivre une journée » transmet juillet à Buenos Aires et conserve Lisbonne comme ville des proches. « Heures communes » ouvre le comparateur d’horaires.
- Le mode léger s’obtient avec `&lite`. La réduction des animations désactive le départ automatique et la lecture animée. Le curseur reste disponible. Sur petit écran, la légende et le trajet occupent à tour de rôle le même espace.

## Périmètre des données

`world/lib/expedition.js` utilise les coordonnées de `world/lib/locations.json` et les moyennes de stations de `world/data/evidence.json` via `facts.js`. La fiche de méthode affiche les deux stations, distances, source NOAA GHCN-M, période et date de consultation issues de la livraison. Les 68 villes disposant de douze mois complets sont admissibles au départ. En cas de manque, aucune valeur imputée.

Pour chaque autre pays à au moins 3 000 km entre les deux repères, on conserve les villes du même hémisphère, ou de l’hémisphère opposé en mode inversé. On compare les douze températures moyennes, nuits comprises. L’écart affiché est la somme des différences absolues en dixièmes divisée par 120 et arrondie au dixième de degré Celsius. L’égalité est départagée par distance décroissante puis par identifiant stable. C’est une invitation à découvrir une température familière. L’humidité, les précipitations, les écarts quotidiens et les conditions futures restent hors calcul.

Le trajet utilise le plus court arc sur la sphère, de rayon 6 371,0088 km. L’interpolation de la caméra respecte l’antiméridien. Il s’agit d’une illustration et non d’un horaire, d’une liaison ou d’un itinéraire praticable. Le survol s’interrompt à l’action de l’utilisateur et garde un zoom modéré. Le rendu CPU interpole les couleurs au repos en gros plan, en gardant les catégories géographiques discrètes. Il n’ajoute aucune précision à la texture source. Les cartes locales détaillées restent dans les fiches de destination.

Le lien partagé est reconstruit uniquement avec la langue, la vue, les deux identifiants et, le cas échéant, le mode miroir et le mois. Il ne contient ni budget ni donnée de compte. Aucun accès réseau tiers ni nouvel enregistrement local. Le module restaure les callbacks du globe, détache les événements et libère les animations à chaque changement de vue.

## Vérification

- `python world/tools/test_expedition.py -v` passe les trois tests Chromium. Couverture des 136 couples ville/mode, absence de données, antiméridien, lecture interrompue, sélection, trajet aller-retour, transfert du mois, réduction des animations et passage au comparateur des heures communes.
- `python world/tools/test_surface.py` a vérifié la rotation et la parité entre worker, page et repli après échec du transfert de canvas. Les six mesures étaient dans le seuil de trois niveaux par canal. Cette vérification porte sur le zoom initial.
- Inspection Chromium en français 1366 × 800 et 1440 × 900, anglais 768 × 1024, espagnol 360 × 742 et français 390 × 844. Les captures ont conduit à corriger le recouvrement des contrôles de recentrage par la légende, la zone tactile au-dessus du titre et la lisibilité des fonds. Contrôle axe WCAG A et AA sur l’aperçu et le survol en français et la méthode en espagnol, sans violation signalée sur ces états. Les essais utilisent des fenêtres redimensionnées, sans mesure sur téléphone physique ni validation par lecteur d’écran.
- Les tests du centrage, des projections et des couches réussissent après correction de l’extrait vide sur la fiche France. Un test dédié sur mobile a aussi validé le basculement entre survol et légende lorsque salaire et cycle jour/nuit sont actifs.

## Descente au sol

[Le Japon](http://localhost:3000/world/?lang=fr&view=globe&id=japan&pose=atlas) → Kyoto → « Voir depuis ce point » → [le panorama de Kyoto](http://localhost:3000/world/?lang=fr&view=globe&id=kyoto&pose=horizon&date=2028-06-21&at=set). Dans le globe libre, le bouton « Au sol » et le troisième cran de zoom ouvrent la vue locale. Le basculement automatique attend 280 ms après la dernière interaction et reste désactivé sur les trajets et les couches thématiques ou solaires. Les deux premiers crans et le raccourci direct vers la fiche restent accessibles.

Trois niveaux partagent le même point de départ.

1. `pose=atlas` montre la carte Natural Earth du pays et ses villes documentées. Le cercle est une fenêtre locale et peut omettre des îles ou des territoires lointains. La liste donne accès à toutes les villes du pays. Le repère orange ouvre le paysage choisi pour ce pays, distinct de son centre cartographique.
2. `pose=region` dessine 80 km de relief local. Les flèches ou le doigt déplacent le repère à l’intérieur des 40 km centraux. On conserve ainsi au moins 20 km de portée dans chaque direction. Chaque pas correspond à environ 312,5 m. Le bouton de recentrage retrouve la position de référence.
3. `pose=horizon` ouvre un panorama cylindrique calculé à la demande. Faire glisser le ciel ou utiliser les flèches pour changer de cap. Choisir la hauteur du regard à 2 ou 120 m. Le curseur parcourt les minutes de la date civile, y compris les journées de 23 et 25 heures. Les villes utilisent le fuseau IANA du repère et les autres sites indiquent UTC. Les boutons du premier et du dernier rayon retrouvent les deux extrémités de la visibilité calculée. Le lien partagé contient un jeu fermé de paramètres de vue, sans autre information de session. La journée WiggLife reçoit la date et la ville, et conserve ses propres calculs à horizon plat.

### Calcul et limites

- La source est la grille Mapzen Terrarium déjà embarquée dans `world/mesh`. Origine, empreintes et date de compilation se trouvent dans `world/data/mesh-sources.json`. Seule la grille du site est décodée et gardée en mémoire pour les changements d’échelle.
- `world/lib/lookout.js` trace 2 880 directions, 1 440 en mode léger, en interpolant le relief. Pour un point situé à une distance horizontale d en mètres, la pente apparente est `(altitude − altitude de l’œil − d² / (2 × 6371008,8)) / d`. Chaque échantillon qui dépasse la pente précédente révèle un fragment de terrain. Le plus grand angle fournit l’horizon par azimut. Les hauteurs négatives sont ramenées à zéro pour le rendu. Le filtre bleu ne suffit donc pas à identifier un plan d’eau.
- Les formules approchées NOAA de `rhythm.js` donnent la position solaire par minute. La première et la dernière minute dont le centre du disque dépasse à la fois 0° et l’horizon local sont comparées au cas plat. Aucun calcul de réfraction ou de rayon apparent. En journée polaire, les limites du jour civil ne sont pas des heures de lever ou de coucher. Aucune prise en compte des bâtiments, arbres, nuages, ombres proches ou montagnes situées au-delà de la fenêtre. La précision d’affichage à la minute ne constitue pas une garantie de précision.
- La projection verticale accentue les petites variations angulaires. La lumière, la brume, la taille du disque et les étoiles sont illustratives. Les changements de cap recadrent une texture calculée à partir des rayons. Le rendu est déclenché par interaction et redimensionnement. Aucun service de tuiles, traitement distant, stockage de position ni requête de géolocalisation.

### Vérifications

`node world/tools/test_lookout.mjs` contrôle les 237 grilles, la stabilité des angles et des heures, un terrain plat, une crête à l’est et les deux changements d’heure à New York. `python world/tools/test_descent.py chemin/vers/axe.js` ouvre les trois niveaux en français sur ordinateur, en espagnol sur mobile et en anglais sur tablette. Il vérifie le zoom, le choix de Kyoto, le déplacement au clavier, le premier et le dernier rayon, le changement de date et de hauteur, les sources et la sortie. Les neuf états contrôlés par axe-core n’ont pas signalé de violation WCAG A/AA. Les tests existants `World.test_projection_and_layers` et `World.test_map_center` passent, y compris l’étape de lecture de la fiche France signalée au premier chantier.

Pendant les essais, une rafale de cinq touches pouvait laisser une image intermédiaire après 500 ms sur le rendu WebGL déporté. Avec la réduction des animations dans le globe plein écran, la position logique change immédiatement et les frappes rapprochées partagent un rendu, après 48 ms sans nouvelle frappe ou au bout de 100 ms pour une touche maintenue. Le test `world/tools/test_surface.py` inchangé a ensuite mesuré un écart moyen arrondi à 0,000 pour les six variantes 2D et 3D, y compris les replis sur la page.
