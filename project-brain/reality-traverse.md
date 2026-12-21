# Reality · De la rue au projet de vie

Édition de travail du 21 décembre 2026 UTC. Point de départ [1e27721](https://github.com/wiggmap/wiggmap/tree/1e27721ee549c459cab35c9719cfb05057d28e53). La branche de développement `codex/reality-traverse-engine` conserve le moteur, les dix études, les sources et les tests. La branche locale `codex/reality-traverse` ajoute les fichiers photographiques des six nouvelles promenades pour une revue dans l’espace privé. Ne pas envoyer cette dernière branche sur un dépôt public. Aucun changement de domaine, d’abonnement, de branche principale ou de déploiement.

## Première visite

Lancer `python3 -B pilot/server.py` depuis la racine puis ouvrir [l’accueil](http://127.0.0.1:3000/world/?lang=fr). Dans le pilote complet, le bouton vert mène au [Marais](http://127.0.0.1:3000/world/reality.html?city=paris&lang=fr). Essayer la sortie sud-est, faire demi-tour, puis revenir sur ses pas. Le bouton jaune ouvre trois cadrages du panorama actuel. Les petites flèches latérales désignent les directions qui sortent du cadre. La boussole recentre vers le nord. Le nombre dans la barre correspond aux vues différentes explorées pendant cette visite.

Depuis le plan, sélectionner un carrefour ou une découverte. « Me guider » passe par les liaisons photographiées. « Voir ce point » change directement de point de départ. Le plan distingue la position, les vues explorées, les bifurcations et la suite du trajet. Les longueurs cumulent les segments GPS, sans correction de pente. Elles ne conviennent pas au guidage dans la rue.

« Au fil des trois histoires » cherche le trajet le plus court sur le graphe pour faire découvrir trois textes depuis la position courante. Quand le guide s’arrête, toucher la légende pour en lire la source. « Sur place » rassemble la chronique, le guide municipal, la fiche du pays, WiggLife, WiggMatch, les métiers, Connect et WiggGame. L’entrée Cinéma reste réservée aux villes qui ont un décor illustré. Les simulateurs de transport indiquent l’unité, le périmètre et une hypothèse sur quatre semaines. Les tarifs d’une ville ne valent pas pour un quartier. Aucun loyer de rue ou témoignage ajouté sans preuve.

Le signet conserve localement la photo, le cap, l’inclinaison et le champ vertical. Retour par « Mon monde ». Les réglages permettent de copier un lien cadré. Le défi « Retrouve cette vue » envoie à deux à cinq pas d’un détail photographique du jour. Il faut retrouver la prise de vue puis viser dans la bonne direction. L’indice oriente la caméra et laisse le déplacement au joueur. Le défi partagé indique la date UTC et le parcours. La personne destinataire doit avoir accès à la même version. Pas de compte requis, de classement global ni de rendez-vous en direct.

## Audit et périmètre

Le pilote précédent avait quatre chaînes sans bifurcation, une commande suivante qui incrémentait l’index et un retour qui ne connaissait pas l’itinéraire. L’exposition simultanée de deux façades produisait une image double. L’accès aux photos passait souvent par le globe. Les corrections de cap, les plans OSM et le moteur de projection constituaient une base solide.

| Série ajoutée | Source et date de prise de vue | Capture | Vues / liaisons / bifurcations | Longueur du réseau | HD + léger | Préparation observée |
|---|---|---|---|---:|---:|---|
| [Paris · Place des Vosges](../world/media/reality/paris/data.json) | benoitdd · Panoramax · 09/06/2025 | vélo | 22 / 21 / 3 | 387 m | 22,16 + 4,95 Mo | 299,8 s + 12,3 s |
| [Lyon · Terreaux](../world/media/reality/lyon/data.json) | nuxper_np · Panoramax · 01/06/2025 | vélo | 21 / 20 / 1 | 150 m | 29,82 + 7,31 Mo | environ 345 s + 14,5 s |
| [Kyoto · Higashiyama-ku](../world/media/reality/kyoto-park/data.json) | Irvin Chen · Panoramax · 17/02/2026 | voiture | 12 / 11 / 1 | 178 m | 10,72 + 2,61 Mo | 121,2 s + 8,5 s |
| [Lisbonne · Praça do Império](../world/media/reality/lisbon-centre/data.json) | Rémi_ · Panoramax · 01/01/2024 | marche | 11 / 10 / 0 | 90 m | 12,05 + 2,97 Mo | 79,4 s + 5,4 s |
| [Bangkok · Ratchathewi](../world/media/reality/bangkok-centre/data.json) | mapconcierge · Commons via Mapillary · 18/12/2024 | taxi | 12 / 11 / 0 | 171 m | 8,08 + 2,22 Mo | 37,2 s + 24,7 s |
| [New York · Merchants’ Gate](../world/media/reality/new-york-south/data.json) | Dan_B · Commons via Mapillary · 25/01/2026 | marche | 26 / 26 / 0 | 569 m | 28,89 + 8,31 Mo | 144,2 s + 35,7 s |

La première durée correspond à l’acquisition et l’encodage HD avec temporisations. La seconde comprend la préparation légère et l’inventaire, parfois la carte. Kyoto et Lisbonne incluent quelques candidats non retenus. Les temps dépendent du fournisseur. Pour Paris et Lyon, le travail parallèle de repérage, préparation et premier contrôle a demandé environ 9 min 30 et 8 min selon les journaux des deux essais, hors validation finale des droits et des personnes. La [procédure Panoramax](reality-survey.md) détaille les mesures et les vérifications reproduites en ligne sur quatre parcours. Les temps de relecture de 1,83 s et 1,33 s pour Paris et Lyon portent sur les métadonnées. Ces durées ne permettent pas d’extrapoler un temps complet par ville.

Le [socle](wiggmap-reality.md) et les six ajouts donnent 187 vues, 178 liaisons bidirectionnelles, cinq bifurcations et environ 2,27 km cumulés sur dix réseaux séparés. Les deux promenades de Lisbonne se situent dans Belém. La boucle de Central Park comprend le retour sur l’esplanade après 8,4 m. Les prises de vue de Kyoto se rejoignent près du musée, au débouché du parking. Les raccords changent parfois de lumière, de moment ou de trajectoire. Les flèches ne promettent aucun accès à un passage hors champ ou à un espace non documenté.

## Choix techniques et réutilisation

- Le [comparatif des sources et des coûts](reality-fournisseurs.md) explique le choix de Panoramax et des images disponibles sous licence sur Commons. Aucun appel Google ou Mapillary au runtime. Les photos, recadrages et dérivés conservent la licence CC BY-SA 4.0, les crédits et les URL dans chaque manifeste. Les extraits vectoriels portent le crédit OpenStreetMap et la licence ODbL. Les prises de vue ne sont pas en direct. Les sons optionnels sont synthétiques.
- Le lecteur utilise la même matrice de caméra pour le navigateur, les aperçus et les flèches. La correction de roulis et de tangage reste propre à chaque photo. Les caps ajustés aux traversées parisiennes vivent dans le [registre](../world/references/reality-tracks.json). Le GPS original reste intact. Le mouvement se fait par rotation puis changement de photo avec une remontée d’exposition de 190 ms sans superposition. Le rendu chaud optionnel modifie uniquement l’affichage. Les préférences de réduction du mouvement sont respectées.
- WebGL 1 interpole au raccord horizontal des textures de dimensions puissances de deux. Canvas 2D fonctionne sans accélération et après perte de contexte. Au repos, le calcul logiciel interpole quatre pixels avec un tampon réutilisé. Il allège la projection lors du glissement. La mémoire de décodage applicative garde deux ou trois images en cache, plus les surfaces de rendu. Une seule voisine est anticipée selon le cap ou le guidage, sans anticipation en économie de données ou réseau 2G. Ce plafond ne garantit pas la mémoire totale du navigateur.
- [Pannellum](https://pannellum.org/documentation/reference/) propose des visites et tuiles multirésolution. [Marzipano](https://www.marzipano.net/) et [Photo Sphere Viewer](https://photo-sphere-viewer.js.org/plugins/virtual-tour.html) sont deux autres candidats pour des fonds tuilés ou de vastes visites. Leur intérêt serait à mesurer sur des sources plus grandes. Seuls les rendus maison ont été chronométrés. Aucune géométrie ou image intermédiaire inventée. Les faibles recouvrements et les changements de passants rendent incertaine une reconstruction continue.
- Un graphe et un fond de plan par zone. La [recette](reality-survey.md) identifie les séquences candidates, exige des preuves pour les raccords et rapproche des points d’intérêt sourcés. Les deux collections Commons ont encore demandé une sélection manuelle. L’orientation, les obstacles, la vie privée et les textes trilingues restent soumis à une revue humaine. Le moteur ne rédige ni faits ni tarifs.
- Ajouter une entrée dans `world/references/reality-tracks.json`, un répertoire `world/media/reality/ID` avec `data.json`, `map.json`, `inventory.json`, les WebP et le sous-répertoire `lite`, puis trois notes dans `world/references/tracks/ID.json`. Chaque note porte un titre, un texte et une accroche dans les trois langues, une URL, une date de consultation, une portée et un arrêt. Une cible visuelle et un tarif éventuel ont leurs propres champs. La couche audio comporte des préréglages facultatifs. Le plan, la recherche, les défis, les cartes de choix et le carnet utilisent le catalogue commun.
- Le contrôle du catalogue compare les empreintes des fichiers présents. Une étude secondaire livrée avec son inventaire et ses sources mais sans aucun WebP reste hors de l’interface. Un paquet partiel échoue. Depuis la branche moteur, restaurer les six lots depuis la branche privée ou reconstituer les ressources à partir des sources autorisées après revue, puis reconstruire l’inventaire et les miniatures. Les WebP recompressés peuvent différer selon l’encodeur. La copie de développement sans ces six lots ouvre Kyoto et propose les quatre parcours initiaux. Une URL inconnue affiche une indisponibilité explicite.

## Contrôles de reprise

Depuis la racine, Python 3.11+, Pillow, Playwright, Chromium, Node.js et curl. WebKit pour la deuxième série. `WIGG_AXE` accepte un fichier axe-core local. Le serveur local doit fonctionner pour les tests navigateur. La première commande de reconstruction est utile uniquement après l’installation ou la modification des photos.

```sh
python3 -B world/tools/reality-catalogue.py --build --covers
python3 -B world/tools/reality-build.py
python3 -B world/tools/reality-catalogue.py --require-all
python3 -B world/tools/test_reality_import.py
python3 -B world/tools/test_reality_build.py
python3 -B world/tools/test_reality_survey.py
node --test world/tools/test_reality_route.mjs
python3 -B world/tools/test_reality_entry.py
python3 -B world/tools/test_reality_browser.py
python3 -B world/tools/test_reality_browser.py --engine canvas --webkit --motion
python3 -B world/tools/test_reality_fallback.py
python3 -B world/tools/test_reality_network.py
python3 -B world/tools/test_reality_network.py --webkit lyon paris new-york-south bangkok-centre kyoto-park lisbon-centre
python3 -B world/tools/test_reality_stories.py
python3 -B world/tools/test_reality_audio.py
python3 -B world/tools/reality-bench.py 1
```

- Les tests de graphe couvrent 3 747 couples départ-arrivée dans les dix graphes, y compris les départs et arrivées identiques. Ils contrôlent aussi les capteurs, le retour, le parcours des trois récits depuis chaque vue et les flèches en portrait et paysage. Une collision de deux flèches à 667 × 320 a conduit à réserver des emplacements distincts. Correction également du compteur ouvrant le plan et d’un libellé de boucle.
- Essais en navigateur sur les dix itinéraires dans Chromium, sur les six ajouts dans WebKit et sur les quatre rues originales dans les deux moteurs. Vérifications d’accessibilité automatisées sur les états testés, gestes tactiles émulés, orientation, sauvegarde du cadrage et zoom à deux doigts. Perte de contexte WebGL, CPU ralenti quatre fois, échec HD, panne des deux formats et reprise testés séparément. Niveaux et suspension des dix ambiances sonores mesurés. Pas d’essai sur Chromebook ou téléphone Android physique. Les tests axe ne remplacent pas une revue avec lecteur d’écran.
- Un passage local par mode et par promenade, Chromium 156 à 1 280 × 720, WebGL logiciel SwiftShader. Médiane entre les dix parcours de 481 ms en Canvas léger et 652 ms en WebGL HD pour la première vue prête. Transferts initiaux médians de 0,85 et 1,96 Mo en comptant la voisine anticipée. Première étape médiane de 84 et 200 ms avant fin de l’effet visuel. Ces mesures sur serveur local incluent des essais en parallèle et ne prédisent ni le débit mobile ni les performances du GPU d’un téléphone. Stock complet de 164,66 Mo en HD, 48,30 Mo en léger et 0,23 Mo de vignettes, hors cartes et textes.

## Avant toute diffusion

`python3 -B world/tools/reality-catalogue.py --public` est une vérification volontaire en lecture seule. Elle échoue actuellement sur les dix lots. Elle ne modifie aucun service et ne peut pas empêcher un téléversement indépendant. Avant diffusion, examiner les visages et les plaques à pleine définition, les conditions des instances, les sources et retraits, l’attribution des dérivés et le cache du service worker. Associer la validation à la liste précise des empreintes des images et miniatures. Revoir les prix à chaque changement de barème, en particulier CARRIS en janvier 2027. Les anciennes chroniques ouvertes depuis le pilote conservent leur état de vérification propre.
