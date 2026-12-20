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
- `World.test_map_center` passe. Au dernier essai du chantier globe, `World.test_projection_and_layers` a validé projection, sélection des couches, rotation et ouverture du Soudan puis a échoué à l’étape de lecture de la fiche France. Le premier paragraphe de `#excerpt` n’était pas visible. Le problème a été transmis au chantier éditorial. Un test dédié sur mobile a aussi validé le basculement entre survol et légende lorsque salaire et cycle jour/nuit sont actifs.
