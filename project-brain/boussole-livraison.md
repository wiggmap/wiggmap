# Reprendre le développement de la boussole

Lire [la boussole](boussole.md) en premier. La nouvelle entrée est celle du pilote `/world/`. L’accueil historique à la racine, les URL partagées, les pages pays, les Chroniques et les fichiers de données originaux restent en place.

## Essai à refaire

Depuis la racine du dépôt, lancer `python3 pilot/server.py --port 3000` et ouvrir `http://127.0.0.1:3000/world/?lang=fr`. Utiliser le même hôte pendant tout l’essai. Les bilans résident dans le navigateur de cette origine, sans synchronisation. Le pilote de découverte fonctionne sans base de membres. Pour tester les échanges entre comptes, utiliser le pilote privé isolé et ses tests.

1. Essayer « En vacances », chercher Kyoto et ouvrir le séjour de repérage. Raccourci direct dans le pilote, `/world/?lang=fr&view=reperage&id=kyoto&mode=holiday`.
2. Choisir la priorité. Observer le quartier, le budget et les rencontres. Noter un atout, une inconnue et un frein. Vérifier ce que le bilan propose ensuite.
3. Choisir « Et pour y vivre ? ». Évaluer la même ville avec une autre priorité. Ouvrir Mon monde, confronter les décisions et préparer une question sur le point qui change. Le lieu et le thème voyagent, les notes restent privées. Effacer un seul séjour et vérifier l’autre.
4. Essayer deux projets d’installation pour accéder à la comparaison budgétaire. Essayer une envie en langage courant dès l’accueil pour ouvrir WiggMatch. Ses règles sont locales et leur vocabulaire limité.
5. Ouvrir Échanger sans lieu puis depuis une ville. La réciprocité suppose deux vrais participants consentants. Aucun membre ou échange n’est fabriqué pour l’essai.

## Où intervenir

- `world/app.js`, `lib/departure.js`, `lib/first-step.js`, `lib/direction.js` et `boussole.css` portent la navigation, la recherche et les trois intentions. Le globe et les promenades conservent leurs accès. Sur mobile vérifier aussi la rotation de l’écran et les gestes sur le petit globe.
- `lib/vista.js`, `lib/dossier.js` et `lib/guide-city.js` relient les images, les repères et les difficultés à anticiper. Kyoto, Bangkok, Lisbonne, New York, Rio, Paris et Lyon disposent chacune de trois angles, traduits. Les textes renvoient au fonds existant. Leur présence ne certifie pas une nouvelle enquête de terrain ou une actualisation des tarifs.
- `lib/reperage.js` et `lib/projects.js` couvrent les 77 villes. Ne pas déduire une observation locale d’une moyenne nationale. Les températures disponibles sont des normales de station. Les calculs de transport dépendent de la présence des références locales. Les réponses aux trois étapes expriment le jugement de la personne, sans note de compatibilité.
- `lib/community.js` et `lib/connect.js` accueillent la question côté ville et le trajet inverse côté miroir. La rédaction et la copie sont utilisables hors compte. Aucune inscription publique ouverte ici.

## Contrôles effectués

Utiliser Python avec Playwright, Chromium et, pour les contrôles d’accessibilité, une copie locale d’axe-core indiquée par `WIGG_AXE`. Les scripts se trouvent dans `world/tools/`. Exemple depuis la racine, `python3 -B world/tools/test_boussole.py`. Pour `test_layout.py`, fournir en plus le chemin du fichier axe.js en argument.

- `test_boussole.py` dans les trois langues, avec WebGL désactivé, sur les versions avec et sans les six parcours retenus. Recherche, double projet, retour, effacement isolé, comparaison, thèmes de questions et confidentialité. `test_reperage.py` exerce le parcours sur 77 villes et couvre notamment le plafond de transport à New York et le paysage tactile. `test_guide_city.py` bascule entre les trois angles des sept guides.
- `test_connect_compass.py` et 21 tests du pilote d’échanges et de modération réussis. Parcours complémentaires de départ, fiches, WiggMatch et accès à Reality vérifiés. Les examens automatiques d’accessibilité sur des écrans choisis ne remplacent pas un essai au lecteur d’écran.
- `test_tour.py` a parcouru 19 entrées dans quatre contextes et contrôlé 19 liens locaux distincts. `test_layout.py` a contrôlé 17 configurations dans chacun de trois formats. Captures relues sur ordinateur et mobile. Émulation Chromium, sans essai physique Android ou Chromebook.
- `test_load.py` a relevé sur serveur local un premier contenu à 488 ms et un état prêt à 1 614 ms en 1 440 px avec rendu 3D logiciel, puis 276 et 657 ms en 390 px en 2D. Environ 4,00 et 2,88 Mo de corps de ressources respectivement. Aucune requête externe à l’accueil dans cet essai. Ces mesures ponctuelles ne prédisent pas un chargement en réseau mobile.
- `test_release.py` a contrôlé les paquets et leur correspondance avec les entrées archivées. Ce contrôle d’intégrité ne constitue pas une vérification indépendante de chaque affirmation.

## Conservation et suite

La branche de travail locale `codex/boussole` part de `codex/marais` à `0cbedb0`. La sauvegarde GitHub `codex/boussole-engine` dérive uniquement de `codex/marais-engine` à `1871d86`. Ne jamais pousser l’historique photographique privé dans le dépôt public. L’index public conserve les six exclusions. Voir [le protocole de revue](marais.md). Aucune validation des droits, ouverture de communauté ou mise en production ne découle de cet essai.

Prochaine validation produit suggérée avec de vrais visiteurs. Leur demander quelle décision a changé entre « partir » et « rester », puis s’ils trouvent une question précise à poser à un habitant. Avant d’ajouter des villes, relever les endroits où un doute reste sans source, sans interlocuteur ou sans moyen de le vérifier.
