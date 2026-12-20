# WiggMap · Où se retrouve-t-on ?

La suite de ce travail est documentée dans [Essayer une autre vie](vivre-ailleurs.md). Cette édition ajoute les paysages de rue, les panoramas, le carnet d’essai, le courrier, les arbitrages, un quatrième jeu et le [contrôle de l’affiliation](affiliations-2026-12.md).

Bilan de développement du 20 décembre 2026 sur `codex/atlas-connect`. Base examinée `30dd72e`. La copie de référence sur `main` reste `1e5c693`. Les anciens chemins, leurs métadonnées et les tables d’origine restent accessibles. Le pilote est servi sous `/world/` avec `noindex`. Il ne remplace aucune page indexée.

## Parcours de découverte

Démarrer le [pilote](../pilot/server.py) à la racine du dépôt. Python avec SQLite suffit pour le service local. Les commandes de test requièrent aussi Playwright, ses navigateurs, Chromium système et, selon les scripts, Pillow et axe-core.

```sh
mkdir -p ../private
python3 pilot/server.py --port 3000 --community-db ../private/community.sqlite3
```

| Chemin après `/world/` | À essayer |
| --- | --- |
| `?lang=fr` | Tourner la sphère, changer de paysage, activer le son puis choisir le point Kyoto. |
| `?lang=fr#evening?a=paris&b=kyoto&date=2028-05-01` | Trouver un week-end pour marcher ensemble, garder la carte, télécharger le calendrier puis entrer à Kyoto à la même minute. |
| `?lang=fr&view=globe&id=lisbon&to=buenos-aires&band=mirror&m=0` | Lancer le survol, arrêter le trajet au-dessus de l’Atlantique, changer de mois, examiner les courbes et leurs sources. |
| `?lang=fr&view=place&id=japan&date=2028-06-21` | Changer l’heure de sortie du travail puis comparer les villes. Dans l’installation, déplacer la première paie et regarder le point bas. |
| `?lang=fr&view=game&id=kyoto` | Choisir entre deux images, comprendre la réponse et explorer une escale. |
| `?lang=fr&view=reader&story=kyoto` | Lire les rectifications sur le bus municipal et Koichi Tanaka, suivre les renvois dans l’article. |
| `?lang=fr&view=match` | Modifier une priorité puis examiner les pistes avec un seul compromis connu. |
| `?lang=fr&view=compare&id=lisbon&to=kyoto` | Renseigner ses dépenses et sa cible d’épargne. Chercher le salaire net à négocier et l’avance de trésorerie. |
| `?lang=fr&view=community&id=lisbon` | Changer la langue de la question, la copier ou en faire un brouillon privé. L’indexation des offres d’aide demande un accord spécifique. |

Les interfaces sont disponibles en français, espagnol et anglais via `lang=fr`, `lang=es` et `lang=en`. Le paramètre `&lite` force la Terre allégée. Les entrées `scene=rio` et `scene=fjord` modifient le décor. La carte et l’invitation sont créées dans le navigateur. Aucun contact n’est sollicité par le site.

## Choix de produit

Le premier geste peut être de visiter une ville, de tester une contrainte ou de chercher un moment pour appeler quelqu’un. Un résultat intéressant doit ouvrir une action concrète. On peut ainsi passer de la lumière du soir à un choix de ville, à une question sur les transports, puis à un budget d’installation.

L’accueil associe une Terre calculée à partir des textures créditées dans « Sources et méthode », un avant-plan et trois illustrations panoramiques originales générées avec un outil d’image. Elles évoquent Kyoto, Rio de Janeiro et les Lofoten. Le point norvégien mène au pays. Les lumières et les scènes ne constituent aucune observation météo ou photographique. L’heure locale est calculée via les fuseaux IANA du navigateur. Les ambiances sonores sont synthétisées et démarrent sur demande.

Les trois images `sphere-*.webp` sont des premières vues issues du rendu WebGL, régénérables avec [covers.py](../world/tools/covers.py). Une seule se charge à l’ouverture. Elle reste sous le canevas le temps de son initialisation. La rotation et la sélection se font sur la sphère. Les calques du paysage descendent lors du passage dans un pays. La réduction des animations et le mode léger évitent le vol d’entrée. L’interface de la balade est mise en page immédiatement pour préserver la position des ancres. Les reliefs et les deux dessins attendent l’approche du visiteur. Les modules sociaux ne sont chargés qu’à l’ouverture du parcours correspondant.

### Marcher ensemble

[evening.js](../world/lib/evening.js) utilise le même calendrier que [la journée](journee.md). L’intervalle exploré commence à minuit dans la première ville. Les deux horloges et les deux paysages se rapportent au même instant UTC. Une tranche de cinq minutes est retenue si elle se trouve entièrement entre 8 h et 22 h et dans la lumière solaire estimée pour les deux lieux. Le total est la somme des tranches. La suggestion part du début de la plus longue plage continue. Le changement de date locale et les décalages saisonniers sont recalculés. L’estimation ignore la météo, la topographie de l’horizon, le trajet et les calendriers personnels. L’illustration emploie les silhouettes Mapzen disponibles dans le projet.

La recherche de week-end examine jusqu’à 366 jours à partir du lendemain choisi ou d’aujourd’hui si la date est passée. Les deux dates locales doivent tomber un samedi ou un dimanche. Le fichier privé `.ics` est proposé seulement si 30 minutes consécutives conviennent à partir du curseur. Il ne contient aucun destinataire, aucun identifiant de compte ni aucune alarme. La carte [PNG](../world/lib/invitation.js) de 1 200 × 1 500 pixels affiche les deux villes, la distance à vol d’oiseau et les heures datées. Le lien contient la langue, les villes, la date et la position du curseur. Ouvrir WiggLife transmet la ville de référence à la vue courante, qui la retire ensuite de l’adresse.

## Audit des entrées

Avant intervention, contrôle des vues du pilote aux formats 1 440 × 900 et 390 × 844, français, rendu léger. Retour sur les mêmes parcours après développement et sur les formats supplémentaires. Les hauteurs dépendent des données, du moment et du navigateur. Le nombre de contrôles du relevé initial inclut aussi certains détails repliés. Aucun de ces compteurs ne mesure la satisfaction des visiteurs.

| Vue | Constat et suite donnée |
| --- | --- |
| Accueil | La Terre et les rubriques se disputaient le premier écran. Le paysage et le point actif s’ouvrent sur le même lieu. La balade offre un second geste. |
| Globe | Le globe perd du détail à fort grossissement. Les saisons miroirs et les vols relient les destinations, puis la carte locale et le relief prennent le relais. Les textures restent finies. [Expédition](expedition.md) |
| Traversées | La suite de récits et le parcours quotidien restent accessibles depuis le menu et l’accueil. Les trois premières escales changent par date UTC. |
| Relief | Le tracé d’une coupe et la vue en plan sont conservés. Une maille échantillonnée n’a pas la précision d’une carte de randonnée. |
| Pays et villes | Les données historiques prenaient le pas sur les décisions pratiques. De nouvelles vues traitent la journée et le décalage entre dépenses et paie. [Destinations](destinations.md) |
| Une journée ailleurs | Le parcours se poursuit à l’heure de la balade. Les paysages, la semaine, la lumière annuelle et les projets locaux restent disponibles. |
| Vies parallèles | Les disponibilités horaires et la marche de jour ont des définitions différentes. Le passage entre les deux conserve la paire de villes. |
| Un an à 20 °C | Le calcul d’itinéraire reste disponible. Les normales ne garantissent pas la température d’un futur voyage. |
| WiggMatch | Le premier résultat arrivait tard sur petit écran. Il est désormais visible avant le formulaire. Le lot initial mobile comprend trois villes. Sur le même parcours, la hauteur est passée d’environ 5 150 à 3 054 px. [Choix](choix.md) |
| Comparateur | Le cas d’un budget viable à terme mais impossible au départ est explicité. La page mobile atteint encore 3 779 px sur le scénario testé. Les raccourcis internes restent importants. |
| Communautés | Une question du jour et une proposition d’aide précèdent l’inscription. Les membres et les contributions ne sont jamais simulés. [Entraide](entraide.md) |
| Trajets miroirs | Les fuseaux des deux villes se lisent sur une même réglette. La session du trajet a sa propre suppression. |
| Jeu | Le globe précédait la consigne sur téléphone. Le duel s’ouvre directement sur deux choix, avec deux autres règles de jeu accessibles. [Jeu](jeu.md) |
| Chroniques | Le thème et l’heure du lieu orientent la découverte. La liste complète des récits de villes reste longue sur mobile. |
| Bibliothèque | La hauteur mobile du parcours est passée de 32 307 à 16 648 px. La recherche et les thèmes aident à réduire le périmètre. |
| Lecteur | Les notes documentées accompagnent les passages concernés. La vérification des 795 textes reste partielle. [Registre](verification.md) |
| Emploi | La liste nationale affiche douze résultats supplémentaires à la fois. Les mentions d’un secteur sont des pistes éditoriales. Aucune offre d’emploi ni collecte de CV. |
| Carnet | Les tampons, projets et favoris restent locaux. La recherche initiale fait remonter les favoris. La synchronisation entre appareils reste à étudier. |

## Modèle économique à éprouver

Le premier service payant à tester serait un espace de décision privé partagé par un foyer ou une équipe de mobilité. Un achat financerait le suivi de plusieurs scénarios, les versions datées d’un dossier et la coordination de tâches. La vérification des sources, l’explication des résultats, le jeu et l’entraide resteraient accessibles. Les partenaires ne pourraient ni acheter une position dans WiggMatch ni obtenir les recherches privées d’un candidat.

Avant de construire la facturation, observer avec accord si des binômes choisissent un lieu, retrouvent un scénario et peuvent expliquer une incertitude une semaine plus tard. Pour Connect, mesurer les questions réellement résolues et le délai de réponse. Aucun indicateur d’activité inventé, aucune nouvelle collecte analytique, aucune souscription.

## Lancement

Un pilote de deux communautés bilingues avec correspondants et modérateurs volontaires permettrait de vérifier la valeur des échanges. La publication publique nécessite une revue de sécurité indépendante, un dispositif de modération opérationnel, des procédures de récupération et d’effacement et une politique de confidentialité adaptée aux deux sessions. Le service Python et SQLite est réservé aux essais. Un hébergement statique seul ne fournit pas les comptes ni la messagerie. Les intégrations Supabase de l’ancien site sont intactes et n’ont pas fait l’objet d’une certification de leurs permissions en ligne.

## Recette et preuves

Commandes principales depuis la racine, avec le pilote sur le port 3000. Les fichiers d’axe et les profils de navigateur restent hors dépôt. La variable facultative `WIGG_SHOTS` désigne un dossier extérieur au site pour conserver les captures.

```sh
python3 world/tools/test_tour.py
python3 world/tools/test_departure.py ../sources/axe.js
python3 world/tools/test_film.py ../sources/axe.js
python3 world/tools/test_layout.py ../sources/axe.js
python3 world/tools/test_load.py
python3 world/tools/test_atlas.py
python3 world/tools/test_day.py -v
python3 world/tools/test_world.py -v
python3 world/tools/test_engines.py webkit firefox
python3 -m unittest discover -s pilot -p 'test_*.py' -v
```

| Contrôle | Résultat observé |
| --- | --- |
| [Inventaire](../world/tools/test_tour.py) | 18 vues dans 4 configurations, en français à 1 440 et 390 px, en espagnol à 360 px et en anglais à 768 px. Aucun identifiant dupliqué, débordement horizontal ou défaut détecté par le contrôle simple des libellés de liens et boutons. Les 7 liens locaux distincts trouvés dans ces entrées ont répondu. Les boutons pilotés par JavaScript demandent des tests de parcours séparés. |
| [Accueil et balade](../world/tools/test_departure.py) | Chromium en 1 440, 768, 360 et 320 px. Rotation des trois scènes, ancre, recherche, menu, calendrier, lien partagé, reprise à la même minute, carte PNG, fin de mois et changements d’heure à Paris. Vérification des créneaux par rapport à Python `zoneinfo`. Analyse axe sur menu, balade et carte aux quatre tailles, aucune violation signalée sur ces états. |
| [Mouvements](../world/tools/test_film.py) | Vol, pointeur, interruption, son, relief, perte du contexte, retour, 29 février et passage à WiggLife réussis. Six états complémentaires à chacune des quatre largeurs testées. |
| Moteurs complémentaires | WebKit 26.5 et Firefox 153, 23 écrans par moteur à 390 px en français et à 1 024 px en espagnol, mode léger. Un saut de position observé sur WebKit en arrivant directement aux Traversées a motivé la réservation de l’espace des deux horloges. Le parcours a ensuite réussi. |
| [Mise en page](../world/tools/test_layout.py) | 51 combinaisons de vue et de langue sous Chromium. Pas d’anomalie remontée. Le script applique aussi les règles automatisées WCAG 2.0 et 2.1 A/AA sur un sous-ensemble. |
| [Fiches](../world/tools/test_atlas.py) | 237 destinations françaises à 375 px en mode léger, reliefs, illustrations, cibles de navigation et trois onglets parcourus sans anomalie détectée. Contrôles complémentaires des autres onglets dans [destinations.md](destinations.md). |
| Parcours transversaux | 14 tests d’intégration, 8 tests de journée et 2 tests de décision réussis. La fiche France ne laisse plus de paragraphe vide dans le premier extrait. Les tests de parcours vers les Chroniques et l’emploi ont été rejoués après intégration du module de balade. |
| Données et communauté | 33 empreintes concordantes et 795 textes chargés dans le lecteur. Les rectifications ciblées s’appuient sur les sources du [registre](verification.md). 13 tests du pilote de communication sur des bases et sessions jetables. |

Sur un chargement à froid du pilote local, sans limitation du réseau, le navigateur a reçu 3 143 247 octets décodés de ressources sur ordinateur à 1 440 px et 2 020 027 en mode léger à 390 px. Premier contenu observé à 252 et 212 ms. Le rendu du globe a signalé sa disponibilité à 1 967 et 679 ms. Les deux configurations utilisent un worker. Aucune requête externe, aucune silhouette locale et aucune ancienne table pays chargée à l’arrivée sur l’accueil. Les mesures dépendent de la machine, avec plusieurs tâches longues, jusqu’à 77 ms pour cet échantillon. Le profil de démarrage de 65 requêtes et la réactivité d’un téléphone modeste sur réseau mobile restent à travailler.

Les tests automatisés couvrent des scénarios définis et des tailles émulées. Ils ne valident pas chaque permutation de boutons et de réglages, les liens externes de chaque texte, une conformité WCAG complète, des appareils physiques, la qualité de chaque traduction ou le plaisir de jeu auprès de vrais visiteurs. La crédibilité éditoriale demande encore une revue humaine. Le bilan ne vaut ni audit de sécurité indépendant ni autorisation de mise en production.

## Historique et restauration

Pour retrouver un état complet sans toucher au répertoire courant, utiliser `git worktree add --detach ../wiggmap-avant 30dd72e` ou `git worktree add --detach ../wiggmap-horizon 2d91792`. Les commits intermédiaires isolent les ensembles de changements pour la relecture. Le montage commun et les feuilles de style sont raccordés dans `2d91792`. Les bases privées sont en dehors de Git et ne font pas partie des points de restauration. Sauvegarder la base séparément avant toute migration.
