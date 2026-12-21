# Studio · Cinq décors et un moteur de promenade

> Les métrages et mesures de cette fiche concernent la première version. Les volumes de marche, les accès aux commerces et les mesures de la version suivante figurent dans [Trois rues ouvertes](rues-ouvertes.md).

Banc d’essai privé sur `codex/cinema-passages`. Ces rues et commerces sont imaginaires. Une distance dans le décor ne mesure aucun trajet réel. Les [repères documentaires](cinema-sources.md) ont leurs propres sources et périmètres.

## Parcourir

Depuis la racine du dépôt, lancer `python3 pilot/server.py --bind 127.0.0.1 --port 3000`, puis ouvrir un parcours. Changer `lang=fr` en `lang=en` ou `lang=es`. Pour comparer les extrêmes, ajouter `&quality=low` ou `&quality=high`.

- [Lisbonne](http://127.0.0.1:3000/world/studio.html?city=lisbon&lang=fr). Partir du café, suivre la mosaïque jusqu’à l’arrêt du tram puis déboucher sur le belvédère aux azulejos. Le rail et les personnages suivent la pente de 6,5 % choisie pour la scène.
- [New York](http://127.0.0.1:3000/world/studio.html?city=new-york&lang=fr). Passer sous les auvents, observer les taxis en sens opposés, les traversées et les globes de la bouche de métro.
- [Bangkok](http://127.0.0.1:3000/world/studio.html?city=bangkok&lang=fr). Chercher la balance et les paniers, se déplacer latéralement entre les étals, rejoindre la dernière travée pour voir passer le bateau.
- [Rio](http://127.0.0.1:3000/world/studio.html?city=rio-de-janeiro&lang=fr). Longer la mosaïque, regarder les ouvertures du kiosque, passer le banc et se retourner sous les guirlandes.
- [Kyoto](http://127.0.0.1:3000/world/studio.html?city=kyoto&lang=fr). Le studio réutilise la géométrie et les textures de la rue, y compris les volumes du [salon de thé](kyoto-salon.md). Pour l’expérience intégrale, ouvrir [la promenade de Kyoto](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=free).

Les deux avenues offrent 30 m de marche chacune, le marché et la terrasse 16 m chacun, Kyoto 40 m sur son axe principal. Les silhouettes dans les vitrines sont peintes. Les piétons mobiles sont fictifs. L’eau, les lointains et certains passants restent fixes. En vue oblique, les répétitions des fenêtres, la faible profondeur des commerces et les profils plats des arbres deviennent visibles. Le terminus du tram reste sombre sous le pont. La bouche de métro est un décor sans accès aux quais. La pente applique un cisaillement uniforme, y compris aux toitures. Les trajets des véhicules restent linéaires. Aucune correspondance documentaire entre ces rues et les cartes du carnet n’est revendiquée.

## Reproduire et vérifier

Version de référence pour une comparaison octet par octet sous Linux avec Node 24.22.3, Sharp 0.35.5, libvips 8.18.7, libwebp 1.6.0 et la police DejaVu Sans pour les enseignes. Les dépendances de fabrication restent hors du navigateur. Les commandes suivantes lisent les fichiers depuis la racine du dépôt.

```sh
node world/tools/cinema-factory.cjs --check
node world/tools/cinema-verify.cjs
python3 -B world/tools/reference-check.py
node world/tools/cinema-costs.cjs
```

Pour reconstruire un quartier, utiliser `node world/tools/cinema-factory.cjs lisbon`. Sans identifiant, la commande régénère tout le studio. `--catalog` reconstruit uniquement `media/workshop/index.json`. Kyoto utilise directement les deux jeux de textures de `world/media/kyoto/free`. Après un changement dans cette source, générer au besoin `node world/tools/build_kyoto_street.cjs --web`, puis `node world/tools/cinema-factory.cjs kyoto`. Le studio ne modifie aucun fichier d’origine.

Une fois la géométrie figée, avec Python Playwright et Chromium installés, lancer `python3 -B world/tools/cinema-panorama.py lisbon` pour recalculer la couverture et les sphères de repli du quartier. Kyoto conserve ses sphères existantes. `python3 -B world/tools/cinema-views.py` contrôle le moteur, `--output DOSSIER` enregistre les vues JPEG, `--full-only` limite le test à la haute qualité. La [chaîne de fabrication](cinema-passages.md) peut aussi préparer par lot les seules destinations modifiées. Le [test du studio](../world/tools/test_cinema_studio.py) couvre l’interface séparément.

## Construire une nouvelle rue

1. **Droits.** Consigner dans un registre privé l’original, l’auteur, la date, l’adresse éventuelle, la licence et sa preuve, les droits des personnes, l’usage commercial, les recadrages admis et la procédure de retrait. Les recettes listent les illustrations WiggMap réutilisées. Un arbre issu du décor de Kyoto ne constitue aucune preuve botanique concernant Lisbonne. Contrôler aussi les acteurs, les véhicules et les sources éditoriales. Les mentions `publication: blocked`, `rights: illustration-review-required` et `noindex` ne contrôlent pas l’accès. Garder ces fichiers hors déploiement public avant autorisation.
2. **Espace.** Créer une recette dans [destinations](../world/destinations/) avec identifiant, titre, ville et avertissement en trois langues, matériaux locaux et étapes `[x,s,cap,fr,en,es]`. Axe x vers l’est, y vertical et s vers le nord. Cap en radians, zéro vers le nord et positif vers l’est. `bounds` limite la marche, `floor` limite le sol dans l’ordre gauche, droite, début, fin. Un carrefour praticable exigerait un domaine de collision supplémentaire.
3. **Construction.** L’édition [avenue](../world/tools/cinema-avenue.cjs) lit `layout`. Définir les coupes d’une élévation illustrée dans `atlas`, les séquences de commerces et d’étages de chaque façade dans `banks` et l’orientation du fond dans `skyline`. Renseigner chaussée, rails, traversées, palette, arbres, tables, lampadaires et arrêt. `landing` ajoute le belvédère. `repeat` règle la période du sol et `slope` la variation de hauteur par mètre. Les types `pier` et `terrace` ont leurs propres structures dans [cinema-sets.cjs](../world/tools/cinema-sets.cjs). Adapter les recadrages à chaque nouvel original.
4. **Vie locale.** `motion` porte l’origine, la direction unitaire, la vitesse et la période spatiale des véhicules. `people` fixe les pistes des piétons, les pauses, les silhouettes et les teintes. Le lecteur gère les animations et le son. Vérifier les croisements et les arrêts à vitesse réelle. Ajouter les [notes locales](../world/references/local-life.json) après vérification indépendante.
5. **Contrôles.** La [fabrique](../world/tools/cinema-factory.cjs) émet `set.json`, WebP et `provenance.json` avec empreintes SHA-256 de la recette, des sources du décor et des sorties. Une nouvelle empreinte ne vaut pas autorisation. Les deux qualités partagent la géométrie. Les deux premières textures sont le ciel équirectangulaire et le sol. Limites internes de 7 Mo et 24 MP en haute qualité, 1,7 Mo et 5 MP en compact. Exception Kyoto avec salon de thé, 7,6 Mo et 27 MP, 1,95 Mo et 5,7 MP. Contrôler les raccords du ciel, les angles obliques, les deux sens de marche, les tailles humaines et les langues avec des personnes familières du lieu.

## Mesures du 21 décembre 2026

Les tailles en octets incluent le manifeste et les textures du décor. Les suppléments mesurent séparément les atlas des véhicules et passants communs chargés à froid. Ils excluent l’interface, les sphères et les couvertures. Les textures d’acteurs peuvent être partagées entre plusieurs visites.

| Décor | Panneaux | Haute | Compact | Supplément haute / compact | CPU en s |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bangkok | 1 806 | 1 424 744 | 365 894 | 1 120 636 / 850 982 | 4,331 |
| Kyoto | 1 073 | 7 173 704 | 1 704 230 | 0 / 0 | 0,100 |
| Lisbonne | 1 338 | 2 715 188 | 574 140 | 1 187 060 / 857 198 | 4,373 |
| New York | 2 087 | 2 211 732 | 450 938 | 1 015 094 / 836 632 | 4,341 |
| Rio | 1 218 | 841 561 | 215 109 | 0 / 0 | 2,525 |

Sur machine partagée, `--check` a reproduit cinq exports en 30,168 s cumulées, 15,670 s de CPU et 405,3 Mio de mémoire résidente au pic. La ligne Kyoto mesure l’adaptation d’une source déjà calculée. L’essai exclut la production des originaux, la génération des panoramas et la relecture.

Les essais ont rejeté 106 entrées invalides en mémoire. Le contrôle local a retrouvé 292 textures et 19 notes en trois langues. Dans Chromium avec SwiftShader, 23 arrêts en 640 × 360 puis 288 × 512 ont donné une image différente après translation et demi-tour puis un retour exact au départ pour le même instant. Le contrôle de circulation sans piétons a mesuré un changement d’image à 1,3 s pour les trois rues motorisées. Un second passage avec `--actors lisbon new-york bangkok` a confirmé le retour exact pour les 14 arrêts des trois parcours avec piétons, aux deux niveaux de qualité. Ces essais ne mesurent ni le débit d’images sur téléphone physique ni la crédibilité des gestes.

## Capacité et coûts

Hypothèse de 1 000 ouvertures à froid par quartier et par mois, moitié haute qualité, moitié compact. Stockage des deux niveaux et de la provenance, sans déduplication. La première colonne de chaque paire modélise le mélange à parts égales des quatre quartiers hors Kyoto. La seconde modélise des quartiers aussi lourds que Kyoto. Unités décimales. Ces projections concernent uniquement le décor.

| Quartiers | Stockage Go, mélange / Kyoto | Transfert mensuel Go, mélange / Kyoto | Exemple R2 USD, mélange / Kyoto |
| ---: | ---: | ---: | ---: |
| 10 | 0,021 / 0,088 | 11,00 / 44,39 | 0 / 0 |
| 100 | 0,212 / 0,882 | 109,99 / 443,90 | 0 / 0 |
| 500 | 1,062 / 4,409 | 549,96 / 2 219,48 | 0,72 / 7,56 |
| 1 000 | 2,123 / 8,818 | 1 099,91 / 4 438,97 | 4,68 / 18,36 |

Le [calculateur](../world/tools/cinema-costs.cjs) accepte `--loads`, `--lowFraction` et vos propres tarifs `--storage`, `--egress`, `--hours`, `--rate`, `--license`, `--render` au format `--nom=valeur`. Les résultats restent nuls au sens JSON si les paramètres nécessaires manquent.

Exemple [Cloudflare R2 Standard](https://developers.cloudflare.com/r2/pricing/), tarifs relevés le 21 décembre 2026, scénario de nouvelle souscription en janvier 2027. Le calcul déduit 10 Go-mois, un million d’écritures et dix millions de lectures, puis applique aux unités supplémentaires entières 0,0185 USD par Go-mois, 4,50 USD par million d’opérations A, 0,36 USD par million d’opérations B et une sortie gratuite. Un espace sans autre usage, un envoi par fichier dans le mois, aucun cache. Le calcul exclut les suppléments, le reste du site, les sauvegardes, taxes et frais de création. Les zéros dépendent des quotas disponibles. Les tarifs peuvent changer. Aucun service souscrit.
