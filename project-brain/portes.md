# Du globe à la rue · 20 décembre 2026

> Archive du prototype 3D `faa3b22`. Le [pilote cinéma](cinema.md) le remplace sur les mêmes adresses. Les anciennes commandes de déplacement et les vues 3D exportées décrites ici sont historiques.

**Une planète. Mille vies. Laquelle est la tienne ?**

Le test décisif est le retour des courses. En voyant la pente dans le paysage, est-ce que je pense à l’escalier qui me séparerait de chez moi avec deux sacs à porter ? À Higashiyama, le carnet propose de mesurer ce trajet sur place. À Ipanema, il propose de revenir le mardi sur le front de mer que l’on a aimé un dimanche. La promenade doit faire naître une question que le voyageur peut résoudre.

## Visite de quatre minutes

Depuis la racine du dépôt, servir la branche avec le [pilote local](vivre-ailleurs.md). Pour une visite sans comptes, `python3 pilot/server.py --bind 127.0.0.1 --port 3000` suffit. Pour le pilote social, utiliser une base dédiée dans un répertoire privé hors de l’arborescence servie. `lang=fr`, `lang=en` et `lang=es` sélectionnent la langue.

1. [Entrer à Kyoto](http://localhost:3000/world/?lang=fr) et suivre le globe, le Japon, le relief puis l’horizon. Arrêter la descente pour explorer la barre de progression ou choisir Aller dans la rue. Avec réduction des animations, le bouton de lecture avance d’une étape.
2. [Marcher à Higashiyama](http://localhost:3000/world/?lang=fr&view=place&id=kyoto&scene=street). Avancer avec les flèches ou le disque tactile, faire glisser le décor pour tourner la tête. Page précédente et Page suivante orientent le regard en hauteur. À la porte de droite, regarder dans la pièce ou choisir 02. Passer à la nuit et ouvrir Habiter ici. Les quatre numéros donnent accès aux mêmes étapes sans déplacement précis.
3. [Gagner la plage d’Ipanema](http://localhost:3000/world/?lang=fr&view=place&id=rio-de-janeiro&scene=street) depuis le carnet. Essayer de rejoindre la plage en contournant le kiosque. Voir la ville réelle donne l’heure de Rio et permet d’ouvrir les sources des diffuseurs dans un autre onglet. La caméra est à Copacabana South. Les photographies d’Ipanema sont proposées séparément.
4. Essayer l’icône de partage. Le JPG vertical 1 080 × 1 350 est calculé dans le navigateur à partir de la vue recadrée, sans les commandes. Son pied indique « Promenade illustrée ». Copier ma vue 3D produit une URL limitée à la langue, au décor, au point de vue et à la lumière. Le fragment `#shot` contient une paire de coordonnées fictives et deux angles, sans position réelle, identité, budget ni ancienne requête. Le cadrage varie avec l’écran. Un fragment invalide ou un obstacle ramène à la station. En mode léger, le lien ouvre la station et sa lumière.
5. [Résoudre une enquête à pied](http://localhost:3000/world/?lang=fr&view=game&challenge=mystery.2026-12-20_rwalk1). Déduire la ville des indices, revenir aux trois réponses et retrouver le décor après la révélation. [Jeu quotidien et passeport](jeu.md).
6. [Imaginer une autre vie](http://localhost:3000/world/?lang=fr&view=match). Essayer « Je télétravaille au bord de la mer, je parle espagnol. » Modifier un critère, inspecter une ville, comparer deux sélections dans Et nous ? [Fonctionnement des critères et données manquantes](choix.md).
7. [Raconter son mardi](http://localhost:3000/world/?lang=fr&view=community&id=kyoto&topic=tuesday). Écrire les trois scènes sans compte et les exporter. Le partage du lien ouvre un carnet vierge. L’envoi à la communauté suit un parcours distinct avec consentement, examen humain puis conversation sur double accord. [Exploitation du pilote et retrait](entraide.md).

Les outils d’appel et de calendrier restent accessibles depuis Plus et à la demande. Les favoris locaux de Mon monde ramènent directement aux deux quartiers.

## Ce que montre réellement l’écran

| Couche | Origine et limite |
|---|---|
| Terre et pays | Globe interactif et fonds locaux du projet. Les photomontages d’accueil sont des illustrations générées. |
| Survol | Atlas Natural Earth, relief Mapzen Terrarium de 80 km de côté, hauteurs amplifiées et projection de l’horizon. Le raccord des échelles est cinématographique. [Méthode](expedition.md) |
| Marche | Deux espaces 3D artistiques bornés, créés par code dans `world/lib/walk-mesh.js`. Les rues, distances, façades, objets, éclairages, intérieur et musique de synthèse sont des compositions. Aucun relevé architectural, enregistrement sur place ou tracé GPS. Les décors ne permettent pas de s’orienter sur le terrain. |
| Réel | Les 14 adresses externes des fenêtres ont répondu lors du contrôle. Caméras et météo chez les éditeurs sur action explicite. Ni lecture continue vérifiée ni autorisation de rediffusion acquise. [Droits, opérateurs, solutions géographiques examinées](fenetres.md) |
| Décision | Les six carnets renvoient à dix sources locales. Le loyer, le dépôt, le trajet et les courses dans la journée d’essai sont des hypothèses personnelles. Aucune base de prix au niveau de la rue. Les statistiques nationales gardent leur portée nationale. [Carnets et limites](destinations.md) |

## Construire une ville de plus

Une destination peut ouvrir à chaque niveau si elle dispose des éléments nécessaires. Les niveaux supérieurs sont optionnels.

- **Fiche et mise en situation.** Partir d’un identifiant stable du catalogue, rattachement au pays, coordonnées et fuseau IANA. Vérifier chaque série, type de mesure, date, devise et champ géographique. Signaler les inconnues. Refuser les duplications d’articles vides. Les 160 pays et 77 villes du catalogue initial restent disponibles.
- **Horizon.** Vérifier les droits et la résolution de l’extrait, les grilles de terrain, les transformations géographiques et le cap. Fournir l’attribution. Séparer observations et lumière simulée.
- **Quartier documenté.** Choisir une question de la vie quotidienne. Livrer trois textes par quartier en trois langues avec un dossier de sources, des dates et des passages contrôlables. Associer les liens publics pertinents. Faire vérifier le dossier par une personne du lieu avant diffusion large. Les contenus de membres restent séparés de la rédaction.
- **Promenade.** `street-places.js` expose les villes accessibles, le cadrage de leurs quatre stations et l’image de couverture. Fiches, lecteur, journal, recherche, globe et jeu consultent ce registre. Ajouter la géométrie, les limites de marche, les points d’intérêt, les textes et le thème du nouveau lieu. Générer ses vues de secours avec `world/tools/walk_stills.py` et tester la continuité au sol avec `world/tools/test_walk_mesh.mjs`. L’outillage et les variantes de matériaux distinguent encore explicitement les deux décors. Pour une troisième famille architecturale, extraire une fabrique de géométrie et une palette par identifiant de scène. L’inscription au catalogue seule ne fabrique pas une rue.
- **Passage à l’échelle.** Les contrôles de fichiers, coordonnées, traductions, disponibilité des ressources et liens entre pages peuvent être automatisés. Garder la création visuelle, la vérification sémantique, la gestion des droits, les témoignages et les décisions de modération sous responsabilité humaine. Pour le prochain lot, privilégier les destinations retenues par les visiteurs volontaires et celles où un correspondant peut relire les contenus. Évaluer le coût complet par dossier révisé avant de multiplier les promenades.

## Exécution et performances

Le module de marche est importé à la demande. Un worker construit la géométrie et transfère les tableaux de sommets et d’indices. La carte d’ombres est recalculée quand change la lumière. La résolution baisse pendant le mouvement et le rendu s’arrête au repos. Deux maillages de 51 599 et 40 427 triangles, 32 vues WebP de secours, environ 3,75 Mo pour la totalité des vues. Une entrée directe demande une seule vue initiale. La version légère garde les quatre angles et les quatre lumières de chaque quartier. Elle s’active avec `&lite`, l’économie de données, l’absence ou la perte de WebGL 2 ou depuis l’aide de la promenade. [Kyoto léger](http://localhost:3000/world/?lang=fr&view=place&id=kyoto&scene=street&lite).

Dans Chromium avec SwiftShader sur la machine de test à deux processeurs logiques disponibles, la prépasse de profondeur n’apportait pas un bénéfice constant. Le choix retenu simplifie les matériaux pendant le déplacement logiciel et rétablit les détails à l’arrêt. À 370 × 234, sur deux séries de six images après chauffe avec lecture bloquante d’un pixel, les médianes de rendu ont évolué de 223 et 230,5 ms à 86,5 et 85,5 ms pour Kyoto, de 122 et 120 ms à 30 et 30,5 ms pour Rio. Ces mesures isolent le coût de dessin. La marche à Kyoto reste saccadée sur cette machine sans accélération. Aucun engagement de cadence sur téléphone.

Au chargement local de l’accueil, une mesure Chromium sans limitation réseau donne 396 ms jusqu’au premier contenu et 1 622 ms jusqu’au signal du globe 3D en 1 440 px. En 390 px léger, 316 et 818 ms. Aucun appel vers un domaine externe dans ces chargements. Le temps de disponibilité d’un moteur ne mesure pas à lui seul la qualité perçue.

## Recette et points de restauration

Le serveur doit être accessible sur le port 3000. Les contrôles axe utilisent une copie locale d’axe-core fournie au script. Les rapports de test, caches et captures restent hors du dépôt.

| Contrôles | Résultats |
|---|---|
| `test_tour.py`, `test_layout.py`, `test_world.py` | 18 entrées sur quatre configurations, 51 états de mise en page, 14 tests d’intégration. |
| `test_street.py`, `test_departure.py`, `test_engines.py` | Retours, trois paysages et transitions sur quatre formats Chromium. Parcours complémentaires de 26 écrans sur WebKit et Firefox en 390 et 1 024 px. |
| `test_doors.py` | Descente manuelle, intérieur, mardi, phrase, jeu et changement d’orientation dans Chromium, WebKit et Firefox sur 390, 1 024 et 320 px. WebKit et Firefox en mode léger. |
| `test_flyin.py`, `test_walking.py`, `test_walk_mesh.mjs` | Arrivées, étapes, retour, clavier, pointeur, tactile émulé, partage de la vue, JPG, perte provoquée de WebGL et 32 vues de secours. Les huit stations sont accessibles depuis le départ par un chemin au sol à pas de 25 cm. |
| `test_street_notes.py`, `test_city_window.py`, `check_street.py` | 18 états de lecture, six fenêtres et dix pages sources vérifiées sur les copies obtenues. |
| `test_life_query.mjs`, `test_life_search.py`, `test_mystery.py` | Vocabulaire, devise, contraintes, partage, choix communs, 366 tirages de 2028 dans les trois langues, 68 villes et deux enquêtes à pied. |
| `python -m unittest discover -s pilot -p 'test_*.py'` | 21 tests réussis sur bases isolées, dont quatre pour les récits du mardi. Une équipe de modération, un audit de sécurité de production et une migration validée restent nécessaires avant ouverture publique. |
| `test_readers.py`, `review.py`, `verify_archive.py`, `test_release.py` | 795 lectures contrôlées après correction du registre de Rio. 41 empreintes vérifiées, compilation reproductible depuis le cache, cinq contrôles de données réussis. |

Axe-core n’a signalé aucune violation des règles WCAG 2.0 et 2.1 A/AA ciblées sur les états contrôlés des nouveaux parcours. Les essais ne couvrent pas de téléphone physique ni de lecteur d’écran. Le contrôle automatisé des 795 lectures ne certifie pas leurs affirmations. Les divergences numériques restent des pistes de relecture, dont 145 écarts salariaux du catalogue initial. [Détails de l’audit](verification.md).

Points de restauration dans `codex/atlas-connect` — avant cette étape `67e9ee1`, modération `c420714`, correction du métro de Rio `dd03dde`, intégration `38cd9a8`. La version d’origine reste dans `main` à `1e5c693`. La prévisualisation est privée, en `noindex` sous `/world/`.

## Mesurer l’intérêt avant d’investir

Le premier signal à chercher est le passage volontaire du décor à une action utile, par exemple retenir un lieu et préparer une visite, puis revenir avec une réponse. Proposer des sessions de test consenties avec deux groupes, curieux et personnes ayant un projet réel. Observer qui peut décrire un obstacle découvert et une prochaine vérification. Vérifier que chacun distingue le décor du direct. Aucun suivi ajouté.

Le JPG vertical, le défi reproductible et le carnet vierge donnent trois occasions de partager sans publier une situation financière ou le récit de quelqu’un. Après validation, des pages publiques de quartier en trois langues, datées et relues, pourront accompagner les URL historiques. L’accès à l’exploration et la lecture des sources devraient rester gratuits. Tester ensuite la valeur d’un dossier de mobilité maintenu pour les employeurs, sur demande de la personne concernée. Exclure la vente de données personnelles et tout paiement pour relever une destination dans les recommandations.
