# WiggMap · Une planète. Mille vies.

La [nouvelle entrée dans WiggMap](renaissance.md) regroupe les parcours actuels, les résultats des contrôles du 20 décembre 2026 et les points de restauration.

La suite de cette édition, [Une journée ailleurs](journee.md), permet d’essayer un rythme de vie, de protéger un rituel et de comparer les effets d’un changement de logement.

Version de travail du 19 décembre 2026, sur `codex/atlas-connect`. Ce document prend la suite d’[Horizon](horizon.md). La question qui guide cette édition est « Entre deux villes qui m’attirent, qu’est-ce qui changerait vraiment au fil d’une année ? »

## Essayer la version

Depuis la racine du dépôt, avec Python 3.12, lancer le pilote sur l’interface locale. Les contenus compilés sont inclus. Aucun téléchargement de données ni compte externe n’est requis pour explorer.

```sh
mkdir -p -m 700 ../private
python3 pilot/server.py --community-db ../private/community.sqlite3
```

[Accueil](http://localhost:3000/world/?lang=fr) · [Globe](http://localhost:3000/world/?lang=fr&view=globe) · [Carnet](http://localhost:3000/world/?lang=fr&view=saved)

Le chemin de base est `/world/`. Remplacer `lang=fr` par `lang=en` ou `lang=es`. Ajouter `&lite` pour le rendu allégé. Le pilote gère les itinéraires miroirs en mémoire. Sans l’option `--community-db`, les comptes persistants sont désactivés. Le front reste statique et compatible avec Netlify. Sur un hébergement de fichiers seul, les deux API privées manquent. Garder l’accès au serveur de développement privé. En dehors de localhost, les cookies de session requièrent HTTPS.

| Départ | Parcours à essayer |
| --- | --- |
| [Lisbonne](http://localhost:3000/world/?lang=fr&view=place&id=lisbon) | Ouvrir la coupe du relief, déplacer le curseur, passer de la ville au Portugal. Choisir juillet sur le graphique puis suivre cette température. |
| [Un an à 20 °C](http://localhost:3000/world/?lang=fr&view=seasons&m=6&temp=20&band=2) | Alterner distance et précision. Fixer une ville pour un mois. Retirer cette contrainte. Enregistrer et rouvrir le parcours dans le carnet. |
| [Deux villes, 5 000 km au maximum](http://localhost:3000/world/?lang=fr&view=seasons&m=6&temp=20&band=2&pace=pair&limit=5000) | En bas du calendrier, essayer 0 km puis retirer le plafond. Rétablir 5 000 km et choisir « Chiffrer mon année ». |
| [Budget de cette année](http://localhost:3000/world/?lang=fr&view=compare&pace=pair&limit=5000&temp=20&band=2&m=6) | Entrer son revenu net, les postes du foyer et son objectif d’épargne. Adapter le loyer de la deuxième ville et saisir les frais de mobilité annuels. Augmenter les dépenses de 10 % et comparer au maintien dans la ville de janvier. |
| [WiggMatch](http://localhost:3000/world/?lang=fr&view=match) | Choisir le projet, les langues, le secteur et le périmètre administratif. Examiner les éléments qui expliquent la fourchette, pousser une priorité à 4 ou la ramener à 0. |
| [WiggLife](http://localhost:3000/world/?lang=fr&view=compare&id=lisbon&to=kyoto) | Comparer deux à quatre lieux. Tester un choc de dépenses, un plafond de loyer et un changement de catégorie de logement. Exporter le dossier puis l’importer dans une nouvelle fenêtre. |
| [Tokyo](http://localhost:3000/world/?lang=fr&view=reader&story=tokyo) | Lire la note de vérification, relever les montants, ouvrir les indicateurs du Japon. Poursuivre vers Connect ou la [bibliothèque](http://localhost:3000/world/?lang=fr&view=archive). |
| [Connect](http://localhost:3000/world/?lang=fr&view=community&id=lisbon) | Avec deux profils de navigateur de test et des pseudonymes distincts, publier une question, répondre, confirmer l’aide et accepter une conversation. Tester blocage et suppression. Les [trajets miroirs](http://localhost:3000/world/?lang=fr&view=connect&id=lisbon) forment un espace séparé. |
| [WiggGame](http://localhost:3000/world/?lang=fr&view=game) | Jouer au Signal puis à Cinq escales. Après cinq questions, retrouver les lieux au passeport, ouvrir un article ou comparer les deux destinations. |

## Du globe à la vie sur place

La sphère conserve son rendu spatial. Le zoom y est borné. À la sélection, la caméra approche puis laisse la place à une carte locale interactive. Les 237 fenêtres utilisent une projection équirectangulaire autour du repère, avec vecteurs Natural Earth au 1/10 000 000, localités GeoNames et, pour les 77 villes, relief dérivé de 369 tuiles d’altitude Mapzen Terrarium de niveau 9. La coupe ouest–est traverse une fenêtre de 80 km. Elle dépend du point choisi et ne décrit pas toutes les pentes d’une ville. Les routes et frontières sont indicatives. Il manque la cartographie de rue et les conditions réelles de circulation.

Les cartes occupent environ 26 Mio sur disque. Seule la destination ouverte demande sa carte. Les grandes tables historiques sont différées. Un worker utilise OffscreenCanvas pour dessiner, en WebGL 2 ou dans le moteur léger. La page conserve les entrées, la sélection géographique et les libellés. Une seule pose peut attendre le prochain rendu. Si le transfert du canevas ou le contexte échoue, un nouveau canevas reprend sur la page. Les médias et les polices sont locaux.

### Une année à température choisie

Les températures incluent les nuits. WiggMap calcule les moyennes mensuelles à partir de GHCN-M v4 qcu de la NOAA sur 1991–2020. Pour chaque repère, on retient la station admissible la plus proche à 40 km au plus, avec au moins 24 mesures annuelles valides pour chacun des douze mois, sans drapeau de contrôle. 68 villes sur 77 passent ce filtre. Les neuf autres restent consultables. La station, la distance et l’effectif du mois sont accessibles dans l’interface. Ces moyennes historiques peuvent différer du climat du quartier et de la météo future.

- **Moins de kilomètres** conserve chaque mois les villes dans la marge. Si aucune ne convient, le choix se fait parmi les plus proches en température. Une escale épinglée est imposée, même hors marge. Un calcul par programmation dynamique ferme la boucle de décembre à janvier et minimise les kilomètres, puis la somme des écarts absolus.
- **Au plus près des degrés** garde d’abord les plus petits écarts par mois, puis réduit la distance entre ex æquo.
- **Deux villes max.** examine chaque ville seule et toutes les paires avec un seul aller-retour, séjours d’au moins trois mois consécutifs, passage du Nouvel An compris. Le plafond de kilomètres et l’escale épinglée sont contraignants. L’ordre de choix est le nombre maximal de mois dans la marge, puis l’écart moyen minimal, puis la distance minimale. Un plafond nul permet d’explorer l’option sédentaire.

Les calculs emploient des dixièmes de degré et des distances à vol d’oiseau arrondies au kilomètre entre repères. L’ordre des identifiants stabilise les égalités. Une distance ne renseigne ni sur les liaisons disponibles, ni sur le prix du transport, ni sur le droit d’entrée et de séjour.

| Exemple sans escale imposée à 20 °C ± 2 °C | Nombre de villes | Mois dans la marge | Distance avec retour |
| --- | ---: | ---: | ---: |
| Distance minimale dans la marge | 6 | 12 | 13 807 km |
| Melbourne et São Paulo | 2 | 9 | 26 170 km |
| Plafond de 5 000 km, Buenos Aires et São Paulo | 2 | 8 | 3 350 km |

Le dernier résultat donne six mois par ville. Il illustre pourquoi réduire le nombre de déménagements et réduire la distance sont deux décisions distinctes. Les liens ne contiennent que les paramètres du parcours. `m` et `start` vont de 0 à 11. Le carnet garde le dernier parcours enregistré sur cet appareil, recalculé avec l’édition de données disponible à la réouverture.

## Les chiffres et ce qu’ils permettent de conclure

[Le fichier d’observations](../world/data/evidence.json) contient 10 235 observations numériques renseignées, 22 séries nationales, des codes linguistiques et la table climatique distincte. Le schéma 2 sépare la date de collecte, les périodes, l’unité, l’organisme, la méthode, les éventuels drapeaux et l’année commune de comparaison (`basis`). Les cartes globales proposent 12 indicateurs. Une date récente sur une fiche ne remplace jamais un point manquant de la période commune dans un classement.

| Source | Couverture de cette édition | Lecture prudente |
| --- | --- | --- |
| [Banque mondiale, WDI](https://data.worldbank.org/) | 15 séries, principalement 2020–2024. Population et espérance de vie pour 158 destinations en 2024. | La comparaison utilise 2023 pour les dépenses de santé et les particules, 2022 pour l’éducation et les homicides, 2021 pour les renouvelables. Une valeur nationale renseigne sur le contexte d’une ville. |
| [Eurostat, salaires](https://ec.europa.eu/eurostat/databrowser/view/nama_10_fte/default/table?lang=en) | Rémunération annuelle brute ajustée au temps plein, 26 pays en 2024. [Minimum mensuel brut](https://ec.europa.eu/eurostat/databrowser/view/earn_mw_cur/default/table?lang=en), 30 pays au premier semestre 2026. | Deux séries distinctes. Le Portugal illustre l’harmonisation du minimum sur douze mois, avec 920 € × 14 ÷ 12, soit environ 1 073 €. |
| [Eurostat, prix](https://ec.europa.eu/eurostat/databrowser/view/prc_ppp_ind_1/default/table?lang=en) | En 2024, 43 pays pour la consommation des ménages et 41 pour les trois catégories du budget. | Indice national avec UE à 100. Il sert à ajuster une hypothèse déjà fournie. |
| [OCDE](https://www.oecd.org/en/data/indicators/average-annual-wages.html) | Salaire annuel moyen en équivalent temps plein, dollars PPA constants de 2025, 36 pays comparables en 2024. | Ce montant ne donne pas une paie nette en devise locale. |
| [Unicode CLDR](https://github.com/unicode-org/cldr-json/blob/main/cldr-json/cldr-core/supplemental/territoryInfo.json) | Statut officiel ou de fait, version 49. | La pratique locale, les langues de travail et les compétences requises peuvent différer. |
| [NOAA](https://www.ncei.noaa.gov/pub/data/ghcn/v4/) | Stations et effectifs mensuels par ville. | Série calculée pour WiggMap. Le choix de la station et la période introduisent une incertitude. |

Le degré de confiance est communiqué par la provenance, la définition, les effectifs et le type de mesure, dont publication, estimation modélisée ou résultat calculé. Le type est attribué au niveau de la série. Il ne garantit pas la qualité de chaque point. Les chiffres originaux restent accessibles avec leurs réserves. Les montants ambigus et les salaires en conflit sont exclus des calculs de décision.

L’audit de 711 pages et 480 fichiers de détail a laissé [145 divergences salariales](suivi-salaires.csv), dont 144 pays ou territoires et Saint-Domingue. 41 lignes ont désormais au moins un repère annuel officiel. Les définitions, devises et dates ne permettent pas de trancher quelle ancienne valeur mensuelle retenir. Le même principe s’applique au loyer soudanais en conflit. Aucun remplacement en masse. Pour lever un blocage, recueillir le justificatif de période, de population, de commune ou pays, de devise et de traitement des prélèvements, puis faire valider la correction.

### De la recommandation au budget

WiggMatch utilise quinze critères pondérés de 0 à 4. La borne basse est la part du poids actif dont les critères sont satisfaits. La borne haute inclut le poids des données manquantes. La fourchette indique une incertitude de couverture. Elle n’est pas une probabilité de réussite. Les seuils de décision sont visibles dans le détail. Les projets et la composition du foyer orientent la pondération.

Le budget indicatif de WiggMatch applique au panier le rapport des niveaux de prix nationaux. Ceux-ci sont estimés en divisant la PPA de consommation privée par le taux officiel de change, pour la même année. Les mentions sectorielles proviennent des guides. Une mention ne prouve aucune vacance de poste. Le périmètre UE et la sélection de pays vérifiés par la personne servent de filtres. Tout droit individuel doit être confirmé. Les distances côtières et le dénivelé sur la coupe locale sont indicatifs. L’appel aux proches étudie les premiers dimanches des douze mois suivants avec les fuseaux IANA.

WiggLife compare des hypothèses personnelles dans une même devise. Le changement de devise ne convertit pas les nombres. Le revenu principal est net ou diminué du taux effectif saisi par la personne. Les autres revenus sont nets. Un taux manquant empêche un calcul à partir du brut. Les montants particuliers à une destination priment sur la base commune. Le type de logement est partagé et le changer retire les anciens loyers.

- Les huit postes mensuels couvrent logement, alimentation, transports, santé, loisirs, abonnements et charges, école et garde, autres dépenses. Un blanc indique une exclusion et un zéro une hypothèse explicite. Hors saisie particulière, l’option Eurostat ajuste seulement alimentation, transports et loisirs selon le rapport d’indices. Toute absence d’indice laisse la base inchangée et signalée.
- Le solde sous tension retranche du revenu disponible les dépenses augmentées de 0 à 40 %. La trajectoire fixe ajoute à la réserve de départ, après installation, entre 6 et 60 fois ce solde. Les postes vides restent exclus. Le plafond de loyer inverse l’équation en imposant l’objectif d’épargne. Il est arrondi vers le bas. Il n’y a aucune prévision automatique de rendement, change, impôt ou loyer de marché.
- Pour deux lieux de vie, le calcul annuel additionne les douze soldes sous tension de la ville de chaque mois, puis soustrait une fois les frais annuels de mobilité saisis. Y inclure les trajets, les déménagements et les éventuels doubles loyers. Les réserves et frais d’installation des scénarios fixes sont exclus. L’écart est calculé par rapport à douze mois au lieu de janvier. Le plafond de mobilité déduit du solde avant trajets la somme des douze objectifs d’épargne, s’ils sont renseignés. Les champs laissés vides empêchent d’assimiler ce résultat à un budget complet.
- Les saisies financières restent en mémoire. L’export explicite `wigglife/1` crée un fichier JSON **en clair** avec les lieux affichés et les hypothèses fixes. Les frais annuels de mobilité sont temporaires. L’import limite la taille à 32 Kio et contrôle les champs, les bornes, les devises et les lieux. Le carnet, le parcours climatique, la progression de lecture, la liste de vérification et le passeport utilisent le stockage du navigateur.

## Lire, jouer et se rencontrer

Le lecteur intègre 105 chroniques par langue, dont 76 récits urbains, dans les trois langues. Le corpus comprend donc 315 versions. Il ouvre aussi les 480 guides nationaux traduits. Le compilateur reconstruit les fragments avec une liste de balises autorisées et réoriente les liens internes. Les textes et les URL publiques d’origine sont conservés. Une note de vérification et un renvoi au passage visé distinguent les corrections éditoriales de l’archive. La loupe repère des dates et des montants sans certifier les affirmations.

Cinq sujets ont reçu des notes dans les trois langues, sur le visa japonais de nomade numérique, la base salariale portugaise et le seuil espagnol. Le [ministère japonais](https://www.mofa.go.jp/ca/fna/pagewe_000001_00046.html) confirme notamment l’existence d’un séjour de six mois sans prolongation. La base du calcul portugais a été vérifiée auprès de [PORDATA](https://www.pordata.pt/pt/estatisticas/salarios-e-pensoes/salarios/salario-minimo-nacional). Le montant indiqué par [Washington](https://www.exteriores.gob.es/Consulados/washington/en/ServiciosConsulares/Paginas/Consular/Telework-Visa.aspx) reste rattaché à ce consulat. [Londres](https://www.exteriores.gob.es/Consulados/londres/en/ServiciosConsulares/Paginas/Consular/Digital-Nomad-Visa.aspx) indique également 200 % du minimum espagnol. Les situations familiales et les instructions consulaires peuvent varier. Le [registre éditorial](../world/data/editorial.json) identifie les sources consultées. La vérification factuelle du reste du corpus demeure ouverte.

Cinq escales renouvelle ses questions au jour UTC. Températures, prix alimentaires, langues, distance et durée du jour utilisent le même socle que l’atlas. Le premier parcours quotidien terminé rejoint le passeport local. Jusqu’à 365 résultats sont conservés et les sept derniers sont consultables. L’entraînement conserve le premier score. Le Signal reste disponible sur le globe.

Connect propose une question éditoriale du jour, des lectures et des liens locaux dès l’arrivée. Aucune activité fictive ne remplit les lieux vides. Les espaces de ville et de pays séparent leurs publications. Les comptes du pilote permettent un profil, des questions, journaux, échanges de compétences, conseils et propositions de sorties en texte. L’auteur peut reconnaître une réponse utile. La conversation privée demande l’acceptation du destinataire. Une proposition de sortie n’organise ni inscription ni réservation.

### Accès, stockage et modération

Le pilote est destiné à des adultes dans un environnement privé. Le consentement demandé à l’inscription est déclaratif. Les bases SQLite doivent rester hors de la racine servie, répertoire `0700` et fichier `0600`. Les mots de passe de 12 à 128 caractères sont traités avec scrypt et un sel individuel. Le serveur ne conserve qu’une empreinte des jetons. Les cookies `Secure`, `HttpOnly` et `SameSite=Strict` expirent au bout de 24 heures. Les requêtes d’écriture requièrent du JSON, un en-tête spécifique et un contexte de même origine quand le navigateur transmet cette information. La taille est limitée à 4 096 octets. Les essais de connexion et les publications sont limités par processus.

Les profils et textes locaux sont visibles des membres. Les messages sont accessibles aux participants et à l’opérateur du serveur. Aucun chiffrement de bout en bout. Le blocage met fin à la conversation. Des messages signalés peuvent être gardés pour examen. Le retrait d’un compte exige le mot de passe et supprime ses contributions par cascade. Deux signalements distincts masquent une publication en attendant la revue. L’opérateur de confiance consulte la file exclusivement sur le serveur avec `python3 pilot/community.py ../private/community.sqlite3 queue`. Ne pas redistribuer cette sortie, qui peut contenir des messages privés.

| Décision locale | Commande après le chemin de base |
| --- | --- |
| Examiner, rétablir ou masquer un contenu | `queue`, puis `allow ID_NOTE` ou `hide ID_NOTE` |
| Traiter un signalement de profil | `suspend ID_MEMBRE`, `restore ID_MEMBRE` ou `dismiss ID_MEMBRE` |

La suspension ferme les sessions, masque les publications et coupe les conversations. Rétablir l’accès ne recrée pas les conversations. Les trajets miroirs disposent de leur propre session éphémère en mémoire. Aucun compte n’est synchronisé avec Supabase.

**Avant toute ouverture publique**, revoir les droits Supabase et les règles RLS sur une base isolée pour les rôles anonyme, membre, tiers bloqué et modérateur. Établir le traitement des signalements, les durées de conservation, l’effacement effectif, le recours, la récupération de compte et les procédures en cas d’incident. Remplacer le serveur de développement et les compteurs en mémoire par des services adaptés au trafic prévu. Vérifier les sauvegardes et leur restauration. Les médias, l’organisation complète des événements, les profils recruteurs et le dépôt de CV restent à construire. Aucun fichier personnel ne doit être envoyé dans ce pilote.

## Reconstruire les données

Les tables sources et les pages historiques n’ont pas été modifiées pendant cette phase. Les sorties dérivées sont suivies dans Git. Le [manifeste statistique](../world/data/upstream.json), les [entrées géographiques](../world/data/geography.json), les [crédits du relief](../world/data/terrain-credits.txt) et le registre éditorial documentent la provenance. Les archives brutes restent dans un cache externe. Les fournisseurs peuvent réviser une série ou changer de format. Conserver un cache par collecte. Pour vérifier exactement une édition, comparer les empreintes des fichiers bruts. Une extraction ultérieure peut produire des différences légitimes.

Environnement de compilation utilisé avec Python 3.12, curl, Pillow 13.0.0, lxml 6.1.1, NumPy 2.3.5, Shapely 2.1.2 et geonamescache 3.0.2. Les étapes suivantes servent à préparer une nouvelle collecte sur une branche de travail. Les téléchargements cartographiques représentent plusieurs centaines de Mo. Pour réutiliser le cache, retirer l’option `--fetch` des commandes `evidence.py` et `review.py`, puis sauter le téléchargement CSV et le premier appel géographique. Le calcul du relief récupère les tuiles absentes.

```sh
CACHE=../collecte
mkdir -p "$CACHE"
python3 world/tools/audit.py
python3 world/tools/essentials.py
python3 world/tools/library.py
python3 world/tools/evidence.py "$CACHE" --fetch
python3 world/tools/review.py "$CACHE" --fetch
curl -fsSL 'https://api.worldbank.org/v2/en/indicator/SP.POP.TOTL?downloadformat=csv' -o "$CACHE/wbzip"
python3 world/tools/geosources.py "$CACHE" --fetch
python3 world/tools/terrain.py "$CACHE"
python3 world/tools/elevations.py "$CACHE"
python3 world/tools/outdoors.py "$CACHE"
python3 world/tools/geosources.py "$CACHE"
WIGG_CACHE="$CACHE" python3 world/tools/test_release.py -v
git diff --stat
```

Relire les changements d’unités, les drapeaux et les périodes. En cas d’écart, examiner les documents avant de changer les attentes des tests. La commande `review.py` s’arrête si les citations de référence disparaissent. Les tests de concordance comparent deux formats de la Banque mondiale, donc un seul producteur.

## Contrôles effectués

Playwright 1.62.0 sous Linux avec Chromium 156, Firefox 153 et WebKit 26.5. Le serveur du pilote écoute sur le port 3000. Les tests sociaux lancent leurs propres serveurs et profils temporaires. Le script de couverture brute attend le cache précédent. Sans `WIGG_CACHE`, la vérification des fichiers bruts est ignorée. Pour les contrôles d’accessibilité, fournir une copie locale d’axe-core 4.10.3. Aucun de ces outils n’est chargé par les visiteurs.

```sh
python3 world/tools/test_world.py -v
python3 pilot/test_community.py -v
python3 pilot/test_connect.py -v
WIGG_CACHE="$CACHE" python3 world/tools/test_release.py -v
python3 world/tools/test_atlas.py
python3 world/tools/test_readers.py
python3 world/tools/test_layout.py ../sources/axe.js
python3 world/tools/test_engines.py webkit firefox
python3 world/tools/test_surface.py
python3 world/tools/test_load.py
```

| Contrôle | Résultat et périmètre |
| --- | --- |
| Suites d’intégration | 14 tests produit, 4 sur la communauté, 3 sur les miroirs et 5 sur la collecte, tous réussis. Les deux membres des tests sont créés dans une base jetable. |
| Données | Vérification des empreintes des entrées statistiques et éditoriales et des 790 cellules de population sur 158 destinations et cinq ans, y compris les manques. Contrôle du format et des jointures des 237 cartes. |
| Itinéraires | 89 cas de cycles comparés à l’énumération exhaustive. 96 autres cas vérifient le calcul de deux séjours avec distance limite et escale imposée. Tests des 38 températures de −5 à 32 °C et des trois marges. |
| Budget annuel | Avec les valeurs fictives du test, six mois à 1 300 de solde et six à 1 500, moins 1 800,50 de mobilité, donnent 14 999,50. L’écart par rapport aux douze mois à 1 300 est de −600,50. Le test vérifie aussi la hausse de 10 %, les champs blancs et l’absence de montants dans le lien. |
| Fiches | 237 parcours en français à 375 px dans Chromium. Ouverture de la carte, trois onglets et liens internes vérifiés. Aucune anomalie détectée dans ces contrôles. |
| Lecteur | 795 ouvertures, soit 265 par langue, français à 360 px, anglais à 768 px et espagnol à 1 366 px. Texte, largeur, références internes et présence des annotations contrôlés. |
| Présentation et accessibilité | 17 états sur chacun des trois formats et langues, soit 51 vérifications de mise en page. 33 passages d’axe-core sur les règles WCAG 2.0 et 2.1 A/AA sélectionnées, zéro violation détectée dans ces états. Des tests manuels avec lecteurs d’écran restent nécessaires. |
| Autres moteurs | 7 écrans par moteur et par format, Firefox et WebKit, 390 px en français et 1 024 px en espagnol, mode allégé. Recherche, relief, calendrier, plafond, budget, lecture et accès Connect. Les captures ont permis de corriger la disparition de l’image de couverture sur WebKit et un avertissement qui persistait sur l’écran suivant. |
| Rendu | Comparaison du centre de la sphère avant et après cinq rotations au clavier, avec worker, rendu sur la page et refus du transfert. Écart absolu moyen maximal de 0,756 niveau sur 255 dans cet essai Chromium. |

### Fluidité au chargement

Trois démarrages à froid par configuration, en local sans limitation de réseau, sur le même environnement de test. Le rendu 3D de Chromium utilise SwiftShader. Les médianes de la tâche la plus longue du fil principal et du délai de détection du moteur par Playwright sont mesurées en millisecondes. La capture des tâches longues commence à 50 ms.

| Surface | Tâche principale avant → après | Moteur détecté avant → après | Ressources décodées après |
| --- | ---: | ---: | ---: |
| 1 440 px, WebGL 2 | 558 → 68 ms | 1 473 → 1 272 ms | 2 925 828 octets |
| 390 px, moteur léger | 143 → 81 ms | 617 → 687 ms | 1 802 608 octets |

Le rendu déporté libère davantage le fil principal, avec un surcoût médian de 70 ms jusqu’à détection du moteur léger. Aucune requête externe ni chargement des grandes tables historiques sur ces accueils. Les tailles correspondent aux entrées Resource Timing de la page. Ces mesures dépendent de la machine, de la charge et du moteur de rendu. Elles ne prédisent ni le débit en production ni le comportement d’un véritable téléphone. Vérifier aussi les appareils à mémoire limitée, les changements d’orientation et les réseaux instables avant lancement.

## Points de restauration

Le début de cette phase est `d6f03fa`. La copie de référence sur `main` est `1e5c693`. Pour examiner un point isolé sans changer la branche active, utiliser par exemple `git worktree add --detach ../wiggmap-horizon d6f03fa`. Choisir un autre port et une base privée distincte pour tout second serveur.

| Révision | Étape testable |
| --- | --- |
| `373bcbe` | Cartes de proximité, premières séries publiques, lecteur |
| `465ac8c` | Scénarios de foyer et WiggMatch explicable |
| `1ea84ec` | Communautés du pilote privé et modération |
| `2c5f8e1` | Notes éditoriales, séries supplémentaires, Cinq escales |
| `1ab1ead` | Dossiers locaux et accueil allégé |
| `2c1be81` | Calendrier climatique et boucle minimale |
| `742e5ef` | Deux lieux de vie sous contrainte de distance, budget annuel et corrections de lecture |
| `afb530e` | Rendu du globe déporté avec repli et contrôle des images |

Aucune fusion, modification des tables historiques, migration Supabase ni mise en production. La version d’essai reste hors index. Avant d’envisager une bascule, vérifier séparément les droits de diffusion des illustrations, les données litigieuses, les règles de réécriture, les balises canoniques, les langues et le cache PWA sur l’hébergeur cible.
