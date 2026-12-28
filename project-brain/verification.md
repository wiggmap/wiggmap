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
| Sources | Les 39 empreintes SHA-256 concordent avec les fichiers locaux. La recompilation isolée reproduit le manifeste et les séries, langues et 68 climatologies locales, à date de récupération constante. Le contrôle distinct de la population utilise aussi l’export CSV de la Banque mondiale. Cela vérifie la reproductibilité, sans garantir que ces éditions soient toujours les plus récentes. |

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

## Avant de décider · contrôle complémentaire du 20 décembre 2026

### Parcours

Dans [le guide du Portugal](/world/?lang=fr&view=reader&story=portugal), ouvrir le repère du paragraphe mentionnant le D7. Les informations sont présentées sur deux niveaux.

- Un repère ambre signale un passage à confirmer. Le classement automatique recherche des termes relatifs aux permis, à la fiscalité, aux montants et aux taux. Les mentions de logement, emploi ou santé précisent la question à poser. Le système peut manquer une formulation ou retenir une mention sans risque. Une absence de balise ne prouve rien.
- Un livre vert signale une précision sourcée à propos d’une affirmation particulière. La date de consultation est distincte de celle de publication du guide. Les rectificatifs existants restent visibles dans les chroniques.

La case « Repères dans le texte » permet de suspendre les signaux pendant la lecture sans perdre la liste. La liste permet de relire le passage, de le retrouver dans l’article et d’enregistrer un mémo texte composé des extraits choisis, des questions et des sources concernées. L’application garde les choix en mémoire le temps de l’article. Le téléchargement local est volontaire. Le mémo contient des extraits non vérifiés, signalés comme tels, et mérite les mêmes précautions que le texte original.

### Six nouvelles pages officielles

- [Guide britannique](/world/?lang=fr&view=reader&story=united-kingdom). [GOV.UK, Skilled Worker](https://www.gov.uk/skilled-worker-visa/your-job) donne normalement le plus élevé de 41 700 £ annuels et du tarif de la profession. Le guide affiche encore 26 200 £. Lire les [exceptions](https://www.gov.uk/skilled-worker-visa/when-you-can-be-paid-less). Pour le [Graduate visa](https://www.gov.uk/graduate-visa), hors doctorat, la durée annoncée passe de deux ans à 18 mois pour les demandes déposées à compter du 1er janvier 2027. La voie doctorale dure trois ans. Les conditions de [voyage avec ETA](https://www.gov.uk/eta) dépendent du motif et de la nationalité.
- [Your Europe, conditions des ressortissants hors UE](https://europa.eu/youreurope/citizens/travel/entry-exit/non-eu-nationals/index_en.htm), vérification indiquée sur la page du 19 août 2026. La possibilité d’un court séjour ne dispense pas automatiquement de visa. La règle générale couvre les 29 États Schengen, les règles irlandaises et chypriotes sont distinctes.
- [Commission européenne, calculateur des courts séjours](https://home-affairs.ec.europa.eu/policies/schengen/border-crossing/short-stay-calculator_en). Le lecteur donne accès à la simulation dans 29 guides nationaux et 20 récits de ville, en français, anglais et espagnol. La détermination d’un statut individuel, les visas de durée inférieure, les titres de séjour et les régimes dérogatoires sont exclus. Un lien renvoie vers l’outil officiel.
- Au Portugal, réutilisation de la source PORDATA déjà contrôlée pour écarter les 760 € du guide. Le salaire minimum général de 920 € en 2026 ne suffit pas à établir les exigences du D7. Les pages de l’AIMA et des affaires étrangères portugaises ont renvoyé HTTP 503. Le seuil individuel reste à confirmer au consulat.

### Calcul des jours

Chaque séjour est un intervalle civil fermé, dates d’entrée et de sortie incluses. Le formulaire emploie les dates du calendrier à minuit UTC et ignore les variations de durée des journées liées à l’heure d’été. Il rejette les séjours inversés, vides ou superposés. Les séjours sont triés, puis chaque journée de présence D est comptée dans la fenêtre [D − 179, D]. Le résultat affiche le maximum, la fenêtre finale ou le premier jour où le cumul dépasse 90. Une période continue de plus de 90 jours suffit à constater le dépassement. Aucun calcul de date d’admission ou d’autorisation de travailler.

Les dates ne quittent pas la page et ne sont pas incluses dans les liens ou les téléchargements. Un régime d’entrée ou une décision de l’administration peut toujours être plus restrictif que le résultat numérique.

### Reproduction

Le contrôle `--cache` vérifie désormais 39 empreintes distinctes, les extraits documentaires de Kyoto et 14 extraits supplémentaires pour le Royaume-Uni et l’Union européenne. Les dates de publication inconnues restent nulles. En complément des commandes précédentes, exécuter `python world/tools/test_review.py ../sources/axe.js` avec le pilote local. Le test compare les résultats à un second calcul exhaustif sur 1 860 combinaisons de dates et traite séparément une journée isolée, un long intervalle, une inversion et un chevauchement.

Les 795 routes ont de nouveau été parcourues dans Chromium. Les 1 860 comparaisons concordent. Les trois parcours ciblés du Portugal, du Royaume-Uni et de Kyoto ont réussi en français à 1 366 px, en espagnol à 360 px et en anglais à 768 px. Le contrôle inclut l’export réel du mémo et le retour au passage. Les six états du calculateur et de la note britannique n’ont déclenché aucune alerte axe-core WCAG A/AA sur la version contrôlée. Ces tests vérifient le calcul défini ici, sans constituer une comparaison des décisions individuelles des consulats.

## Nouvelle édition des carnets de ville · 20 décembre 2026

Cette édition remplace la lecture de trois chroniques dans le pilote. Les constats précédents sur les montants, les textes et les occurrences décrivent toujours les archives originales. Leurs fichiers et leurs URL historiques sont conservés. Une correction du lecteur ne corrige donc pas les anciennes pages accessibles par une URL directe.

- [Rio de Janeiro](/world/?lang=fr&view=reader&story=rio-de-janeiro) invite à choisir une sortie de General Osório. MetrôRio documente les accès A et E, les ascenseurs, les panneaux d’Alice Klesck et la correspondance avec le BRT à Jardim Oceânico. L’histoire des ardoises des peintres est attribuée à Riotur. Aucun classement photographique ne figure dans l’entrée ou le récit.
- [Kyoto](/world/?lang=fr&view=reader&story=kyoto) distingue le sanctuaire de la pagode. La recommandation d’itinéraire et la durée indicative de marche proviennent du guide municipal. La scène de laboratoire s’appuie sur le passage « One day in February of 1985 » du [récit de Koichi Tanaka](https://www.nobelprize.org/prizes/chemistry/2002/tanaka/biographical/). Les références de l’ancien erratum sur Shimadzu et le titre de bus expiré se retrouvent en fin de récit.
- [Bangkok](/world/?lang=fr&view=reader&story=bangkok) s’appuie sur [la présentation de l’opérateur](https://www.chaophrayaexpressboat.com/?lang=en) et [ses lignes voyageurs](https://www.chaophrayaexpressboat.com/chaophrayaexpressboat?lang=en). La grille datée du 23 novembre 2026 affiche 23 et 32 THB pour les lignes jaune et rouge entre Nonthaburi et Sathorn en semaine. L’écart simulé vaut deux billets par jour multipliés par 9 THB et par le nombre de jours. Il exclut les correspondances et les réductions. Ni les horaires du retour ni la disponibilité d’un service précis ne sont garantis.

Les rencontres d’ouverture sont imaginées. Les trois images de couverture sont signalées comme générées. Les montants, classements de sécurité, droits de séjour et affirmations médicales des trois anciennes éditions sont écartés du nouveau texte en l’absence de preuves suffisantes. Aucun loyer, salaire ou budget mensuel local n’est déduit de ces récits.

### Maintenance

Les accroches dans `edition-leads.js` alimentent les fiches et le lecteur. `city-editions.js` génère les textes et recalcule leurs mentions par thème dans la bibliothèque. Les sources sont identifiées par paragraphe. Les autres données proviennent de `street-sources.js` et `data/reading-sources.json`. Lors d’une mise à jour des tarifs, relever les montants, trajets, sens et dates, réviser les trois langues, le calcul et ses tests, puis renouveler l’empreinte seulement après lecture. La date de consultation est distincte de celle du document.

`audit_claims.py` examine les 795 textes historiques. Le lexique « le plus photographié » apparaît 24 fois dans les trois langues réunies. Les éditions de Rio et six retouches trilingues ciblées, plus celle de Málaga en espagnol et ses deux variantes, suppriment ces formulations dans le pilote. Deux autres retouches concernent la sécurité nocturne à George Town et les promesses de réservation sans risque dans le guide étudiant. Les liens commerciaux gardent leur signalement. Les expressions relevées par l’outil peuvent être des négations, des citations ou des formulations anodines. Les autres comparaisons mondiales, promesses de sécurité et garanties financières restent à examiner individuellement.

```bash
python world/tools/audit_claims.py --csv /tmp/wigg-claims.csv
python world/tools/check_editions.py --boats ../cinema/edito --axe ../sources/axe.js
```

`--boats` accepte les deux pages HTML brutes nommées `boat` et `boats`. Ces copies locales et axe-core sont facultatifs et exclus du dépôt. Les 41 empreintes du contrôle d’archives ont été reproduites séparément. Les deux pages de la compagnie passent le contrôle des empreintes et extraits. Dans Chromium, les neuf lectures ciblées ont passé les vérifications clavier, liens HTTPS, calculs et axe-core WCAG 2.0/2.1 A/AA en français à 1 366 px, espagnol à 360 px et anglais à 768 px. Un contrôle distinct des 315 fichiers du catalogue a vérifié les retouches sur neuf titres par langue, la conservation du nombre de liens sponsorisés et le retrait des expressions visées hors des originaux de Rio.

Le premier parcours de la bibliothèque vers le globe a rencontré une erreur `repin` pendant les changements de l’atlas. Le passage par `#storymap` a été rejoué en espagnol à 360 px sans erreur. Ces contrôles ne couvrent ni un appareil physique ni une vérification exhaustive de toutes les affirmations de l’archive.

La traversée complète du lecteur pendant le développement a terminé ses 795 parcours sans erreur détectée par `test_readers.py`. Elle relève 17 liens sponsorisés dans six documents par langue. Un lien affiché et étiqueté ne prouve ni le maintien de l’affiliation ni l’attribution d’une commission.
