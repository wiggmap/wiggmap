# Passages · Des lanternes de Kyoto aux rails de Lisbonne

> Version archivée. Pour les trois rues prolongées et leurs commerces accessibles, consulter [Trois rues ouvertes](rues-ouvertes.md).

Étude du 21 décembre 2026 sur `codex/cinema-passages`. Les rues, les personnages et les commerces sont fictifs, composés à partir d’illustrations générées et de volumes texturés. Les dimensions décrivent les décors. Les [19 notes documentées](cinema-sources.md) décrivent des réalités distinctes. Les liens de cette page supposent le [pilote local](../pilot/server.py) sur le port 3000.

## Le seuil

[Se placer devant la porte](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=free&at=curtain&look=-90). Pousser le disque vers l’avant ou maintenir Z sur un clavier français. Passer sous le rideau, regarder à droite, puis se retourner vers la rue avec R. Le jardin se voit depuis la salle. Le comptoir et la baie constituent les limites du passage.

![Le seuil du salon depuis la rue](cinema-passages/seuil.jpg)

![Comptoir et ouverture sur la rue](cinema-passages/service.jpg)

L’ouverture traverse la façade. La position du bol, la hauteur du sol et le geste du service dépendent du même repère. Sur le trajet testé en marche libre, aucun changement de canevas, aucun chargement de sphère ni aucun fondu. Le jeu de piste et le repère du thé suivent la nouvelle position du comptoir. Voir [le plan et les mesures de la pièce](kyoto-salon.md).

## Dépasser quelqu’un puis le retrouver

[Partir au début de la rue](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=free). Avancer, puis appuyer sur R. P immobilise les passants. Sélectionner un passant pour tourner autour de lui. Les 40 m de la rue principale et la salle de thé partagent la marche continue. Le reste du réseau de Kyoto garde ses panoramas. La carte compte toujours 51 repères.

![Demi-tour dans la rue](cinema-passages/retour.jpg)

[Le rendu des vêtements](../world/lib/cinema-cloth.js) partage le squelette, la profondeur des éléments et les matériaux entre les angles de vue. Les manches, jambes, sacs et attaches suivent le mouvement. Les vues rapprochées réutilisent les mêmes portraits. La silhouette au vélo conserve ses prises sur le guidon. Le rendu hybride reste sensible aux croisements de bras, aux extrêmes de profil et aux très courtes distances. La planche ci-dessous isole les costumes de deux des personnages. Elle ne représente pas des habitants réels.

![Contrôle de la rotation des vêtements](cinema-passages/costumes.jpg)

## Trois nouvelles promenades

Depuis une fiche ville, choisir **Balade 3D**. Dans la rue, glisser pour regarder, avancer avec les flèches ou le disque, puis toucher le décor pour masquer les commandes. Le titre d’une découverte évolue selon le point le plus proche. Le carnet donne accès aux sources, à la ville, au budget et à l’entraide. La lune applique un éclairage simulé. Le son est synthétisé, sur demande.

### [Lisbonne · Les rails du Tage](http://127.0.0.1:3000/world/studio.html?city=lisbon&lang=fr)

Descendre la mosaïque jusqu’au belvédère. À l’arrêt, le carnet explique pourquoi le sens du trajet compte sur le 28E. Le tram circule sur une pente de décor. [Version étroite](cinema-passages/mobile.jpg).

![Lisbonne, première vue](cinema-passages/lisbon.jpg)

### [Bangkok · La halle sur le fleuve](http://127.0.0.1:3000/world/studio.html?city=bangkok&lang=fr)

Se faufiler entre les étals puis rejoindre le quai pour voir passer le bateau. La fiche du bateau distingue les services de l’opérateur. Les personnes dans les étals font partie des illustrations.

![Bangkok, première vue](cinema-passages/bangkok.jpg)

### [New York · L’avenue aux taxis jaunes](http://127.0.0.1:3000/world/studio.html?city=new-york&lang=fr)

Longer les vitrines, observer les taxis en sens opposés, repérer l’accès au métro puis consulter l’exemple du compteur à l’arrêt. L’accès aux quais reste fermé.

![New York, première vue](cinema-passages/new-york.jpg)

Bangkok propose 16 m et quatre repères, Lisbonne et New York 30 m et cinq repères chacune. Chacune utilise le même [rendu](../world/lib/cinema-space.js), les mêmes [commandes](../world/lib/studio-room.js) et ses propres [données](../world/destinations/). Le studio expose aussi deux décors de contrôle issus de Kyoto et Rio. La visite intégrale de Kyoto garde ses interactions spécifiques. Les trois parcours pilotes restent plus courts, avec un ou deux piétons mobiles et aucun intérieur traversable. Il reste à traiter les approches très rapides, les arbres de profil, la variété des démarches et l’épaisseur des vitrines avant de les étendre.

## Refaire une rue, puis une seule modification

La [fiche de fabrication](cinema-factory.md) détaille les dépendances, les modèles de rue et les hypothèses économiques. Depuis la racine du dépôt, avec Node, Sharp, Python 3.11+, Playwright et Chromium sur le PATH, le lot s’exécute hors ligne. Les requêtes du moteur de projection sont résolues dans le dossier du projet. Un serveur actif ou un autre dépôt sur le même port ne peut pas substituer ses textures à celles du lot.

```sh
python3 -B world/tools/cinema-batch.py
python3 -B world/tools/cinema-batch.py --build
python3 -B world/tools/test_cinema_batch.py
python3 -B world/tools/cinema-views.py --actors lisbon new-york bangkok
```

Le premier appel vérifie les sources locales et les sorties. Le deuxième prépare les changements. Ajouter `--visual` pour les contrôles d’image. Remplacer `--build` par `--rebuild` pour recalculer tous les décors du studio. Le lot lit les textures précalculées de Kyoto. Il contrôle les traductions, les sources et les droits déclarés avant de consigner les empreintes SHA-256 dans l’inventaire. Les contrôles d’intégrité ne certifient ni les faits ni les autorisations.

| Opération mesurée sur la machine de développement | Décors assemblés | Lots de projections | Temps réel |
| --- | ---: | ---: | ---: |
| Reconstruction des cinq décors, originaux déjà disponibles | 5 | 5 | 72,064 s |
| Même commande en mode incrémental, aucune modification | 0 | 0 | 2,149 s |
| Nouveau moteur de projection, géométrie inchangée | 0 | 5 | 21,587 s |
| Copie isolée, avance de trois mètres de la position de départ du tram | 1 | 1 | 11,747 s |
| Deuxième passe sur la copie identique | 0 | 0 | 0,798 s |

Le [test isolé](../world/tools/test_cinema_batch.py) vérifie que l’ancien lot est refusé, que la couverture de Lisbonne change, que les quatre autres inventaires restent identiques et que les originaux sont intacts. Ces durées dépendent de la charge des deux cœurs partagés. Elles mesurent le travail machine une fois l’art et la recherche terminés. On ne peut pas en déduire le temps de création complet d’une nouvelle ville.

L’ajout d’un parcours du même type consiste à fournir une recette, les illustrations, les inscriptions de provenance, les placements des acteurs et les notes revues dans les trois langues. La liste de domaines autorisés du vérificateur doit être approuvée pour la ville. Le menu lit le catalogue du lot, les fiches apparaissent pour les villes référencées dans l’atlas. Un autre type de rue, de véhicule ou d’intérieur peut encore nécessiter un module. La production à partir du seul nom d’une ville, la validation locale, les droits et la décision de publication restent du travail humain.

### Ressources

L’[inventaire](../world/tools/cinema-inventory.json) compte une première sphère de transition, le manifeste et les textures utiles, y compris les acteurs et le véhicule. Script, interface, carnet, requêtes HTTP et reste de l’atlas exclus. Poids en Mo décimaux. Le stockage compte tous les fichiers servis au studio pour une ville isolée, y compris les formats de repli et les ressources communes.

| Décor | Haute | Équilibrée | Économie | Première sphère avec manifeste | Stockage |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bangkok | 2,69 | 1,77 | 1,36 | 0,24 | 3,52 |
| Lisbonne | 4,17 | 2,64 | 1,70 | 0,34 | 5,89 |
| New York | 3,40 | 2,25 | 1,47 | 0,29 | 4,53 |

La [projection de coûts](cinema-factory.md#capacité-et-coûts) pour 10 à 1 000 décors isole le décor de base. Elle exclut les acteurs et les panoramas. Les heures de recherche et de création par ville n’ont pas été chronométrées séparément. Leurs coûts, ceux des licences et ceux d’un trafic réel restent indéterminés. Aucun achat ni abonnement.

## Fluidité et contrôles

Essais sous Linux avec Chromium et SwiftShader, sans GPU matériel, deux cœurs partagés. `cinema-studio-benchmark.py` compte les soumissions au compositeur pendant 3,2 secondes par phase. `cinema-benchmark.py` compte les changements de caméra de Kyoto pendant 2,25 secondes. Ce sont deux mesures différentes, aucune ne mesure le rafraîchissement physique de l’écran.

| Marche à Lisbonne | Avant | Après | Taille de rendu en mouvement après adaptation |
| --- | ---: | ---: | --- |
| 1 280 × 780, textures haute qualité | 4,2 Hz | 25,8 Hz | 555 × 338 |
| 390 × 844, économie | 20,5 Hz | 31,2 Hz | 295 × 638 |

Le moteur limite le nombre de pixels en mouvement si la cadence est faible ou si le rendu est logiciel. Dans le premier essai, le décor animé remonte à 784 × 478 à l’arrêt. Couper l’animation et s’arrêter restitue le détail fixe. La marche à Kyoto a donné 16,3 et 20,3 mises à jour de caméra par seconde aux deux dimensions, avec respectivement 8,42 et 2,97 Mo de ressources Kyoto, en-têtes compris. Ces échantillons sur serveur local ne prédisent ni la fluidité sur un vrai Chromebook ou téléphone ni le délai sur un réseau mobile.

- Chromium et WebKit ont traversé le salon dans les deux sens, vérifié les vêtements et les changements de point de vue. Les 108 déplacements orientés du réseau de Kyoto ont été testés dans Chromium.
- Les trois niveaux du studio, la perte de contexte, l’absence de WebGL, le clavier, les contrôles tactiles simulés, le son optionnel, la pause, les sources et les trois langues ont été exercés dans Chromium. Sans WebGL 2, le mode 360° permet de regarder et de changer d’étape. La marche continue exige WebGL 2.
- Les prises de vue de contrôle couvrent 23 repères, dont 14 rejoués avec les piétons animés. Une translation de 68 cm et un demi-tour changent le rendu. Le retour à la même pose au même instant restitue exactement les pixels du départ. Le test vérifie la reproductibilité, la crédibilité visuelle reste à apprécier en mouvement.
- Les tests du lot comprennent 106 cas de validation négative pour les décors et 18 contrôles de références. Les contrôles axe sur les écrans testés complètent la navigation clavier. Une revue avec lecteur d’écran reste à mener.

Pour les essais interactifs, lancer le pilote sur le port 3000 puis exécuter au besoin les commandes suivantes. Définir `WIGG_AXE` vers un fichier axe local pour activer les contrôles automatiques d’accessibilité et `WIGG_SHOTS` vers un dossier pour les captures.

```sh
node --test world/tools/test_kyoto*.mjs world/tools/test_cinema*.mjs
python3 -B world/tools/reference-test.py
python3 -B world/tools/test_cinema_entry.py
python3 -B world/tools/test_cinema_studio.py
python3 -B world/tools/test_cinema_walk.py
python3 -B world/tools/test_cinema_walk.py through wardrobe --webkit
python3 -B world/tools/test_kyoto_cinema.py --all --webkit
python3 -B world/tools/test_kyoto_presence.py --webkit
python3 -B world/tools/cinema-benchmark.py
python3 -B world/tools/cinema-studio-benchmark.py --quality high
python3 -B world/tools/cinema-studio-benchmark.py --width 390 --height 844 --quality low
```

## Restauration et publication

La version précédente est conservée sur [codex/kyoto-traversee](https://github.com/wiggmap/wiggmap/tree/f44a57c0c9c0071f3bdd3fcee45cc0e5ba5fa493). Pour comparer sans toucher à la branche de travail, utiliser `git worktree add --detach ../wiggmap-avant-passages f44a57c0c9c0071f3bdd3fcee45cc0e5ba5fa493`. La fabrication n’effectue aucune publication. La mention `blocked` protège le processus interne, sans remplacer le contrôle d’accès d’un hébergement. Attendre la revue des droits et la validation produit avant toute mise en ligne.
