# WiggMap · Traversées

Édition du 19 décembre 2026, sur la branche `codex/atlas-connect`. Le pilote reste dans `/world/`, avec ses trois langues et sa directive de non-indexation. Les URL publiques, les contenus historiques, les tables de référence et les services de production restent inchangés.

**Que devient la même heure quand on passe de l’autre côté du monde ?** C’est le fil qui relie l’accueil, les paysages et la journée qu’on voudrait vivre. La personne peut choisir un lieu sans connaître son nom, y passer un moment, garder la date et poursuivre son projet.

## Essayer

À la racine du dépôt, lancer `python3 pilot/server.py` et ouvrir [l’accueil en français](http://localhost:3000/world/?lang=fr). Le pilote statique suffit pour tout ce parcours. Les comptes optionnels du pilote sont décrits dans [Une journée ailleurs](journee.md). Utiliser `lang=es` ou `lang=en` pour les autres langues.

1. [Au même instant, ailleurs](http://localhost:3000/world/?lang=fr&edition=2026-12-19&at=852#horizons) place trois escales du jour sur la même horloge. Déplacer le curseur, suivre les astres, copier le lien et ouvrir une escale. L’édition et la minute UTC restent dans le lien du triptyque.
2. [Les heures du soleil](http://localhost:3000/world/?lang=fr&view=place&id=japan&trip=sun) commence au Japon. Activer le son si souhaité. Faire glisser la courbe au bas de l’écran jusqu’en juin. L’escale suivante indique le gain ou la perte de lumière à date égale. Continuer au Brésil, puis en Islande. Le bouton « Durée du jour » permet de choisir les extrêmes de l’année.
3. [Mont Fuji](http://localhost:3000/world/?lang=fr&view=relief&id=japan&trip=sun) permet de tourner le terrain, passer en vue verticale, éclairer la montagne depuis l’autre versant, superposer les courbes de niveau et parcourir la coupe d’altitude. Le curseur nord-sud déplace la coupe. Le tracé ouest-est sert de sonde. Le point et les valeurs suivent le geste.
4. [Les villes du large](http://localhost:3000/world/?lang=fr&view=place&id=lisbon&trip=coast) relie Lisbonne, Rio, Istanbul et Sydney. Toucher l’heure près du nom de la ville, choisir un autre moment, puis rouvrir l’heure pour entrer dans WiggLife. On peut aussi passer par « Ouvrir l’atlas », accéder à la carte, aux données, aux chroniques, au budget et aux communautés.
5. [Les six traversées](http://localhost:3000/world/?lang=fr&view=crossings) réunissent cinq itinéraires composés à la main et une sélection quotidienne. Depuis l’accueil, « Traversées » et le menu « Plus » donnent accès aux autres parcours. Chaque destination conserve un accès au carnet et à la recherche.

## Écriture visuelle

Les six familles de composition partagent la typographie DM Sans et Instrument Serif, la grille de lecture et les commandes de WiggMap. Le rapport entre texte, paysage et vide varie. Le tracé rouge du Japon accompagne les pétales, le Brésil déplace le titre face à la baie et l’Islande centre ses repères dans la lumière froide. Les pays réutilisent les illustrations du dépôt. Les 77 villes combinent leurs visuels avec les panoramas dessinés de WiggLife. L’architecture et les astres sont stylisés. Un cadrage peut évoquer une région différente de celle du repère de l’atlas.

La navigation utilise les transitions de vue du navigateur quand elles sont disponibles. La Terre tourne vers le pays pendant la préparation de son image. Le changement de paysage se fait par balayage et la coupe de terrain se déplie à l’arrivée. La navigation, le contenu et le clavier restent indépendants de ces effets. Le bouton de pause arrête le mouvement ambiant pour la visite. La préférence système de réduction du mouvement et le mode léger évitent les grandes transitions. L’animation des particules cesse hors écran ou lorsque l’onglet est masqué.

Le son est une composition générée par Web Audio avec une palette de notes par famille, de l’air filtré et une séquence dérivée du lieu. Son activation demande un geste. Le son s’arrête au changement de page ou lorsque l’onglet est masqué. Aucun enregistrement de terrain, microphone, géolocalisation ou service externe.

## D’où viennent les chiffres

- La courbe annuelle part des [équations NOAA](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) reprises dans [rhythm.js](../world/lib/rhythm.js). L’année comprend 365 ou 366 jours. La durée va du lever au coucher apparents, avec un seuil de −0,833° sur horizon plat. Elle est estimée au repère du lieu. Nuages, bâtiments, obstacles et météo locale ne sont pas modélisés. Les dates sélectionnables dans les liens WiggLife vont de 2020 à 2039.
- Le triptyque montre l’angle du centre du Soleil, sur la même échelle de −90° à +90°. Les points de la courbe sont espacés de dix minutes, la valeur affichée est calculée à la minute choisie. Le seuil du jour y est 0°, celui du crépuscule civil −6°. Les couleurs évoquent ces angles. L’édition quotidienne repose sur la date UTC et les identifiants stables de l’atlas. Les deux autres escales sont cherchées autour de longitudes espacées de 120° de la première. Le tirage n’utilise aucune information personnelle.
- Pour chaque ville, le matin et le soir se situent à 38 minutes au plus du lever et du coucher. Les deux autres points sont le midi solaire et une heure après le début du jour civil. Le choix est arrondi au pas de cinq minutes de WiggLife, sur les instants réels de la journée locale, même si sa durée change avec l’heure légale.
- Les [237 maillages](../world/mesh/) proviennent des tuiles d’altitude [Mapzen Terrarium](https://registry.opendata.aws/terrain-tiles/). Voir les [attributions des fournisseurs](../world/data/terrain-credits.txt) et le [registre des 1 112 tuiles et de leurs empreintes](../world/data/mesh-sources.json). La date du registre correspond à la compilation. Les levés d’origine sont de dates et de précisions différentes.
- Chaque fenêtre mesure environ 80 × 80 km. Elle est centrée sur la ville, un repère de pays ou l’un des 30 cadrages choisis dans [sculpt.py](../world/tools/sculpt.py). Elle peut dépasser une frontière. Une grille locale de 257 × 257 valeurs espacées d’environ 312,5 m est interpolée bilinéairement dans les tuiles Web Mercator puis arrondie au mètre. Les 66 049 cotes sont encodées par différences horizontales signées sur 16 bits, compressées avec DEFLATE et livrées en JSON.
- Le relief indique son amplification verticale. Le bleu ramène à un plan les valeurs nulles et négatives, y compris les dépressions terrestres. La coupe conserve les valeurs signées et sa propre échelle verticale pour la fenêtre. Un pic plus fin que la maille peut manquer. Au Fuji, le maximum échantillonné dans la fenêtre atteint 3 691 m et la coupe centrale 3 668 m. Ces deux chiffres décrivent la grille, sans prétendre mesurer le sommet officiel. L’éclairage et les strates de la tranche sont artistiques. Ce modèle est destiné à l’exploration visuelle.

## Exploitation et restauration

Le rendu WebGL 2 utilise des tampons locaux. La géométrie se simplifie quand les images arrivent trop lentement. Le rendu revient à la grille complète après le geste, puis la boucle s’arrête. Le calcul du profil conserve toute la précision des données pendant le mouvement. Une perte de contexte ou `&lite` ouvre un [plan ombré interactif](http://localhost:3000/world/?lang=fr&view=relief&id=iceland&lite). La décompression repose sur `DecompressionStream`. Sur un navigateur plus ancien sans cette API, l’écran indique que le relief est indisponible et propose de revenir à la fiche.

Les liens du relief contiennent le lieu, la langue, le parcours éventuel, la date ou le moment choisi, ainsi qu’une pose bornée. Cette pose regroupe rotation, inclinaison, zoom, lumière, coupe, sonde et courbes de niveau. Le lien du triptyque ne transporte que langue, édition et minute. Les préférences sonores, le carnet, les coordonnées d’un utilisateur et les données de compte ne sont pas intégrés à ces liens.

Les données sont déjà dans le dépôt. Pour reproduire le calcul avec Python, NumPy et Pillow, préparer un cache hors du répertoire servi. La commande `python3 world/tools/sculpt.py ../research --fetch` récupère uniquement les tuiles absentes et reconstruit les fichiers locaux. Omettre `--fetch` pour un calcul hors ligne. Une empreinte différente bloque la reconstruction et demande une revue de la source. Vérifier le diff avant de retenir un nouveau millésime.

| Repère Git | Contenu |
| --- | --- |
| `46a6d91` | Pilote précédent, Une journée ailleurs |
| `ea5c337` | Grilles et provenance |
| `3dc6d96` | Paysages, traversées, cadrans et relief |
| `071fa58` | Adaptation de la fluidité et validation des sources |

Pour comparer deux états sans toucher à la branche active, utiliser par exemple `git worktree add --detach ../wiggmap-avant 46a6d91` et lancer le pilote de ce dossier sur un autre port.

## Vérifications du 19 décembre 2026

Les tests navigateur utilisent le pilote local sur le port 3000, Python Playwright, Chromium système et, pour les vérifications complémentaires, les moteurs Firefox et WebKit de Playwright. Les captures restent en dehors du dépôt. Les suites qui acceptent un fichier axe-core ont utilisé la version locale 4.10.3. Les commandes suivantes partent de la racine du dépôt.

```sh
WIGG_CACHE=../research python3 world/tools/test_mesh.py
WIGG_CACHE=../research python3 world/tools/test_release.py -v
python3 world/tools/test_atlas.py
python3 world/tools/test_film.py ../sources/axe.js
python3 world/tools/test_horizons.py ../sources/axe.js
python3 world/tools/test_layout.py ../sources/axe.js
python3 world/tools/test_world.py -v
python3 world/tools/test_day.py -v
python3 world/tools/test_surface.py
python3 world/tools/test_engines.py webkit firefox
python3 world/tools/test_load.py
python3 world/tools/test_pacing.py
```

| Contrôle | Résultat observé |
| --- | --- |
| Grilles et sources | 237 grilles décodées, 1 112 empreintes vérifiées, reconstruction hors ligne identique. 18 180 999 octets pour la collection, médiane de 74 503 octets par lieu. Les cinq contrôles des données et de l’archive passent aussi. |
| Atlas | 237 fiches à 375 px de large, décodage de l’illustration et de la grille, présence des heures sur les 77 villes, trois onglets, carte et liens. Aucune anomalie détectée. Vérification des trois escales distinctes sur les 366 éditions de 2028. |
| Traversées | Chromium 156. Survol, changement du jour, son sur demande et arrêt, mémoire de navigation, 3D, rotation, glisser, courbes, partage, perte de contexte et plan de repli. Six écrans sur quatre formats de 320 à 1 440 px avec axe, puis passage du 29 février 2028 à WiggLife en conservant l’heure. |
| Triptyque | Quatre formats en trois langues. L’édition du 19 décembre à 14 h 12 UTC retrouve les mêmes angles arrondis au Liechtenstein, en Mongolie et au Mexique, respectivement +9°, −49° et +8°. La copie du lien à minuit, sa réouverture et la poursuite du trajet passent. |
| Régression | 14 tests du monde et 8 de la journée réussis. 51 vérifications de mise en page, avec axe sur une sélection, et comparaison du globe sur les chemins de rendu en tâche séparée, sur la page et après échec du transfert du canevas. |
| Autres moteurs | WebKit 26.5 et Firefox 153 ont parcouru chacun 21 écrans à 390 × 844 en français et à 1 024 × 768 en espagnol, dont le plan léger et la sélection de l’heure de Lisbonne. |
| Chargement | Sur un chargement local à froid de l’accueil, le globe est prêt à 1 436 ms à 1 440 px en 3D et 779 ms à 390 px en mode léger. Aucune requête externe observée. Le relief est chargé à la demande. |

**Comparaison visuelle.** Le premier cadrage mobile coupait le Fuji et le sommet islandais. Le titre du Brésil touchait les coordonnées. Les villes employaient une même fenêtre et le même coucher du soleil. Les nouvelles compositions modifient les points de cadrage, l’espacement, la forme des fenêtres et l’heure d’arrivée. L’inspection des images intermédiaires a conduit à raccourcir la superposition des textes. Les commandes UTC ont été remontées sur mobile. Une flèche d’escale qui débordait de six pixels a été corrigée.

**Rendu en mouvement.** Sur Chromium avec rendu logiciel autorisé, à 1 440 × 900, une rafale de 26 rotations au clavier a donné un intervalle médian de 183,3 ms entre rappels d’animation pour les deux lieux avant adaptation. Après adaptation, 16,7 ms au Fuji et 33,2 ms en Islande sur le premier passage, puis 16,7 ms pour les deux sur le second. Le 90e centile atteint 50 ms après adaptation. Le dernier test vérifie aussi le retour du canevas à pleine taille. Ce sont des mesures locales de cadence des rappels, sensibles à la charge de la machine. Elles ne mesurent pas la présentation effective de chaque image sur un écran physique.

**Limites de la validation.** Les formats mobiles et tablettes sont émulés. Les tests de navigation WebGL 2 ont été réalisés sur Chromium. Les tests des deux autres moteurs ont utilisé le mode léger pour le globe et le relief. Une vérification sur téléphones physiques, avec lecteur d’écran, écoute au casque et réseau contraint, reste à mener avant une ouverture publique. La provenance du relief est contrôlée, sans certification indépendante de chaque altitude ou de l’exactitude documentaire des illustrations historiques.
