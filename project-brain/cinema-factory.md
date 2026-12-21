# Studio · Trois décors pour éprouver un même moteur

Banc d’essai privé sur `codex/kyoto-traversee`. Les scènes sont des fictions illustrées. L’échelle de construction sert à déplacer la caméra. Elle ne décrit ni la voirie d’une ville, ni la distance réelle entre deux adresses.

## Visiter

Lancer `python3 pilot/server.py --bind 127.0.0.1 --port 3000` depuis la racine du dépôt. Le studio partage le lecteur WebGL 2 avec la rue libre. Les trois parcours acceptent `lang=fr`, `lang=en` et `lang=es`. On peut forcer `quality=high` ou `quality=low` pour comparer les textures.

- [Rio, la terrasse de la baie](http://127.0.0.1:3000/world/studio.html?city=rio-de-janeiro&lang=fr). Longer la mosaïque, regarder les deux ouvertures du kiosque, passer le banc et se retourner sous les guirlandes. Les plots et les fils en courbe se détachent de la baie au fil du déplacement.
- [Bangkok, la halle sur le fleuve](http://127.0.0.1:3000/world/studio.html?city=bangkok&lang=fr). Chercher la balance à gauche. Regarder les paniers au premier plan passer devant l’étal en faisant un pas latéral. Rejoindre la dernière travée, où la vue s’ouvre sur le bateau.
- [Kyoto, la rue de la pagode](http://127.0.0.1:3000/world/studio.html?city=kyoto&lang=fr). Retrouver la géométrie de référence. Le studio teste les décors seuls. La [promenade de Kyoto](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=free) assure l’intégration des personnages.

Rio et Bangkok proposent chacun quatre arrêts sur 16 m et de la marche entre eux. Kyoto en propose cinq sur 40 m. Le sol, la charpente, les assises, les tablettes, les balustrades, les ombres de contact et les lumières sont positionnés dans le même espace. La caméra peut bouger indépendamment des arrêts. Les personnages des deux nouvelles scènes sont peints dans les images. Les fonds lointains sont composés à partir d’illustrations planes et raccordés sur une sphère. Le bateau reste immobile. Certaines répétitions, les contours des accessoires et le manque de profondeur des commerces deviennent visibles en les regardant de près ou de biais. Ces tests ne proposent ni intérieur accessible ni capture documentaire.

## Reproduire et vérifier

Matériel source déjà versionné. Essai local sous Node 24.22.3 avec Sharp 0.35.5, libvips 8.18.7 et libwebp 1.6.0. Utiliser les mêmes versions pour comparer les fichiers octet par octet. Aucun service de rendu distant. Le visiteur n’installe aucun de ces outils. Depuis la racine du dépôt, sur une copie de travail propre, les commandes suivantes vérifient les livrables sans les modifier.

```sh
node world/tools/cinema-factory.cjs --check
node world/tools/cinema-verify.cjs
python3 -B world/tools/reference-check.py
node world/tools/cinema-costs.cjs
```

Pour reconstruire un seul quartier, utiliser par exemple `node world/tools/cinema-factory.cjs bangkok`. Sans identifiant, la commande régénère tous les dossiers du studio. Le décor de Kyoto lit directement les deux jeux de textures déjà produits dans `world/media/kyoto/free`. Si cette source a changé, reconstruire d’abord son export via `node world/tools/build_kyoto_street.cjs --web`, puis son adaptation via `node world/tools/cinema-factory.cjs kyoto`. La fabrique ne réécrit jamais les fichiers de la promenade.

Avec Playwright Python, Chromium et le serveur local en marche, lancer `python3 -B world/tools/cinema-views.py`. L’option `--output DOSSIER` enregistre les vues de contrôle en JPEG. Les tests de l’interface se trouvent dans [test_cinema_studio.py](../world/tools/test_cinema_studio.py).

### Ajouter un lieu

1. **Partir des droits et d’un récit.** Consigner dans un registre privé l’original, l’auteur, la date, la localisation fiable éventuelle, la licence et sa preuve, l’autorisation des personnes, la portée commerciale, les recadrages admis et la procédure de retrait. Les fichiers actuels réutilisent des illustrations WiggMap. Les recettes listent chaque entrée. Le pot de fleurs vient du fonds illustré de Kyoto. Aucun droit commercial supplémentaire n’a été établi. Vérifier les sources indépendantes du [carnet](cinema-sources.md) séparément.
2. **Définir l’espace.** Créer une recette dans [destinations](../world/destinations/) avec identifiant, titre, avertissement dans les trois langues, matériaux locaux et étapes `[x,s,cap,fr,en,es]`. Axe x vers l’est, y vers le haut et s vers le nord. Cap en radians, zéro vers le nord et positif vers l’est. `bounds` limite la marche. `floor` limite le sol dans l’ordre gauche, droite, début, fin. Dans ces versions la marche suit un corridor rectangulaire dégagé. Un carrefour praticable exigerait un autre domaine de collision.
3. **Construire.** Les recettes `pier` et `terrace` combinent un horizon calculé localement, un sol périodique, des structures et des accessoires. Un changement complet de typologie demande une nouvelle fonction dans [cinema-sets.cjs](../world/tools/cinema-sets.cjs). Les tracés et recadrages suivent les illustrations sources. Les adapter quand l’image change. Le contrat du lecteur se limite à deux listes ordonnées de textures, des panneaux `[origine xyz, vecteur u xyz, vecteur v xyz, index, type, gain]`, les lumières et les zones d’ombre. Les deux premières textures sont le ciel équirectangulaire et le sol. Les deux niveaux utilisent la même géométrie.
4. **Contrôler.** La [fabrique](../world/tools/cinema-factory.cjs) produit `set.json`, les textures WebP et `provenance.json` avec empreintes SHA-256 de la recette, des originaux et des sorties. Vérifier les modifications des images originales avant toute régénération. Un fichier d’empreintes recalculé ne vaut pas une approbation. Le contrôle rejette notamment un obstacle fixe dans le corridor, une texture invalide, une direction non finie ou une traduction manquante. Les plafonds internes par décor sont 7 Mo et 24 mégapixels en haute qualité, 1,7 Mo et 5 mégapixels en compact.
5. **Relire et essayer.** Vérifier les deux sens de marche, les contrechamps, les raccords du ciel, les tailles humaines et les angles obliques. Contrôler les sources locales et les langues avec des personnes familières du lieu. Ajouter explicitement la ville au registre d’essai du [studio](../world/lib/studio.js), au carnet, puis à ses contrôles. Les mentions `publication: blocked`, `rights: illustration-review-required` et `noindex` signalent le statut du prototype. Elles ne constituent pas une protection d’accès. Exclure les fichiers d’un déploiement public avant autorisation.

## Poids mesurés et extrapolations

Les octets correspondent au fichier de scène et aux images d’un niveau de détail, hors compression HTTP. La mémoire indiquée correspond aux textures RGBA8 avec toutes les résolutions de mipmap. Elle exclut les surfaces de rendu, le décodage, les acteurs et le navigateur.

| Décor | Panneaux | Octets en haute qualité | Octets en compact | Textures GPU en Mio, haute / compacte |
| --- | ---: | ---: | ---: | ---: |
| Rio | 1 218 | 841 453 | 215 001 | 35,01 / 8,75 |
| Bangkok | 1 340 | 1 421 673 | 340 827 | 49,20 / 12,30 |
| Kyoto | 553 | 6 320 278 | 1 551 334 | 108,67 / 24,83 |

Hypothèse de dimensionnement, chaque ville ouvre un quartier qui reçoit 1 000 visites mensuelles à froid, moitié en compact. Stockage en Go décimaux pour les deux jeux d’images, un manifeste et son registre. Chaque quartier compte séparément, sans déduplication. Les coûts d’archivage des originaux, le site et le reste de Kyoto sont exclus. Les chiffres ci-dessous décrivent deux choix de production et aucune prévision de fréquentation.

| Villes | Stockage moyen Rio et Bangkok en Go | Transfert mensuel en Go | Stockage au format Kyoto en Go | Transfert mensuel en Go |
| ---: | ---: | ---: | ---: | ---: |
| 10 | 0,0135 | 7,05 | 0,0784 | 39,36 |
| 100 | 0,1350 | 70,47 | 0,7842 | 393,58 |
| 500 | 0,6748 | 352,37 | 3,9212 | 1 967,90 |
| 1 000 | 1,3496 | 704,74 | 7,8425 | 3 935,81 |

[cinema-costs.cjs](../world/tools/cinema-costs.cjs) recalcule ce tableau. Pour changer le trafic, passer `--loads=500 --lowFraction=0.7`. Les prix restent absents tant qu’ils ne sont pas fournis. Le programme multiplie le stockage par `--storage` en euros par Go et par mois et le trafic par `--egress` en euros par Go. Le coût initial par quartier additionne les heures de création et de vérification `--hours` multipliées par le coût horaire `--rate`, les droits `--license` et le calcul `--render`, tous en euros. Il faut relever ces postes sur le prochain décor, inclure la relecture locale et chiffrer séparément les mises à jour éditoriales et la modération. Aucun abonnement ni investissement n’est inclus.

Avant de multiplier les quartiers, retenir des scènes où le changement de point de vue aide à comprendre une question locale. À dix quartiers, chronométrer la préparation et la vérification humaine. À cent, dédupliquer par empreinte et ne reconstruire que les dépendances modifiées. À cinq cents, surveiller les licences arrivant à échéance et permettre le retrait d’une source partagée. À mille, servir seulement la zone demandée et ses voisins immédiats, avec un budget de mémoire vérifié sur appareils physiques. Ces étapes restent à réaliser.

## Recette de cette édition

- La reconstruction locale des trois décors a reproduit chaque octet contrôlé en 9,73 s écoulées sur la machine partagée. La source Kyoto était déjà préparée. Ce temps ne mesure ni le travail de création ni la vitesse de rendu du navigateur.
- Le contrôle géométrique et les budgets sont passés pour les trois scènes. Les 14 cas de rejet par scène ont été détectés. Le contrôle éditorial hors ligne a retrouvé les 130 entrées de texture, y compris les deux qualités et les fichiers de Kyoto référencés sans recopie.
- Dans Chromium avec SwiftShader, 13 arrêts ont été rendus chacun en 640 × 360 en haute qualité et en 288 × 512 en compact. À chaque arrêt le rendu change après déplacement latéral de 68 cm ou demi-tour. Le retour à la première pose après le parcours restitue les mêmes pixels dans les six essais. Ce test des décors fixes ne porte ni sur les acteurs ni sur la cadence d’un téléphone réel.
- L’examen des images a fait corriger une montagne répétée et une ligne d’horizon ondulante à Rio, des garde-corps traversant les étals à Bangkok et deux cadrages qui coupaient les principaux repères en portrait. Les arrière-plans restent des assemblages illustratifs. Il faut encore qualifier les vues rasantes, les écrans très larges et les appareils à mémoire limitée.

## Que coûterait la distribution des seuls décors ?

Exemple sur [Cloudflare R2 Standard](https://developers.cloudflare.com/r2/pricing/), tarifs consultés le 21 décembre 2026. Pour une nouvelle souscription à partir du 1er janvier 2027, le fournisseur annonce 0,0185 USD par Go-mois, 4,50 USD par million d’opérations A, 0,36 USD par million d’opérations B et la sortie réseau gratuite. Les tarifs peuvent évoluer. Aucun compte n’a été ouvert.

Même hypothèse de fréquentation que plus haut. Un seul espace de stockage, un envoi par fichier dans le mois, aucun autre usage du compte, aucun cache. Le calcul déduit les 10 Go-mois, un million d’écritures et dix millions de lectures inclus, puis facture les unités supplémentaires entières. Une ouverture à froid lit le manifeste puis une texture par matériau, soit 35 lectures pour le décor de Kyoto. Le mélange à parts égales de Rio et Bangkok en demande en moyenne 16,5.

| Quartiers | Lectures mensuelles au format Kyoto | Kyoto en USD par mois | Mélange Rio et Bangkok en USD par mois |
| ---: | ---: | ---: | ---: |
| 10 | 350 000 | 0 | 0 |
| 100 | 3 500 000 | 0 | 0 |
| 500 | 17 500 000 | 2,88 | 0 |
| 1 000 | 35 000 000 | 9,00 | 2,52 |

Le script reproduit cet exemple dans `exampleR2StandardUSD` et conserve le calcul indépendant en euros. Il exclut le reste du site, les acteurs, les sphères, les retransmissions, les sauvegardes, les taxes, les autres services et le travail éditorial. Les zéros dépendent entièrement des quotas disponibles. Une simulation avec des tarifs d’hébergement ne chiffre pas la production artistique. Sans devis pour les droits, la capture locale, les heures de création et la validation humaine, le coût de production initial reste inconnu.
