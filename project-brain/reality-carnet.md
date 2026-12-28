# Carnet de terrain de WiggMap Reality

Les douze notices de [reality.json](../world/references/reality.json) ont été rédigées en français, anglais et espagnol après lecture des pages liées le 21 décembre 2026. `checked` date cette consultation. Les tarifs et services décrits sont ceux de la documentation consultée, sans garantie de disponibilité le jour d’une visite. La date de prise de vue vient séparément du manifeste photographique. Un prix lu aujourd’hui ne décrit pas nécessairement ce que payaient les gens sur la photo.

## Quatre détails à chercher

Les indices ciblent des éléments vus dans les panoramas. Les angles ont été contrôlés par projection à partir de la base de caméra de `world/lib/reality-route.js`. Les fichiers sont numérotés à partir de 1 et les indices à partir de 0. Les angles sont des réglages de cadrage approximatifs en degrés.

| Ville et date de prise de vue | Repère visuel | Index | Cap | Inclinaison |
| --- | --- | ---: | ---: | ---: |
| Kyoto · 21/02/2026 | Portique doré du sanctuaire Mikane | 3 | 270 | +5 |
| Bangkok · 18/12/2024 | Grande Balançoire au-dessus de la circulation | 0 | 109 | +12 |
| Lisbonne · 01/01/2024 | Planisphère dans la rose des vents à Belém | 11 | 243 | −42 |
| New York · 28/06/2022 | Inscription « Ambassador » sur la chaussée piétonne de Times Square | 6 | 104 | −65 |

En cas de recadrage ou de changement de séquence, contrôler les quatre cibles dans le viseur, sur mobile également. Les noms au sol à Times Square évoquent des théâtres situés ailleurs. À Lisbonne, seuls les grands motifs sont identifiables avec certitude à cette résolution. Les petites figures du planisphère sont décrites par le monument.

## Lectures et périmètre des informations

### Kyoto

- Le [sanctuaire Mikane](https://mikane-jinja.or.jp/en/kyoto-mikane-shrine/) relie le culte des métaux à la fabrication de bouilloires dans la rue Kamanza. « Doré » décrit l’aspect du portique et ne préjuge pas de sa matière.
- La [FAQ du sanctuaire](https://mikane-jinja.or.jp/faq/) mentionne précisément les prises de vue du torii, les jeux sur téléphone et le respect des résidents. Cette consigne de voisinage ne signifie pas une interdiction générale de photographier.
- Le [bureau municipal des transports](https://www.city.kyoto.lg.jp/kotsu/page/0000240682.html), page du 10 novembre 2026, affiche 230 JPY pour un adulte et 120 JPY au tarif enfant dans la zone à tarif unique. Le [guide anglophone](https://www2.city.kyoto.lg.jp/kotsu/webguide/en/fare/fare_bus.html) distingue les express touristiques. Seul le trajet ordinaire au plein tarif adulte entre dans le calcul.

### Bangkok

- La [Thailand Foundation](https://thailandfoundation.or.th/triyampavai-tripavai-the-swing-ceremony/), le 30 janvier 2024, décrit l’épreuve à quatre et la bourse suspendue. La date de 1934 est celle qu’elle retient pour l’arrêt de cette épreuve. Les autres rites ne sont pas concernés par cette affirmation.
- La [Tourism Authority of Thailand](https://www.tatnews.org/2024/06/exploring-bangkoks-old-city-and-yaowarat-is-super-easy-with-mrt-blue-line/), le 28 juin 2024, situe Rommaninat et les photos anciennes de Sam Yot dans sa description de la ligne bleue. La station est une suggestion de promenade au-delà des images.
- [Chao Phraya Express Boat](https://www.chaophrayaexpressboat.com/chaophrayaexpressboat?lang=en) affiche 18 THB sur la ligne orange de Nonthaburi à Rajsingkorn du lundi au vendredi dans son horaire du 23 novembre 2026. Ce second déplacement à Bangkok est indépendant de la séquence de rue. L’accès à l’embarcadère est exclu.

### Lisbonne

- Le [Padrão dos Descobrimentos](https://padraodosdescobrimentos.pt/en/compass-rose/) documente le calcaire, les figures, le diamètre de la rose de 50 m et la largeur du planisphère de 14 m.
- La [fiche 15E de CARRIS](https://www.carris.pt/en/travel/carreiras/15e/) donne l’ordre des trois arrêts dans le sens Praça da Figueira vers Algés. Les itinéraires et dessertes temporaires doivent être revérifiés avant tout trajet.
- Les [billets occasionnels CARRIS](https://www.carris.pt/en/buy/occasional-journeys-2/) distinguent l’achat à bord du tram à 3,30 EUR, valable jusqu’à la descente, et le billet préchargé CARRIS/Metro à 1,90 EUR. Ce dernier couvre 60 minutes entre la première et la dernière validation, sans deux trajets de métro consécutifs. Compter les billets nécessaires, hors achat de la carte.

### New York

- [The Shubert Organization](https://shubert.nyc/theatres/ambassador/), rubrique « Architecture », explique l’implantation en diagonale, la forme hexagonale et le peu de place en coulisses à l’Ambassador.
- [TDF](https://www.tdf.org/discount-ticket-programs/tkts-by-tdf/) précise que le talon d’un billet TKTS acheté dans les sept derniers jours donne accès à la file Fast Pass de Times Square. Il ne donne aucun droit à un autre spectacle.
- La [MTA](https://www.mta.info/fares-tolls/subway-bus) publie le tarif et le plafond. [OMNY](https://omny.info/fares) précise le fonctionnement des sept jours avec le même moyen de paiement. Le scénario se limite au métro et aux bus locaux, pour une personne au plein tarif, hors bus express et correspondances gratuites.

## Calcul et maintenance

Le nombre de billets est une hypothèse du visiteur. Pour `n` titres à plein tarif, multiplier `n` par `fare.unit` dans la devise `fare.currency`. En présence de `fare.cap`, borner le montant sur une seule période de `fare.days` jours, avec le même moyen de paiement. À New York, onze trajets payants reviennent à 33 USD et douze à 35 USD sur ces sept jours. À Lisbonne, dix billets préchargés coûtent 19 EUR hors carte. Le calcul ne recherche pas l’abonnement le plus avantageux. Les prestations sont différentes dans chaque ville et ne fournissent aucun classement du coût de la vie.

Avant diffusion et après un changement de tarifs, relire chaque page d’opérateur dans la langue locale, vérifier la zone, la date d’effet et les exclusions, puis réviser les trois langues, le montant structuré, le plafond éventuel et la date de consultation ensemble. Si la source ne permet plus de confirmer un montant, retirer la simulation correspondante. Conserver les liens d’attribution et la licence photographique de chaque séquence indépendamment des références éditoriales. Les notices ne fournissent aucune estimation de loyer, de salaire ou de population à partir des images.
