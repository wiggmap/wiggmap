# Reality · préparer une promenade à partir des prises de vue

Le programme [reality-survey.py](../world/tools/reality-survey.py) recherche de petits secteurs dans le catalogue Panoramax, sépare les séries discontinues et construit un graphe pour le lecteur Reality. Il réutilise les validateurs, le convertisseur WebP et le constructeur de plan existants. Python 3.11+, Pillow et curl suffisent. Aucune clé, aucun abonnement. Toutes les sorties doivent être nouvelles et hors du dépôt. Le marquage `publication: blocked` signale une étude privée et ne constitue pas un contrôle d’accès.

## Vérifier quatre promenades à partir de leurs sources

Depuis la racine du dépôt, ces commandes relisent les métadonnées publiques des secteurs choisis, sans télécharger de photo ni modifier le site.

```sh
draft=$(mktemp -d)
python3 -B world/tools/reality-survey.py plan --ranges \
  --recipe world/tools/reality-recipes/paris.json \
  --compare world/media/reality/paris/data.json --out "$draft/paris.json"
for id in lyon kyoto-park lisbon-centre
do
  python3 -B world/tools/reality-survey.py plan --boxes \
    --recipe world/tools/reality-recipes/"$id".json \
    --compare world/media/reality/"$id"/data.json --out "$draft/$id.json"
done
python3 -B world/tools/test_reality_survey.py
```

Les deux recettes supplémentaires ont aussi été rejouées sur le catalogue. Shichijō-dōri à Kyoto donne 12 vues et 11 liaisons pour 0,75 s. Le jardin de la Praça do Império donne 11 vues et 10 liaisons pour 0,71 s. Le second parcours de Lisbonne reste dans Belém. Ces deux relectures portent sur une requête chacune et excluent la collecte des images.

Le contrôle exige les mêmes prises de vue, dans le même ordre de lecture, avec crédits, coordonnées, angles, date, fichiers, empreintes déclarées et liaisons identiques. Il tolère l’inversion des extrémités d’une liaison réversible. Les empreintes des originaux sont comparées **entre fichiers de métadonnées** à cette étape. Seule la préparation avec les originaux recalcule ces empreintes. Le contrôle `python3 -B world/tools/reality-build.py paris lyon` vérifie séparément les fichiers WebP, les inventaires et les cartes.

En cas d’échec, examiner les sources. Une photo a pu être retirée, la licence mise à jour, les coordonnées révisées ou la première page remplie par de nouvelles contributions. Aucun rapprochement de substitution. Une ancienne copie privée sert au diagnostic. Il faut recontrôler l’état public avant toute nouvelle diffusion.

## Mesures du 21 décembre 2026 UTC

| Étape | Paris, place des Vosges | Lyon, place des Terreaux |
| --- | ---: | ---: |
| Métadonnées issues de deux rectangles | 115 | 89 |
| Doublons strictement identiques | 1 | 1 |
| Fiches écartées pour licence hors périmètre | 0 | 47 |
| Vues admissibles pour la sélection | 114 | 41 |
| Séries continues détectées | 2 | 5 |
| Paires à examiner au plan | 93 | 127 |
| Raccords ajoutés après vérification humaine | 2 | 3 |
| Vues et liaisons finales | 22 et 21 | 21 et 20 |
| Relecture du catalogue, construction et comparaison | 1,83 s | 1,33 s |
| Même calcul sur réponses locales | 10,71 ms | 7,45 ms |

Un essai réseau par ville, deux requêtes STAC par essai. Pour les temps locaux, médiane de 13 passages dans un même processus Python avec lecture des réponses, du descriptif et du parcours précédent. Le temps de recherche de l’angle juste, la rédaction, la revue des droits et l’acquisition des images sont exclus. Les acquisitions et conversions HD initiales ont demandé environ cinq minutes par ville, avec des pauses entre requêtes. Les scripts des deux collectes initiales étaient différents. Lyon a utilisé directement le compilateur de graphe, Paris a servi de contre-épreuve à partir d’une sélection indépendante. La préparation commune réencode en qualité 89, contre 90 pour la première édition de Paris. Les pixels et l’inventaire d’une nouvelle préparation peuvent donc différer. Le contrôle d’exposition sur la bande centrale des 43 images HD n’a signalé aucune valeur extrême. Il reste indispensable d’inspecter chaque photo.

Les 127 paires lyonnaises illustrent le risque de fausses rues entre passages parallèles. Au carrefour de l’hôtel de ville, le même alignement de bornes, les marches et les barrières figurent sur deux passages à 204 secondes d’intervalle. Ce raccord est documenté. Les deux autres relient les extrémités de collections prises à deux secondes d’intervalle. À Paris, les deux raccords représentent un retour vers le même coin de la place après plusieurs minutes. Les [choix parisiens](../world/tools/reality-recipes/paris.json) et [lyonnais](../world/tools/reality-recipes/lyon.json) conservent leurs justifications.

## Relire une séquence longue dans le Marais

Pour suivre une même prise de vue au-delà des limites d’un rectangle de recherche, `plan --ranges` et `stage --ranges` interrogent la collection en ligne. L’option remplace `--boxes` ou `--input`. Voici un extrait de recette illustrant la sélection des 208 rangs allant de 474 à 681 inclus.

```json
{
  "ranges": [
    {"collection": "fb880ec0-ff78-4a8f-b000-42218c0bf7f7", "first": 474, "last": 681}
  ]
}
```

Le programme accepte au plus six collections et 600 rangs sélectionnés en tout. Il vérifie d’abord les UUID canoniques, les bornes entières de 1 à 1 000 et l’absence de chevauchement dans chaque collection. Il demande ensuite une seule page par collection sur `https://api.panoramax.xyz/api/collections/{uuid}/items?limit=1000`. Pas de pagination automatique. La sélection suit `geovisio:rank_in_collection`, indépendamment de l’ordre des réponses.

Tout rang manquant dans la plage demandée, rang sélectionné en double, UUID de photo réutilisé dans la sélection ou fiche rattachée à une autre collection arrête la relecture. Le programme contrôle le statut, les droits et les métadonnées de **chaque** prise sélectionnée avant toute réduction par `keep`. Il vérifie les liens STAC dans chaque section. Les numéros `first` et `last` dans `ranges` désignent des rangs. Les mêmes clés dans `sections` restent des UUID. L’ajout d’un raccord entre sections exige toujours une justification visuelle et un accord daté.

L’essai hors ligne sur la première édition de Paris a retrouvé 208 prises recevables dans la plage 474–681 de la copie privée. La recette historique a reproduit les 22 vues et 21 liens, angles et crédits compris. Cette vérification ne préjuge pas du statut actuel des photos. Les mesures de la première édition et les deux rectangles exemples sont conservés comme référence historique.

## Préparer une autre rue

```sh
python3 -B world/tools/reality-survey.py scan \
  --bbox 2.3643 48.8548 2.3671 48.8560 --out "$draft/sud"
python3 -B world/tools/reality-survey.py scan \
  --bbox 2.3643 48.8560 2.3671 48.85655 --out "$draft/nord"
python3 -B world/tools/reality-survey.py scan \
  --input "$draft/sud/stac.json" "$draft/nord/stac.json" \
  --out "$draft/ensemble.json"
```

1. **Repérer les séries.** Les coordonnées suivent l’ordre ouest, sud, est, nord. Un rectangle de 0,1° de côté au maximum, première page limitée à 100 résultats. `scan --bbox` crée le rapport et une copie de travail STAC sans l’EXIF complet. `--input` accepte des tableaux de fiches ou des collections STAC avec `features`, jusqu’à 600 fiches au total. Les doublons divergents arrêtent le traitement. Les rejets figurent par position dans les données d’entrée.
2. **Choisir les vues.** Reprendre les objets `sections` du rapport dans une recette JSON avec `id`, `area` et, si nécessaire, `start` (UUID), `facing` (degrés), `boxes` (un à six rectangles). Chaque section désigne les UUID `first` et `last` et le nombre complet `count`. On peut préciser une liste croissante `keep` d’UUID avec les extrémités. Les vues omises doivent être présentes dans le relevé continu et les pas conservés rester sous le seuil de 40 m. `order` permet une permutation finale pour conserver les liens des lecteurs existants. Les champs `files`, `poses` et `hashes` sont indexés par UUID. Les angles bruts restent distincts des corrections.
3. **Vérifier sur place et sur le plan.** Les liens automatiques exigent collection, auteur, jour et mode de capture communs, rangs et liens STAC réciproques, délai de 0 à 90 s, distance supérieure à 25 cm et au plus 40 m. Le mode de capture peut rester inconnu. Examiner les sauts de cap, les marches plus courtes que la précision GPS et les changements de niveau. `junctionCandidates` suggère des rapprochements à 12 m maximum, jusqu’à 25 m pour un retour documentable le même jour par le même auteur ou dans une même collection. Une validation humaine explicite par paire est exigée dans `junctions` avec UUID `a`, UUID `b`, `checked`, `evidence` et `approved: true`. Examiner les deux angles, le sens de prise de vue et les obstacles. Les liens ne constituent jamais un guidage de terrain.
4. **Rapprocher des lieux documentés.** L’option `scan --pois lieux.json` accepte une liste d’objets avec `name`, `lat`, `lon`, `source`, `url` HTTPS et `checked` au format ISO. Elle propose la photo la plus proche à 60 m maximum. Confirmer visibilité, étage, accès et portée du texte avant toute intégration éditoriale. Les suggestions restent hors du lecteur.
5. **Préparer et inspecter.** Après contrôle de la licence, des personnes, des plaques et de chaque transition, lancer la préparation sur les originaux autorisés. Les fichiers JPEG doivent porter le nom de sortie avec extension `.jpg`. `hashes` lie chaque UUID à l’empreinte SHA‑256 de son original. Le plan local peut être remplacé par `--fetch-map` pour une petite requête Overpass. Le mode `--download` remplace `--raw` uniquement après interrogation actuelle du catalogue par `--boxes` ou `--ranges`, dans la limite de 24 vues, 20 Mo par JPEG et une pause de dix secondes par transfert. Ce téléchargement vise les deux hôtes Panoramax étudiés et refuse les redirections. Conserver assez d’espace temporaire pour les originaux et les deux formats WebP. Vérifier les alertes et les fichiers avant copie sur une branche de travail.

```sh
python3 -B world/tools/reality-survey.py stage --ranges \
  --recipe world/tools/reality-recipes/paris.json \
  --raw /chemin/prive/originaux --map world/media/reality/paris/map.json \
  --reviewed-rights-and-privacy --out "$draft/paris"
```

Avec `--input`, le programme accepte uniquement des originaux locaux vérifiés par empreinte. La consultation d’une ancienne copie STAC ne permet jamais `--download`. Une longue promenade de plus de 24 vues exige également les originaux locaux. Un relevé peut comprendre jusqu’à 600 prises candidates pour une étude finale de 120 vues maximum. Pour la suite du contrôle des deux niveaux WebP, voir [le guide de revue photographique](reality-quality.md).

## Limites de la validation

Seules les images publiques `anyone`, `ready`, en 360°, format 2:1, 2 048 à 12 000 pixels de large, CC BY-SA 4.0, créditées et issues de Panoramax OSM France ou OSM Taiwan passent le filtre. Les métadonnées françaises, notamment les angles et coordonnées dans les recettes, proviennent de Panoramax OpenStreetMap France, [Licence Ouverte 2.0 et CC BY 4.0](https://panoramax.openstreetmap.fr/api/pages/end-user-license-agreement/fr). Les auteurs des photos sont benoitdd à Paris, nuxper_np à Lyon, Rémi_ à Lisbonne et Irvin Chen à Kyoto ([Panoramax Taiwan](https://panoramax.osm.tw/api/pages/end-user-license-agreement/zh-hant)). Les crédits individuels figurent dans chaque manifeste. Les autres fournisseurs et les obligations OSM sont étudiés dans [le comparatif](reality-fournisseurs.md).

Une résolution élevée ne garantit pas la netteté. Les seuils de distance, de temps, de précision GPS, de contraste et de luminosité sont des choix du pilote. Le filtre ne vérifie ni consentement, ni floutage complet, ni droit à l’image. Pour un déploiement étendu, utiliser les exports du catalogue, suivre les demandes de retrait et valider les parcours avec les contributeurs locaux. Le lecteur ne contacte aucun fournisseur photographique pendant la promenade.
