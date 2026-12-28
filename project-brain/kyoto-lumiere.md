# Kyoto à hauteur de rue

Branche `codex/kyoto-lumiere`, 20 décembre 2026. Pour retrouver le moteur et les contenus précédents, ouvrir `codex/kyoto-passage` au commit `23aacd7895c745e5ca5f4632d6c1653f7662b5b9` dans un autre répertoire de travail. Aucun changement de schéma ni de données personnelles à annuler.

![Rue des lanternes, vue du départ](kyoto-lumiere/rue.jpg)

## Entrer dans la rue

À la racine, lancer `python3 pilot/server.py --port 3000`. Ouvrir [la visite libre](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=light) ou [le parcours en cinq haltes](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=light&via=tea.garden.water.shop.tower). Remplacer `fr` par `en` ou `es`. En hébergement statique, les fonctions de présence et les contributions nécessitent toujours le serveur du pilote.

1. Suivre la lumière vers la pagode. Après deux pas, tourner à gauche et franchir le seuil du salon. On arrive face au petit jardin. Activer le son puis « Au comptoir ». Écouter la cascade changer de côté. Ouvrir « Le prix du thé ».
2. Ressortir, rejoindre le croisement, tourner vers le jardin de mousse. Chercher la lanterne de pierre. Traverser la rue jusqu’au canal, puis remonter vers l’atelier. L’indice « Le geste du potier » invite à regarder à gauche. Terminer en levant les yeux vers la flèche de la pagode.
3. Glisser pour regarder autour de soi, pincer pour cadrer. Au clavier, utiliser les flèches ou ZQSD / WASD. R retourne la caméra, M ouvre le plan, H masque l’interface. Les flèches dorées sont des suggestions. Changer de direction recalcule le chemin. Les repères, le partage, la marche à deux et le jeu photo reprennent les principes du [pilote précédent](kyoto-passage.md).

| [Le comptoir](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=light&at=tea) | [L’atelier](http://127.0.0.1:3000/world/?lang=fr&view=place&id=kyoto&scene=street&engine=light&at=shop&look=0) |
| --- | --- |
| ![Le thé](kyoto-lumiere/the.jpg) | ![L’atelier](kyoto-lumiere/ceramiques.jpg) |

## Ce qu’on voit, ce qu’on peut en déduire

La rue est **imaginaire**. Les images du mode Cinéma sont générées avec l’IA à partir de références du projet et de cadrages du décor 3D. Les personnes sont des figurants fictifs immobiles. Les gestes représentés, les vitrines et les enseignes ne prouvent rien sur une personne, une adresse ou une activité à Kyoto. Les distances sont celles du modèle. La carte et les échanges à deux emploient ses identifiants locaux. Les photos documentaires à 360° ont leur propre entrée, avec leurs crédits. Aucune vidéo, aucune génération distante ni aucun service de rendu payant ne sont nécessaires à la marche.

Pour les menus réels, [voir les relevés Ippodo et Murin-an](the-kyoto.md). Les prix sont datés et le calcul affiche la dépense d’un groupe ayant fait le même choix. Il ne chiffre pas le coût de la vie du quartier. [Dossier des récits et sources](recits-kyoto.md). Le décor ne justifie aucune extrapolation de loyer ou de salaire à l’échelle de la rue.

## Trois essais au même point de départ

| Version observée | Ce que montre la capture |
| --- | --- |
| ![Ancien rendu](kyoto-lumiere/maquette.jpg) | Vue du modèle antérieur. Bonne stabilité de la géométrie, mais façades et feuillages simplifiés. Le modèle reste accessible par « Décor imaginaire · IA » pour marcher en continu. |
| ![Sphère brute](kyoto-lumiere/sphere.jpg) | Première version cinématographique en projection sphérique seule. Environ 444 colonnes de la source couvrent 90°. L’atmosphère change mais les passants et le bois perdent en définition. |
| ![Sphère et vues détaillées](kyoto-lumiere/rue.jpg) | Version retenue. La projection d’une vue plus fine dans la caméra sphérique rend lisibles les tuiles, les visages et les vitrines. [Cadrage mobile](kyoto-lumiere/portrait.jpg). |

Les trois captures sont prises dans le navigateur. Les deux premières datent des essais intermédiaires. Le tracé, la caméra et les retours utilisent les mêmes coordonnées dans les trois modes. La **continuité des détails visuels** reste partielle. Des figurants, les étages de la pagode, les branches, les garde-corps et certains seuils varient entre images générées. Certaines jonctions se voient en tournant. On ne peut pas se pencher derrière le comptoir en mode Cinéma.

Une reconstruction par photogrammétrie ou splats gaussiens demanderait des prises de vues rapprochées et recouvrantes du même endroit, avec accords de diffusion. Nous ne possédons pas cette captation. Les images synthétiques diffèrent trop entre elles pour les traiter comme des observations calibrées. Ces deux techniques n’ont donc pas fait l’objet d’un banc d’essai sur une rue réelle. Le choix du moteur porte sur les trois rendus ci-dessus.

## Organisation du moteur

- `kyoto-plan.js` définit 51 haltes, 54 liaisons et quatre boucles indépendantes. Le cœur du décor comprend 23 haltes sur 22 liaisons uniques. La rue axiale mesure 40 m, les branches du jardin et du canal 20 m chacune et les deux accès aux commerces 7,9 m chacun, soit **95,8 m cumulés**. Le guidage garde les chemins les plus courts. À distance égale, il privilégie la zone détaillée.
- `kyoto-light.js` associe à chaque halte une sphère WebP de 1 774 × 887 px. Les 62 vues détaillées de 1 586 × 992 px sont projetées selon le cap et l’inclinaison de leur caméra source, avec une ouverture verticale de 75°. Les 44 directions de marche dans le cœur du décor ont une vue détaillée. D’autres angles et la plupart des rues périphériques gardent la définition de la sphère. La finesse ne reste donc pas uniforme sur un tour complet.
- `kyoto-roam.js` garde le regard dans l’axe, fait pivoter avant une bifurcation et permet un pas en arrière. Le travelling utilise des surfaces de profondeur approximative, avec un regard à 1,56 m et jusqu’à 42 cm de déplacement apparent de part et d’autre d’une coupe brève. Il reste une ellipse entre les points de vue. Les pixels des personnes ne sont pas interpolés entre deux positions. La préférence de réduction des mouvements coupe le travelling et les effets.
- `kyoto-air.js` place la vapeur, les reflets, l’eau de la cascade et quelques feuilles à des directions données dans le repère de la caméra. Le calque s’arrête pendant les pas et lorsque la visite est en pause. `kyoto-sound.js` synthétise l’ambiance locale à la demande. Les sons ne sont pas des enregistrements pris sur place.
- Les trois modes partagent la carte, le sens du regard, les haltes, les parcours et la présence. La 3D continue reste celle de la maquette d’origine. La version Cinéma laisse choisir à chaque embranchement et regarder à 360° depuis chaque halte. La liberté de translation entre deux haltes est propre au mode 3D.

### Pourquoi la 3D changeait parfois de mode

Dans la version de départ, la sélection automatique pouvait éviter la 3D au démarrage selon le pilote graphique, l’économiseur de données ou la mémoire déclarée. En cours de marche, une moyenne supérieure à 90 ms sur 55 images après réduction de qualité permettait aussi un retour silencieux au panorama en mode automatique. Une demande explicite `engine=3d` était déjà exemptée de ce seuil. Un échec au démarrage ou une perte du contexte WebGL restait possible. Sans trace de la session d’origine, impossible de lui attribuer une cause précise.

Désormais, les lenteurs abaissent uniquement la résolution de la maquette. Si le contexte disparaît, le moteur reprend la halte et le cap dans le rendu Cinéma sur processeur. Le motif est affiché et consultable dans le menu. Si le contexte du mode Cinéma disparaît, le moteur garde le même rendu avec le projecteur Canvas. WebKit pouvait afficher une vue noire ou floue à l’arrêt jusqu’au geste suivant. Conserver le tampon WebGL de ce projecteur a corrigé les captures comparatives. Cela peut coûter une surface couleur supplémentaire, jusqu’à environ 9 Mo à la résolution de travail prévue.

### Chargement et renouvellement

Les ressources du rendu Cinéma pèsent ensemble 58 470 678 octets après compression WebP, contre environ 76,2 Mo au premier essai. La sphère et la vue de départ totalisent 1 033 032 octets. L’application et ses autres données s’y ajoutent. Les caches JavaScript conservent jusqu’à deux références de sphères et deux de vues détaillées. Les textures, les décodages en vol et le cache HTTP ont leur propre empreinte. Une seule direction est anticipée après une pause de 650 ms. En économie de données, les vues fines, les effets et l’anticipation sont suspendus. Sur processeur la définition est réduite pendant la rotation et rétablie après l’arrêt.

Pour ajouter une rue, fixer d’abord le graphe et les seuils dans le repère commun. Verrouiller ensuite les façades, le mobilier, l’éclairage et la hauteur d’œil. Produire une sphère par halte, exporter les perspectives aux angles de `plates`, vérifier leurs raccords au centre et aux bords en rotation puis à rebours. Relire les indices, les prix et les sources indépendamment du décor. Tester l’économie de données et mesurer le poids de chaque itinéraire. Avant de multiplier les quartiers, il reste à améliorer la stabilité multivue, notamment celle des passants et des entrées. Une capture pilote autorisée, à positions rapprochées et connues, donnerait une référence pour mesurer ce progrès.

## Contrôles effectués

Avec le serveur local lancé, Node, Python, Chromium et Playwright installés, depuis la racine du dépôt. Définir `WIGG_AXE` vers un fichier local axe-core pour activer les contrôles automatiques WCAG 2.0 et 2.1 A/AA sur les états visités. `WIGG_SHOTS` peut viser un répertoire existant pour enregistrer les captures.

```sh
node --test world/tools/test_kyoto*.mjs
python3 -B -m unittest discover -s pilot -p 'test_*.py'
export WIGG_ENGINE=light
python3 -B world/tools/test_kyoto.py
python3 -B world/tools/test_kyoto.py --details
python3 -B world/tools/test_kyoto.py --pair
python3 -B world/tools/test_kyoto.py --motion
python3 -B world/tools/test_kyoto.py --webgl
python3 -B world/tools/test_kyoto_cinema.py --all
```

- 9 tests Node passés, dont vérification des 2 601 couples origine-destination et des directions de la zone détaillée. 36 tests du serveur pilote passés.
- Chromium a parcouru les 108 liaisons orientées par l’interface, retrouvé le point de départ et compté 51 haltes. Le circuit guidé a franchi 34 liaisons et ouvert les cinq indices au toucher à 390 et 320 px. Vérification des collisions entre indices et contrôles sur ce parcours. Les tests de parcours exhaustif utilisent la réduction des animations. Le trajet animé vers le salon a été testé séparément.
- Cinq cadrages et téléchargements JPEG, sauvegarde locale, partage, historique, fiches, menus, retour depuis un récit, itinéraire et présence dans deux contextes isolés. Contrôle en français, anglais et espagnol sur un échantillon de parcours. Pas de violation axe-core relevée dans les états contrôlés. Cela ne couvre pas l’usage avec un lecteur d’écran.
- Perte WebGL volontaire dans Chromium avec SwiftShader, sur la maquette 3D et sur le moteur Cinéma. Contrôle du retour sur processeur, du motif et du maintien du guidage. En économie de données, pas de requête vers le répertoire des vues détaillées pendant le test.
- WebKit sous Linux, entrée dans le salon, rotation vers le comptoir et ouverture de la carte des prix à 390 × 844, 844 × 390 et 1 280 × 790. Comparaison des captures à l’arrêt avant et après correction. Le test complémentaire `--webkit` requiert le navigateur Playwright correspondant et WebGL 2.

Mesures locales de Chromium, une navigation par format après compression, sans limitation du réseau. Le temps va du départ de la navigation à la détection de la classe `k-ready` par Playwright. Le poids additionne `transferSize` des ressources alors terminées pour l’application entière. Un préchargement peut avoir fini avant cette mesure. Aucun de ces chiffres ne garantit le temps de rendu final sur un appareil physique.

| Fenêtre | Temps observé | Ressources |
| --- | ---: | ---: |
| 1 440 × 900 | 1,59 s | 2,69 Mo |
| 360 × 740, processeur ralenti ×4 | 2,81 s | 3,13 Mo |
| 768 × 1 024 | 0,95 s | 2,68 Mo |

Sur un essai du rendu logiciel à 1 440 × 900 pendant les quatre premiers pas, la médiane des intervalles entre rappels d’animation était de 17,2 ms et le 95e centile de 62,5 ms, avec une pointe à 233,5 ms. Ce relevé de développement incluait des captures et précédait la compression finale. Des saccades restent possibles au décodage. Aucun essai physique sur téléphone, Chromebook ou Mac. Pas de validation par un panel de visiteurs.
