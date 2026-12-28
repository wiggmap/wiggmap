# Deux décisions de départ

## Quels compromis accepter ?

Dans `/world/?view=match&lang=fr`, WiggMatch propose une ville de départ modifiable. Paris est un réglage initial, aucune géolocalisation n’est demandée. La langue initiale est celle de l’interface.

1. Choisir le projet, le foyer et la ville de départ. Le changement de projet ou de foyer conserve les priorités réglées à la main. « Mes priorités » permet de les remplacer.
2. « Changer de pays », le périmètre administratif, la présence obligatoire d’un secteur et les appels imposés agissent avant le tri. Les pays autorisés sont déclarés par le visiteur. Une mention du métier dans un guide national ne prouve ni recrutement ni droit au travail.
3. Chaque critère actif reçoit une réponse positive, négative ou inconnue. Au niveau de priorité le plus élevé, on compare le nombre de réponses positives, puis le plus petit nombre de réponses négatives. On ne passe au niveau suivant qu’en cas d’égalité. La distance à vol d’oiseau départage les résultats à égalité. Les niveaux de priorité sont ordinaux. Il n’y a aucune note sur cent.
4. « Sans compromis mesuré » exige une réponse positive à chaque critère mesurable actif et au moins un critère mesuré. Les pistes à un seul compromis ont exactement un désaccord identifié et **aucune inconnue**. Chaque filtre indique sa population. Il ne modifie aucun droit ni aucune préférence.
5. Ouvrir la fiche, vivre une journée, confronter le calendrier à celui du foyer ou comparer les deux scénarios dans WiggLife. On peut aussi comparer n’importe quelle autre piste avec le premier résultat du classement non filtré par compromis.

Les normales mensuelles sont celles d’une station NOAA proche, sur 1991–2020. Le graphique indique les mois dont la moyenne est dans la plage demandée. Les langues sont officielles ou de fait à l’échelle nationale. Les critères de santé et d’éducation décrivent les dépenses du pays. Les seuils restent des conventions modifiables en désactivant chaque critère. Le détail donne le seuil et la source. « Pourquoi ces villes ? » donne accès aux références du catalogue.

Le panier indicatif reprend les niveaux de prix nationaux WDI 2024. On divise la PPA des ménages par le taux officiel de change avant de rapporter les deux pays. Ce repère ne prévoit aucun prix local. Deux villes d’un même pays ont le même niveau national par construction. Aucun chiffre issu de cette approximation ne devient automatiquement un loyer dans WiggLife.

## Puis-je attendre ma première paie ?

Dans `/world/?view=compare&lang=fr&id=paris&to=kyoto`, le budget commun s’applique aux deux hypothèses. « Adapter » remplace les postes choisis pour un seul lieu. La hausse des coûts est appliquée une fois à la somme mensuelle. Le délai ne concerne que la section « Ma réserve dans le temps ». Un premier emploi plus tardif signifie des mois sans revenu principal, sans rappel de salaire. Les revenus secondaires nets continuent. L’outil d’estimation d’une offre fonctionne dès que le loyer et l’épargne cible sont fournis, même sans montant de salaire.

- **Réserve à la fin du mois i** = réserve initiale − installation + i × solde mensuel à plein revenu − min(i, délai) × revenu principal net.
- **Réserve minimale** = montant qui ramène à zéro le point bas théorique en partant sans épargne. Le mois zéro comprend déjà l’installation.
- **Délai supportable** = dernier délai entier de l’horizon qui évite tout solde négatif. On vérifie les extrémités de chaque segment. Sans réserve ou montant d’installation explicitement renseigné, cette réponse est masquée.
- **Revenu principal net à négocier** = [installation + durée × (dépenses après hausse + épargne cible − revenus secondaires nets)] / mois payés, arrondi au centime supérieur et borné à zéro. L’avance minimale à constituer couvre les frais de départ et les mois précédant la première paie. Aucun salaire ne résout un manque de trésorerie antérieur à sa perception.

Le modèle suppose une seule devise et des flux mensuels constants. Il ignore les dates exactes de versement, les dépôts récupérables, les intérêts et les variations futures de change. Les cases vides sont exclues et signalées. Lorsqu’un indice Eurostat manque, le calcul garde le montant commun et le précise. Le seuil obtenu est personnel, il ne renseigne ni sur les salaires offerts ni sur le loyer d’un quartier.

Le navigateur conserve les montants en mémoire vive. Le téléchargement explicite du dossier local en clair inclut le délai. Un ancien dossier sans délai s’ouvre avec zéro mois d’attente. L’import rejette un délai négatif, fractionnaire ou supérieur à l’horizon. L’effacement des montants supprime également le budget de WiggMatch. Aucun nouveau service ni suivi externe.

## Vérification

Depuis la racine avec le serveur local sur le port 3000, exécuter `python world/tools/test_choices.py`. Cette suite inspecte l’ordre des préférences, l’absence de faux compromis, le revenu brut, les charges, le délai de paie, l’inversion pour négocier une offre, la confidentialité et le passage de WiggMatch à WiggLife dans les trois langues. Elle vérifie les bornes du délai dans 80 configurations contre un parcours exhaustif des soldes mensuels. Les valeurs d’essai sont synthétiques et ne décrivent aucune ville.

L’audit initial sur navigateur montrait une note de 100 ambiguë et un long formulaire avant tout résultat sur téléphone. Le contrôle visuel après modification porte sur Chromium en 1 440, 820, 390 et 320 pixels. Les contrôles automatisés d’accessibilité portent sur les états affichés de WiggMatch et la projection WiggLife. Ils ne remplacent pas un essai au lecteur d’écran ni un test sur téléphone physique.

### Résultats de la passe locale

- `test_choices.py` a réussi ses deux tests, dont 80 contrôles du calcul de délai et les parcours français, anglais et espagnol.
- Axe, règles WCAG 2.0 et 2.1 A/AA, n’a relevé aucune violation sur les huit états inspectés (deux pages × quatre largeurs).
- Pendant l’intégration, deux requêtes sur le module de balade ont échoué et une transition vers les Chroniques a été interrompue. Le module est maintenant présent. Les 14 tests transversaux de `test_world.py` ont réussi lors de la reprise, y compris les six scénarios concernés. Le lot initial des suggestions passe à trois sur un écran de 760 px ou moins.

## Test du départ et loyer de bascule

La page de comparaison distinguait mal les choix du foyer, les hypothèses locales et les résultats. Sur téléphone, le premier montant se trouvait sous le premier écran et le classement national injectait les commandes de tous les pays. La nouvelle séquence présente les destinations à adapter, le budget du foyer et le test. Le classement entre dans le document uniquement à l’ouverture ou à la sélection d’un indicateur. Les lignes vides d’épargne laissent la place à un accès aux journées locales.

Les quatre réglages rapides sont des **hypothèses de travail**. Ils appliquent le budget saisi, deux mois sans revenu principal, une hausse de 10 % des dépenses, ou ces deux changements ensemble. Les curseurs ajustent ensuite chaque hypothèse indépendamment. Aucune valeur de salaire ou de loyer n’est préremplie. Les pièces du dossier restent sur l’appareil.

Deux visualisations répondent à des questions différentes.

- Chaque colonne des bandes de risque représente un délai de reprise donné, de zéro jusqu’à la durée entière. Une cellule rayée marque le passage sous zéro au moins une fois dans ce scénario. Le chiffre de droite donne le complément de réserve nécessaire pour le délai choisi.
- La courbe de réserve retrace les mois d’un seul scénario, celui choisi sur le curseur. L’installation est le mois zéro. Les détails de chaque trajet conservent les montants exclus et les éventuels indices absents.

Pour comparer les lieux, les postes saisis et la réserve de départ doivent être identiques dans leur périmètre, les indices nécessaires doivent exister et les frais de départ doivent être explicités. Si les mêmes dépenses sont omises partout, le résultat est expressément partiel. Le filtre écarte les options qui passent sous zéro. Parmi les autres, il retient la plus grande **variation de réserve** à l’horizon, frais de départ déduits. Les ex æquo restent ensemble. Le bouton adjacent montre le premier délai supérieur qui change cette réponse. À défaut, il remonte au premier délai inférieur qui la modifie. Le maintien de l’objectif d’épargne est traité séparément. Cette règle décrit une comparaison financière sous hypothèses, sans inférence sur la qualité de vie.

Le loyer de bascule est le plus grand loyer avant hausse (au centime près) qui respecte le découvert nul et permet d’atteindre la variation de réserve de l’option en tête. Sans option solvable, seul le découvert nul est exigé. S’il n’existe aucune solution même avec un loyer nul, le calcul l’indique. « Tester » préremplit un formulaire de modification locale. Fermer ce formulaire ne change rien au budget. Le montant obtenu n’est pas une annonce immobilière.

Le test `node world/tools/test_rent.mjs` examine 1 600 combinaisons de durée, hausse, délai, revenu complémentaire, réserve et cible. Il vérifie le plafond et le centime suivant contre toute la série des soldes mensuels. `python world/tools/test_choices.py` vérifie aussi la bascule au clavier, l’essai du plafond, l’annulation de la saisie et la suspension de la comparaison lorsque les réserves diffèrent.

### Contrôles de la nouvelle séquence

- Sur la route de comparaison en français avec trois lieux, la hauteur du document initial relevée à 390 × 844 passe de 3 779 à 1 917 pixels. Les quatre premiers champs monétaires sont visibles dès l’arrivée. L’ouverture des projections détaillées augmente la hauteur. À deux villes, deux mois sans salaire et plusieurs postes renseignés, elle atteint 3 394 pixels au même format.
- Les trois tests de `test_choices.py` et les 1 600 combinaisons de `test_rent.mjs` réussissent. Les six régressions ciblées de `test_world.py` et les deux parcours logement de `test_day.py` ont également réussi pendant la refonte.
- Après ajout du loyer de bascule, Axe ne remonte aucune violation WCAG A/AA sur les deux états du comparateur, initial et avec délai chiffré, inspectés à 1 440, 820, 390 et 320 pixels dans Chromium. Les captures n'ont montré aucun débordement horizontal. Les essais ne couvrent pas les claviers virtuels des appareils physiques.

## Qu’est-ce qui changerait mon choix ?

Le panneau sous la première suggestion de WiggMatch propose une expérience réversible. L’essai place en premier les villes qui remplissent un critère actif choisi. Les priorités saisies continuent d’ordonner chaque groupe. Les filtres obligatoires, notamment les pays autorisés, restent appliqués. La vue « Un seul compromis » reste volontairement distincte. L’essai et son annulation sont accessibles dans le classement complet.

Avant de proposer le changement, `world/lib/pivot.js` neutralise les deux départages finaux de `compareFits` (distance et identifiant). Toutes les villes du premier groupe doivent être en désaccord **confirmé** avec le critère, et une option plus bas doit le satisfaire. Un déplacement entre ex æquo, une inconnue seule ou un simple changement de proximité ne déclenche aucune proposition. Le panneau précise le nombre d’ex æquo et compare les deux lieux visibles en premier dans leurs groupes. Les compromis et inconnues signalés concernent ces lieux précis.

Quand les priorités actuelles ne produisent aucune alternative, une expérience facultative recherche le premier minimum hivernal plus élevé qui ferait émerger un compromis. Elle utilise les minima des douze normales mensuelles NOAA, sur les seules stations disponibles. La recherche suit les pas entiers du curseur, jusqu’à 22 °C au plus, sans dépasser le plafond chaud. Ce réglage reste une hypothèse personnelle, indépendante de toute prévision météo. Il ne modifie rien avant le clic. Le retour depuis une journée d’essai conserve la possibilité d’annuler dans le même document.

`python world/tools/test_pivot.py` teste les égalités, les inconnues, l’absence de mutation des préférences, la modification et l’annulation de la priorité, le seuil hivernal, la journée d’essai et le retour. Les contrôles Chromium sur 1 440, 390, 820 et 320 pixels couvrent les trois langues. Axe n’a relevé aucune violation WCAG A/AA sur les quatre écrans du panneau inspectés.

## Imaginer un quotidien et trouver des villes en commun

Dans `?view=match`, essayer « Je télétravaille au bord de la mer, je parle espagnol. » puis « Je dépense 2 000 €, budget 1 800 €, hiver doux, un jardin fleuri. ». La seconde recherche remplace la première. Vérifier le traitement du jardin sous « Non interprété », annuler puis ouvrir Kyoto ou Rio sur la carte.

### Lecture locale

`world/lib/life-query.js` reconnaît un vocabulaire limité en trois langues. Le récapitulatif indique les préférences appliquées et les fragments hors dictionnaire, hormis les mots de liaison. Le texte peut contenir des ambiguïtés que cette lecture ne sait pas résoudre. Une langue mentionnée peut par exemple décrire un cours ou un souhait. Les négations simples sont écartées. La personne peut rectifier ses critères dans son profil. L’annulation dans la vue restaure les champs de la recherche encore inchangés. Les réglages alimentent le profil courant en mémoire. L’application n’enregistre ni n’envoie la phrase libre.

Les qualificatifs « doux », « chaud » et « pas trop chaud » proposent respectivement 10 °C ou 16 °C pour la moyenne du mois le plus froid et 26 °C pour celle du mois le plus chaud. Ces seuils modifiables représentent des préférences. Une moyenne mensuelle ne décrit pas les événements extrêmes. Le budget nécessite deux montants mensuels dans la devise du profil. Les dépenses et le plafond alimentent le calcul national WDI 2024, sans estimation du salaire ou du loyer local. « Sécurité » active le critère restreint du taux national d’homicides. Les indications sanitaires, scolaires et professionnelles gardent les limites détaillées sous « Pourquoi cette ville ? ».

### Carte et choix à deux

La projection équirectangulaire du fond local Blue Marble utilise les coordonnées du catalogue, sans géolocalisation. L’arc représente un grand cercle. Les critères actifs, le filtre et les droits renseignés déterminent les villes visibles. Un résultat incomplet reste « À vérifier » même si un compromis est déjà connu. Les villes proches peuvent se recouvrir. « Examiner une ville » permet le même choix au clavier et sur petit écran.

« Et nous ? » croise deux listes de une à huit villes chacune. Le code lisible `WM1/kyoto,rio-de-janeiro` révèle la sélection triée par identifiant à son destinataire, sans classement ni montant. Le partage est manuel. Le mode « Passer l’écran » suppose que les deux personnes se font confiance, car il ne verrouille pas le profil et ne sépare pas les sessions. Ces listes sont temporaires. Un accord entre deux sélections ne garantit ni budget viable ni autorisation de travail.

`node world/tools/test_life_query.mjs` vérifie les expressions, les montants, les exclusions et les codes. Avec le serveur local sur le port 3000, `AXE_JS=../sources/axe.js python world/tools/test_life_search.py` vérifie sous Chromium les trois langues, le retour arrière, les villes, les échanges de listes et l’absence de la phrase témoin dans les requêtes et les stockages locaux. Le contrôle automatisé WCAG A et AA couvre trois états aux largeurs 1 440, 390, 820 et 320 pixels. Il ne remplace pas un essai au lecteur d’écran.

## Même recherche, autres horizons

Dans `/world/?view=match&lang=fr`, essayer « Un nouveau départ », puis préciser « Qualité de l’air ». Comparer les possibilités à critères constants et choisir « Estimer avec mes dépenses ». La carte permet de revenir à une autre destination. Le profil détaillé suit les résultats et le bouton de départ y mène directement.

La phrase sur la mer, le climat agréable, le coût de la vie raisonnable, le travail et la qualité de vie ne déclenchait auparavant que le critère côtier. Désormais les règles locales distinguent trois usages.

- **Mesurer.** La côte est à 25 km au plus du point de l’atlas. Un climat agréable reprend les limites modifiables des moyennes mensuelles, initialement de 5 à 30 °C. « Raisonnable » propose un niveau national au plus égal à celui du pays de départ, « moins cher » une baisse stricte. Si le visiteur renseigne à la fois ses dépenses mensuelles et son plafond, ceux-ci remplacent le critère relatif. Les montants utilisent une seule monnaie.
- **Préciser.** Le visiteur choisit lui-même les indicateurs qu’il associe à sa qualité de vie. Le secteur n’est utilisé qu’après indication d’un métier ou d’un secteur reconnu. En recherche libre, les valeurs initiales de langue, de température et de lumière ne comptent plus par défaut. Les préférences explicitement réglées priment. Les fragments inconnus restent visibles.
- **Vérifier.** L’âge et la nationalité reconnus ne déterminent aucun filtre. Le chômage national estimé par l’OIT, série WDI SL.UEM.TOTL.ZS de 2024, sert de contexte. Une mention dans un guide national ne mesure ni les débouchés locaux ni l’admissibilité administrative. Le panier donne une équivalence mensuelle hypothétique avant épargne, sans garantie sur les loyers ni les revenus.

Le classement comporte des villes et certaines destinations plus larges, par exemple Bali. Sans critère mesurable, les lieux sont ordonnés par distance et aucun n’est présenté comme confirmé. Les chemins alternatifs ne retiennent que les destinations à réponses entièrement positives. Ils proposent le lieu le plus proche, le panier national le plus bas parmi les données disponibles, puis le plus éloigné. Les doublons sont supprimés. Les pays sans indice n’entrent jamais dans la comparaison de prix. Pour éviter les résultats artificiels, l’indice est absent même dans le pays d’origine si la source manque.

### Contrôles de cette passe

- `node world/tools/test_life_query.mjs` couvre les requêtes longues dans les trois langues, les négations, les préférences et la distinction nationalité/langue. Le test des chemins inclut les égalités, les inconnues, les prix manquants et les résultats insuffisamment documentés.
- `python world/tools/test_destinations.py` exerce le parcours complet sur le pilote local au port 3000. Les variables facultatives `SHOTS` et `AXE_JS` désignent le dossier des captures et le fichier local d’axe-core.
- Les régressions `test_life_search.py`, `test_choices.py Choices.test_path_to_salary` et `test_pivot.py` couvrent respectivement la confidentialité et la recherche en duo, la comparaison et la journée d’essai. Les sources sont celles du catalogue WiggMap déjà embarqué. Cette passe n’ajoute aucune collecte et ne renouvelle aucune observation.

Sur le pilote local, les contrôles ci-dessus ont réussi. L’essai des nouvelles demandes et celui des recherches en duo ont couvert 1 440, 390, 820 et 320 px dans Chromium. Axe n’a signalé aucune violation WCAG A/AA 2.0 ou 2.1 sur les états contrôlés. Les premières reprises de la journée ont échoué pendant l’intégration des modules et lorsque le panneau de compromis était absent. Après rétablissement du raccourci vers les priorités, la reprise de `test_pivot.py` est passée aux quatre largeurs. Les mesures ne portent pas sur un téléphone ou un Chromebook physique.

Avec les données embarquées et Paris comme origine, la demande complète sur le littoral et le travail, avant tout affinage, a donné 27 destinations sur 76 pour trois critères mesurables. Marseille, Phuket et Bali illustrent les trois chemins dans cet état initial. Il s’agit d’un constat sur ce catalogue, sans estimation du taux de réussite d’une installation.
