# Kyoto · Justificatifs de la journée

Contrôle du **22 décembre 2026** sur les pages d’origine. [Le module](../world/lib/kyoto-receipts.js) sépare les montants que l’on peut dépenser dans le scénario et les repères à consulter. La rue, le logement et la boutique de la scène sont fictifs. Les sources ne permettent pas de placer ces décors sur un plan réel.

## Ce qui entre dans le bilan

| Choix | Prix en JPY | Périmètre et preuve |
| --- | ---: | --- |
| Matcha | 972 | [Ippodo, boutique principale de Kyoto](https://www.ippodo-tea.co.jp/pages/store-kyoto), menu à emporter, 抹茶 |
| Sencha | 864 | Même menu, 煎茶 |
| Hōjicha | 756 | Même menu, ほうじ茶 |
| Bus municipal ordinaire | 230 | [Guide officiel de Kyoto](https://kyoto.travel/en/getting-around/getting-around-kyoto-by-bus/), rubrique City Bus, un adulte, un trajet dans la zone à tarif fixe. Hors express touristique et trajets à tarif variable. |

Les prix ont été lus directement sur les pages indiquées. Aucune date de prise d’effet ni garantie de disponibilité n’en est déduite. La date affichée est celle du contrôle. La tasse ne comprend ni pâtisserie ni service à table. La formule distincte du [café Murin-an](https://murin-an.jp/en/cafe/), déjà proposée dans l’autre jardin, a également été relue. Elle est à 1 200 ¥ pour une boisson et une douceur, **entrée du jardin en supplément**. Elle n’entre pas dans le calcul du jour.

Le détail sensoriel vient du [guide japonais d’Ippodo](https://www.ippodo-tea.co.jp/pages/%E3%81%8A%E8%8C%B6%E3%81%AE%E7%A8%AE%E9%A1%9E). Les feuilles du matcha sont moulues à la pierre. La maison décrit l’astringence et la douceur du sencha, son infusion possible à froid et les arômes torréfiés du hōjicha.

Le [guide municipal de Higashiyama](https://kyoto.travel/en/getting-around/comfortable-access-to-higashiyama-kiyomizu-dera-temple/) compare le trajet à pied de Shijō Kawaramachi à Kiyomizu-dera et le bus 207 suivi de la marche depuis l’arrêt Kiyomizu-michi. Les dix minutes approximatives concernent la fin à pied. La durée totale dépend notamment du trafic et de l’attente.

Le total additionne la consommation choisie et le billet choisi en yens. Un thé non acheté ou un billet non pris ne crée aucune dépense. Avec le bus on obtient 1 202 ¥ pour le matcha, 1 094 ¥ pour le sencha, 986 ¥ pour le hōjicha. Le coût complet d’une journée, les revenus et le prix d’une nuit dans l’appartement restent inconnus.

### Hypothèses sans source économique

Le plafond de 1 200 ¥ est un exemple modifiable quand la personne n’a pas donné de montant. Le scénario de [kyoto-math.js](../world/lib/kyoto-math.js) situe le départ à 8 h 15 avec la possibilité de partir dix minutes plus tard. Il compte cinq minutes de marche initiale, dix minutes pour la pause facultative puis quinze minutes en bus ou trente à pied jusqu’à un rendez-vous à 9 h. Ces horaires sont des choix d’écriture. Ils n’ont aucun lien avec les temps de trajet du guide municipal. Le récit reste en pause pendant la lecture.

Les calculs du budget, de l’heure d’arrivée et de la marge ont été comparés dans Chromium à un calcul indépendant sur 48 combinaisons. Elles couvrent quatre choix de consommation, deux transports, deux départs et trois plafonds, dont zéro.

## Ce que coûtaient des logements comparables en octobre 2023

Moyennes estimées par logement en **JPY par mois**. Sélection WiggMap à partir du [Housing and Land Survey, tableau 130](https://www.e-stat.go.jp/en/stat-search/files?stat_infid=000040210078), Statistics Bureau of Japan, e-Stat. Enquête d’octobre 2023 publiée le 25 septembre 2024. [Classeur officiel](https://www.e-stat.go.jp/stat-search/file-download?statInfId=000040210078&fileKind=0) et [conditions de réutilisation](https://www.e-stat.go.jp/en/terms-of-use).

| Territoire | Code statistique | ≤ 29 m² | 30–49 m² | 50–69 m² | Cellules de la feuille e130 |
| --- | --- | ---: | ---: | ---: | --- |
| Higashiyama-ku | 26105 | 49 948 | 71 585 | 95 182 | AA22763 à AA22765 |
| Sakyō-ku | 26103 | 51 146 | 66 130 | 99 794 | AA22691 à AA22693 |
| Kita-ku | 26101 | 45 692 | 61 457 | 89 069 | AA22619 à AA22621 |
| Ensemble de Kyoto | 26100 | 50 784 | 67 112 | 86 520 | AA22583 à AA22585 |

La ligne de Kyoto couvre la ville entière, y compris les trois arrondissements affichés. L’enquête porte ici sur les logements locatifs privés à usage exclusivement résidentiel, tous types de bâtiment confondus. La colonne AA exclut les loyers nuls. Le montant est le dernier mois payé pour le logement, hors dépôt, droits d’entrée, frais de gestion et charges communes. Les surfaces sont celles du logement entier hors parties communes. Voir les [définitions officielles, pages 4–5](https://www.stat.go.jp/data/jyutaku/2023/pdf/yougo.pdf).

Il s’agit d’un [sondage avec erreur d’échantillonnage](https://www.stat.go.jp/data/jyutaku/2023/pdf/riyou.pdf). Les montants gardent la précision du tableau pour que les comparaisons soient vérifiables. Leur unité ne mesure pas leur fiabilité à un yen près. L’état, l’ancienneté et l’emplacement précis des biens peuvent différer. Aucun loyer actuel, tarif de nuitée ou prix de l’appartement illustré n’est connu. Le loyer ne s’ajoute jamais au bilan des achats du jour.

## Reproduire le contrôle

1. Télécharger le classeur du tableau 130. Le fichier e130.xlsx relu a pour empreinte SHA-256 `9564ad5946d9e36c3dd0105f95ffdc0e8f58f9f6f99bdc24aeb03ee83aff73be`.
2. Rechercher les codes ci-dessus dans la colonne B. Filtrer la colonne C sur `0_総数`, puis retenir les trois premières tranches après le total de la colonne D. Lire la colonne AA, catégorie `2_家賃０円を含まない`. Recontrôler les intitulés en cas de révision du fichier.
3. Vérifier `housingFor(ward, size)` pour les quatre territoires et les indices numériques 0, 1, 2. Un identifiant ou un indice inconnu renvoie `null`. Comparer les tarifs du bus et des trois thés aux pages de référence puis aux menus de `fares.js` et `kyoto-taste.js` avant tout changement. Dater chaque nouvelle lecture séparément si les dates divergent.
4. Le 22 décembre, contrôle dans Chromium, en français, anglais et espagnol. Les douze montants du module correspondent aux cellules du classeur, les trois prix d’Ippodo et le prix du bus aux textes des pages sources. Les quatre cas invalides testés renvoient bien `null`. Les autres données économiques de Kyoto et les salaires historiques ne sont pas validés par cet exercice.
