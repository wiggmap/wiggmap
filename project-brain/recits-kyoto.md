# Kyoto, neuf haltes documentées

Le décor de la promenade est une création artistique. Il rassemble des thèmes empruntés à différents quartiers de Kyoto. La proximité de deux scènes ne dit rien de la distance réelle entre les lieux cités. Les questions invitent à réfléchir ou à engager une conversation. Elles n’attestent aucune rencontre.

`world/lib/kyoto-stories.js` contient les trois versions de chaque halte. `date` indique la consultation du document, le 20 décembre 2026. Les neuf URL HTTPS ci-dessous ont renvoyé un document lisible. Les textes français, anglais et espagnols sont des reformulations originales. Les publications, images et plans des organismes restent sur leurs sites respectifs.

## Repères pour la rédaction

| Halte | Document consulté | Ce que la source permet d’affirmer |
| --- | --- | --- |
| `tea` | [Kyoto City Tourism Association, confiseries de Nishijin](https://kyoto.travel/en/travel-inspiration/traditional-sweets/), 27 février 2026 | Dans la partie sur Oimatsu, le guide décrit le Gosho-Guruma, la pâte de haricots rouges et le moule en bois en trois pièces. La boutique citée ne se trouve pas nécessairement à l’endroit illustré. |
| `lane` | [Kyoto Center for Community Collaboration, consultations sur les machiya](https://kyoto-machisen.jp/en/machiya/) | Les rubriques du centre portent sur la transmission, la location, la vente et les travaux. La répartition des frais de toiture est une question à vérifier dans le bail. |
| `tower` | [Kyoto Travel, temple Hōkan-ji et pagode Yasaka](https://kyoto.travel/en/destinations/hokanji-templeyasaka-pagoda/) | Le guide indique 46 m et situe la pagode entre le Kiyomizu-dera et le sanctuaire Yasaka-jinja. Les deux appellations renvoient à des lieux distincts. |
| `water` | [Murin-an, présentation du jardin](https://murin-an.jp/en/) | Le gestionnaire décrit l’eau du canal du lac Biwa et l’intégration des montagnes de Higashiyama au paysage du jardin. |
| `garden` | [Tōfuku-ji, dépliant officiel du jardin du Hōjō](https://tofukuji.jp/wordpress/wp-content/uploads/2023/08/tofukuji_hojogarden.pdf), PDF de 2,1 Mo | À la première page, le passage « Northern Garden » relie la mousse aux anciennes pierres de fondation de la porte principale. Le lien du récit est identifié comme PDF. |
| `craft` | [Kyoto Museum of Crafts and Design, exposition permanente](https://kmtc.jp/en/display-en/exhibition/) | Le musée compte 74 catégories et cite notamment les tuiles, enseignes et lanternes. Ce chiffre décrit sa classification. Aucun artisan n’est attribué au décor. |
| `transit` | [Kyoto Travel, accès à Gion depuis Kyoto Station](https://kyoto.travel/en/getting-around/comfortable-access-to-gion-yasaka-jinja-shrine/) | Le guide indique 500 ¥ par adulte pour l’express touristique EX100 les week-ends et jours fériés. Le tarif municipal ordinaire de zone figurant dans `fares.js` concerne un autre service. Le temps de marche dépend de la destination et du rythme personnel. |
| `shop` | [Association du marché de Nishiki, histoire du marché](https://www.kyoto-nishiki.or.jp/en/about/) | Dans le passage « Descendible wells », le marché décrit l’usage ancien des puits pour garder les produits au frais et indique 15 à 18 °C pour l’eau souterraine. Cette plage ne constitue pas un conseil de conservation alimentaire. |
| `night` | [Habitants et associations de Gionmachi Sud, message aux visiteurs](https://kyoto.travel/en/responsible-travel/gion-manner-message-from-southern-gionmachi/), 9 janvier 2024 | Les points 1 et 3 demandent de respecter la vie privée des geiko et maiko et de préserver la circulation. Le périmètre est celui du message local. Les règles plus strictes des établissements et des voies privées restent à respecter. |

## Contrôles et actualisation

Le module a été importé avec `catalog.js` en français, anglais et espagnol. Chaque objet comporte neuf haltes, six propriétés obligatoires par halte, une question, la date et l’URL consultée. Le contrôle a comparé 26 repères textuels aux documents récupérés, dont le passage anglais du PDF extrait avec `pdftotext -layout`. Les liens ne sont pas préchargés par le module.

Avant une ouverture publique, relire en priorité les consignes locales et la desserte de Gion. Relever le prix applicable au service précis, les jours et le public concernés. Lors d’une évolution, modifier ensemble les versions traduites et leur date de consultation. Si une source disparaît, retirer le fait ou le documenter à nouveau.

### Empreintes des copies consultées

Les fichiers bruts restent hors du dépôt. Une différence d’empreinte sur une page dynamique peut provenir du calendrier, des menus ou d’une mise à jour éditoriale. Seule la relecture du passage tranche.

| Halte | SHA-256 |
| --- | --- |
| `tea` | `06379619ca3c33e14496d411e497ae08d5d87f96cf8309df03bc0834efcde249` |
| `lane` | `2d40fb343be98c103891c1cb1275298114a576128e9538ad73141b4ada83ef73` |
| `tower` | `d60cf91c9227904baf08752bd443c27c4282fb4b413b80a6e16b37ac60cb33a3` |
| `water` | `8005f67421a0675a0ad9e2fa8fffaa5cf2c8493aa3266e59497446f3b3c9a01c` |
| `garden` | `34a970304680f291ff47a81df6df9b62dd6e0f222495b8a3ae6dd49032d64497` |
| `craft` | `6ffeedc900af70606d9ce9d7f1ff5d784caa2eaf3f3f4c2bd589267e8ca49b30` |
| `transit` | `e7826644d261ed0317094127f1a391a2d28af28358ac11a69787fa78bc61640d` |
| `shop` | `3756c2d8586c1ddd363440d23583405dd219442f56b9d94539d0c37f5064a454` |
| `night` | `be536ba3917c0aa3d5e73d61e8fdb8ac935607a4338ef1673cad528ce8ee7b9c` |
