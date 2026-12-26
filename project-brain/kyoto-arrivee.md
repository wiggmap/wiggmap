# Kyoto, du globe à la rue

Essai privé du 26 décembre 2026 à partir de `ailleurs` au commit `e4081d8`. La boussole reste la référence. Une décision à l’issue du film suffit. Aller voir à quoi ressemble la vie ici ou vérifier ce qu’on peut se permettre. La page et ses données restent accessibles si la vidéo ne démarre pas.

## Où intervenir

- La branche de code `codex/kyoto-plongee` contient le lecteur, le montage reproductible, l’intégration et le test. Elle désactive la nouvelle séance par défaut dans `world/lib/arrival-edition.js`. L’ancien montage de 21,44 s reste la lecture normale sur cette branche.
- La copie de travail privée `codex/kyoto-projection-privee` contient les films terminés, les affiches et les tuiles. Ne pas la pousser. Les droits sur les médias et les personnes exigent une revue avant toute diffusion publique. Aucun fichier brut ne doit passer dans le site.
- Pour Astra, garder ensemble `world/app.js`, `world/index.html`, `world/kyoto-arrival.css`, `world/lib/{city,films,community,arrival-edition,kyoto-arrival,kyoto-cues}.js`, les outils vidéo et le montage. La retouche de Connect sert à montrer le brouillon ouvert à la demande du visiteur. Ni envoi, ni nouveau membre.
- Pour Claude sur `ailleurs`, garder les contenus du Japon, les références des loyers, les calculs, les chroniques et les renvois dans `world/lib/{country,countries/japan,kyoto-facts,budget,threads,reader}.js`. Coordonner préalablement toute intervention dans les fichiers partagés. Aucun changement de production.
- URL d’essai depuis la racine du pilote local, `/world/?lang=fr&view=place&id=kyoto`. Variante interactive depuis `/world/?lang=fr&view=globe&id=kyoto`. Toucher le repère Kyoto. Une pause révèle une question et une action liées au lieu. Toucher une des six barres pour revenir à une scène.

## Prises et licences

Le générique de `world/lib/kyoto-cues.js` conserve les liens de chaque original et de sa licence en trois langues. L’ordre relève du montage. Les deux trains appartiennent à deux lignes différentes. Les images ne décrivent ni une journée unique ni une correspondance ferroviaire. Recadrage, étalonnage, stabilisation au marché, assemblage, musique et bruitages originaux. Les sons ont été composés pour le film, sans prélèvement de voix ni prétention documentaire. Aucun plan humain généré.

| Temps en secondes | Provenance | Préparation de la copie de travail |
| --- | --- | --- |
| 0 à 4 | Globe WiggMap, NASA Blue Marble et GIBS MODIS, données Copernicus Sentinel-2 modifiées | `orbit.mp4` et `kyoto-orbit-tall.mp4`. Rendu de secours si le visiteur ne vient pas du globe ou si les tuiles tardent. |
| 4 à 6,2 | Arashiyama, photo de Bob Tan du 2 juin 2023, CC BY 4.0 | `air.jpg` en 3 840 × 1 551, poussée numérique identifiée à l’image. |
| 6,2 à 10 | Arrivée à Kintetsu-Tambabashi, リリー 鉄道・旅行 / lily Train & Travel, 15 novembre 2020, CC BY 3.0 | `platform.mp4`, extrait 1 920 × 1 080 commençant à 18,5 s de la source. Entrée à 3,76 s de cet extrait. |
| 10 à 13,4 | Intérieur du train Eizan, Nesnad, 1er janvier 2022, CC BY 4.0 | `eiden.webm`, entrée à 10,77 s. |
| 13,4 à 16,6 | Marché de Nishiki, Nesnad, 30 décembre 2022, CC BY 4.0 | `market.webm`, entrée à 5,86 s. La verrière et la foule restent plus nettes que sur l’essai de fin de bande. |
| 16,6 à 24,4 | Higashiyama, Ali Alcántara, Pexels 31385434, publié le 30 mars 2025 | `walk.mp4`, entrée à 2,02 s. Date exacte de tournage inconnue. Aucun témoignage attribué aux personnes visibles. |

We acknowledge the use of imagery provided by services from NASA’s Global Imagery Browse Services (GIBS), part of NASA’s Earth Science Data and Information System (ESDIS). Contains modified Copernicus Sentinel data 2026. Voir également `pistes-kyoto.md` et les sources de `world/tools/voyage-tiles.py`.

## Reproduction en atelier

Il faut Python 3, NumPy, SciPy, Playwright, Chromium, FFmpeg avec libvidstab et libx264, et ffprobe. Utiliser un dossier de prises autorisées hors serveur et un dossier de sortie neuf. Les trois couches `kyoto-{orbit,region,city}.webp` de la série « Premiers pas » doivent être disponibles dans `world/media/voyages` en local. Pour générer les cartes, voir `world/tools/voyage-map.py` et `world/tools/voyage-tiles.py`.

Dans un premier terminal, lancer le pilote privé avec `python3 -B pilot/server.py --port 6236`. Dans l’autre, rendre les globes, puis le film. La commande de rendu refuse d’écraser un globe déjà présent.

```sh
WIGG_PORT=6236 python3 world/tools/arrival.py "$TAKES" --orbit kyoto
mv "$TAKES/kyoto-orbit.mp4" "$TAKES/orbit.mp4"
WIGG_PORT=6236 python3 world/tools/arrival.py "$TAKES" --portrait --orbit kyoto
python3 world/tools/kyoto-arrival.py "$TAKES" "$FRESH_OUTPUT"
```

Placer uniquement les deux montages finis et leurs deux affiches dans `world/media/films` pour la revue privée. Dans cette seule copie, `hasArrival` accepte l’identifiant `kyoto`. Exécuter `python3 world/tools/test_kyoto_arrival.py http://127.0.0.1:6236/world/`. Vérifier les dates, les lieux, les droits à l’image et les éventuelles restrictions d’usage commercial avant d’envisager une édition publique. Conserver les crédits accessibles même si le film est passé.

## Vérifications et limites

- 24,4 s par piste son et image à 30 images/s. Format large 1 280 × 720, 9 287 692 octets. Portrait 608 × 1 080, 6 657 421 octets. Le lecteur sélectionne un montage à l’ouverture.
- Chromium en formats 320 × 568, 390 × 844, 844 × 390 et 1 366 × 768. Japon, revenu conservé, Kyoto, son, repères, sources, sortie, reprise, bilan après loyer, chronique de 1966 et retour sans redémarrage en français, anglais et espagnol. Question du train vérifiée en français sans publication. Globe interactif testé séparément en 390 et 1 280 px avec rendu 3D logiciel. Arrivée directe, mouvement réduit, mode léger, abandon de chargement et nouvel essai vérifiés sans WebGL.
- Sur une lecture intégrale du tirage HTML privé au format 390 × 844, Chromium a signalé 9 images perdues sur 732 et aucune attente après démarrage. Il s’agit d’une mesure locale ponctuelle. Le tirage HTML personnel embarque le film fini correspondant à l’orientation, alourdit le premier chargement et limite Connect aux brouillons. Le serveur du pilote complet lit les MP4 par plages. Vérifier encore sur appareil physique, particulièrement Safari, Android et réseau mobile.
- Pour revenir au comportement initial, livrer l’édition de code qui possède le drapeau désactivé. L’ancien lecteur et ses médias sont restés en place. Vérification du premier montage sur la version désactivée effectuée au format téléphone.
