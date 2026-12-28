# Kyoto, dans le pas des passants

Branche `codex/kyoto-presence`, 20 décembre 2026. La [version précédente](kyoto-lumiere.md) reste sur `codex/kyoto-lumiere`, au commit `152953361ce3aeb78917bf3be4757dd9e3d4dff2`. Pour la retrouver dans un autre dossier, lancer `git worktree add --detach ../kyoto-lumiere 152953361ce3aeb78917bf3be4757dd9e3d4dff2`. Les originaux des images, le graphe des rues, le serveur, la base et la version de production sont inchangés.

![La rue au départ, avec le marchand à gauche, deux marcheurs et le vélo](kyoto-presence/rue.jpg)

## Essayer la scène

Lancer `python3 pilot/server.py --port 3000` à la racine du dépôt. Ouvrir [la rue avec le guidage](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=light&look=-6&via=tea.shop.tower). Le menu « Décor imaginaire · IA » permet de choisir le mode Cinéma. Les textes existent en français, anglais et espagnol.

1. Regarder à gauche. Le marchand remonte son store. Activer le son puis suivre la femme qui pousse son vélo. La regarder s’éloigner, avancer, reculer. Avec H, masquer ou rétablir les indications. Avec P, figer ou reprendre les mouvements. Sur écran tactile, les mêmes commandes sont dans le menu.
2. Repérer le rideau clair du salon de thé à gauche. Le dépasser, faire demi-tour avec R ou en glissant, puis regarder [le même seuil depuis le côté opposé](kyoto-presence/lattice-south.jpg). Les portes du salon restent à l’ouest. La boutique aux rideaux bleus reste à l’est.
3. Entrer au salon et choisir « Au comptoir ». Attendre la fin du geste. Le filet s’amincit, deux gouttes tombent, le poignet se relève. Retrouver la rue après cette halte. Les passants ont continué à avancer.
4. Suivre la suggestion dorée vers la boutique, puis toucher « Le geste du potier ». La pointe suit le bol. Le menu « Revoir la scène » rejoue le geste du lieu actuel. Relancer le service du thé laisse les passants à leur place.

| [Le thé](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=light&at=tea) | [Les céramiques](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=light&at=shop&look=0) |
| --- | --- |
| ![Le service du thé](kyoto-presence/comptoir.jpg) | ![Le geste du potier](kyoto-presence/atelier.jpg) |

## Continuité et limites

Le quartier, ses commerces et les six personnes animées sont **fictifs**. Le mode Cinéma utilise des images générées par IA et des mouvements calculés localement. Les captures de cette note sont des vues du navigateur. Les photos documentaires, les [récits](recits-kyoto.md) et les [relevés de prix](the-kyoto.md) restent séparés de cette mise en scène.

- Les trois mêmes passants apparaissent sur dix positions successives en regardant vers la pagode, du départ jusqu’à la cloche. Trois autres gestes sont liés à leur décor, au départ, au salon et dans l’atelier. Les personnes visibles dans les autres directions peuvent rester immobiles.
- L’axe principal du modèle mesure 40 m. Chaque déplacement relie deux points de vue. La caméra effectue un court travelling de part et d’autre de la coupe. En avançant très vite, on saute aussi des foulées entières pour garder les passants devant soi et conserver la phase de leurs appuis. On ne peut pas les dépasser et les voir de face. À la fin du parcours, ils s’effacent progressivement. La scène ne redémarre jamais d’elle-même.
- La pagode, la ligne des montagnes, le soleil et les deux entrées principales ont des références communes. Les autres façades, la végétation, la foule périphérique et certaines jonctions entre vues peuvent encore varier. La marche continue dans la maquette 3D reste un mode distinct. Une continuité géométrique intégrale demanderait des prises de vues ou un modèle calibré sous plusieurs angles.
- Les mouvements sont locaux à chaque navigateur. Le mode duo conserve le partage de position et d’orientation des visiteurs. Les figurants ne sont ni des comptes ni des témoignages de la communauté.

## Fabrication

Le travail lourd s’effectue avant la visite. Dans `world/media/kyoto/presence/source`, neuf retouches générées à partir des illustrations du projet révèlent ce que cachaient les passants d’origine. Un fond de ciel complète le lot. Leurs masques localisés préservent les autres matières. Les costumes et les gestes emploient des textures du projet. Aucune vidéo, caméra distante, clé, génération à la demande ou dépendance de rendu payante.

- `world/tools/kyoto-studio.js` recompose les vues, prépare les textures des passants et reporte les corrections dans les sphères. `kyoto-fronts.js` projette les deux entrées sur les plans des façades et tient compte du retrait de la salle derrière les montants. `kyoto-skyline.js` place la même pagode à cinq étages à chaque distance, avec un masque pour chaque premier plan.
- `world/lib/kyoto-set.js` choisit les ressources. À la première image de rue, le navigateur demande une sphère, une vue fine et une texture partagée de 437 390 octets. L’ensemble des dix sphères, douze vues et textures occupe environ 13,4 Mo sur disque. Le navigateur charge les angles au fil du trajet. Le mode économie de données conserve les sphères précédentes et évite les ressources animées.
- `kyoto-cast.js` sépare l’horloge de la promenade de la position de la caméra. Le temps écoulé hors champ est intégré au retour. Une pause, un onglet masqué ou le réglage de réduction des mouvements arrêtent la simulation. Les personnages sont rendus dans des surfaces transparentes limitées à leur zone. `kyoto-project.js` effectue la projection inverse sur WebKit, où le compositeur logiciel sous Linux négligeait le diviseur de perspective du calque animé malgré des coordonnées DOM correctes. Le calcul est plafonné à 325 000 pixels par zone, ou 128 000 sur le profil léger.
- `kyoto-stride.js`, `kyoto-bike.js`, `kyoto-pack.js` et `kyoto-coat.js` traitent les pieds, la rotation des roues, la prise du guidon, les plis du vêtement et l’inertie des sacs. Le sol reprend une réflexion atténuée et fragmentée des jambes et des roues. `kyoto-sound.js` déclenche des sons synthétiques facultatifs aux appuis et à certains passages de la roue libre. `kyoto-blind.js`, `kyoto-pour.js` et `kyoto-brush.js` règlent chaque geste sur les repères de son objet.

Pour reconstruire les fichiers WebP, laisser le serveur local en marche. Avec Node 24, Playwright 1.62.1, Chromium et sharp 0.35.5, lancer `node world/tools/build_kyoto_presence.cjs` depuis la racine. En option, préciser `CHROMIUM` et `WIGG_PORT`. Les sources et le résultat sont versionnés. Ce traitement est inutile pour une visite normale.

## Contrôles

Les scripts suivants utilisent le pilote local. Définir `WIGG_AXE` avec le chemin d’axe-core pour le contrôle automatique WCAG 2.0 et 2.1 A/AA et `WIGG_SHOTS` avec un dossier pour les captures. Les tests Python utilisent Playwright. Les navigateurs complémentaires doivent être disponibles.

```sh
node --test world/tools/test_kyoto*.mjs
python -B world/tools/test_kyoto_presence.py --webkit --firefox
python -B world/tools/test_kyoto_cinema.py --all --webkit
export WIGG_ENGINE=light
for mode in '' --details --pair --webgl --motion; do
  python -B world/tools/test_kyoto.py $mode
done
python -B -m unittest discover -s pilot -p 'test_*.py'
```

- Les 15 tests Node couvrent notamment les 2 601 couples de points, le contact au sol, la phase des pas, les détours hors champ et la projection oblique du commerçant. Les 36 tests du pilote passent.
- Parcours des 108 liaisons orientées dans Chromium, tests du guidage à 320 et 390 px, vérification des cartes postales, du duo, du contexte WebGL perdu et du retour au même point. Contrôle du mouvement par lecture des pixels, de la pause, du redémarrage, d’un changement de préférence d’accessibilité et du retour après une longue absence simulée.
- Sur une courte observation fixe au départ, le calque des passants atteignait environ 29 à 30 rafraîchissements/s dans Chromium en 1 440 × 900 et 390 × 844, 26 dans Firefox et 19 à 22 dans WebKit Linux en 980 × 700. Ce sont des mesures locales du dessin des personnages, hors déplacement de caméra. Le test de guidage à 360 px ralentit le processeur de Chromium par quatre. Aucune mesure sur téléphone, Chromebook ou Safari physique.
- Les comparaisons visuelles ont porté sur les passages entre les haltes, les gestes au comptoir et dans l’atelier, le marchand vu de biais, les ombres avec et sans reflet et le [cadrage en portrait](kyoto-presence/portrait.jpg). Une vérification humaine sur appareils réels reste nécessaire pour juger la fluidité et la crédibilité de chaque geste.
