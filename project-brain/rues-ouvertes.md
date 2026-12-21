# Trois rues ouvertes

Version de travail du 21 décembre 2026 sur `codex/rues-ouvertes`. Le point de retour est [la version Kyoto du 21 décembre](https://github.com/wiggmap/wiggmap/tree/8264e4e01f015a4dbd046705ce38a811b06729be). Les illustrations sont générées et les lieux imaginaires. Les distances sont celles du modèle en mètres. Elles ne décrivent aucun trajet mesuré dans les villes réelles.

## Traverser la porte

Depuis la racine du dépôt, lancer `python3 pilot/server.py --bind 127.0.0.1 --port 3000`. Les liens de cette page utilisent ce serveur local. La prévisualisation personnelle dépend du serveur de développement. Les textes existent aussi avec `lang=en` et `lang=es`.

1. Sélectionner le losange sur la ligne de promenade. Il place le regard devant l’ouverture. Avancer avec ↑ ou le joystick. Relâcher la commande sur le seuil et regarder derrière soi.
2. Toucher le centre du joystick ou appuyer sur **R** pour faire demi-tour sur place. **P** suspend ou relance les animations. Glisser sur la scène pour choisir le regard.
3. Depuis la rue, **Entrer** ou **E** guide jusqu’au comptoir. La marche ou un glissement manuel reprend la main. Le bouton **Sortir** pivote vers la porte, traverse le seuil et remet la suite de la rue dans le champ.
4. Activer le son puis écouter la différence entre le trottoir et le comptoir. L’ambiance est créée localement. Ouvrir la note en bas de l’écran pour retrouver la source de chaque découverte.

### [Lisbonne](http://127.0.0.1:3000/world/studio.html?city=lisbon&lang=fr) · 30 → 70 m

Descendre près du tram, [traverser la devanture](http://127.0.0.1:3000/world/studio.html?city=lisbon&lang=fr&stop=1) puis reprendre la promenade jusqu’au belvédère. Dans la pastelaria, la note raconte pourquoi une cloche appelle les gourmands.

| Après la sortie | Au comptoir |
| --- | --- |
| ![Tram et promenade en pente](rues-ouvertes/lisbon-retour.jpg) | ![Vitrines et carreaux de la pastelaria](rues-ouvertes/lisbon-interieur.jpg) |

### [Bangkok](http://127.0.0.1:3000/world/studio.html?city=bangkok&lang=fr) · 16 → 46 m

S’arrêter devant [la cuisine ouverte](http://127.0.0.1:3000/world/studio.html?city=bangkok&lang=fr&stop=2), découvrir le pad see ew et suivre la passerelle jusqu’au bateau.

| Après la sortie | Au comptoir |
| --- | --- |
| ![Sous la halle](rues-ouvertes/bangkok-retour.jpg) | ![La cantine du marché](rues-ouvertes/bangkok-interieur.jpg) |

### [New York](http://127.0.0.1:3000/world/studio.html?city=new-york&lang=fr) · 30 → 72 m

[Entrer au deli](http://127.0.0.1:3000/world/studio.html?city=new-york&lang=fr&stop=1). Le carnet donne deux exemples de traitement fiscal d’un bagel selon sa préparation. Ressortir, longer les vitrines et chercher la structure d’acier au-dessus de la chaussée.

| Après la sortie | Au comptoir |
| --- | --- |
| ![Passant et avenue](rues-ouvertes/new-york-retour.jpg) | ![Deli et rayonnages](rues-ouvertes/new-york-interieur.jpg) |

## Continuité

Les scènes réutilisent [le moteur de Kyoto](../world/lib/cinema-space.js), les passages dans les volumes de marche et les rigs des passants. Les [plans](../world/destinations/) décrivent les limites, le seuil, les repères et les trajectoires. La [fabrique des commerces](../world/tools/cinema-shop.cjs) place les volumes, leurs matériaux et le point d’arrivée dans le repère métrique de la rue. Un seul chargement du décor suffit. Les mêmes objets restent en mémoire des deux côtés de la porte. La vapeur partage la profondeur des meubles. Les bruits de circulation restent du côté de l’ouverture.

Le [guidage](../world/lib/cinema-path.js) passe par l’ouverture même si l’on repart vers un autre repère depuis un coin de la pièce. La [marche manuelle](../world/lib/cinema-drive.js) garde le contact avec le sol et glisse contre les murs. Le réglage système de réduction des mouvements rend les trajets guidés instantanés. La marche manuelle reste continue en WebGL2. Avec `mode=360` ou sans WebGL2, les panoramas correspondent aux stations et au comptoir, avec changement de point fixe.

Les passants partagent des articulations et des cycles de marche. Les textures et accessoires suivent le corps. La trajectoire tient compte du visiteur et des autres passants. La planche ci-dessous isole les trois nouvelles tenues sous huit angles. Elle sert au contrôle des raccords du dos, des profils et des sacs.

![Profils de Lisbonne, Bangkok et New York dans le moteur](rues-ouvertes/tenues.jpg)

## Mesures et contrôles

L’[inventaire](../world/tools/cinema-inventory.json) compte les fichiers du décor, les personnages, les véhicules et le premier panorama. Tailles arrondies en Mo décimaux, hors scripts, audio procédural et cache. Le chargement effectif dépend de la vitesse de rendu et du cache des ressources communes.

| Décor | Léger | Intermédiaire | Haute qualité | Manifeste et première sphère seuls |
| --- | ---: | ---: | ---: | ---: |
| Lisbonne | 2,91 | 3,84 | 6,36 | 0,44 |
| Bangkok | 2,51 | 2,86 | 4,54 | 0,34 |
| New York | 2,63 | 3,41 | 5,37 | 0,40 |

Le 21 décembre, une passe locale par ville de [cinema-studio-benchmark.py](../world/tools/cinema-studio-benchmark.py) dans Chromium avec SwiftShader a donné les résultats suivants. Les mesures portent sur les commandes de rendu soumises pendant 3,2 secondes par phase. Elles n’indiquent ni la cadence réellement affichée ni les performances d’un appareil physique. Le moteur réduit la résolution pendant la marche sur ce rendu logiciel. Le test utilise un serveur local sans latence mobile simulée.

| Décor et profil | Fenêtre | 3D prête | Observation, Hz | Marche, Hz | 90ᵉ percentile de l’intervalle en marche |
| --- | --- | ---: | ---: | ---: | ---: |
| Lisbonne, haut | 1 280 × 780 | 3,46 s | 11,6 | 21,7 | 67 ms |
| Bangkok, léger | 390 × 844 | 2,62 s | 14,5 | 23,9 | 61 ms |
| New York, intermédiaire | 1 280 × 780 | 2,75 s | 8,6 | 16,0 | 73 ms |

New York reste le point faible de ce test, surtout à l’arrêt. À mesurer sur matériel mobile avant ouverture au public.

- Tests de géométrie à 60 pas par seconde simulée, depuis toutes les étapes et tous les coins des salles. Contrôles de collision, retour et changement de direction en cours de traversée.
- Vérification du même canevas WebGL visible, sans bascule en panorama, pendant les passages manuels et guidés. Chromium et WebKit sur Linux. Ordinateur, format paysage tactile et format téléphone simulés. Les contrôles de rendu comparent les pixels après retour à la même pose et au même temps de simulation.
- Les tests de foule simulent notamment 117 secondes de marche et les croisements. Le test du son compare le niveau du bruit routier sur le trottoir, en salle et après la sortie. Les tests du studio incluent les trois langues, le mode 360°, la perte du contexte WebGL et les contrôles automatisés axe avec `WIGG_AXE`.
- Les 22 [notes sourcées](cinema-sources.md) ont des contrôles de langue, de rattachement aux étapes et de présence des passages cités dans les documents des éditeurs. Ces contrôles ne remplacent pas une nouvelle lecture avant publication.
- Le test de fabrication isolé déplace le tram, vérifie le refus d’un inventaire périmé, recompile uniquement Lisbonne puis confirme qu’une seconde exécution ne refait aucune scène.

Commandes de contrôle avec Node, Sharp, Python 3.11+, Playwright, Chromium et WebKit. Les tests interactifs utilisent le serveur ci-dessus. La procédure de construction et les dépendances figurent dans [la fiche de fabrication](cinema-factory.md).

```sh
node --test world/tools/test_kyoto*.mjs world/tools/test_cinema*.mjs
python3 -B world/tools/cinema-batch.py
python3 -B world/tools/test_cinema_batch.py
python3 -B world/tools/cinema-views.py --actors lisbon new-york bangkok
python3 -B world/tools/test_cinema_people.py
WIGG_BROWSER=webkit python3 -B world/tools/test_cinema_people.py
python3 -B world/tools/test_cinema_shops.py
python3 -B world/tools/test_cinema_shops.py --webkit
python3 -B world/tools/test_cinema_shops.py --motion
python3 -B world/tools/test_cinema_sound.py
python3 -B world/tools/test_cinema_studio.py
python3 -B world/tools/test_cinema_entry.py
python3 -B world/tools/reference-test.py
```

## Ce qui reste à travailler

Un commerce accessible par rue, côté gauche. Les autres vitrines et l’entrée du métro restent des éléments du décor. Les personnes au comptoir sont des illustrations fixes. Les passants mobiles utilisent un rendu hybride qui peut laisser apparaître des aplats de très près. Des éléments de façade se répètent et le raccord du panorama fluvial reste visible sous certains angles. Le fleuve est texturé, le bateau se déplace. Les contrôles logiciels ne mesurent pas la fluidité sur un téléphone ou Chromebook physique. L’examen éditorial et des droits avant publication reste ouvert. Les cinq destinations restent bloquées à la publication.
