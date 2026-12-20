# WiggGame, les cinq escales

> Le [pilote cinéma](cinema.md) ouvre désormais [Hors champ](http://localhost:3000/world/?view=game&lang=fr). [Face à face](http://localhost:3000/world/?view=game&lang=fr&challenge=five) et les expériences historiques restent accessibles dans les autres jeux.

## Parcours à essayer

Le premier parcours sur ordinateur et mobile montrait une difficulté de compréhension. On arrivait devant un globe, alors que le jeu demandait de déduire une position à partir d’une illustration et d’indices. Sur petit écran, la consigne arrivait après le globe et la scène. Les cinq comparaisons étaient cachées dans une fenêtre secondaire.

- [Face à face](http://localhost:3000/world/?view=game&lang=fr&challenge=five) commence par une question et deux images cliquables. Après chaque réponse, lire les deux valeurs, ouvrir la méthode, continuer ou partir explorer la ville. La dernière manche permet de reprendre la date du jeu dans WiggLife. À la fin du parcours, choisir une des cinq escales pour y passer une journée.
- [Depuis Kyoto](http://localhost:3000/world/?view=game&lang=fr&id=kyoto&challenge=five) ouvre une variante. L’itinéraire commence par un duel de proximité depuis le repère choisi. Pour les pays, le départ est le point de l’atlas, sans calcul aux frontières.
- [Carte mystère](http://localhost:3000/world/?view=game&lang=fr&challenge=post) demande de retrouver la ville d’origine d’une carte partiellement masquée. Une erreur élimine la réponse et découvre une partie de l’illustration avec un indice. Les indices peuvent aussi être demandés librement. Les quatre villes sont de pays différents, sans langue nationale commune dans la classification, et séparées d’au moins quatre degrés de latitude. L’enquête peut se résoudre à partir des informations écrites.
- [Signal](http://localhost:3000/world/?view=game&lang=fr&challenge=signal) garde le jeu sur globe et sa recherche au clavier. Le but est de s’approcher à 350 km ou moins en cinq essais. Les anciens liens directs de Signal avec la date dans `challenge` restent valables.

## Ce qui départage les réponses

Les règles sont isolées dans [game-rules.js](../world/lib/game-rules.js). Les valeurs viennent du [fichier de preuves](../world/data/evidence.json) utilisé aussi dans les fiches. Les visuels du catalogue sont des illustrations. Les questions reposent sur les mesures et les calculs décrits ci-dessous.

| Question | Base commune | Seuil de sélection |
| --- | --- | --- |
| Chaleur | Moyenne du même mois sur 1991–2020. Calcul WiggMap sur les températures NOAA GHCN-M sans drapeau de contrôle. Station admissible la plus proche à 40 km au plus, au moins 24 années par mois. La méthode indique nom, identifiant et distance de chaque station. | Écart d’au moins 9 °C |
| Proximité | Distance à vol d’oiseau arrondie au kilomètre, sur une sphère de rayon 6 371,0088 km. Départ depuis le premier lieu révélé ou le repère du lien. | Plus de 800 km d’écart |
| Langues | Unicode CLDR 49, statut officiel ou de fait à l’échelle nationale. La question ne présume rien des langues d’un habitant. | La langue est classée pour un seul des deux pays |
| Prix | Eurostat `prc_ppp_ind_1`, indices nationaux 2024, UE à 27 = 100. Même catégorie dans les deux pays parmi alimentation et boissons sans alcool, transports, loisirs et culture. | Plus de 8 points d’indice d’écart |
| Lumière | Même date du 21 juin ou 21 décembre. Durée estimée du lever au coucher du soleil par [rhythm.js](../world/lib/rhythm.js) selon les [équations NOAA](https://gml.noaa.gov/grad/solcalc/solareqns.PDF), horizon plat à −0,833°. Relief, bâtiments et nuages ignorés. | Plus de 120 minutes d’écart |

Les seuils servent à éviter les quasi-égalités. Ils ne mesurent pas la fiabilité statistique. Les conditions d’une ville, les trajets réels et les budgets individuels peuvent s’écarter de ces repères. Une édition compare dix villes distinctes et deux pays différents par question. Une mise à jour des données ou de la sélection des villes peut modifier les éditions passées. Relancer les tests après chaque actualisation, notamment pour détecter les catégories sans paires comparables.

## Partage et passeport

La date UTC et les identifiants stables de l’atlas donnent le même jeu dans les trois langues. Le lien partagé contient le mode, la date ou la graine de partie libre, la langue et le repère éventuel. Le destinataire joue la même édition de son côté. Aucun compte, classement public, serveur de scores ou activité communautaire n’intervient.

Le navigateur conserve la progression du jour de chaque mode, les tampons par destination et jusqu’à 365 résultats du parcours quotidien. Le carnet affiche les sept derniers parcours. Les parties libres et éditions passées sont gardées en mémoire tant que le document est chargé. On peut les rejouer en rouvrant leur lien. La reprise dépend de la disponibilité du stockage local. Les jeux sans globe fonctionnent sans initialiser le moteur 3D à l’ouverture directe.

## Vérification dans Chromium

Démarrer le serveur de développement `pilot/server.py` sur le port 3000. La variable `AXE_JS` désigne un fichier local axe-core facultatif.

```sh
python3 world/tools/test_world.py -v World.test_daily_and_passport World.test_daily_route
AXE_JS=../sources/axe.js python3 world/tools/test_play.py
```

Le premier test couvre Signal, sa reprise, le passeport et l’identité des itinéraires dans les trois langues. Le second teste les réponses au clavier, les sources et méthodes, une erreur volontaire, le partage via le presse-papiers, les rechargements, la partie libre, les liens vers le carnet et WiggLife, puis la carte et ses indices.

Les captures ont conduit à resserrer les commandes sur les téléphones courts. Le contrôle des suites de réponses a aussi révélé que le bit faible du tirage initial faisait alterner les bonnes réponses. Le moteur utilise désormais les cinq bits hauts d’un seul tirage par édition.

Le 20 décembre 2026, sur Chromium avec écrans émulés, deux passes complètes ont couvert le français à 1 440 × 900 et 390 × 844, l’anglais à 768 × 1 000 et l’espagnol à 320 × 640. À chaque passe, dix analyses axe-core ciblant les règles WCAG 2.0 et 2.1 de niveaux A et AA n’ont signalé aucune violation sur les états contrôlés. Les captures mobiles après ajustement montrent les quatre choix de la carte et les deux choix de Face à face dès le premier écran à 320 × 640.

Après correction du tirage, les 366 éditions de 2028 couvrent 68 villes mystères et les 32 suites possibles de réponses gauche ou droite. Le test vérifie les dix villes distinctes et l’absence d’égalité pour chaque édition. Les 237 repères ont aussi été testés comme point de départ le 4 avril 2028. Les deux tests historiques sont passés après adaptation à la nouvelle navigation.

Ce contrôle ne remplace ni une recette sur téléphones physiques et lecteurs d’écran ni des séances avec des joueurs. Le plaisir de jeu, la compréhension spontanée et le retour volontaire le lendemain restent à mesurer. Les droits de diffusion des illustrations du dépôt restent à confirmer avant publication.

## Deux villes. Un seul soleil.

[Ouvrir Soleil](http://localhost:3000/world/?view=game&lang=fr&challenge=light). Dans [l’édition du 20 décembre 2026](http://localhost:3000/world/?view=game&lang=fr&challenge=light.2026-12-20), faire reculer le soleil de 11 h à 9 h à New York. La nuit devient jour à La Canée. Les deux personnes peuvent marcher de 9 h à 9 h 30 et de 16 h à 16 h 30 le 22 décembre, selon les critères ci-dessous. Le bouton « Préparer la balade » reprend cet instant dans WiggLife. On peut alors y changer les villes, créer une invitation ou exporter la balade dans son propre calendrier.

### Pourquoi ce jeu

Le nouvel audit des trois modes sur Chromium à 1 440 et 390 px montre que le choix visuel et les indices écrits fonctionnent dès le premier écran. Signal demande encore de descendre sous le globe sur petit écran. La mécanique proposée ici donne une place au geste et à l’expérimentation. On déplace une seule horloge, on voit les deux mondes changer et on découvre un horaire réellement partageable.

- Le curseur natif s’utilise au pointeur ou avec les flèches du clavier par pas de cinq minutes. Les deux boutons latéraux avancent ou reculent de quinze minutes. Les heures locales comprennent le jour et le mois. L’indice indique un sens de déplacement et les heures de départ possibles en plus d’une bande sur le cadran.
- Les deux horizons sont des illustrations calculées dans le navigateur à partir des reliefs du dépôt. Les changements de lumière suivent l’élévation solaire estimée. Les couleurs, les bâtiments et les astres sont stylisés. Voir les [attributions du terrain](../world/data/terrain-credits.txt).
- Le premier arrêt dans un créneau valide attribue les tampons des deux villes s’ils manquaient. La position du curseur de l’édition du jour est enregistrée localement dans `wm:world:game-light`. Les autres parties gardent leurs propres clés.
- Le bouton de partage envoie le défi sans réponse. Seul le lien vers la balade porte les deux villes, la date et l’instant choisis. Ouvrir ce lien n’envoie aucun message et ne crée aucun rendez-vous.

### Calcul du créneau

Le [module du jeu](../world/lib/game-light.js) est chargé à la demande. Les paires sont tirées dans le catalogue trilingue par identifiants stables, dans deux pays différents, à 3 800 km ou plus à vol d’oiseau. L’image initiale montre un soleil sous l’horizon dans une ville et au-dessus dans l’autre. On exige une plage commune d’au moins une heure. Le tirage cherche d’abord des plages de 60 à 210 minutes pour qu’il reste quelque chose à trouver. La durée permet plusieurs bonnes réponses.

La date de la balade correspond au surlendemain de l’édition UTC dans la première ville, dans la limite du 31 décembre 2039. [Les mêmes fonctions](../world/lib/evening.js) que dans la balade réelle recherchent six tranches consécutives de cinq minutes entièrement comprises entre 8 h et 22 h et entre le lever et le coucher estimés dans chaque ville. Le curseur parcourt la durée réelle du jour civil, qui peut différer de 24 heures. Les calculs utilisent les fuseaux IANA du navigateur et les équations solaires NOAA déjà décrites. Le relief dessiné, les nuages, les obstacles, la sécurité du trajet et la disponibilité personnelle restent hors calcul.

Les résultats peuvent varier si la base de fuseaux, les règles locales ou le catalogue changent. Une ancienne édition conserve son jour d’origine et peut donc proposer une balade dans le passé. WiggLife permet dans ce cas de choisir une autre date.

### Recette

```sh
AXE_JS=../sources/axe.js python3 world/tools/test_game_light.py
```

La suite parcourt les versions française, anglaise et espagnole de 320 à 1 440 px. Elle teste le clavier, le glissement au pointeur, les deux rendus, les indices, les tampons, la reprise, le partage sans réponse, une autre paire et l’arrivée à la minute près dans WiggLife. Elle vérifie aussi minute par minute le début et la fin des solutions pour chacune des 366 éditions de 2028. Toutes ont une solution, avec 294 paires distinctes couvrant 76 villes et au moins sept départs possibles dans chaque édition. Les journées de 23 h et 24 h figurent dans ce tirage. Une vérification complémentaire de l’édition du 27 octobre 2023, Madrid et Melbourne, confirme les 300 positions de cinq minutes sur le jour de 25 h à Madrid.

Les deux passes dans Chromium ont chacune terminé les huit contrôles axe-core des états de départ et de réussite sans violation détectée. Un contrôle tactile émulé supplémentaire à 320 et 390 px a permis d’ajuster le bouton de la balade et les noms longs sur les écrans courts. Un essai en conditions réelles reste nécessaire pour juger de la fluidité sur des téléphones modestes.

## Vie mystère

[Ouvrir l’édition du jour](http://localhost:3000/world/?view=game&lang=fr&challenge=mystery). Les deux premières éditions du cycle passent par [Kyoto](http://localhost:3000/world/?view=game&lang=fr&challenge=mystery.2026-12-20) et [Rio de Janeiro](http://localhost:3000/world/?view=game&lang=fr&challenge=mystery.2026-12-21). Un lien historique vers `?view=game` continue d’ouvrir Face à face.

L’audit de départ montrait deux habitudes de jeu, le choix immédiat entre des images et l’enquête par élimination. Vie mystère propose d’habiter un lieu quelques instants avant de donner sa réponse. Les trois points de vue s’explorent dans n’importe quel ordre. On peut aussi choisir une ville dès l’ouverture.

- **Fenêtre.** Avancer l’horloge, observer les ombres et le décalage par rapport à UTC. Le curseur parcourt le jour local minute par minute. L’image initiale correspond à environ une demi-heure après le lever estimé. Le bouton de crépuscule permet aussi de revenir à l’aube.
- **Quartier.** Agrandir l’illustration, comparer les températures de janvier et de juillet et consulter les langues officielles ou de fait du pays. Les moyennes de station NOAA 1991–2020 et la classification nationale Unicode CLDR sont indépendantes de l’illustration. La station, sa distance au repère et son identifiant s’affichent dans les sources après la découverte.
- **Horizon 360°.** Faire glisser le terrain, utiliser les boutons de rotation ou les flèches du clavier. La latitude situe le repère. La hauteur indiquée est celle du relief visible dans la direction observée. Le panorama reconstruit dans [lookout.js](../world/lib/lookout.js) part d’un point de vue à 120 m au-dessus du terrain modélisé. Il s’appuie sur la grille Mapzen Terrarium de 80 km de côté. La vue s’ouvre près du dernier rayon solaire estimé. Les pentes sont accentuées. Météo, bâtiments et végétation ne sont pas modélisés. La latitude reste disponible si la grille ne peut pas être décompressée.

Une erreur révèle la distance à vol d’oiseau entre le choix et la solution. Trouver la ville donne un tampon si elle manque au passeport. La révélation attend une décision explicite pour ouvrir la découverte, la journée d’essai, l’horizon, le récit, Connect ou la promenade illustrée à Kyoto et à Rio.

Le [tirage](../world/lib/game-mystery.js) utilise des identifiants stables et la date UTC. Chaque cycle présente une fois chacune des 68 villes actuellement admissibles. Les trois propositions sont de pays différents, sans langue nationale classée commune et avec au moins trois degrés de latitude d’écart. Une partie libre conserve la date de départ et ajoute une graine à partager. Le lien du défi ne contient ni résultat ni progression. La reprise du jour utilise `wm:world:game-mystery`. Les autres clés sont conservées.

### Recette

```sh
AXE_JS=../sources/axe.js python3 world/tools/test_mystery.py
```

La première passe Chromium a couvert les trois langues à 1 440, 768, 390 et 320 px. Les 366 éditions de 2028 ont donné les mêmes villes et le même ordre de réponse dans les trois langues. Seize contrôles axe-core des états Fenêtre, Quartier, Horizon et Révélation n’ont détecté aucune violation des règles WCAG 2.0 et 2.1 A/AA ciblées. Les contrôles incluent le clavier, un mauvais choix, la reprise après rechargement, les liens de partage, le passeport, l’horizon et la journée d’essai. L’examen des captures sur téléphone émulé a conduit à utiliser la pleine définition des illustrations de Kyoto et Rio et à renforcer le contraste de l’horloge.

### Une enquête à pied

Dans les deux éditions disposant d’un décor, ouvrir Quartier puis Enquêter à pied. Après n’importe quelle partie résolue, Nouvelle enquête à pied ouvre une enquête spéciale, même les jours où la destination du jour est ailleurs. [Une enquête directement dans la rue](http://localhost:3000/world/?view=game&lang=fr&challenge=mystery.2026-12-20_rwalk1).

Le jeu monte le même moteur de promenade dans une fenêtre plein écran. Les boutons de ville et de partage du paysage sont absents. Marcher vers les repères, les sélectionner ou utiliser Indice suivant dévoile les éléments de l’enquête. Répondre ou Échap ramène aux trois propositions. Les détails des transports, de la culture et du quartier se retrouvent dans le carnet sourcé après la révélation. Les observations visuelles décrivent le décor illustré. Les quatre images de secours s’ouvrent aussi sans WebGL.

Le lien partage un défi reproductible. Les ressources et le code du client permettent de retrouver la solution, comme dans le reste du jeu. Aucun enjeu financier ni classement compétitif. Les suffixes `_rwalk0` et `_rwalk1` désignent deux éditions spéciales, dans l’ordre des entrées de `clues`. Préserver cet ordre en ajoutant de nouveaux décors. Le scénario de jeu porte désormais sur 18 états contrôlés avec axe-core, y compris les deux promenades, le retour au choix et l’ouverture de la prochaine enquête.
