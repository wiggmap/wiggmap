# Vérification du lecteur et des séries · 20 décembre 2026

## Ce que le lecteur peut faire

- Dans la bibliothèque, choisir un thème, puis un texte. [Le logement à Lisbonne](/world/?lang=fr&view=reader&story=lisbon&topic=home) s’ouvre au premier mot associé au logement. Les flèches passent d’un passage à l’autre. Échap ferme l’outil. Le lien tient compte du thème choisi.
- Dans [les Chroniques](/world/?lang=fr&view=stories&id=kyoto), changer de fuseau horaire en choisissant une ville. Les heures locales proviennent d’un même instant pris à l’ouverture. Les quatre intervalles de six heures sont des repères éditoriaux. Les illustrations ne représentent pas la météo ni la lumière en direct.
- Dans le [guide du Japon](/world/?lang=fr&view=reader&story=japan), consulter les sources sur la durée du séjour, puis ouvrir le détail de l’inflation. Les barres distinguent hausses et baisses. La série précise la période commune de comparaison et la dernière observation disponible. Les mesures de la station météo restent séparées des données nationales.

## Portée de la vérification

Le 20 décembre 2026, contrôle hors ligne sur les copies disponibles. Les nombres ci-dessous décrivent cette version du corpus. Aucun guide, aucune chronique ni aucun chiffre historique n’a été réécrit. Les notes complètent le texte d’origine. Elles ne valident pas l’ensemble de l’article.

| Ensemble examiné | Résultat et action |
| --- | --- |
| 315 chroniques, 105 par langue | Dates de publication déclarées du 24 février au 12 avril 2026. Dans chaque langue, 99 articles ne comportent aucun lien HTTPS externe dans le lecteur. Les sources peuvent aussi être citées en texte brut. Un lien ne garantit pas la fiabilité du contenu. |
| 480 guides, 160 par langue | Date de publication absente dans les articles utilisés par le lecteur. Les guides sont signalés comme non datés. |
| 795 textes | 34 211 occurrences à examiner, dont 11 491 montants, 4 436 pourcentages, 7 834 années, 7 507 mentions liées aux visas et au séjour et 2 943 mentions fiscales. Un passage peut compter plusieurs fois. |
| 265 groupes de trois traductions | Les nombres détectés varient dans 100 chroniques et 79 guides. Les traductions libres, les unités, les décimales et les années expliquent une partie des différences. Relire le contexte avant d’en tirer une conclusion. |
| 4 508 champs nationaux et 1 350 champs urbains historiques | Comparaison des nombres de chaque champ `value`. Parmi 297 écarts, 283 concernent des proportions religieuses souvent arrondies. Revoir séparément le salaire des médecins au Liban, la fourchette de santé privée à New York et les 12 champs numériques manquants en anglais à Salvador de Bahia. Ces trois destinations portent un avertissement dans la section chiffrée. |
| Résumés et anciennes fiches | Le contrôle retrouve les 145 salaires incompatibles avec les résumés SEO et le loyer antérieur à la guerre au Soudan déjà écartés. Conserver le blocage de `world/lib/review.json`. Examiner `project-brain/suivi-salaires.csv` sans substituer un montant brut annuel ou un montant en parité de pouvoir d’achat à un net mensuel. |
| Séries nationales du 19 décembre 2026 | 10 235 valeurs et 3 525 cellules absentes sur 22 indicateurs numériques et 160 pays. Pour 1 067 couples pays-indicateur, la période commune est vide. Pour 311, la dernière observation disponible tombe sur une autre période. 34 variations de prix négatives. |
| Sources | Les 33 empreintes SHA-256 concordent avec les fichiers locaux. La recompilation isolée reproduit le manifeste et les séries, langues et 68 climatologies locales, à date de récupération constante. Le contrôle distinct de la population utilise aussi l’export CSV de la Banque mondiale. Cela vérifie la reproductibilité, sans garantir que ces éditions soient toujours les plus récentes. |

### Vérifications éditoriales ciblées

- [Exemptions de visa au Japon](https://www.mofa.go.jp/j_info/visit/visa/short/novisa.html), ministère japonais des Affaires étrangères, page datée du 1er septembre 2025. Les 90 jours du guide ne sont pas universels. L’Indonésie et la Thaïlande ont une durée de 15 jours, Brunei et le Qatar de 30 jours, sous conditions. Les [séjours pour travailler ou étudier](https://www.mofa.go.jp/j_info/visit/visa/long/index.html) relèvent de rubriques séparées, page du 22 janvier 2026.
- [Your Europe](https://europa.eu/youreurope/citizens/work/work-abroad/index_fr.htm), dernier contrôle indiqué du 3 novembre 2026. Pour un citoyen de l’UE, activité salariée ou indépendante dans un autre État membre sans permis de travail. Restent à étudier les formalités de séjour, les professions réglementées et la situation fiscale de chacun.
- Les dates, URL et empreintes des trois copies consultées figurent dans `world/data/reading-sources.json`. Les notes existantes sur le visa japonais de nomade numérique, le minimum portugais, les seuils D7 et D8 et les consignes consulaires espagnoles sont conservées dans cinq chroniques. Les copies locales ne permettent pas d’établir une règle consulaire actuelle dans tous les cas.
- Aucune conclusion tirée des copies inexploitables de pages vietnamiennes, de la page européenne protégée par un contrôle de navigateur ou du document réglementaire portugais dépendant de JavaScript. Les loyers locaux, les salaires nets et sectoriels, les affirmations qualitatives, les études prospectives et les témoignages restent à valider individuellement.

## Reproduire et mettre à jour

Depuis la racine du dépôt, avec Python, lxml, Pillow et Playwright pour Chromium. Les rapports locaux contiennent des extraits de texte et restent hors du répertoire servi.

```bash
python world/tools/verify_archive.py --report ../editor/audit --cache ../research
WIGG_CACHE=../research python world/tools/test_release.py -v
python world/tools/test_readers.py
python world/tools/test_reading.py ../sources/axe.js
```

Le premier contrôle fonctionne sans `--cache` pour l’index et les écarts. La copie locale des données amont est nécessaire pour refaire les calculs. Les deux derniers tests supposent le pilote local sur le port 3000. Le fichier axe-core 4.10.3 est facultatif.

1. Lire `documents.csv` et `passages.csv`. Chaque ligne de la seconde table donne le thème, le texte entourant le mot, le fichier et sa position dans le texte dont les nœuds sont joints par une espace. Privilégier les visas, la fiscalité et les dépenses de logement.
2. Croiser `translations.csv`, `inconsistent.csv` et `blocked.csv`. Les nombres sont regroupés indépendamment de leur ordre. Les séparateurs suivis de trois chiffres peuvent représenter des milliers ou des décimales. Des mots apparentés peuvent produire des faux positifs. Les chiffres exprimés en lettres et les unités implicites demandent une lecture humaine.
3. Vérifier la période, l’unité, le périmètre et le dénominateur dans `coverage.csv` et le document primaire. Inscrire la source, son édition, sa date de consultation, l’empreinte et la portée exacte de la note. Réévaluer les règles administratives avant toute ouverture publique. Laisser toute donnée inconnue vide.
4. Après validation éditoriale, mettre à jour les notes dans les trois langues. Régénérer les seuls index de recherche avec `python world/tools/verify_archive.py --write` puis relancer sans `--write`. Le contrôle détecte une dérive de l’index. Garder les corrections massives sous validation explicite.

## Tests navigateur

Les 795 pages ont été parcourues dans Chromium, en français à 360 px, en anglais à 768 px et en espagnol à 1 366 px. Les contrôles portent sur le texte chargé, les liens internes des boutons, les notes et les débordements horizontaux. Les captures des parcours principaux en 390 et 1 366 px ont permis de corriger un conflit de styles dans les Chroniques et l’encombrement de la navigation du lecteur sur petit écran. Ces tests automatisés complètent la relecture. Ils ne certifient ni l’exactitude des 795 textes ni l’accessibilité de tous les environnements.

Le scénario dédié a également parcouru 12 états sur les formats 1 366 px en français, 768 px en anglais et 360 px en espagnol, avec axe-core 4.10.3 et les règles WCAG 2.0 et 2.1 A/AA. Aucune violation automatique remontée sur ces états. Les interactions couvrent le filtre prospectif, les résultats vides, l’entrée dans le texte par sujet, le passage cyclique, le retrait des marques sans altérer le texte, les liens ministériels, l’inflation négative et le changement de ville depuis les Chroniques. Le test ne suit pas les liens externes et ne remplace pas un essai à l’aide d’un lecteur d’écran.

## Contre-vérification de Kyoto · 20 décembre 2026

Les trois traductions de [la chronique de Kyoto](/world/?lang=fr&view=reader&story=kyoto) présentent les mêmes deux erreurs. Deux notes datées précèdent désormais l’article et deux renvois dans le texte mènent aux sources. La vérification a porté sur ces deux affirmations seulement.

1. Le [bureau municipal des transports](https://www.city.kyoto.lg.jp/kotsu/page/0000028337.html) identifie le forfait de bus de 700 ¥, arrêté à la vente le 30 septembre 2023 et expiré le 31 mars 2024. Le [guide officiel en anglais](https://www2.city.kyoto.lg.jp/kotsu/webguide/en/ticket/regular_1day_card_comm.html) affiche 1 100 ¥ par adulte pour le forfait combinant métro et bus, utilisable sur les lignes incluses le jour de son activation. Les deux produits ont des périmètres différents. Aucune conversion monétaire ni projection de tarif futur.
2. La [fiche du prix Nobel](https://www.nobelprize.org/prizes/chemistry/2002/tanaka/facts/) confirme le prix de chimie de 2002 et l’affiliation à Shimadzu à Kyoto. La chronique attribue la fondation de la société à Koichi Tanaka. [Son autobiographie](https://www.nobelprize.org/prizes/chemistry/2002/tanaka/biographical/) indique qu’il a rejoint la société en 1983 et qu’elle menait déjà des recherches avant son arrivée.

Les quatre pages primaires ont été téléchargées et lues le 20 décembre 2026. La date de publication reste vide quand elle ne peut pas être établie. Les empreintes et liens figurent dans `world/data/reading-sources.json`. Le contrôle `--cache` recherche neuf extraits de preuve et vérifie que les passages concernés existent encore dans les trois traductions. Le recalcul des séries et les 33 empreintes passent ensemble. Le contrôle Chromium ciblé à 360 px en français, anglais et espagnol a confirmé les deux renvois, les quatre liens, la date et le retour du focus vers la note du forfait, sans débordement horizontal. Les autres affirmations de la chronique restent à vérifier.
