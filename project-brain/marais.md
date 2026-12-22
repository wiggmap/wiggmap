# Reality · Sortir de la place des Vosges

Édition du 22 décembre 2026 UTC. [État précédent](reality-traverse.md) · [Sources éditoriales et calcul des loyers](marais-sources.md) · [Sélection et raccords](reality-survey.md) · [Contrôle photographique](reality-quality.md)

## Essayer la promenade privée

Depuis la racine d’une copie privée complète, lancer `python3 -B pilot/server.py` puis ouvrir [Paris en français](http://127.0.0.1:3000/world/reality.html?city=paris&lang=fr). Les variantes anglaise et espagnole utilisent `lang=en` et `lang=es`. Pour retrouver la vue près de Carnavalet depuis l’accueil, saisir « Carnavalet ». Les repères et les vues du carnet gardent des indices stables. La première édition occupe toujours les indices 0 à 21.

- **Sortir de la place** amène rue de Turenne, en passant par les photos adjacentes. **Choisir ma rue** présente les quatre perspectives, dont le retour. Chaque vignette recadre la photo courante. La date et l’écart affichés concernent la prise suivante.
- Pour la boucle du marché, prendre la direction Sainte-Catherine et choisir **Marcher → Jarente**, puis **Marcher → Ormesson**. Choisir le marché et revenir par Sévigné. L’autre bras de Turenne rejoint Saint-Gilles et la rue du Parc Royal. La rue des Francs-Bourgeois mène vers le musée Carnavalet et les Archives.
- Le bouton de marche s’arrête aux bifurcations, aux nouveaux repères éditoriaux ou en bout de série. Un clic sur une flèche avance d’une seule vue. Le retour retrace les pas. Espace actionne la marche depuis la scène, les flèches du clavier déplacent le regard ou font un pas. R fait demi-tour. Le plan distingue la visite directe et le guidage.
- **Plan → Composer ma balade** permet de choisir un à trois lieux ou un thème. L’ordre proposé minimise la distance sur les liaisons photographiées. La flèche dorée indique un choix possible. Un détour recalcule la suite sans déplacer le visiteur. Le repère numéroté permet d’interrompre ou de modifier la balade. Un saut, une nouvelle visite guidée ou un rechargement efface cette sélection. Seuls les points de vue épinglés persistent dans le carnet local.
- **Sur place → Détours dans le quartier** donne accès aux huit nouveautés. Les repères signalent une direction vers une adresse, même si la façade est cachée. Le comparatif rue de Birague utilise deux loyers de référence hors charges pour un exemple de bail. Il ne chiffre aucun appartement photographié. Le carnet permet de reprendre le cadrage, lire la chronique, comparer deux villes, rejoindre Connect ou jouer au défi photo.

## Ce qui a changé

Le réseau parisien passe de 22 à 120 panoramas. Ses 122 liaisons réversibles forment une composante, trois cycles indépendants et huit bifurcations, dont deux à quatre branches. Somme des distances à vol d’oiseau des arêtes uniques, environ 2 623 m. Pas médian voisin de 20 m et maximum de 37,8 m arrondi par excès. Les vues restent distinctes et certaines traversées changent de date. Aucune rue déduite d’un trait sur le plan. Les six villes du pilote privé regroupent désormais 285 vues et 279 liaisons sur dix parcours. La priorité de cette édition était la profondeur d’un quartier.

La source est [Panoramax, OpenStreetMap France](https://panoramax.openstreetmap.fr/), photographies à vélo de benoitdd les 9 juin et 25 juillet 2025, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Les métadonnées conservent les UUID, crédits, dates, positions, licences et empreintes des originaux. Les adaptations restent sous CC BY-SA 4.0. Le [plan](../world/media/reality/paris/map.json) comprend 4 627 géométries, © les contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL. La rue à l’écran indique le secteur de la prise de vue. Les GPS ont une marge d’erreur. Le plan ne doit pas servir de guidage dans la rue réelle.

Le lecteur ouvre deux surfaces de rendu et garde deux ou trois images dans son cache applicatif. La prochaine photo est décodée pendant la rotation, avec priorité à la file de la promenade. La prélecture spéculative d’une voisine est désactivée en économie de données ou en 2G. Le demi-tour peut réutiliser la précédente sans redécodage. La transition coupe sur le mouvement et fait apparaître la nouvelle vue seule. Aucune image intermédiaire ni personne synthétique. Le mode mouvements réduits évite les rotations animées. Le plan zoome sur les réseaux longs et écarte les géométries hors champ.

## Reproduire sur une autre étude

1. Suivre [le relevé](reality-survey.md). Les quatre plages de la [recette Paris](../world/tools/reality-recipes/paris.json) représentent 348 rangs. Six sections et huit raccords motivés forment le graphe. La proximité GPS ne suffit jamais. Une relecture en ligne de la recette finale a reproduit les 120 vues et 122 liaisons en 5,0 s. Cette durée exclut acquisition, sélection, audit éditorial et revue visuelle.
2. Préparer les deux niveaux en privé. Paris utilise des sources 5 760 × 2 880 ramenées à 4 096 × 2 048 et 2 048 × 1 024. La construction finale à partir des HD préparés a pris 3,2 s. Les sphères occupent 129,78 Mo en HD et 28,25 Mo en léger. Les originaux ne sont pas inclus.
3. Vérifier les angles avec `python3 -B world/tools/reality-street-fit.py world/media/reality/paris`. Ajouter des indices pour une sélection. Pillow, NumPy et SciPy sont nécessaires. Cet outil en lecture seule reprend les normales de `reality-level.py`, plafonne le poids d’un alignement isolé et cherche des points de fuite parallèles ou perpendiculaires à une rue droite. Il écarte embranchements, faible précision GPS, virages et décalages de cap trop grands. Sur les 120 vues, 53 propositions de cap, 26 axes ou caps insuffisants, 25 verticales incertaines, 16 directions ambiguës en 55,4 s. Ce contrôle indépendant ne remplace pas les angles déjà ajustés dans la recette. Les façades, les arbres et les débouchés de rues exigent une relecture dans les deux sens.
4. Activer `district` dans [reality-tracks.json](../world/references/reality-tracks.json), préparer un [guide de rues](../world/references/streets/paris.json) par parcours et les [repères](../world/references/marais.json) du quartier. Les intervalles sont inclusifs, les indices commencent à zéro. `signs` décrit chaque sortie de carrefour. `anchors` associe un identifiant éditorial à un point et un nom. `themes` regroupe jusqu’à trois identifiants par scénario. Conserver tous les anciens indices lors d’une extension. Prévoir des réseaux séparés si les vues ne se rejoignent pas.
5. Contrôler les sources, droits et personnes avant toute diffusion. Rejouer le catalogue et les tests. La sélection des prises, les raccords, les corrections de perspective, la rédaction et la validation restent des décisions humaines.

## Vérification et limites

```sh
python3 -B world/tools/reality-build.py
python3 -B world/tools/reality-catalogue.py
python3 -B -m unittest discover -s world/tools -p 'test_reality_*.py'
node --test world/tools/test_reality_*.mjs
# Avec le pilote privé lancé séparément et Playwright installé
python3 -B world/tools/test_reality_marais.py
python3 -B world/tools/test_reality_network.py
python3 -B world/tools/test_reality_network.py --webkit paris
python3 -B world/tools/test_reality_bridges.py
python3 -B world/tools/test_reality_entry.py
```

- 36 tests Python et 24 tests Node réussis. Les trois thèmes ont un chemin depuis chacun des 120 points. Les scénarios Chromium couvrent les dix parcours, la sortie, le circuit, un détour à contresens, la recomposition du trajet, le défi du jour, les retours, le plan, la recherche, le carnet et le calcul des loyers. WebKit a également parcouru Paris. Les tests séparés ont vérifié le retour Canvas, la perte de contexte, les ambiances sonores et les passerelles depuis le globe.
- Les essais sur le Marais utilisent Chromium en 1 366 × 768 avec WebGL logiciel, en 390 × 844 et 667 × 375 avec Canvas en émulation tactile. Les 23 pas du scénario passent tous par des liens déclarés. Sur la dernière exécution, tailles cumulées des corps WebP chargés lors du scénario complet, prélectures et changements de lieu inclus, 36,35 Mo en HD et 8,00 Mo en léger. Le cache et la vitesse des manipulations font varier le résultat. Des contrôles axe ont accompagné les écrans testés. Aucun essai physique sur Chromebook ou téléphone.
- L’audit de 285 vues détecte neuf photos à examiner dans Paris. Exposition de 557, 604, 617, 626 et 674, jointure de 493, 485 et 483, détail de 3569. Le remplacement de la candidate 3556 par 3557 a réduit de 14,91 % à 6,11 % la part de pixels très sombres sur la bande évaluée. La seconde candidate pour 3569 présentait moins de détail. Les contrôles par liaison signalent notamment 59 pas longs, 20 écarts de luminosité et quatre changements de date à Paris. Ces alertes et les vitesses de capture limitent l’illusion d’une marche continue.
- `python3 -B world/tools/reality-catalogue.py --public` doit encore refuser les dix études. Une licence libre et le floutage du fournisseur ne garantissent pas la confidentialité, en particulier pour les visages et les plaques. Aucune validation publique ni modification Netlify. Les aperçus privés exigent un accès restreint.

## Restauration

La branche GitHub `codex/marais-engine` dérive de `b1b636a`. Elle préserve le code, les cartes, les manifestes, les recettes et les tests. Les images des six promenades supplémentaires restent absentes. Une copie sans les photos de Paris masque cette promenade, présente Kyoto depuis l’accueil et ne demande aucune image parisienne. Les quatre parcours hérités disponibles dans cette copie restent soumis au contrôle de publication.

La branche locale `codex/marais` contient les fichiers de travail privés. La version antérieure se retrouve sur `codex/reality-traverse`, commit `b825d9c`. Conserver cette séparation. Ne jamais pousser la branche privée ni ses ancêtres photographiques vers le dépôt public. L’index public doit être reconstruit dans une arborescence dépourvue des fichiers retenus. Les recettes et les empreintes n’assurent pas la disponibilité future d’une photo retirée par son auteur.
