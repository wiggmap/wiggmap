# Version simplifiée et villes vivantes (26 décembre 2026)

## Version commune (branche `version-commune`, à partir de `couleur-du-lieu`)
Elle réunit l'audit d'Astra et les choix de Claude.
- **Accueil** : « Une planète. Mille vies. Laquelle est la tienne ? ». La deuxième porte mène dans la ville affichée derrière.
- **Globe** : fond à la couleur du lieu, photo nette à côté, avec sa mention (illustration IA ou visuel d'archive).
- **Chiffres** : tout en euros sur les pages ville. Anciens loyers en dollars convertis au taux BCE du 24 décembre 2026 (`dollar` dans `lib/facts.js`). Salaires OCDE : on retire la correction de pouvoir d'achat avant de convertir. L'écart de prix national n'est pas présenté comme une économie personnelle.
- **WiggMatch** : comprend « je déteste la chaleur », « loyer doux », « 36 000 € brut par an », « 3 000 € par mois », un budget de vacances, une ville déjà choisie. Chaque élément compris se retire d'un geste.
- **Bangkok** : partie reprise où on l'a laissée ; à la fin, le revenu qu'il faut, le prix d'une heure, sa vie d'aujourd'hui à côté, et une question à poser à quelqu'un sur place.
- **Vie privée** : revenu et question restent en mémoire de l'onglet (`lib/my-life.js`). Rien dans l'adresse, rien dans le stockage, rien d'envoyé.
- **Test** : `test_common_version.py`, `test_living.py`, `test_everyday_phrases.mjs`.

Branche `wiggmap-next`. `main` n'a pas bougé, rien n'est publié.

## Ce qui a changé
- **Accueil** : une question, une recherche, trois portes, Bangkok, huit villes.
- **Page ville** : « L'essentiel » (loyer, salaire, prix par rapport à son pays, températures), « Ce qui peut coincer », puis une action. Chaque chiffre porte sa source et sa date. Un ancien chiffre WiggMap est annoncé comme estimation à confirmer et n'entre dans aucun calcul.
- **Bangkok** : « Un mardi à Bangkok », cinq scènes en relief, cinq décisions, budget recalculé en direct.
- **Vues retirées** : Relief 3D, Un an à 20 °C, Traversées, Vies parallèles, Travailler ailleurs, double index des chroniques, « Une heure à toi ». Les anciens liens sont redirigés par `settle()` dans `world/app.js`.
- **Démarrage** : WiggMatch, comparateur, lecteur, jeu et globe se chargent à la demande.

## Ajouter une ville vivante
1. Cinq images 16:9 dans `world/media/cinema/`.
2. Profondeur : `tools/living-depth.py` (Depth Anything V2). Résultat : rouge = distance, vert = ce qui bouge, bleu = ce qui éclaire.
3. Un fichier `world/lib/living-<ville>.js` sur le modèle de Bangkok. Chaque prix a une `source` lue ; sinon l'interface écrit « Hypothèse du scénario ».
4. Une ligne dans `world/lib/living-cities.js`.
5. Remplacer une image fixe par une boucle vidéo : ajouter `clip:'./media/living/bangkok-night.mp4'` à la scène. L'image reste la solution de repli, la profondeur continue de s'appliquer.

## Commandes
- `python3 -B pilot/server.py` puis `http://127.0.0.1:3000/world/?lang=fr`
- `python3 world/tools/test_simplified.py` et `test_living.py`
- `python3 world/tools/preload.py` après tout ajout ou retrait d'import dans `world/`

## Reste à faire
- Loyers et salaires vérifiés ville par ville (Bangkok seul est fait).
- Trajets, courses et rencontres du mardi sont des hypothèses : à faire relire par quelqu'un qui vit à Bangkok.
- Tests à réécrire car ils passaient par les vues retirées : `test_street`, `test_doors`, `test_engines`, `test_projection`, `test_pivot`, `test_walking`, `test_world`. `test_reperage` et `test_day` échouaient déjà.

## Thème « couleur du lieu » (branche `couleur-du-lieu`)
- Chaque lieu a trois nombres dans `world/lib/palettes.js`, lus dans sa photo de couverture par `tools/palettes.py`. `world/place.css` en tire toute la gamme.
- Les quatre chiffres clés passent en pleine largeur sous la photo. Le globe est posé sur la couleur du lieu.
- Les pages sans lieu restent sur papier blanc.

## Essai précédent « lumière du lieu » (branche `theme-lumiere`)
- Le fond suit le soleil à l'endroit affiché : aube, jour, soir, nuit. Calcul dans `world/lib/light.js`, couleurs dans `world/theme.css`.
- L'encre ne change jamais (`--txt`). Une zone posée sur une photo redéfinit les mêmes variables et garde un texte clair.
- Encre #2a1b30, soleil #ffc53a (agir), bougainvillier #a81f5b (accent), feuille #0b6750 (marque, liens, données).
- Ancien thème bleu nuit : branche `sauvegarde-bleu-nuit`, identique à `wiggmap-next`.
