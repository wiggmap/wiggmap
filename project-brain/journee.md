# WiggLife · Une journée ailleurs

> Pour l’expérience narrative à Kyoto, Bangkok et Rio, voir [Une heure à toi dans le pilote cinéma](cinema.md). Cette note décrit les outils complémentaires de calendrier et de rythme de vie.

Édition du 19 décembre 2026 sur `codex/atlas-connect`, dans la continuité de [Une planète. Mille vies.](profondeur.md). Le point de départ de cette édition est `5e297a8`. Les pages historiques, les tables d’origine, les comptes de production et le référencement restent inchangés.

**Que veux-tu retrouver dans ta vie si tu changes de ville ?** Une promenade, la sortie d’école, du temps pour écrire, l’appel du dimanche. La comparaison part d’une semaine que l’on peut décrire. Elle permet de constater ce que deux décisions en apparence favorables changent l’une pour l’autre.

## Essayer

Le pilote et les contenus compilés fonctionnent depuis la racine du dépôt. Python 3.12 suffit. Le dossier privé doit être hors de la racine servie. Sans `--community-db`, l’exploration reste accessible et les comptes du pilote sont désactivés.

```sh
mkdir -p -m 700 ../private
python3 pilot/server.py --community-db ../private/community.sqlite3
```

[Accueil](http://localhost:3000/world/?lang=fr) · [Un mardi à Kyoto](http://localhost:3000/world/?lang=fr&view=day&id=kyoto&date=2027-05-18) · [Lisbonne en juillet](http://localhost:3000/world/?lang=fr&view=day&id=lisbon&date=2027-07-20) · [Paris le jour du changement d’heure](http://localhost:3000/world/?lang=fr&view=day&id=paris&date=2028-10-29) · [Carnet](http://localhost:3000/world/?lang=fr&view=saved)

Choisir `lang=en` ou `lang=es` pour les autres traductions. Le simulateur est accessible depuis l’accueil, le menu Plus, les fiches des villes et des pays qui en ont, WiggMatch, les chroniques de villes, le budget, le parcours climatique, Vies parallèles, les résultats des jeux et Connect.

1. **Ma journée**. Déplacer le curseur ou lancer la lecture. Changer la date. Les deux horloges décrivent le même instant. Dans « Mon rythme », choisir le lieu de départ, le fuseau du travail, les jours ouvrés, le temps de trajet dans chaque ville, le sommeil et les disponibilités des proches.
2. **Ce que je veux garder**. Essayer « Marcher en fin de journée » puis « Courir le matin ». Chaque point du calendrier est une date. Ouvrir un mois pour lire les premières plages possibles dans les deux villes. Choisir une ligne pour revenir au paysage à cette heure. « Personnaliser » permet de fixer un autre jour, une durée et une plage, avec une contrainte de lumière ou de disponibilité des proches.
3. **Une semaine d’essai**. Les sept dates partent de la date choisie. Les deux colonnes donnent des possibilités indépendantes en heure locale. Télécharger les créneaux d’une des villes au format iCalendar. Le fichier indique les instants en UTC. Un agenda réglé sur un autre fuseau les affichera à ses propres heures.
4. **Sur un an**. Comparer les moyennes mensuelles puis essayer l’un des horaires proposés et l’annuler. Les journées les plus claires dans la grille sont celles qui offrent le plus de temps libre en plein jour.
5. **Où vivre ?**. Classer les 76 alternatives à la ville de départ selon le rituel, la lumière, les possibilités d’appel ou le sommeil. Ouvrir une destination conserve les hypothèses dans l’onglet.
6. **Mon logement**. Partir d’un budget WiggLife ou entrer les deux loyers et les deux coûts de transport. Déplacer la durée du trajet. Tester le deuxième logement échange les deux colonnes de l’essai et applique sa durée à la journée. Les montants du budget initial restent intacts.
7. **Le climat**. Faire varier le seuil de chaleur de 18 à 42 °C. Déplier la station pour lire sa distance, la médiane des maximales et le nombre de relevés synoptiques. Poursuivre vers un parcours sur douze mois.
8. **Carnet, carte et communauté**. Enregistrer une journée, la rouvrir, retirer la sauvegarde. Télécharger une carte postale ou copier un lien à l’heure choisie. Préparer une question pour les habitants et la relire dans Connect. Seule une action explicite d’un membre peut la publier.

## Le choix que la moyenne annuelle masque

Exemple calculé pour Kyoto en 2027, avec Paris comme départ. Semaine fictive du lundi au vendredi, 8 h de travail en heure locale, 30 min de trajet dans chaque sens, réveil à 7 h, coucher à 23 h. Les proches sont disponibles de 18 h à 22 h à Paris. La promenade demande 45 minutes consécutives entre 16 h et 21 h, en pleine lumière du jour. Les 261 dates incluent les jours fériés.

| Horaire à Kyoto | Écart annuel de temps libre de jour par rapport à 9 h | Sorties possibles sur 261 | En laissant 15 min à chaque bord du jour |
| --- | ---: | ---: | ---: |
| 9 h – 17 h | 0 h | 121 | 95 |
| 11 h – 19 h | +340 h | 0 | 0 |
| 7 h 30 – 15 h 30 | −39 h | 261 | 217 |

À Paris, l’horaire de 9 h laisse 183 possibilités, dont 175 avec la marge. À Kyoto, avec l’horaire de 9 h et une course de 45 minutes entre 6 h et 9 h, on retrouve 261 occasions théoriques. Les conditions sur le terrain peuvent en réduire le nombre. Le scénario de départ ne dégage aucun appel continu de 30 minutes depuis Kyoto dans la plage parisienne choisie. Il est donc utile de modifier aussi cette hypothèse.

## Calculs et limites

- **Horloges.** [rhythm.js](../world/lib/rhythm.js) reconstruit les intervalles de décalage UTC dans les deux zones IANA par `Intl.DateTimeFormat`. La frise suit les minutes écoulées par pas de cinq minutes, y compris les heures absentes ou répétées. Les dates vont de 2020 à 2039. Les règles futures dépendent de la base horaire du navigateur. Les jours de travail se lisent dans le fuseau choisi et les créneaux personnels dans le fuseau de la destination. Le trajet retour vaut l’aller. Un poste de nuit peut se poursuivre le lendemain. Travail et transport prennent le pas sur le sommeil, et les chevauchements sont signalés. Aucun rattrapage automatique de sommeil, congé, jour férié ou horaire réel d’établissement.
- **Lumière.** [Équations du NOAA Global Monitoring Laboratory](https://gml.noaa.gov/grad/solcalc/solareqns.PDF), année fractionnaire, hauteur solaire de −0,833° à l’horizon, sans masques du relief ou des bâtiments. Une tranche est éclairée si son milieu tombe entre les événements estimés. Le second calcul du rituel retient uniquement les tranches entièrement comprises entre le lever +15 min et le coucher −15 min. Cette marge sert à tester la sensibilité du résultat. Elle ne modélise ni nuages, ni pluie, ni sécurité.
- **Rituel.** Un seul créneau par date demandée, le premier assez long, sans interruption. Le calendrier entier est recalculé après changement des horaires. Une journée d’appel exige 30 minutes contiguës, indépendamment de la durée du rituel choisi. L’indicateur de pause de jour exige 60 minutes contiguës. Les totaux annuels et les écarts sont arrondis séparément après sommation en minutes.
- **Horaires.** [calendar-engine.js](../world/lib/calendar-engine.js) teste le départ actuel et jusqu’à huit décalages de ±30, 60, 90 et 120 minutes sans changer de jour de départ. Le total de jours d’appel doit rester au moins égal. Les minutes et le nombre de jours de conflit avec le sommeil ne peuvent augmenter. Le premier choix maximise les minutes libres de jour, le second les jours compatibles avec le rituel puis les minutes libres de jour. Seuls les changements distincts et utiles apparaissent. La possibilité contractuelle de changer ses horaires reste à vérifier.
- **Classement.** Même temps de trajet à destination et même semaine dans chaque ville testée. « Meilleurs compromis » conserve les villes non dominées sur trois critères, plus de temps libre de jour, plus de jours avec un créneau d’appel et moins de minutes de conflit de sommeil. Le classement du rituel est distinct. Ces résultats ne préjugent ni de l’accès au marché du travail ni d’un droit au séjour.
- **Logement.** Une seule devise et une seule catégorie de bien. Les montants sont des hypothèses du foyer. Pour un écart mensuel de loyer et transport Δ et H heures libres réellement récupérées sur l’année, le coût de l’heure est `12 × Δ / H` si `H > 0`. Le loyer à valeur égale est arrondi au centime inférieur et vaut `loyer A + transport A − transport B + H × valeur personnelle / 12`. La valorisation du temps reste distincte d’un revenu. La comparaison d’épargne utilise le revenu net et les autres dépenses de WiggLife, puis applique la hausse de prix du scénario aux dépenses. Elle requiert tous les postes récurrents, zéros compris. Les éventuels indices nationaux manquants sont signalés. Les coûts d’installation restent dans le budget général.
## Paysages, climat et provenance

Les 77 paysages sont des illustrations originales sur canevas 2D. [ridges.py](../world/tools/ridges.py) vérifie les empreintes des tuiles Mapzen Terrarium du [manifeste géographique](../world/data/geography.json). Il échantillonne les altitudes par interpolation bilinéaire vers l’équateur. Trois bandes couvrent approximativement 1–8, 8–20 et 20–39 km. Les reliefs sont stylisés et exagérés verticalement. La silhouette urbaine, les oiseaux, l’eau, les astres et la lumière sont des éléments d’illustration. Voir les [attributions des fournisseurs](../world/data/terrain-credits.txt). Ces scènes ne permettent aucune déduction sur la vue depuis un logement.

La nouvelle couche quotidienne repose sur [NOAA NCEI, GHCN-Daily v3, Menne et al.](https://doi.org/10.7289/V5D21VHZ). Le [manifeste](../world/data/daily-sources.json) consigne les URL, la date de récupération et les empreintes SHA-256 de 113 entrées. Les [agrégats](../world/data/daily.json) contiennent les identifiants de station, les distances, les effectifs et les années utilisables pour chaque mois. Les sources brutes sont conservées hors du dépôt pendant le travail.

| Variable sur 1991–2020 | Villes avec au moins un mois | Couples ville et mois | Observations retenues |
| --- | ---: | ---: | ---: |
| Température maximale `TMAX`, de 0,1 °C vers °C | 30 | 347 | 298 433 |
| Précipitations `PRCP`, de 0,1 mm vers mm | 30 | 312 | 268 192 |

36 villes distinctes ont au moins une des deux séries. Les 566 625 observations additionnent des variables, qui peuvent porter sur le même jour. Une série insuffisante reste affichée comme telle. Les moyennes jour et nuit disponibles dans 68 villes viennent séparément de GHCN-M v4 et peuvent reposer sur d’autres stations.

- Pour chaque variable, on examine jusqu’à cinq stations candidates, parmi les plus proches à 40 km au plus, dont l’inventaire permet potentiellement 24 années sur 30. On retient en priorité le nombre de mois exploitables, puis la distance. Une seule station par variable pour tous les mois de la ville.
- Le filtre retire valeurs manquantes, contrôles qualité signalés et certains indicateurs de mesure, dont les zéros inférés et les cumuls partiels. La liste exacte est dans [daily.py](../world/tools/daily.py). Une trace reste sous 1 mm. Les relevés synoptiques peuvent sous-estimer précipitations et extrêmes.
- Un mois d’une année doit comporter au moins 90 % de ses jours. Pour afficher un résultat, il faut au moins 24 années admissibles pour le mois. La fréquence divise le nombre de dépassements, seuil inclus, par les jours admissibles observés. Par exemple à Lisbonne en juillet, 213 maximales sur 898 atteignent 30 °C à Lisboa Geofísica, soit 23,7 %. Cette fréquence historique ne permet pas de prévoir le temps d’un voyage.
- Les seuils de 18 à 42 °C se calculent sur l’histogramme de maximales, avec deux classes ouvertes aux extrémités. Les précipitations portent sur les jours ayant reçu au moins 1 mm, neige comprise en équivalent liquide. Une station éloignée du centre ou à une altitude différente peut représenter un climat local différent.

## Données privées et architecture

[day.js](../world/lib/day.js) et sa feuille de style se chargent à l’entrée dans la journée. Le calcul annuel et le classement utilisent un worker de module. Le repli sans worker traite une ville à la fois et rend la main au navigateur entre deux villes. Le changement de scénario invalide les résultats précédents. Le changement de page interrompt l’animation et termine les workers. Les fréquences de station ne sont chargées qu’à l’ouverture du climat.

- La routine et les essais financiers vivent dans l’onglet. Seul le choix explicite de garder une journée écrit le couple de villes, la date, le curseur, les horaires, le seuil de chaleur et le rituel dans le stockage local, en clair. Six entrées maximum, remplaçables par ville et date et supprimables individuellement. À éviter sur un appareil partagé. Les coûts du logement ne sont inclus ni dans le carnet, ni dans le fichier de budget. Effacer les montants de WiggLife ou importer un autre dossier réinitialise ces essais.
- Le lien de carte postale contient uniquement langue, vue, ville, date et position temporelle. La carte PNG de 1 600 × 1 060 est redessinée en paysage, même si le téléphone est en portrait. Aucune donnée de compte ou de budget ne figure dessus.
- [week.js](../world/lib/week.js) fabrique localement un fichier `.ics` au choix de l’utilisateur. Les événements sont privés et transparents pour l’occupation de l’agenda. Aucune invitation, aucun destinataire, aucune synchronisation automatique. Le fichier lui-même est en clair et révèle le lieu, les horaires et le rituel. Un agenda externe peut synchroniser les éléments que son propriétaire importe.
- Vers Connect, seul un thème prédéfini est utilisé pour choisir une suggestion de question. Aucun transfert des horaires et du budget au service communautaire. Le texte est modifiable après authentification. Lire ou préparer un brouillon ne crée pas de publication. Les permissions et la modération restent celles du [pilote privé](profondeur.md). Aucun faux membre ajouté au pilote. Les comptes des tests utilisent une base éphémère séparée.
- Les pages restent statiques et compatibles avec Netlify. Les API du pilote nécessitent encore un serveur privé. Aucun changement de tables Supabase, aucune ouverture publique ni dépense. Un audit de sécurité et d’exploitation reste nécessaire avant d’ouvrir les comptes à grande échelle.

## Vérifications du 19 décembre 2026

| Contrôle | Résultat observé |
| --- | --- |
| Moteur JavaScript avec Node 24.22 | Dates invalides et bissextiles, durées de 23 et 25 h, postes de nuit, coucher après minuit, 770 vérifications de créneaux, choix d’horaires et seuils thermiques réussis |
| Données et soleil avec Python 3.12 | 4 tests réussis. 21 388 observations de Lisbonne recoupées entre deux formats du même producteur. Contrôle de 1 848 événements solaires avec Astral 3.2, le 15 de chaque mois de 2028 pour 77 villes. Écart absolu maximal de 4,46 min sur cet échantillon. Débuts et fins des 924 journées vérifiés avec zoneinfo |
| Parcours de la journée avec Chromium 156 | 8 scénarios réussis, dont comparaison avec et sans worker, graphique, application et annulation de l’horaire, climat, budgets, semaine iCalendar, carte PNG, presse-papiers, confidentialité du carnet, liaison avec Connect et une chronique |
| Décors | 231 ouvertures, les 77 villes en français, anglais et espagnol, contrôle du titre, du cadre, du changement jour et nuit et des erreurs |
| Accessibilité et largeur | 40 états de la journée à 320, 390, 768 et 1 440 px avec axe-core 4.10.3, règles WCAG 2.0 et 2.1 A/AA, aucun signalement sur les états testés. 51 contrôles de mise en page de l’écosystème |
| Autres moteurs | WebKit 26.5 et Firefox 153, chacun sur 390 × 844 en français et 1 024 × 768 en espagnol, 14 écrans par parcours, dont les modales de semaine et de carte |
| Non-régression | 14 tests du monde, 4 des communautés, 3 des trajets miroirs et 5 de contrôle des sources existantes réussis. 237 destinations et 795 parcours de lecture ouverts sans erreur dans le balayage automatisé |
| Globe | Rendu 3D et 2D comparé après rotation, avec worker, sur la page et après échec simulé du transfert de canevas. Écart moyen maximal de 0,463 sur 255 sur la zone contrôlée, sous la tolérance de 3 |

Sur un chargement à froid du pilote local, sans limitation du réseau, la journée a chargé 1 087 368 octets décodés de ressources côté page, un seul profil de relief, aucune requête externe et aucune série quotidienne avant ouverture de l’onglet climat. L’accueil n’a pas chargé les modules de la journée ni ses reliefs.

| Fenêtre Chromium | Paysage prêt | Calendrier annuel visible | Classement de 76 villes après clic |
| --- | ---: | ---: | ---: |
| 1 440 × 900 | 588 ms | 779 ms | 1 335 ms |
| 390 × 844 | 521 ms | 718 ms | 1 308 ms |

Un seul échantillon par taille. Deux tâches de 50 et 54 ms ont été détectées, une par fenêtre. Ces chiffres dépendent du serveur et du poste d’essai. Il reste à observer les performances sur téléphones physiques peu puissants et réseau mobile, le parcours avec lecteur d’écran et l’import des calendriers dans les applications natives. Les tests de fichiers vérifient les données exportées sans appeler un agenda réel.

## Reproduire les contrôles

Lancer le pilote local, puis utiliser Python avec Playwright, Chromium système et les moteurs Playwright installés. Les références et les navigateurs de test ne font pas partie du site. Pour régénérer les observations à partir d’une autre édition de la NOAA, utiliser un cache vide, relire le manifeste et les écarts avant toute adoption. Le cache de relief est celui de la [procédure géographique](profondeur.md).

```sh
node world/tools/test_rhythm.mjs
python3 world/tools/test_day.py -v
python3 world/tools/test_prints.py
python3 world/tools/test_day_layout.py ../sources/axe.js
python3 world/tools/test_engines.py webkit firefox
python3 world/tools/test_load.py
python3 world/tools/test_surface.py
python3 world/tools/test_world.py -v
python3 pilot/test_community.py -v
python3 pilot/test_connect.py -v
python3 world/tools/test_atlas.py
python3 world/tools/test_readers.py
python3 world/tools/test_layout.py ../sources/axe.js
WIGG_CACHE=../research python3 world/tools/test_release.py -v
```

Pour les contrôles externes complets, utiliser Astral 3.2, NumPy et Pillow. Les instantanés distants peuvent évoluer. La commande `daily.py` écrit les agrégats et le manifeste versionnés, la commande `ridges.py` réécrit les silhouettes.

```sh
python3 world/tools/daily.py ../day/metro --fetch
curl -fsSL https://www.ncei.noaa.gov/data/global-historical-climatology-network-daily/access/PO000008535.csv -o ../day/metro/lisbon-access.csv
python3 world/tools/ridges.py ../research
WIGG_DAILY=../day/metro python3 world/tools/test_daily.py -v
```

Les points de restauration sont `346cbd6` pour les données et le temps civil, `f103b8a` pour la première interface, `acd427e` pour les rituels et `646a1c8` pour la semaine d’essai, les marges et le budget.
