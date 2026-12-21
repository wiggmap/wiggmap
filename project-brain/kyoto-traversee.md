# Kyoto · Se retourner dans la rue des lanternes

**Branche d’essai** `codex/kyoto-traversee` · Décors imaginaires réalisés à partir d’illustrations générées par IA. Les noms des repères sont des indications de jeu. Aucun de ces parcours ne décrit une adresse réelle.

## La promenade

Depuis la racine du dépôt, lancer `python3 pilot/server.py --bind 127.0.0.1 --port 3000` puis ouvrir [Cinéma libre à Kyoto](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=free). Remplacer `fr` par `en` ou `es` pour changer de langue.

1. Maintenir **Z** ou **W** pour remonter la rue. Marcher avec le disque sur écran tactile. Glisser sur le paysage pour regarder autour de soi. **Q** ou **A** et **D** permettent de faire un pas latéral.
2. Dépasser les deux amis et appuyer sur **R**. Observer aussi le vélo, le reflet des lanternes et le côté de la rue où s’ouvre le salon. **P** immobilise les passants pour examiner le raccord.
3. Toucher le buste d’un des amis ou celui de la femme qui pousse le vélo. Glisser horizontalement pour choisir l’angle, ou laisser faire un tour automatique si les animations sont autorisées. Avancer pour repartir. Le bouton **Tourner autour** ou **O** retrouve la passante et rejoue son passage si elle est trop loin. Ce retour est signalé.
4. Retrouver [le seuil du salon de thé](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=free&at=curtain&via=tea). Suivre la flèche, ouvrir le récit puis comparer la formule publiée par le café du jardin Murin-an au coût de l’entrée. Le salon dessiné est fictif. **M** ouvre le plan.

| Au départ | Après le demi-tour |
| --- | --- |
| ![Les trois personnes de dos dans la rue](kyoto-traversee/start.jpg) | ![Vue de face depuis l’autre côté du groupe](kyoto-traversee/reverse.jpg) |

| Autour du groupe | Passage près de la vitrine |
| --- | --- |
| ![Les deux amis de face](kyoto-traversee/friends.jpg) | ![La passante de profil dans WebKit](kyoto-traversee/webkit.jpg) |

[Vue tactile en espagnol](kyoto-traversee/portrait.jpg) · Captures de navigateur, dont certaines avec les gestes en pause.

## Où la continuité fonctionne

Les 11 repères des 40 mètres de la rue principale partagent un espace de marche, avec 2,31 m de débattement de chaque côté de l’axe. Les repères servent au guidage et au changement de récit. La caméra peut s’arrêter entre eux. La hauteur du regard est de 1,56 m. Le sol, le ciel et les 553 surfaces texturées utilisent la même projection. Un second rendu fournit les reflets des façades et la profondeur permet de cacher les passants derrière les obstacles. La finesse du rendu augmente à l’arrêt. Les poses des passants suivent le temps de la scène, y compris pendant un demi-tour.

Les [trois portraits](kyoto-portraits.md) gardent chacun une seule tête en volume. Ils restent issus d’illustrations. Les mains, les chaussures, les cheveux vus de dos et les raccords du vêtement sont les limites les plus visibles à courte distance. Certaines plantes pivotent, les vitrines ont une profondeur limitée et les silhouettes peintes en arrière-plan restent fixes. La marche évite les passants et le vélo, avec une trajectoire d’écart pour le visiteur immobile. Il reste à vérifier les frôlements le long des façades et les croisements rapides.

**Les 40 autres points** utilisent encore les raccords Cinéma 360°, y compris les intérieurs. L’option [Cinéma léger](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=light) reste disponible. Sans WebGL 2 ou après une perte de contexte, on retrouve le cap et le repère voisin. Une position intermédiaire peut donc être perdue. Le [diagnostic de l’ancienne marche 3D](kyoto-startup.md) distingue les pannes reproduites de l’incident initial, dont la cause reste inconnue.

## Mesures et contrôles

Essais dans Chromium sous Linux avec SwiftShader sur deux cœurs partagés. Une prise locale, lectures à froid, serveur sur la même machine. Le poids inclut les en-têtes locaux des ressources de Kyoto. La cadence mesure les mises à jour de la caméra pendant 2,25 s avec personnages en mouvement. Elle ne mesure pas les images effectivement présentées par l’écran.

| Fenêtre | Prêt | Médias Kyoto | Marche | Intervalle au 90ᵉ percentile | Tour |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 280 × 780 | 2,74 s | 7,56 Mo | 19,3 Hz | 62 ms | 20,0 Hz |
| 390 × 844 simulé | 1,66 s | 2,79 Mo | 21,4 Hz | 53 ms | 21,7 Hz |

Le rendu logiciel reste en dessous de 30 Hz dans ces essais. Il faut mesurer les appareils physiques, notamment un Chromebook et un téléphone à faible mémoire, avant de retenir un budget de diffusion. Firefox n’a pas pu démarrer dans cet environnement.

- Les 21 tests Node ont réussi. Le parcours dans Chromium a atteint 51 repères sur 51 et emprunté les 108 liaisons orientées. Sur une traversée de 10,9 m, 71 positions ont été relevées, sans changement de panorama ni écart de 35 cm ou plus entre relevés. Après le demi-tour, les trois personnes présentaient leur visage.
- Contrôles de l’orbite au rayon de 1,38 m, du suivi du groupe, du joystick tactile, du passage du seuil dans les deux sens, du chargement différé et de la reprise après perte de WebGL. Dix formats testés devant le salon, de 320 × 568 à 1 280 × 780, sans recouvrement des commandes contrôlées après correction.
- 361 angles par portrait, jonction identique à −180° et +180°. Contrôle de 144 poses du groupe dans chacun des deux navigateurs. Un défaut de réemploi d’une surface de dessin faisait apparaître la jupe sur le chemisier dans WebKit. Un contrôle de pixels couvre désormais cet angle dans WebKit et Chromium.
- Axe, règles WCAG 2 A et AA et 2.1 A et AA, sans signalement sur les écrans soumis au contrôle. L’usage d’un lecteur d’écran et le confort de mouvement nécessitent encore un essai humain.

Avec Playwright Python, Chromium sur le PATH, le navigateur WebKit de Playwright et le serveur actif, exécuter les contrôles ci-dessous. Définir `WIGG_AXE` avec le chemin vers axe.js pour les contrôles d’accessibilité et `WIGG_SHOTS` avec un dossier existant pour les captures.

```sh
node --test world/tools/test_kyoto*.mjs world/tools/test_cinema*.mjs
python3 -B world/tools/test_cinema_walk.py
python3 -B world/tools/test_cinema_walk.py wardrobe --webkit
python3 -B world/tools/test_cinema_head.py
python3 -B world/tools/test_cinema_friends.py --webkit
python3 -B world/tools/test_kyoto_cinema.py --all --webkit
python3 -B world/tools/test_kyoto_presence.py --webkit
python3 -B world/tools/cinema-benchmark.py
```

## Changer de ville

La [fabrique de décors](cinema-factory.md) reconstruit deux niveaux de textures et vérifie géométrie, ressources, provenance et poids. [Bangkok](kyoto-traversee/bangkok.jpg) et [Rio](kyoto-traversee/rio-de-janeiro.jpg) ont chacune une rue ou une terrasse de 16 mètres, quatre repères et des [notes locales vérifiables](cinema-sources.md). Ces essais de décors fixes utilisent le même moteur de déplacement que Kyoto. La validation visuelle a porté sur 13 arrêts du studio dans les deux résolutions. Les 42 anomalies injectées dans les recettes et les neuf essais négatifs du registre documentaire ont été détectés.

La reconstruction des trois décors préparés a pris 9,73 s. La sélection des références, la composition de chaque lieu, les droits, la création des personnages et la relecture culturelle demandent encore du travail humain. La fabrique ne transforme pas un nom de ville en destination prête à publier. Les estimations de stockage et de distribution de 10 à 1 000 décors figurent dans la fabrique. Elles excluent la création et les droits dont le prix reste inconnu.

La branche d’origine `codex/kyoto-contrechamp` reste à `06ca6160c50fea9dc7218dd93b9c551281d02950`. Pour retrouver cette version sans modifier la branche de travail, utiliser `git worktree add --detach ../wiggmap-contrechamp 06ca616`. Aucune migration de données n’est nécessaire.
