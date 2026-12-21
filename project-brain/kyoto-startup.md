# Démarrage de la marche 3D à Kyoto

Sur la branche `codex/kyoto-traversee`, ouvrir [la marche 3D](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=3d) après avoir lancé `python3 pilot/server.py --port 3000` à la racine du dépôt. Ces essais portent sur la maquette WebGL2 historique.

## Diagnostic

Sur la version de départ `06ca616`, le démarrage normal aboutissait sous Chromium et WebKit. Quatre essais contrôlés sous Chromium ont reproduit des défauts distincts. La cause exacte d’une ancienne bascule signalée par un visiteur reste inconnue, faute de trace de sa session.

| Situation provoquée | Avant | Comportement du moteur corrigé |
| --- | --- | --- |
| Premier contexte WebGL2 refusé | Abandon immédiat | Second essai sans préférence pour le GPU haute performance et sans anticrénelage, ombres à 1 024 pixels |
| Première requête de l’érable en HTTP 503 | Rejet de toute la scène | Une nouvelle tentative pour cette image, avec conservation des autres textures |
| Perte du contexte au chargement de la première image | La promesse renvoyait une scène dont le contexte était déjà perdu | Rejet explicite `WebGLContextLost` et libération de la scène |
| Annulation au premier retour de progression | Seize retours sur seize | Un seul retour lorsque l’appelant transmet son `AbortSignal` |

Le chargement utilise au maximum quatre requêtes simultanées pour les textures de la rue. Chaque tentative expire après 20 secondes. Une image qui manque encore après le second essai interrompt le montage avec le nom de la texture. Un échec persistant de création du contexte renvoie `WebGL2`. Le moteur de marche a besoin de WebGL2. La visite Cinéma avec projection sur processeur reste la voie de secours.

Les panneaux et poutres réutilisent deux géométries unitaires pendant la construction. Le moteur applique leurs dimensions lors du regroupement final des maillages. Les indices sont écrits directement dans des tableaux typés. À l’entrée de la rue, dans chaque navigateur, les captures JPEG avant et après à 550 × 400 pixels et mouvement réduit sont identiques pixel pour pixel. Ce contrôle couvre le cadre de départ.

## Rejouer les contrôles

Avec Python et Playwright dans le même environnement que les autres tests du pilote, exécuter les commandes suivantes. Le respect de la seconde attente de 20 secondes est contrôlé par l’option `--timeout`.

```sh
python3 world/tools/test_kyoto_startup.py --timeout
python3 world/tools/test_kyoto_startup.py --webkit
python3 world/tools/test_kyoto.py --webgl
```

Le test isolé sollicite de vrais contextes sur un canevas de 300 × 150 pixels. Il lit une ligne de pixels après le second essai de contexte, vérifie les erreurs renvoyées, la progression et la libération du contexte. Les six scénarios ont réussi sous Chromium et WebKit. Le cas supplémentaire des deux transferts suspendus a réussi sous Chromium.

Le test de visite sous Chromium à 760 × 475 pixels a traversé la rue jusqu’au salon de thé, provoqué la perte du contexte à cet endroit et vérifié le lieu et l’explication de la reprise. Ces contrôles en navigateur Linux ne mesurent pas la fluidité sur un Chromebook ou un smartphone physique. La tentative de démarrage de Firefox via Playwright dans cet environnement a échoué avant l’ouverture de la page.

Sur l’écran tactile simulé de Chromium à 390 × 844 pixels, un HTTP 503 unique sur l’érable a laissé l’entrée en 3D disponible. Deux échecs consécutifs ont produit le message de texture manquante et la reprise en Cinéma. Le refus total de WebGL2 a déclenché le message sur l’accélération graphique. Les trois parcours ont abouti sans exception JavaScript.
