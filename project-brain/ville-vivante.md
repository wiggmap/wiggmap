# Version simplifiée et villes vivantes (26 décembre 2026)

Branche `wiggmap-next`. `main` n'a pas bougé, rien n'est publié.

## Ce qui a changé
- **Accueil** : une question (« Où serais-tu bien ? »), une recherche, trois portes, Bangkok, huit villes.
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
- Tests à réécrire car ils passaient par les vues retirées : `test_street`, `test_doors`, `test_engines`, `test_projection`, `test_pivot`, `test_walking`.

## Thème « couleur du lieu » (branche `couleur-du-lieu`)
- Chaque lieu a trois nombres dans `world/lib/palettes.js`, lus dans sa photo de couverture par `tools/palettes.py`. `world/place.css` en tire toute la gamme.
- Les quatre chiffres clés passent en pleine largeur sous la photo. Le globe est posé sur la couleur du lieu.
- Les pages sans lieu restent sur papier blanc.

## Essai précédent « lumière du lieu » (branche `theme-lumiere`)
- Le fond suit le soleil à l'endroit affiché : aube, jour, soir, nuit. Calcul dans `world/lib/light.js`, couleurs dans `world/theme.css`.
- L'encre ne change jamais (`--txt`). Une zone posée sur une photo redéfinit les mêmes variables et garde un texte clair.
- Encre #2a1b30, soleil #ffc53a (agir), bougainvillier #a81f5b (accent), feuille #0b6750 (marque, liens, données).
- Ancien thème bleu nuit : branche `sauvegarde-bleu-nuit`, identique à `wiggmap-next`.
