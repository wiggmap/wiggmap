# Ailleurs : une ville par écran (26 décembre 2026)

Branche `ailleurs`, à partir de `version-commune`. Rien n'est en ligne. `main` et la branche de mise en ligne d'Astra n'ont pas bougé.

## Pourquoi
Retour de Flo après la première mise en ligne : « il manque de sens, c'est pas fluide, on comprend pas tout de suite ». Un visiteur qui veut juste voir comment ça se passe ailleurs doit comprendre en une seconde.

## Le parcours
1. **Accueil** (`lib/feed.js`) : une ville par écran, les premières phrases de la chronique de Flo, un bouton. On glisse pour changer de ville, on touche pour entrer. La ville d'ouverture change chaque jour.
2. **Page ville** (`lib/city.js`) : la même image, la scène entière, quatre chiffres sourcés, les chapitres de la chronique à ouvrir, ce qui peut coincer, un calcul (revenu moins loyer), une question à quelqu'un sur place, la ville suivante.
3. Le dossier complet reste à `&full=1`. Tous les anciens liens avec une scène, une date ou un outil y arrivent aussi. Les pays gardent leur page.

« Passer une journée » (Bangkok, Kyoto, Rio) devient un plus dans la page ville, et reste dans le menu.

## L'image qui bouge
`lib/drift.js` déplace lentement une caméra dans l'image grâce à sa carte de relief. Un appareil trop lent garde la photo fixe. Rien ne bouge si le visiteur a demandé moins d'animations ou économise ses données.

## Fichiers produits
- `data/scenes-{fr,en,es}.json` : `python3 world/tools/scenes.py`. Pour choisir d'autres phrases : `tools/scenes-pick.json`.
- `media/cities/*.webp` : originaux de `assetscity/*.png`, même taille. `media/cities/depth/` : `python3 world/tools/city-depth.py modele.onnx`.
- L'ordre des villes est dans `lib/scenes.js`. Les douze premières sont répétées dans `boot.js`.

## Vitesse
`boot.js` affiche la première image et la phrase avant le reste du site. L'accueil ne charge plus le globe, le dossier ni leurs styles : dans `index.html`, un style noté `data-later` arrive juste après, ou tout de suite si l'adresse ouvre une autre page. Même téléphone lent simulé : 6,3 s avant, environ 2,8 s maintenant.

## Ajouter une vraie vidéo plus tard
Seulement avec des droits vérifiés. Elle prendrait la place de l'image dans `.fc-picture` et `.cy-picture`.

## Vérifier
`python3 world/tools/test_feed.py` : 76 villes, trois langues, quatre tailles d'écran, et le parcours complet.
