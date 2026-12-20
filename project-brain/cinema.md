# WiggMap · Du seuil de la boutique au marché de Nishiki

Édition pilote du 20 décembre 2026, sur `codex/atlas-connect`. Le point de retour avant cette phase est `faa3b22`. `39dbce3` réunit les premiers parcours des équipes. `8f12d80` ajoute la projection, les raccords et le jeu enrichi. On peut retrouver ces états dans un répertoire distinct avec `git worktree add --detach ../wiggmap-avant-cinema faa3b22`. Aucun changement de production, de branche principale, de contrat ou de service payant.

## La visite que nous voulons réussir

Une tour derrière des toits de bois attire le regard. Passe le rideau à gauche. Au comptoir, choisis le marché. Sous la verrière, regarde les images tournées par Nesnad le 30 décembre 2022. Reviens les bras chargés de courses. Est-ce que tu aurais choisi ce même logement si tu avais fait le trajet à pied avec deux sacs ?

C’est la question que la visite doit laisser au lecteur. Le dessin sert à imaginer, la prise de vue à observer et le carnet à vérifier ce qu’on peut raisonnablement en déduire.

Depuis la racine du dépôt, `python3 pilot/server.py --bind 127.0.0.1 --port 3000` suffit pour la visite. La partie sociale avec comptes utilise le [pilote isolé](entraide.md) et une base privée hors répertoire servi. Les liens suivants sont locaux. Les mêmes chemins acceptent `lang=en` et `lang=es`.

1. [Partir de la Terre](http://localhost:3000/world/?lang=fr&view=globe&id=kyoto&pose=flyin). La descente traverse le pays, la ville et son relief. Elle est interruptible et propose une progression par étapes en mode réduit. La dernière coupe fait entrer dans le décor illustré. Les vues géographiques et le seuil du commerce ne constituent pas une trajectoire métrique continue.
2. [Entrer à Higashiyama](http://localhost:3000/world/?lang=fr&view=place&id=kyoto&scene=street). Glisser pour recadrer, zoomer ou choisir un point. Flèches gauche et droite pour changer de vue, plus et moins pour le zoom, Échap pour revenir. Le plein cadre montre les bords de l’image, y compris sur téléphone. La bande-son facultative est une création musicale.
3. [Revoir Yasaka-dōri en 2019](http://localhost:3000/world/?lang=fr&view=place&id=kyoto&scene=street&stand=0&doc=yasaka). Faire glisser « Comparer les deux vues ». La photo et l’illustration ont le même sujet, des perspectives différentes et aucune correspondance géométrique garantie.
4. [Explorer la Katsura à 360°](http://localhost:3000/world/?lang=fr&view=place&id=kyoto&scene=street&stand=5&doc=katsura). La vue sphérique est une photographie datée. Lancer « Kyoto en cinq plans » pour parcourir cinq archives muettes en 43 secondes. Une interruption conserve les commandes du lecteur natif. Le visionnage de la suite est volontaire.
5. [Rejoindre Ipanema](http://localhost:3000/world/?lang=fr&view=place&id=rio-de-janeiro&scene=street). Sur la plage, le film d’Arpoador donne un autre point de vue. Ouvrir le carnet et choisir le métro. La [chronique de Rio](http://localhost:3000/world/?lang=fr&view=reader&story=rio-de-janeiro) invite à choisir entre deux sorties réelles de General Osório.
6. [Vivre une journée à Bangkok](http://localhost:3000/world/?lang=fr&view=place&id=bangkok&scene=trial). Sept profils, cinq décisions et une heure à répartir. Les détours sont un choix d’écriture, sans valeur de temps de transport mesuré. Les choix sont modifiables. Le bilan se télécharge à la demande. Le calculateur est séparé. À Kyoto et Rio, une archive peut s’ouvrir sans faire perdre la décision en cours.

## Ce que l’audit a fait changer

| Observation dans le pilote précédent | Décision |
| --- | --- |
| Les deux rues offraient de la liberté de mouvement. Les silhouettes, ombres et façades perdaient leur crédibilité en approchant. Le viseur, le joystick et quatre points numérotés occupaient une partie importante du téléphone. | Retirer ce moteur de l’expérience publique du pilote. Garder les anciennes sources et leurs essais pour reproduire la comparaison. Employer dix vues composées à hauteur humaine, six à Kyoto et quatre à Rio, avec des entrées explicites et des archives. |
| Le choix d’une ville ouvrait trop vite un formulaire, un calendrier ou un horaire solaire. | Le globe propose d’entrer, de découvrir un pays ou de parcourir les villes. Les visites, favoris et 18 indicateurs nationaux sont des couches explicites. Le soleil reste un réglage secondaire. |
| Une journée d’essai pouvait se résumer à saisir des montants. Le budget vide colorait déjà les douze mois en vert. | À Kyoto, Rio et Bangkok, la journée part des choix. La comparaison commence par des repères dont le périmètre est précisé. Les mois restent sans résultat tant que les hypothèses obligatoires manquent. |
| La phrase sur la mer, le climat et le travail perdait des contraintes. Une réponse unique dissimulait les compromis. | [WiggMatch](choix.md) sépare préférences modifiables, points non compris et inconnues. L’analyse suit des règles trilingues locales. Une nationalité ne démontre ni langue parlée ni droit d’installation. |
| Les jeux horaires demandaient de comprendre le calcul avant de pouvoir jouer. | [Hors champ](http://localhost:3000/world/?lang=fr&view=game) commence par un détail à retrouver dans une image. Trois villes, quinze détails et neuf questions documentées. Le passeport et le lien de défi sont indépendants. Le catalogue reste fini. |
| Un classement photographique de Rio sans preuve se répétait dans le lecteur. Les récits locaux manquaient de contexte. | Réécrire trois chroniques, retirer les superlatifs ciblés du lecteur, contrôler les autres textes avec un [inventaire reproductible](verification.md). Ne jamais remplir les conversations vides avec des profils inventés. |

## Quatre images comparées dans le navigateur

| Support essayé | Ce qu’on peut y faire | Coût et limite | Choix |
| --- | --- | --- | --- |
| Décor WebGL antérieur | Marcher et tourner librement | Géométrie et textures à recréer dans chaque quartier. Les formes restent visibles, notamment sur les arbres et les toits. | Garder le globe 3D et le relief. Écarter l’ancien décor des parcours actifs. |
| Plan illustré en WebP avec points d’entrée | Recadrer, franchir un seuil, ouvrir une note, changer de scène | Les images principales de promenade pèsent entre 350 et 495 ko chacune. Toute scène et toute personne sont fictives. Un zoom ne révèle pas l’arrière d’un objet. | Monter les scènes à la demande et les identifier comme générées, toute définition d’écran confondue. |
| Photo sphérique 4 096 × 2 048 | Tourner la tête et ajuster la focale à Arashiyama | 1,10 Mo sur disque. Un seul point de vue. Environ 32 Mio pour le seul tampon de pixels source, avec une pointe supérieure au décodage. | Projection rectilinéaire au processeur, sans WebGL. Moins de pixels en mouvement, rendu détaillé à l’arrêt. Aucune boucle de rendu au repos. |
| Plan réel en MP4 et photographie de terrain | Observer le mouvement, suspendre, comparer une image datée avec le décor | Les 11 documents et affiches occupent 18,16 Mo, chargés à la demande. Le droit d’auteur et les droits des personnes demandent des contrôles distincts. | Héberger les copies autorisées, citer l’œuvre, ses modifications, la licence et la date. Lecture sans son. |

La ville produite avec la 3D précédente, la promenade illustrée, la vue sphérique et les archives ont été vues dans le navigateur. Les pistes ci-dessous ont fait l’objet d’une étude documentaire. Elles n’ont pas été reconstruites ni chronométrées sur Kyoto.

- **Photogrammétrie**. Des prises de vues recouvrantes et calibrables permettraient d’observer le volume d’une pièce ou d’une cour. Une rue avec passants et reflets complique le raccord entre images. [COLMAP](https://github.com/colmap/colmap/blob/main/LICENSE) utilise une licence BSD pour sa bibliothèque, avec vérification distincte des dépendances. Aucun relevé exploitable de la rue avec ces droits n’a été obtenu.
- **Gaussian splatting**. Une séquence multivue permettrait une parallaxe plus riche autour d’un seuil. Elle suppose une acquisition autorisée, du calcul pour préparer le modèle, un budget de mémoire graphique et une solution de repli. La [licence du code de référence](https://github.com/graphdeco-inria/gaussian-splatting/blob/main/LICENSE.md) réserve la version examinée à la recherche non commerciale. D’autres implémentations comme [gsplat](https://github.com/nerfstudio-project/gsplat/blob/main/LICENSE) sont sous Apache 2.0. Cette licence ne couvre pas les lieux, les captures ni tous les composants d’une chaîne de diffusion.
- **Diffusion en direct et vues de rue**. Les pages touristiques de Kyoto et de Copacabana sont accessibles chez leurs éditeurs. Aucune autorisation distincte de rediffusion dans le pilote n’a été établie. La vue de Copacabana ne montre pas Ipanema. Consulter les [conditions et solutions étudiées](fenetres.md). Les vraies images intégrées sont les [archives documentaires](documents-visuels.md), avec leurs crédits, dates et limites. Aucun appel vers un diffuseur à l’ouverture du lecteur.

## Ajouter une ville sans multiplier les lecteurs

1. **Édition**. Choisir une question locale, vérifier les sources primaires, noter leur date, leur périmètre et leur licence. Prévoir la lecture, les hypothèses, les actions et les textes alternatifs dans les trois langues. Le premier niveau peut rester une fiche documentée ou, comme Bangkok, un récit interactif. Les seuils de publication sont des choix éditoriaux internes.
2. **Parcours**. Déclarer la ville dans [street-places.js](../world/lib/street-places.js), ses cadrages et points d’entrée normalisés dans [film-journey.js](../world/lib/film-journey.js), ses notes, droits, liens vers la ville et sources dans les fichiers de quartier. Les coordonnées désignent un point sur un dessin. L’ancien jeu de caméras 3D est isolé dans `legacy-cameras.js` et ses outils d’essai. Un ancien lien de rue conserve une station valide et perd son cadrage 3D fictif.
3. **Prises de vue**. Conserver la fiche originale de chaque document, une preuve de version, les transformations et les conditions de réemploi. Ne pas télécharger automatiquement les images de rue d’une plateforme tierce. Ajouter la référence au [registre](documents-visuels.md), le fichier local et le manifeste dans [documentary.js](../world/lib/documentary.js). Un montage est facultatif. Le lecteur trouve le panorama, les commandes vidéo et les comparaisons autorisées à partir de ces données.
4. **Vie locale**. Décrire ce qui change avec le métier ou le foyer, même sans montant disponible. Séparer références datées et hypothèses personnelles. Le [comparateur](comparateur.md) propose des transports documentés pour Kyoto, Rio, Lisbonne et Paris. La couverture actuelle ne suffit pas à chiffrer un loyer au niveau d’une rue. Les [lectures croisées des mardis](entraide.md) ne deviennent possibles qu’après publication de récits autorisés et modérés.
5. **Recette**. Vérifier les points au clavier et au toucher, la version sans WebGL, le retour arrière, les sources et le libellé de la scène. Valider les licences à nouveau avant exposition publique. Le lecteur et les composants sont réutilisables. L’écriture, la préparation des fichiers et la validation locale restent humaines.

## Vérifications et limites

Échantillons à froid du pilote local dans Chromium, sans bridage du réseau. Les octets sont les tailles de ressources décodées rapportées par l’API de performance du navigateur, hors document principal. Les délais mesurent un état applicatif observable, sans prétendre au chargement complet d’un site distant.

| Mesure locale | Volume | État observé |
| --- | ---: | --- |
| Accueil, 1 440 × 900, rendu 3D logiciel | 3,73 Mo | Globe initialisé à 1 616 ms, deux tâches de 50 et 89 ms |
| Accueil, 390 × 844, option `lite` | 2,61 Mo | Globe 2D initialisé à 672 ms |
| Kyoto en accès direct, 1 366 × 768, sans WebGL | 2,00 Mo | Décor décodé à 995 ms |
| Kyoto en accès direct, 390 × 844, sans WebGL, processeur ralenti ×4 | 2,00 Mo | Décor décodé à 1 174 ms |

Les deux grandes images sous le globe ont été remplacées au chargement par des vignettes jusqu’à l’approche du lecteur. Environ 724 ko ont été retirés de la première visite. La rue initiale requiert 437 594 octets de visuels de cinéma dont les vignettes. Aucune archive ni requête tierce observée avant l’ouverture de la galerie. En mode normal, l’illustration suivante peut être anticipée après 1,6 seconde. Les modes économique et `lite` l’évitent.

Sur la photo sphérique, les écritures effectives du canevas pendant 2,4 secondes de rotation au clavier ont atteint 60 par seconde sur le premier profil de rue et 33 sur le second. Le test vérifie aussi l’arrêt du dessin au repos. Il ne mesure ni les images finalement présentées par le matériel, ni l’autonomie de batterie. Aucun essai physique sur Chromebook ou téléphone. Les appareils virtuels et le bridage CPU ne reproduisent pas une pression mémoire réelle.

### Parcours rejoués

- Les [tests de projection](../world/tools/test_projection.py) et [de visite](../world/tools/test_walking.py) passent dans Chromium, y compris les cinq plans enchaînés, la lecture manuelle, les fonctions de partage, le curseur, les changements de pixels à 360°, les vues des deux villes et la reprise d’une image interrompue. Le test du montage avance près de chaque fin de plan pour vérifier les raccords. Le [serveur de films](../pilot/test_documentary.py) a réussi les contrôles de plages HTTP, de décodage, d’attribution et de durée.
- Les [centres des commandes](../world/tools/test_street_targets.py) ont été contrôlés sur 270 dispositions, dix scènes, trois langues et neuf dimensions de 320 × 568 à 1 280 × 720, paysage compris. Un chevauchement en anglais a été corrigé. Les contrôles de mise en page couvrent également 17 écrans dans les trois langues. La vérification des 237 fiches à 375 px n’a signalé aucune erreur de parcours.
- La visite de référence sur 390, 1 024 et 320 px a été parcourue avec Chromium, WebKit et Firefox. La dernière passe d’intégration de la projection et des six vidéos porte sur Chromium. Les contrôles axe-core WCAG 2.0 et 2.1 A/AA sur les états explorés de la visite, du jeu, de la journée, de la comparaison, du lecteur et du pilote social complètent les essais clavier. Ils ne valent pas certification d’accessibilité ou essai avec lecteur d’écran.
- [Une heure à toi](../world/tools/test_lived.py) a été rejouée sur les trois villes. Les trois parcours de référence laissent respectivement 30, 0 et 60 minutes pour la soirée. La comparaison d’un budget vide, la reprise de revenus, les titres de transport et les changements de devise font partie des [tests du comparateur](../world/tools/test_compare.py).
- WiggMatch a été essayé avec la demande longue sur le littoral et l’emploi dans les trois langues. [Hors champ](../world/tools/test_frames.py) couvre les erreurs, les indices, le clavier, le rechargement, les tampons et la réouverture d’une partie partagée. Le contrôle de rotation reprend soixante dates. Aucune donnée privée n’est nécessaire pour un défi.
- Les 795 routes du lecteur ont été parcourues. L’audit de vocabulaire retrouve 24 occurrences de la famille « le plus photographié » dans les originaux historiques. Les modifications portent sur le lecteur du pilote. Les affirmations historiques, dates et chiffres de toute la bibliothèque restent à vérifier individuellement. Les 41 empreintes du lot de références ont été reproduites. Les trois nouvelles éditions et leurs sources sont détaillées dans [Vérification](verification.md).
- Les 18 tests du pilote de récit, de communauté, d’échange et de correspondance utilisent des bases temporaires isolées. Les garanties, retraits, accords, limites de conservation et tâches d’exploitation restent détaillés dans [Entraide](entraide.md). Aucune migration Supabase ou ouverture publique. Les photos et vidéos envoyées par les membres nécessiteraient leur propre chaîne de consentement, de retrait de métadonnées et de modération.

### Reproduire les contrôles principaux

Dans un second terminal à la racine du dépôt, avec Playwright Python, Chromium sur le PATH et le pilote sur le port 3000. Fournir en option un chemin local vers axe-core aux scripts qui l’acceptent. Les navigateurs Firefox et WebKit de Playwright sont nécessaires uniquement pour la commande qui les mentionne.

```sh
python3 pilot/test_documentary.py
python3 world/tools/test_projection.py
python3 world/tools/test_walking.py
python3 world/tools/test_street_targets.py
python3 world/tools/test_flyin.py
python3 world/tools/test_doors.py chromium webkit firefox
python3 world/tools/test_cinema_load.py
python3 world/tools/test_load.py
python3 world/tools/test_lived.py
python3 world/tools/test_frames.py
node world/tools/test_life_query.mjs
python3 world/tools/test_destinations.py
python3 world/tools/test_compare.py
python3 world/tools/check_editions.py
python3 pilot/test_tuesday.py
```

## Décision pour la suite

Tester d’abord si un visiteur qui vient pour le paysage repart avec une question utile, un quartier sauvegardé ou une comparaison qu’il veut reprendre. Le demander lors de tests consentis. Ne collecter ni budget, ni origine, ni conversation pour mesurer la curiosité. Le prochain essai visuel pertinent serait un seul vrai seuil photographié depuis les deux côtés avec accord du lieu, caméra à hauteur constante et vérification du cadrage. Comparer ce passage au montage actuel sur téléphone avant de financer un relevé volumétrique.

Un dossier de mobilité maintenu à jour ou une offre professionnelle de préparation au départ peut se facturer indépendamment du classement des lieux. Donner priorité aux sources publiques, à la portabilité des choix et aux droits des contributeurs. Une commission éventuelle ne détermine ni la recommandation ni le contenu du récit. Le [contrôle de l’affiliation](affiliations-2026-12.md) décrit les limites d’une vérification depuis les liens publics.
