# WiggMap Reality · pilote photographique

> Cette page conserve les choix initiaux. Pour la version avec bifurcations, catalogue et défis photo, voir [Reality · De la rue au projet de vie](reality-traverse.md).

Branche expérimentale `codex/reality`. Point de restauration [codex/rues-ouvertes · 33dfd6b](https://github.com/wiggmap/wiggmap/tree/33dfd6b2fb45a37bee4228135fcd7c8b5a209a6a). Aucun changement de production. Les cartes, les scènes artistiques, les parcours 3D et les comptes existants restent indépendants de ces fichiers. Aucun secret ni SDK tiers dans le lecteur.

## Faire la promenade

Avec le serveur local `python3 pilot/server.py`, commencer par [la couche Reality du globe](http://127.0.0.1:3000/world/?view=globe&id=kyoto&pose=photos&lang=fr). Le bouton Reality 360° lance la descente. Le relief et l’horizon sont calculés, les photos commencent à l’apparition du crédit et de la date. La commande « Aller dans la rue » permet de sauter le vol. Si les animations sont réduites, les étapes de la descente sont manuelles.

À [Kyoto](http://127.0.0.1:3000/world/reality.html?city=kyoto&lang=fr), lance la lecture devant le torii de Mikane. La légende du portique ouvre le carnet. Reviens dans la rue, glisse pour regarder autour de toi. À [Lisbonne](http://127.0.0.1:3000/world/reality.html?city=lisbon&lang=fr), touche le plan, choisis « Un monde en calcaire » et demande le guidage. À [Bangkok](http://127.0.0.1:3000/world/reality.html?city=bangkok&lang=fr), ouvre le viseur et cherche ce que l’on suspendait au-dessus de la rue. À [New York](http://127.0.0.1:3000/world/reality.html?city=new-york&lang=fr), baisse les yeux. Le nom d’un théâtre se cache sous les écrans de Times Square.

- Glisser, pincer ou utiliser la molette. Une touche sur la photo masque les commandes. Les flèches latérales indiquent les sorties hors du champ. La réglette ouvre le plan.
- Flèches gauche et droite pour tourner, haut et bas pour avancer ou reculer, R pour faire demi-tour, Page précédente et Page suivante pour lever et baisser les yeux. Dans le défi, haut et bas règlent l’inclinaison. Les boutons précédent et suivant parcourent la série dans l’ordre du photographe.
- « Sur place » réunit trois entrées. Culture propose un détail visible. Quotidien ouvre WiggLife avec deux villes choisies, les métiers à vérifier au niveau national et Connect. Transports applique le tarif de la source à une hypothèse de titres sur sept jours, puis montre quatre semaines identiques. Les titres, les zones et les règles de correspondance diffèrent. Aucune conversion monétaire, optimisation d’abonnement ni estimation de loyer de rue. Les dates de consultation figurent à côté des sources.
- Le passage vers Cinéma est explicitement signalé. Les intérieurs fictifs n’ont aucune correspondance revendiquée avec les bâtiments photographiés. Les photos restent fixes. L’ambiance stéréo optionnelle est synthétisée localement. Un succès au défi reste dans le stockage local. Le partage d’un angle précis est à l’initiative du visiteur.

## Ce qui a réellement été capté

| Lieu | Date | Auteur et notice par photo | Vues | Cumul GPS approximatif | Espacement | HD / léger en Mo |
|---|---|---|---:|---:|---:|---:|
| Nishinotōin-dōri · Kyoto | 21 févr. 2026 | [Irvin Chen · Panoramax Taiwan](../world/media/reality/kyoto/data.json) | 22 | 393 m | 4,8 à 38,6 m | 13,63 / 5,65 |
| Bamrung Mueang · Bangkok | 18 déc. 2024 | [mapconcierge · Commons, origine Mapillary](../world/media/reality/bangkok/data.json) | 23 | 181 m | 6,1 à 11,7 m | 10,64 / 3,86 |
| Belém · Lisbonne | 1 janv. 2024 | [Rémi_ · Panoramax OSM France](../world/media/reality/lisbon/data.json) | 18 | 62 m | 1,5 à 5,3 m | 13,29 / 3,18 |
| Times Square · New York | 28 juin 2022 | [CartographDots · Commons, origine Mapillary](../world/media/reality/new-york/data.json) | 20 | 93 m | 1,8 à 9 m | 15,38 / 7,25 |

Les mètres additionnent les écarts entre coordonnées fournies. La dérive GPS compte beaucoup entre les tours et sur les petits pas de Belém. La séquence du taxi à Bangkok et celle de la voiture à Kyoto ne donnent aucune indication sur l’accessibilité à pied. Quatre parcours linéaires, 79 liaisons réversibles, sans rues transversales documentées dans ces extraits. Les passants et les véhicules peuvent changer d’une photo à la suivante. L’orientation est estimée. En dehors de la couverture, WiggMap conserve ses guides et les décors identifiés disponibles.

Toutes les adaptations photographiques HD et légères restent sous [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Redimensionnement, compression WebP, retrait des métadonnées embarquées, projection perspective et corrections angulaires d’affichage. Aucune génération de pixels pour combler les lieux manquants. Les liens source, les auteurs et les licences restent attachés aux images. Les fonds vectoriels `map.json` sont des extraits séparés [© OpenStreetMap contributors · ODbL 1.0](https://www.openstreetmap.org/copyright), avec requête, identifiants de voies et date. Voir [conditions par fournisseur, crédits, limites commerciales et coûts](reality-fournisseurs.md) et [références des douze notices](reality-carnet.md). Aucune garantie de floutage parfait. Avant ouverture publique, vérifier chaque série pour les personnes identifiables, plaques, œuvres, retraits d’originaux et droits locaux. Prévoir un canal de signalement et une purge des copies et caches.

## Ajouter une rue

Le moteur attend un manifeste commun. Toute acquisition depuis un fournisseur passe d’abord par une revue des licences. Les données préparées et les contrôles sont indépendants du fournisseur. Le visionneur n’utilise ni API photo, ni serveur de tuiles, ni géolocalisation de l’utilisateur. Une licence imposant un lecteur propriétaire exige un adaptateur séparé, ou une exclusion. Le pilote accepte uniquement les photos CC BY-SA 4.0 vérifiées.

1. Prospecter un petit rectangle Panoramax, ou examiner une catégorie de Commons. Vérifier dates, résolution, piétons ou véhicule, droits, provenance antérieure et floutage. La première commande ci-dessous renvoie des candidats STAC limités à 100. Elle ne donne aucun droit de réutilisation.
2. Préparer un manifeste sur le modèle de `data.json`. Renseigner un identifiant issu du catalogue WiggMap, une zone, la vue de départ et son cap, puis les photos dans l’ordre de visite avec leurs coordonnées, dates, crédits et liens. `heading` donne le cap du centre de l’image, `pitch` et `roll` les corrections en degrés. Garder les angles bruts séparément. Utiliser `forward` et `backward` seulement pour des directions revues. Les indices commencent à zéro. L’import propose les liaisons successives en l’absence de `edges` uniquement pour une même série, date, source et auteur. Vérifier chaque raccord, sens, étage et franchissement à l’œil.
3. Ranger hors du répertoire web les fichiers autorisés, par exemple `01.jpg` pour `01.webp`. L’import local vérifie les empreintes disponibles, crée un nouveau dossier de revue sans écraser un dossier existant et sort des WebP sans EXIF. La validation humaine reste requise. L’outil d’horizon donne une première estimation pour les secteurs bâtis.
4. Après contrôle, déplacer les ressources dans `world/media/reality/ID` sur la branche expérimentale. Le constructeur produit les variantes 2048 × 1024 et l’inventaire d’empreintes. `--map` interroge Overpass une fois par quartier. Pour un déploiement massif, passer aux extraits régionaux et interroger sa propre copie. Garder la base cartographique et ses obligations séparées.
5. Écrire les trois notices, leurs légendes, leurs sources et leur date de vérification dans `world/references/reality.json`. Le défi culturel précise aussi la vue, le cap et la hauteur du détail. Vérifier sur la photo. Déclarer le nom trilingue, le type de capture et les options de cadrage dans `world/lib/reality-cities.js`. Une destination peut omettre le lien Cinéma. Le son possède un réglage neutre par défaut. Préparer le profil local et le relief si nécessaire. Pour un nouveau quartier d’une même ville, séparer les graphes disjoints et prévoir un sélecteur explicite avant de les exposer.
6. Revoir visuellement les deux sens, les légendes, les droits et la performance avant validation. Les inventaires marqués `blocked` indiquent un état de revue. Ils n’empêchent pas à eux seuls un hébergeur de publier les fichiers. Le pilote est exclu de l’indexation par une balise robots, ce qui ne remplace pas un contrôle d’accès.

```sh
python3 -B world/tools/reality-build.py --discover 135.753 35.01 300
python3 -B world/tools/reality-import.py survey.json
python3 -B world/tools/reality-import.py survey.json --raw ./raw --out ./review --reviewed-rights-and-privacy
python3 -B world/tools/reality-level.py ./review/01.webp
python3 -B world/tools/reality-build.py --build --map ID
python3 -B world/tools/reality-build.py
```

Python 3.11+, Pillow, curl. NumPy et SciPy uniquement pour l’estimation d’horizon. L’import refuse les fichiers incomplets, les doublons détectés, les licences hors périmètre et les sauts au-delà de 40 m. Le contrôle des quatre manifestes a reproduit les 79 arêtes à partir des séries ordonnées. Les quatre séries initiales avaient été préparées séparément avant la création de l’importeur commun. Le contrôle automatique des arêtes ne prouve aucune continuité physique.

## Coûts et décision de produit

Le catalogue Panoramax seul ne suffisait pas dans les quatre zones. Pour Bangkok et Times Square, les fiches Commons des photographes ont permis une réutilisation attribuée. Les rues réelles gagnent sur l’identité des façades, les passants, la vérifiabilité d’un monument. Elles perdent face à Cinéma sur la constance de la lumière, la liberté de translation, les mouvements des personnages et les intérieurs. Le contre-jour à Belém, le taxi visible à Bangkok et les sauts de position à Kyoto sont des compromis visibles. Les fondus ne reproduisent pas une caméra qui marche. Garder les deux expériences et laisser le visiteur choisir.

Temps d’exécution observés sur les jeux initiaux, hors rédaction. Le transfert et la conversion de Kyoto ont pris environ 118 s, ceux de New York 57 s et la préparation de Lisbonne avec recalage environ 29 s. Les périmètres et les débits diffèrent. On ne dispose pas d’une mesure comparable pour l’acquisition de Bangkok. Sur les quatre jeux prêts, le passage commun de création de carte, versions légères et inventaire a pris 14,90 s à Kyoto, 10,14 s à Bangkok, 15,45 s à Lisbonne et 10,47 s à New York. Ces mesures n’incluent ni les recherches de licence, ni le temps de validation des horizons, ni les traductions. L’outil d’estimation d’horizon sur New York demande environ 8,45 s en plus, puis une revue visuelle. Impossible de donner honnêtement un temps moyen de production d’une ville à partir de ces quatre cas.

Le stock pilote fait 73,49 Mo décimaux, avec les deux résolutions, les cartes et les manifestes. Le lecteur garde deux ou trois images dans son cache applicatif. Deux surfaces se relaient pour les fondus. Le navigateur et le GPU peuvent conserver d’autres copies. Les 83 vues représentent 52,94 Mo en HD. Le mode léger représente 19,94 Mo. Le mode économie de données coupe le préchargement. À terme, servir les objets par empreinte sur un stockage distinct et versionner l’inventaire. Une procédure de retrait devra aussi traiter les historiques si des images doivent être supprimées.

Le [comparatif économique](reality-fournisseurs.md) teste trois durées pour chaque volume de 1 000 à 1 million de personnes mensuelles. Pour la taille moyenne du pilote, à une visite mensuelle de 10 minutes et quatre chargements HD par minute, sans cache, la projection est d’environ 25,53 To pour un million de personnes. Un parcours pilote ne compte que 18 à 23 vues. Cette projection suppose des parcours futurs plus longs ou plusieurs lieux par visite. Elle exclut le globe et le poids réel de la cartographie locale. Le calcul du trafic ouvert utilise un manifeste théorique de 20 ko. Le poste R2 ne finance ni exploitation, ni travail humain, ni traitement des demandes de retrait. L’option Street View Dynamic suppose une seule initialisation par visite. Les autres produits Google ont des unités et conditions différentes. Aucun test payant ni ouverture de compte.

## Contrôles effectués

Sur le serveur local, Chromium et WebKit avec Playwright. Dépendances facultatives de test dans l’environnement, aucun appel aux sites externes requis par les tests. Pour les contrôles axe sur les écrans sélectionnés, fournir `WIGG_AXE` pointant vers axe-core local. Pour les captures, fournir un répertoire existant `WIGG_SHOTS`. Le serveur est attendu sur le port 3000.

```sh
node --test world/tools/test_kyoto*.mjs world/tools/test_cinema*.mjs world/tools/test_reality*.mjs
python3 -B world/tools/test_reality_build.py
python3 -B world/tools/test_reality_import.py
python3 -B world/tools/reality-costs.py --self-test
python3 -B world/tools/reality-costs.py --from-media
python3 -B world/tools/test_reality_entry.py
python3 -B world/tools/test_reality_browser.py
python3 -B world/tools/test_reality_browser.py --engine canvas --webkit
python3 -B world/tools/test_reality_browser.py --motion
python3 -B world/tools/test_reality_fallback.py
python3 -B world/tools/test_reality_audio.py
python3 -B world/tools/test_cinema_entry.py
python3 -B world/tools/test_escales.py
python3 -B world/tools/reality-bench.py 3
```

41 tests JS, 11 tests Python de construction et d’import, contrôle des inventaires et autocontrôle des coûts réussis. Parcours des quatre villes en WebGL et Canvas, orientations portrait et paysage, clavier, tactile émulé, rotation, carte, guidage, défis, sources, calculs et langues. WebKit en Canvas a été contrôlé avant les derniers ajustements d’interface. Les dernières versions des liens entre Reality, Cinéma et WiggLife ont été exercées dans Chromium. Pas d’erreur axe sur les écrans automatisés de l’essai. Les tests ne certifient pas la compréhension par de nouveaux visiteurs ni l’accessibilité de tout le site.

Après perte forcée du contexte WebGL à 1366 × 768 et processeur ralenti quatre fois, le lecteur est resté sur le même point à Kyoto et a pu avancer. À New York, l’échec du fichier HD a déclenché la version légère. L’échec simultané des deux tailles au pas suivant a conservé la vue et le crédit antérieurs. Réessai réussi. Le son a été contrôlé par analyse du signal stéréo, sans évaluation d’écoute sur haut-parleurs mobiles. Les appareils physiques Chromebook, Android et iOS, les connexions cellulaires et les débits de production restent à tester.

## Mesure comparative sur le code 6f81e03

36 essais sur Chromium 156 à 1280 × 720, DPR 1, mouvements actifs, chargements à froid dans des contextes isolés et successifs, serveur local, WebGL via SwiftShader sur processeur partagé. Médiane de trois essais par couple ville et lecteur. Les modes léger et HD forcent respectivement Canvas 2D et WebGL. La comparaison porte sur les entrées directes des lecteurs et exclut le temps du vol. Les scènes et leurs cadrages diffèrent.

| Ville | Studio 360 prêt, ms | Reality léger prêt, ms | Reality HD prêt, ms | Premier pas jusqu’à fin du fondu, léger / HD en ms | Transfert initial léger / HD en ko |
|---|---:|---:|---:|---:|---:|
| Kyoto | 453 | 507 | 611 | 971 / 1274 | 1061 / 2430 |
| Bangkok | 488 | 435 | 602 | 444 / 610 | 712 / 1243 |
| Lisbonne | 451 | 506 | 733 | 460 / 762 | 843 / 2638 |
| New York | 467 | 440 | 599 | 460 / 640 | 1016 / 1874 |

Le signal « prêt » est l’acquittement du premier rendu par le lecteur, avant la fin de l’apparition visuelle. Studio utilise le témoin de station prête. Le premier pas est mesuré depuis le clic suivant jusqu’à la fin du fondu Reality, avec la rotation vers la rue à Kyoto. Les octets de Resource Timing sont relevés environ 710 ms après le signal de disponibilité, document et préchargements compris, hors en-têtes HTTP. Studio charge une image contre deux ou trois pour Reality. Ces chiffres ne prédisent ni la latence publique ni la cadence sur un GPU physique.

### Condition pour étendre ce pilote

Choisir d’abord une nouvelle prise de vue à la jonction d’au moins deux rues, avec droits vérifiables et parcours retour. Comparer les erreurs d’orientation et le taux de réussite d’une mission simple lors d’essais utilisateurs consentis, sans enregistrer le trajet individuel. Mesurer le temps de préparation humaine, les requêtes et le coût complet par minute de visite. Un secteur facile à étendre, daté et vérifiable a plus de valeur qu’une ville annoncée sur une seule image.
