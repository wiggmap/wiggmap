# WiggGame, les cinq escales

## Parcours à essayer

Le premier parcours sur ordinateur et mobile montrait une difficulté de compréhension. On arrivait devant un globe, alors que le jeu demandait de déduire une position à partir d’une illustration et d’indices. Sur petit écran, la consigne arrivait après le globe et la scène. Les cinq comparaisons étaient cachées dans une fenêtre secondaire.

- [Face à face](http://localhost:3000/world/?view=game&lang=fr) commence par une question et deux images cliquables. Après chaque réponse, lire les deux valeurs, ouvrir la méthode, continuer ou partir explorer la ville. La dernière manche permet de reprendre la date du jeu dans WiggLife. À la fin du parcours, choisir une des cinq escales pour y passer une journée.
- [Depuis Kyoto](http://localhost:3000/world/?view=game&lang=fr&id=kyoto) ouvre une variante. L’itinéraire commence par un duel de proximité depuis le repère choisi. Pour les pays, le départ est le point de l’atlas, sans calcul aux frontières.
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
