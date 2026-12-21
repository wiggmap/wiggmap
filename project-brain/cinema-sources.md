# Kyoto, Rio et Bangkok · Ce que les décors permettent de raconter

Le carnet du studio sépare chaque décor imaginaire des lieux et services réels qu’il évoque. La terrasse de Rio ne donne aucune indication sur l’adresse du muret d’Urca, la halle de Bangkok ne reproduit aucun marché et la rue de Kyoto n’est pas un relevé de façades. Les personnages ne témoignent pas. Une question sur un bail ou un choix de trajet reste une invitation à enquêter.

[Les neuf notes](../world/references/local-life.json) se chargent en une seule requête locale et proposent chacune un titre, un texte et un périmètre en français, anglais et espagnol. Le champ `consulted` indique la lecture de la source, **le 20 décembre 2026 en UTC** pour cette édition. Il ne date ni une scène ni la validité future d’un tarif. Le [registre de contrôle](../world/tools/reference-register.json) associe chaque note à une rubrique et à des repères dans la langue du document. La date de publication est renseignée seulement lorsqu’elle a été identifiée dans les métadonnées de la page.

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

## Droits et périmètre de diffusion

Les textes sont des synthèses originales. Les pages des éditeurs restent chez eux. Le fichier de lecture contient des liens directs et aucune image, carte ou capture de leurs sites. Les fragments courts du registre servent à retrouver le passage lu. Leurs empreintes permettent de comparer deux relevés. Elles ne constituent ni une licence, ni une validation des usages commerciaux, ni une preuve que les faits sont encore d’actualité.

Les [recettes de décor](../world/destinations/) déclarent des illustrations en attente d’examen. Les contrôles comparent les trois mentions trilingues du caractère fictif, les empreintes des fichiers locaux et les deux états `publication: blocked` et `rights: illustration-review-required`. Ces champs indiquent un état éditorial. À eux seuls, ils ne protègent pas un serveur ni un accès public. Avant toute exploitation publique, documenter la provenance et les autorisations de chaque composant visuel, des créations dérivées et des éventuelles personnes identifiables. Un élément graphique partagé entre deux villes, comme le pot de fleurs de Kyoto réutilisé à Rio, reste une illustration.

## Contrôle reproductible

Depuis la racine du dépôt, avec Python 3.9 ou ultérieur. Les deux premières commandes sont locales. La troisième fait une lecture HTTPS des neuf pages via curl, sans suivre les redirections, sans cookies de session et sans enregistrer le contenu dans le dépôt.

```sh
python3 -B world/tools/reference-check.py
python3 -B world/tools/reference-test.py
python3 -B world/tools/reference-check.py --online
```

Le contrôle local vérifie les identifiants, les textes et périmètres dans les trois langues, les dates, les unités et les montants traduits, l’écart des billets, les domaines des sources et les empreintes de relecture. Il recoupe les recettes, les décors, les fichiers de texture et leurs registres de provenance. Ces contrôles s’ajoutent à ceux de la fabrique de décors.

Le 20 décembre 2026, les trois décors ont réussi le contrôle local. Les neuf cas de rejet simulés ont été détectés. Les neuf sources ont livré les passages attendus sur les copies consultées et lors d’un second contrôle en ligne. Sur la page d’Urca, le HTML brut a varié alors que le texte extrait normalisé restait identique. Ce contrôle lit le texte présent dans le HTML, sans exécuter le JavaScript des éditeurs. Une nouvelle mise en page, une traduction automatique ou une mesure antirobot peuvent imposer une relecture manuelle.

Pour comparer un lot conservé en privé, utiliser `python3 -B world/tools/reference-check.py --snapshots DOSSIER` avec un original HTML non modifié par note, nommé selon son identifiant, par exemple `rio-wall.html`. Les originaux ne sont pas joints au projet.

### Révision d’une note

1. Relire le passage chez l’éditeur, y compris les conditions de service et la date d’effet. Si une justification disparaît, retirer le fait ou documenter une source de remplacement.
2. Corriger ensemble les trois langues, le périmètre et la date de consultation. Réconcilier aussi les éventuels doublons dans les calculateurs et les chroniques.
3. Mettre à jour la rubrique, les repères et les empreintes après relecture. Le script expose `digest(octets)`, `page_text(identifiant, octets)` et `reviewed(note)`. Les trois empreintes portent respectivement sur le HTML brut, le texte normalisé encodé en UTF-8 et le JSON de la note avec clés triées. La commande de contrôle ne valide jamais automatiquement une nouvelle version.
4. Rejouer les tests locaux et comparer les références en ligne. Une correspondance textuelle ne remplace pas le jugement éditorial, en particulier pour un tarif ou un changement temporaire de desserte.
