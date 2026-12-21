# Kyoto, Rio, Bangkok, Lisbonne et New York · Le réel dans le décor

Le carnet du studio sépare chaque décor imaginaire des lieux et services réels qu’il évoque. La terrasse de Rio ne donne aucune indication sur l’adresse du muret d’Urca, la halle de Bangkok ne reproduit aucun marché et la rue de Kyoto n’est pas un relevé de façades. Les personnages ne témoignent pas. Une question sur un bail ou un choix de trajet reste une invitation à enquêter.

[Les vingt-deux notes](../world/references/local-life.json) se chargent en une seule requête locale et proposent chacune un titre, un texte et un périmètre en français, anglais et espagnol. Le champ `consulted` indique la lecture de la source, le **20 décembre 2026 UTC** pour les neuf premières notes de Kyoto, Rio et Bangkok, le **21 décembre 2026 UTC** pour Lisbonne, New York et la cantine de Bangkok. Il ne date ni une scène ni la validité future d’un tarif. Le [registre de contrôle](../world/tools/reference-register.json) associe chaque note à une rubrique et à des repères dans la langue du document. La date de publication est renseignée seulement lorsqu’elle a été identifiée dans les métadonnées ou explicitement indiquée par l’éditeur.

Le numéro `stop` désigne une étape de la promenade fictive, en commençant par zéro. À Lisbonne et à New York, chaque étape a sa propre note. Le tram dessiné n’est rattaché à aucune ligne réelle. Il donne l’occasion de regarder comment se lit une fiche de la CARRIS. La terrasse imaginaire à Manhattan ne permet pas de mesurer la distance réglementaire à une bouche de métro. La note explique où un vrai café peut installer ses tables.

## Lecture des sources

| Repère | Document consulté | Portée et limites |
| --- | --- | --- |
| `kyoto-facade` | [Kyoto Museum of Crafts and Design](https://kmtc.jp/en/display-en/exhibition/) | L’exposition permanente cite les enseignes en bois, les lanternes de papier et les tuiles. Cette nomenclature ne renseigne ni sur l’origine ni sur l’artisan d’un objet illustré. |
| `kyoto-housing` | [Kyoto Center for Community Collaboration](https://kyoto-machisen.jp/en/machiya/) | Les sujets de consultation incluent location, travaux et financement des machiya. Le partage de la facture du toit est une question à poser, sans conclusion juridique. |
| `kyoto-tea` | [Menu du café Murin-an](https://murin-an.jp/en/cafe/) | Le prix de 1 200 ¥ concerne une boisson et un accompagnement, au café de ce jardin. L’entrée s’ajoute à la formule. Vérifier en même temps le [calculateur de thé](the-kyoto.md). |
| `rio-wall` | [Riotur, Mureta da Urca](https://www.riotur.rio/o-que-fazer/mureta-da-urca) | La publication municipale décrit l’usage du muret face à la baie de Guanabara. Le récit est attribué au guide. Il ne mesure pas l’affluence et ne garantit aucune rencontre. |
| `rio-sunday` | [Riotur, plage d’Ipanema](https://www.riotur.rio/o-que-fazer/ipanema) | La description des voies réservées aux loisirs le dimanche concerne ce front de mer. La signalisation et les dispositions du jour priment. Aucun horaire garanti. |
| `rio-metro` | [MetrôRio, General Osório / Ipanema](https://www.metrorio.com.br/Estacoes?p_ponto=27) | L’opérateur donne les destinations des accès A et E et mentionne des ascenseurs au E. Cela ne prouve ni le fonctionnement en temps réel ni l’accessibilité de tout le trajet. |
| `bangkok-market` | [Tourism Authority of Thailand, Chinatown et la ligne bleue](https://www.tatnews.org/2024/06/exploring-bangkoks-old-city-and-yaowarat-is-super-easy-with-mrt-blue-line/) | Le guide du 28 juin 2024 associe Yaowarat à la cuisine de rue du soir et situe Wat Mangkon dans Chinatown. Les plats sont des exemples, sans promesse de disponibilité ni de prix. |
| `bangkok-canal` | [Tourism Authority of Thailand, Phadung Krung Kasem](https://www.tatnews.org/2023/08/tat-promotes-low-carbon-tourism-route-along-bangkoks-phadung-krung-kasem-canal/) | L’office raconte le trajet organisé le 19 août 2023, en bateau électrique, avec arrêt au ponton Nakhon Sawan pour le marché de Nang Loeng. La note écarte les horaires, la gratuité et les indications historiques de cet article. |
| `bangkok-boat` | [Chao Phraya Express Boat, grille voyageurs](https://www.chaophrayaexpressboat.com/chaophrayaexpressboat?lang=en) | Du lundi au vendredi, grille applicable à partir du 23 novembre 2026 pour Nonthaburi–Sathorn. Un aller sur la ligne rouge à 32 THB moins un aller sur la jaune à 23 THB donne 9 THB. Hors correspondances. La grille fluviale ne concerne pas le canal de la note précédente. Vérifier aussi la [chronique](../world/lib/city-editions.js). |

### Lisbonne

| Repère | Document consulté | Portée et limites |
| --- | --- | --- |
| `lisbon-hill` | [Turismo de Lisboa, Miradouro de Santa Luzia](https://www.visitlisboa.com/en/places/miradouro-de-santa-luzia) | Le guide invite à chercher le dôme de Santa Engrácia et les deux tours de São Miguel depuis ce belvédère. Il ne garantit pas la vue depuis chaque rue d’Alfama. |
| `lisbon-coffee` | [A Brasileira do Chiado, récit de l’établissement](https://ovalordotempo.pt/en/brands/a-brasileira-do-chiado/) | Le café mentionne la chemiserie qui l’a précédé, son ouverture en 1905 et le mot « bica » pour un expresso. La commande en portugais est une suggestion de la rédaction. Les théories sur l’origine du mot et la fréquentation du lieu par Pessoa demanderaient des sources indépendantes. |
| `lisbon-tram` | [CARRIS, 28E](https://www.carris.pt/en/travel/carreiras/28e/) | Comparer les deux listes d’arrêts entre Cç. Combro et R. S. Bento / Cç. Estrela. R. Poiais S. Bento figure dans le sens Campo Ourique, R. Poço Negros dans le sens Martim Moniz. Les noms reprennent ceux de l’opérateur. Les déviations du jour restent à vérifier. |
| `lisbon-azulejos` | [Museus e Monumentos de Portugal, Museu Nacional do Azulejo](https://www.museusemonumentos.pt/en/museus-e-monumentos/museu-nacional-do-azulejo) | La notice du Grande Panorama de Lisboa attribue l’œuvre à Gabriel del Barco. L’année 1755 est celle du séisme et ne date pas la réalisation. La présence de l’œuvre dans la collection ne garantit ni son exposition ni l’accès au musée. |
| `lisbon-tagus` | [Transtejo Soflusa, Cacilhas – Cais do Sodré](https://ttsl.pt/passageiros/horarios-de-ligacoes-fluviais/ligacao-cacilhas-cais-do-sodre/) | L’opérateur donne une moyenne de 10 minutes pour la traversée. Les accès, les correspondances et l’attente dépendent du trajet individuel. |

### New York

| Repère | Document consulté | Portée et limites |
| --- | --- | --- |
| `new-york-map` | [NYC DOT, WalkNYC](https://www.nyc.gov/html/dot/html/pedestrians/walknyc.shtml) | Le réseau de plans piétons utilise une orientation face à la rue et indique les temps de marche. Ce principe concerne uniquement les supports WalkNYC. |
| `new-york-cafe` | [Dining Out NYC, MTA Structures](https://www.diningoutnyc.info/rules/sidewalk/siting-clearances) | Mesures du côté ouvert des accès MTA, pour les terrasses sur trottoir. Garder 15 pieds devant l’escalier, 10 pieds devant l’ascenseur. D’autres règles s’appliquent aux côtés fermés et à la chaussée. |
| `new-york-subway` | [MTA, Riding the subway](https://www.mta.info/guides/riding-the-subway) | Le guide mis à jour le 4 janvier 2026 explique le sens des panneaux à Manhattan et le rôle de la couleur, de la lettre ou du numéro et de l’affichage latéral. La note ne donne aucune indication de service en temps réel. |
| `new-york-taxi` | [NYC Taxi & Limousine Commission, Standard Metered Fare](https://www.nyc.gov/site/tlc/passengers/taxi-fare.page) | Hypothèse de 5 périodes entières de 60 secondes à l’arrêt au tarif standard. Le calcul de la seule composante temps donne 5 × 70 cents = 350 cents = 3,50 USD. Aucun forfait, frais initial, kilométrage, supplément, péage ou pourboire n’est inclus. |
| `new-york-ferry` | [NYC DOT, Staten Island Ferry](https://www.nyc.gov/html/dot/html/ferrybus/staten-island-ferry.shtml) | La gratuité et la desserte quotidienne concernent cette liaison entre Staten Island et le sud de Manhattan. Elles ne s’étendent pas à toutes les navettes maritimes de New York. Le trajet domicile-travail est une hypothèse. |

### En passant la porte

Les trois commerces sont fictifs. La note intérieure reprend le numéro `stop` de la porte et porte seule le champ `indoor: true`. À la sortie, le carnet retrouve la note de rue au même endroit. Cette paire ne crée aucune étape supplémentaire sur la carte. Ni l’adresse d’un établissement réel, ni son menu, ni ses prix ne sont attribués aux décors.

| Repère | Document consulté | Portée et limites |
| --- | --- | --- |
| `lisbon-pastelaria` · 1 | [Manteigaria, présentation de la maison](https://manteigaria.com/en/sobre/) | La maison situe son premier atelier près du Largo de Camões et explique qu’elle avertit les passants à chaque fournée en faisant sonner une cloche. Cette pratique lui est attribuée. La note ne généralise pas à toutes les pâtisseries de la ville. |
| `bangkok-noodles` · 2 | [Tourism Authority of Thailand, Silk Road on a Thai Plate](https://www.tatnews.org/2026/02/silk-road-on-a-thai-plate/) | Ce récit publié le 16 février 2026 évoque le pad see ew à Yaowarat, les larges nouilles de riz, le soja foncé, les piments au vinaigre et le goût grillé. La dégustation en deux temps est une suggestion de la rédaction. Aucune prétention à définir une recette unique ou un rituel local. |
| `new-york-deli` · 1 | [État de New York, bulletin TB-ST-283](https://www.tax.ny.gov/pubs_and_bulls/tg_bulletins/st/food_sold_by_food_stores.htm) | Le tableau compare le bagel vendu à l’unité, entier ou coupé, au bagel grillé, beurré ou garni de fromage frais. La note retient le seul effet du passage au grille-pain, en épicerie et à emporter. Le bulletin est daté du 8 avril 2019, la page indique une mise à jour le 16 octobre 2026. Vérifier les règles en vigueur et les conditions de vente avant d’en tirer une conclusion fiscale. |

## Droits et périmètre de diffusion

Les textes sont des synthèses originales. Les pages des éditeurs restent chez eux. Le fichier de lecture contient des liens directs et aucune image, carte ou capture de leurs sites. Les fragments courts du registre servent à retrouver le passage lu. Leurs empreintes permettent de comparer deux relevés. Elles ne constituent ni une licence, ni une validation des usages commerciaux, ni une preuve que les faits sont encore d’actualité.

Les [recettes de décor](../world/destinations/) déclarent des illustrations en attente d’examen. Les contrôles comparent les trois mentions trilingues du caractère fictif, les empreintes des fichiers locaux et les deux états `publication: blocked` et `rights: illustration-review-required`. Ces champs indiquent un état éditorial. À eux seuls, ils ne protègent pas un serveur ni un accès public. Avant toute exploitation publique, documenter la provenance et les autorisations de chaque composant visuel, des créations dérivées et des éventuelles personnes identifiables. Un élément graphique partagé entre deux villes, comme le pot de fleurs de Kyoto réutilisé à Rio, reste une illustration.

## Contrôle reproductible

Depuis la racine du dépôt, avec Python 3.9 ou ultérieur. Les deux premières commandes sont locales. La troisième fait une lecture HTTPS des vingt-deux pages via curl, sans suivre les redirections, sans cookies de session et sans enregistrer le contenu dans le dépôt.

```sh
python3 -B world/tools/reference-check.py
python3 -B world/tools/reference-test.py
python3 -B world/tools/reference-check.py --online
```

Pendant la création d’un décor, ajouter `--notes-only` à la commande de vérification pour contrôler les textes par rapport aux étapes prévues dans les recettes. Cette option ne vérifie ni les rendus ni leurs droits. Refaire le contrôle complet après la fabrication.

Le contrôle local vérifie les identifiants, les textes et périmètres dans les trois langues, les dates, les unités, les montants traduits, les calculs, les domaines des sources et les empreintes de relecture. Il recoupe les recettes, les décors, les fichiers de texture et leurs registres de provenance. Chaque étape accepte une seule note de rue. Une boutique déclarée via `store` exige aussi une note intérieure sur l’étape `store.stop`. Le libellé anglais de l’étape dans le décor compilé doit correspondre au repère `anchor` du registre. Ces contrôles s’ajoutent à ceux de la fabrique de décors.

Le 20 décembre 2026, les trois décors ont réussi le contrôle local. Les neuf cas de rejet simulés ont été détectés. Les neuf sources ont livré les passages attendus sur les copies consultées et lors d’un second contrôle en ligne. Sur la page d’Urca, le HTML brut a varié alors que le texte extrait normalisé restait identique. Ce contrôle lit le texte présent dans le HTML, sans exécuter le JavaScript des éditeurs. Une nouvelle mise en page, une traduction automatique ou une mesure antirobot peuvent imposer une relecture manuelle.

Le 21 décembre 2026, les dix-huit tests de rejet ont abouti. Les cinq décors ont réussi le contrôle de provenance. Les dix-neuf passages ont été retrouvés sur les originaux et en ligne. La page de Santa Luzia comportait un changement dans les suggestions de lecture après l’article et la page du musée avait traduit « Bilheteira » en « Tickets ». Les deux paragraphes utilisés restaient identiques. Les textes, citations et empreintes des neuf premières notes ont aussi été comparés avec la version précédente. Seules les associations aux étapes ont été ajoutées à ces notes.

Après l’ajout des intérieurs le même jour, les vingt-deux passages ont été retrouvés dans les copies privées et sur les pages des éditeurs. Les trois portes des décors compilés correspondent aux étapes prévues. Les dix-neuf notes de rue, leur ordre et leurs sources sont inchangés. Les vingt-trois tests de rejet ont abouti. Ils couvrent désormais un indicateur `indoor` mal typé, une note intérieure manquante ou en double, un changement de porte et la disparition de la note de rue devant la boutique.

Pour comparer un lot conservé en privé, utiliser `python3 -B world/tools/reference-check.py --snapshots DOSSIER` avec un original HTML non modifié par note, nommé selon son identifiant, par exemple `rio-wall.html`. Les originaux ne sont pas joints au projet.

### Révision d’une note

1. Relire le passage chez l’éditeur, y compris les conditions de service et la date d’effet. Si une justification disparaît, retirer le fait ou documenter une source de remplacement.
2. Corriger ensemble les trois langues, le périmètre et la date de consultation. Réconcilier aussi les éventuels doublons dans les calculateurs et les chroniques.
3. Mettre à jour la rubrique, les repères et les empreintes après relecture. Le script expose `digest(octets)`, `page_text(identifiant, octets)` et `reviewed(note)`. Les trois empreintes portent respectivement sur le HTML brut, le texte normalisé encodé en UTF-8 et le JSON de la note avec clés triées, hors `stop`. L’association entre la scène et la note se vérifie séparément. La commande de contrôle ne valide jamais automatiquement une nouvelle version.
4. Rejouer les tests locaux et comparer les références en ligne. Une correspondance textuelle ne remplace pas le jugement éditorial, en particulier pour un tarif ou un changement temporaire de desserte.
