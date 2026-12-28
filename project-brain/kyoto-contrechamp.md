# Kyoto à contrechamp

La rue des lanternes est un **décor de fiction inspiré de Kyoto**. Les bâtiments, les passants, les commerces et le son sont imaginaires. Leurs illustrations utilisent des images générées par IA. Les visages de face ont été imaginés à partir des costumes de dos. Les scènes ne documentent ni une adresse ni des personnes réelles.

## Faire la traversée

Ouvrir [/world/?lang=fr&view=place&id=kyoto&scene=street&engine=light](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=light). Le mode **Cinéma** contient le nouveau décor. Les modes Marche 3D et Maquette légère restent disponibles séparément.

1. Partir vers la pagode et avancer de cinq repères sans attendre. Les passants continuent à leur allure. Si on s’attarde, il faudra aller un peu plus loin pour les dépasser.
2. Appuyer sur **R** ou toucher **Demi-tour**. Observer de quel côté reviennent la passante au vélo, le sac sur l’épaule et le sac à dos. Reculer avec la flèche bas en les gardant dans le champ.
3. En chemin, s’arrêter à la porte du salon. Se retourner sur le seuil. Repérer le pin, le banc et le mobilier de la boutique en face. Refaire le trajet à la poterie, plus haut dans la rue.
4. **P** suspend ou reprend les gestes. **H** masque ou rétablit les commandes. Dans le menu, **Revoir la scène** relance le passage. Il n’y a pas de retour automatique au début quand le groupe sort du décor.

Pour un accès direct de face, ajouter `&at=paper&look=180` à l’adresse de départ. Le bouton de demi-tour est disponible sur l’axe après le premier pas, hors guidage et liaison à deux. La commande du menu et R restent utilisables. Le mode d’économie de données conserve les sphères, sans les acteurs. La réduction des animations les immobilise.

![En remontant vers la pagode](kyoto-contrechamp/depart.jpg)

![Vue depuis le seuil du salon de thé](kyoto-contrechamp/seuil.jpg)

![Les trois personnages vus depuis l’autre côté](kyoto-contrechamp/retour.jpg)

[Voir la commande sur un écran vertical](kyoto-contrechamp/mobile.jpg)

## Ce qui change

Dans la [version précédente](kyoto-presence.md), la marche recadrait les passants au changement de repère pour les maintenir devant l’objectif. Il devenait impossible de les rattraper normalement. Les contrechamps provenaient de compositions indépendantes. Une vitrine changeait de place et un figurant apparaissait à la sortie de l’atelier.

- **Un décor commun.** Les 11 repères espacés de 4 m entre le départ et la pagode partagent une chaussée, 12 devantures, des toits, des avant-toits, des poteaux, des arbres et un ciel à 360°. Le plan est en mètres locaux. La caméra est à 1,56 m. Le calcul des reflets utilise les mêmes surfaces que la vue directe. Les deux seuils donnent sur ce décor depuis une position latérale. Une ouverture délimite ce que l’on voit sous les rideaux.
- **Un temps commun.** La position de chaque passant dépend de la distance parcourue depuis le début de la scène. Changer de caméra conserve les trajectoires et les appuis. Quand on quitte la rue, l’horloge de la visite continue. La pause et le masquage de l’onglet l’arrêtent. La file de marche et l’heure sont transmises au moteur de secours si le navigateur perd le contexte WebGL.
- **Des silhouettes articulées.** Le point de vue relatif détermine quelles matières apparaissent sur la tête, le dos et les vêtements. Les membres sont projetés autour des articulations. La jupe suit les jambes. La main et le guidon partagent un point de prise. Le cadre et les roues du vélo utilisent un calcul de profondeur local. Les roues tournent selon la distance. Le contact avec le sol, l’ombre du pied et la réflexion sont calculés séparément.
- **Un pas entier.** Sur l’axe, le déplacement de la caméra couvre les quatre mètres. Le sol, la direction des façades et les passants suivent le déplacement. Le changement de photographie virtuelle se fait à mi-chemin. Les anciens embranchements conservent leurs transitions plus courtes.

## Fabriquer le décor

Depuis la racine du dépôt, avec Node 24, sharp 0.35.5 et un compilateur C++17 avec OpenMP (testé avec g++ 14.2), exécuter `node world/tools/build_kyoto_street.cjs`. Aucun de ces outils n’est nécessaire au navigateur. Les entrées et les rendus sont versionnés.

- `world/tools/kyoto-walls.cjs` place les façades et rectifie les vues de référence. `kyoto-dome.cjs` assemble le ciel et isole la pagode. Les matières sont issues des illustrations du projet et de 22 textures de travail dans `world/media/kyoto/crossing/source`.
- `world/tools/kyoto-street.cpp` lance les rayons hors ligne. `world/lib/kyoto-plan.js` fournit les positions et `kyoto-light.js` les angles des objectifs. `kyoto-set.js` choisit les rendus à charger. Pour une épreuve rapide hors des fichiers servis, lancer `KYOTO_PROOF=900 KYOTO_OUT=/tmp/kyoto-proof node world/tools/build_kyoto_street.cjs lantern curtain door`. Une épreuve produit les perspectives seules.
- `world/lib/kyoto-procession.js` fournit les positions et projections. `kyoto-cast.js` gère l’horloge, l’ordre de profondeur, les seuils et le rendu des personnes. Les modules `kyoto-rider`, `kyoto-cycle`, `kyoto-friends`, `kyoto-pack` et `kyoto-coat` animent les différentes poses.
- Les 13 sphères et 47 vues détaillées totalisent 35 450 160 octets. La première vue utilise 2 399 444 octets d’images en incluant les trois planches de personnages, hors interface et préchargement. Les 22 textures de fabrication ne sont pas téléchargées par la visite. La définition des personnages est adaptée sur les appareils modestes et sur WebKit à faible nombre de cœurs.

## Contrôles et limites

Les captures ci-dessus utilisent des gestes suspendus pour comparer les points de vue. J’ai également effectué un trajet avec les trois personnes en mouvement, de la première porte au carrefour. Elles sont passées de dos à de face après la rotation, puis sont sorties du champ à leur rythme.

![Après le passage des deux amis, la femme au vélo s’approche du carrefour](kyoto-contrechamp/velo.jpg)

| Contrôle | Résultat observé |
| --- | --- |
| `node --test world/tools/test_kyoto*.mjs` | 16 tests réussis. Vérification des dimensions, des 2 601 couples origine-destination, des coordonnées pendant un dépassement, des appuis des pieds et des ouvertures des deux commerces. |
| `python world/tools/test_kyoto_presence.py --webkit` | Chromium bureau et mobile simulé, WebKit Linux. Passage de dos à de face, demi-tour tactile et clavier, reprise, pause, mouvement réduit, aller-retour sur chaque seuil dans Chromium. Sur la vue mobile de face, perte de WebGL provoquée, nouveau rendu logiciel, personnages encore de face et immobiles en pause. |
| Firefox 153 sous Playwright | Contrôles ciblés `overtake` et `thresholds` réussis en 980 × 700 et 1 100 × 720. |
| `python world/tools/test_kyoto_cinema.py --all --webkit` | 108 directions parcourues sur 54 liaisons. Guidage, rotation à la souris, mode économe, extinction du contexte WebGL, vues mobiles. |
| `WIGG_ENGINE=light python world/tools/test_kyoto.py` puis variantes `--details`, `--pair`, `--webgl`, `--motion` | Parcours FR, EN et ES, jeu photo, visite à deux, changements de mode et essai de guidage à 360 px avec le processeur ralenti quatre fois dans Chromium. |
| Accessibilité | Contrôles axe-core WCAG 2.0 et 2.1, niveaux A et AA sur les états visités. Aucun signalement bloquant relevé dans ces parcours. Les contrôles automatisés ne remplacent pas un test avec une personne utilisant un lecteur d’écran. |

Pour ces contrôles, lancer le pilote sur le port 3000. Les scripts Python utilisent Playwright. Définir `WIGG_AXE` avec le chemin vers axe-core et `WIGG_SHOTS` avec un dossier de sortie. Les tests navigateur ont été effectués au fil des ajustements. Après la dernière correction du cadre des portes, les deux seuils ont été retestés dans Chromium et Firefox.

À caméra fixe, le test local du calque des passants a mesuré environ 29 rafraîchissements/s en 1 440 × 900 et 28 en 390 × 844 sous Chromium. Sur WebKit Linux en 980 × 700, les mesures varient de 11 à 15 selon la charge. Le test instrumente le dessin du personnage au vélo, sans mesurer la cadence de toute l’image en déplacement. Aucune mesure sur téléphone, Chromebook ou Safari physique.

Le décor commun couvre les **40 mètres de la rue principale et les deux seuils**. Le reste des 51 repères conserve la réalisation précédente. La géométrie des façades reste fixe, mais certaines profondeurs de vitrine sont peintes dans les textures. Les arbres pivotent autour de leur tronc et les arrière-plans restent des plans. Entre les repères, la profondeur des éléments en saillie est approximative. Des changements de pose du visage, des raccords de vêtements et de légers glissements peuvent se voir de près. Des silhouettes de fond sont fixes. Le passage est local à chaque visiteur et ne synchronise pas une foule entre deux navigateurs.

Le point de restauration est `codex/kyoto-presence` au commit `55fe726cf230772a15988ec7dcbc8f7a7a8f22f7`. La fabrication de la nouvelle rue et les tests n’exigent aucun service payant.
