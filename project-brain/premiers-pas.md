# Premiers pas · une arrivée en 18 secondes

Essai privé du 24 décembre 2026. La [boussole](boussole.md) reste prioritaire. [Côté fenêtre](cote-fenetre.md) reste restaurable sur `codex/traversees-filmees` au commit `705de48`. La nouvelle branche locale est `codex/entrees-vivantes`. Le code seul peut être repris sur `codex/entrees-engine`, avec la sélection de films désactivée.

## Règle de montage

Un lieu, un geste ou une trajectoire que l’œil peut suivre, une question qui permet de poursuivre sa journée. On doit pouvoir reconnaître le lieu sans lire le nom. Avant de retenir un second plan, montrer ce qui relie les deux. Si le premier suffit, garder le mouvement entier.

| Temps | Traitement |
| --- | --- |
| 0 à 4 s | La Terre se rapproche du centre de la ville. Le passage dans les nuages accompagne l’entrée de la musique. |
| 4 à 18 s | Un plan réel ou deux au maximum. Le titre apparaît en surimpression dans la langue du visiteur puis s’efface. |
| À la fin | La dernière image reste à l’écran. Question sur le quotidien, accès à la ville, à la journée de Kyoto ou au repérage, autre destination, relecture. |

La carte et le film partagent une horloge. Après un clic sur le globe, la descente part du point de vue du visiteur. Une version précalculée est aussi intégrée au MP4 pour les lancements directs et les ressources cartographiques indisponibles. L’animation satellite reste une interprétation qui mélange plusieurs dates. Elle ne suit pas le trajet d’une caméra réelle. Les [sources orbitales](cote-fenetre.md#le-raccord) n’ont pas changé.

Dans l’atlas naturel, les repères portant un triangle, le nom de la ville et le bouton du film lancent la séance. « Le guide », les rues, les modes de données et Reality conservent leurs accès. La sélection depuis l’accueil reste manuelle. Lien d’essai direct sur le pilote local [Kyoto](http://127.0.0.1:3000/world/?view=voyage&id=kyoto&lang=fr&via=play), [Bangkok](http://127.0.0.1:3000/world/?view=voyage&id=bangkok&lang=fr&via=play) et [Lisbonne](http://127.0.0.1:3000/world/?view=voyage&id=lisbon&lang=fr&via=play). Sans `via=play`, le sélecteur reste affiché. La réduction des animations, le mode léger ou l’économie de données font attendre un clic. La réduction des animations saute aussi le vol. Le son reste facultatif et son activation est conservée au passage direct d’un film au suivant.

## Voir et écouter

| Ville | Point de continuité | Sources et dates de publication | Export privé |
| --- | --- | --- | --- |
| Kyoto | La même silhouette et la pagode de Yasaka. Coupe à 13 s. Sur un écran étroit, le cadrage part du toit, suit la passante puis revient sur la pagode. | Ali Alcántara, [30 mars](https://www.pexels.com/video/traditional-stroll-in-historic-kyoto-31385434/) et [31 mars 2025](https://www.pexels.com/video/traditional-kyoto-scene-with-kimono-and-pagoda-31385026/). | 6,86 Mo |
| Bangkok | Une orbite autour du grand Bouddha de [Wat Paknam](https://www.watpaknambhasicharoen.com/temple_tour.php). L’angle change, le stupa passe de gauche à droite. Les [canaux](https://www.watpaknambhasicharoen.com/history.php) donnent l’échelle. Le plan reste aérien. | LayG Traveller, [21 mai 2025](https://www.pexels.com/video/aerial-view-of-bangkok-buddha-statue-and-temple-32150464/). | 7,52 Mo |
| Lisbonne | Le jaune d’un tram derrière la statue sur la Praça do Comércio revient à hauteur de rue. Coupe à 11 s. Deux lieux distincts, sans prétendre suivre le même véhicule. La variante à trois plans avec Belém rompait le fil. | Masood Aslami, [27 avril 2023](https://www.pexels.com/video/the-city-square-in-lisbon-portugal-16549912/). Maria Stella Inzone, [31 janvier 2024](https://www.pexels.com/video/tram-28-lisbona-20065698/). | 7,54 Mo |

Musique instrumentale originale générée avec Sound, 18 s. Même piste AAC intégrée aux trois exports, sans les enregistrements des tournages. Les rushes, la bande-son de travail et les vignettes restent hors du dépôt public. L’ancien module de synthèse musicale est conservé sans chargement. Les dates de tournage sont inconnues. Aucun passant n’est présenté comme habitant, client ou membre.

## Chercher le plan

- [Pexels](https://www.pexels.com/license/) a fourni les cinq plans retenus. Chercher par nom de monument, puis par auteur et séance. Deux plans du même tournage ont résolu le raccord de Kyoto. Les [conditions](https://www.pexels.com/terms-of-service/) n’autorisent pas une redistribution autonome des fichiers. Les utiliser dans la réalisation éditoriale.
- [Pixabay](https://pixabay.com/service/license-summary/) propose aussi des [pagodes et sanctuaires](https://pixabay.com/videos/search/kyoto/) et des [plans du Tage](https://pixabay.com/videos/search/lisbon/). Examiner le lieu, la provenance, la présence de marques, les tiers et les restrictions de redistribution pour chaque plan.
- [Mixkit](https://mixkit.co/free-stock-video/kyoto/) contient notamment des accélérés de carrefours, des temples et des vues de gare. Deux catégories de [licence vidéo](https://mixkit.co/license/) coexistent. Écarter les plans limités aux usages non commerciaux pour le produit.
- Wikimedia Commons reste utile pour des documents précisément datés. Contrôler à chaque fois la licence, l’attribution et la compatibilité des adaptations. Les films d’Eizan de la version précédente montraient mal ce qui distingue Kyoto au premier regard.

Ces catalogues n’ont pas tous fait l’objet d’un montage. La vérification des droits des tiers, des personnes, des lieux, des sculptures, des autorisations de survol et de l’usage commercial doit précéder toute diffusion publique. La licence de la banque ne règle pas toutes ces questions. Ne jamais pousser la branche privée. La version GitHub garde `screenings=[]`, les six catalogues Reality bloqués et les 410 images en attente hors de la sauvegarde publique.

## Répéter le format

Exécuter le serveur de développement existant en local sur le port 3000. Il accepte les requêtes partielles uniquement sur les trois exports désignés. Préparer Python 3.11+, Playwright, Chromium, FFmpeg avec libx264 et ffprobe. Les fichiers d’entrée restent dans un dossier privé hors site, nommés d’après l’identifiant du plan, par exemple `31385434.mp4`. Conserver le WAV de 18 s à part.

```sh
python3 world/tools/arrival.py "$SORTIE" --orbit kyoto bangkok lisbon
for ville in kyoto bangkok lisbon
do
  python3 world/tools/arrival.py "$SORTIE" --assemble "$ville" "$RUSHES" "$MUSIQUE"
done
```

Le rendu du globe réutilise le moteur du site. `world/tools/arrivals.json` définit le premier photogramme, le nombre d’images de sortie, le pas entre les images sources, le recadrage éventuel et l’étalonnage. Le script contrôle les empreintes des fichiers locaux, la cadence, le format et la durée. Il encode directement depuis les rushes et génère une miniature. L’option `--cut` permet aussi de tester un prémontage manuel de 14 s. Utiliser un dossier de sortie neuf. Aucune publication automatique.

Les montages directs mesurés après préparation du globe ont demandé environ 13 s pour Kyoto, 14 s pour Bangkok et 18 s pour Lisbonne sur cet environnement à deux processeurs logiques disponibles. Ces durées excluent la recherche, la licence, le visionnage, l’orbite et le choix des points de coupe. Le traitement ne sait pas décider si les images sont belles ou si un lieu est correctement nommé.

Avant d’ajouter une destination, vérifier et dater ses sources, préparer ses vues satellite et renseigner ses crédits, sa question et ses marqueurs de cadrage dans `world/lib/voyage-reels.js`. Les repères y sont exprimés en secondes depuis le début du film et les positions en pourcentage CSS. Après validation, autoriser explicitement le MP4 sur le pilote et le film dans la liste privée. Masquer l’accès si le contenu manque.

## Contrôles de reprise

```sh
python3 -B world/tools/test_voyage.py --full
python3 -B world/tools/test_arrivals.py
python3 -B world/tools/test_kyoto_thread.py
python3 -B world/tools/test_expedition.py
```

Les deux premiers tests acceptent `WIGG_SHOTS` pour les captures. Le premier accepte aussi `WIGG_AXE` pour axe-core. Vérifier avec et sans WebGL, le toucher, le mode paysage, le son, les sous-titres de lieu, le cadrage entier, l’échec réseau et la reprise. Les essais Chromium en fenêtre mobile ne couvrent pas les décodeurs matériels Android, Chromebook ou iOS.

## Vérification du 24 décembre 2026

Les trois films de 540 images ont été lus intégralement dans Chromium. Sur un passage avec les tests de l’atlas lancés en parallèle, le navigateur a signalé 8 images perdues sur Kyoto, 3 sur Bangkok et 8 sur Lisbonne. Ce relevé dépend de la machine. Les quatre entrées depuis la carte, le mode léger, les liens directs et la reprise après une erreur réseau ont fonctionné. Le parcours de Kyoto a été rejoué en français, espagnol et anglais jusqu’à Connect et les trois tests d’expédition ont réussi.
