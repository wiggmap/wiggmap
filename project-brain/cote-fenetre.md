# Côté fenêtre

Essai privé du 22 décembre 2026. La [boussole](boussole.md) garde la priorité. Chaque film finit par une question sur le quotidien. Le visiteur choisit de continuer sa journée à Kyoto, de préparer un repérage à Bangkok ou à Lisbonne, d’ouvrir la fiche de la ville ou de changer de film. Il peut aussi passer directement à cette décision. Un retour à Kyoto conserve la matinée déjà enregistrée.

## Reprendre l’essai

- Le pilote privé `codex/traversees-filmees` part de `408796b`. Dans sa copie complète, lancer `python3 -B pilot/server.py` depuis la racine. [Kyoto](http://127.0.0.1:3000/world/?view=voyage&id=kyoto&lang=fr), [Bangkok](http://127.0.0.1:3000/world/?view=voyage&id=bangkok&lang=fr) et [Lisbonne](http://127.0.0.1:3000/world/?view=voyage&id=lisbon&lang=fr) partagent un lecteur. `lang=en` et `lang=es` sont aussi disponibles.
- La sauvegarde GitHub `codex/traversees-engine` dérive de la copie publique assainie `ba0bf05`. Elle exclut les films, leurs photogrammes et les vues Reality en attente. Sa liste `screenings` reste vide. La page normale et les anciens modes restent accessibles. Aucune fusion, livraison Netlify ou ouverture au public.
- Le serveur du pilote accepte les requêtes partielles sur les trois exports MP4 désignés. Il refuse toujours les archives et les vidéos non listées. Aucun appel de lecteur externe. Le changement de ville sélectionne une autre séance sans télécharger le film. La lecture demande une action. À la sortie, le lecteur libère vidéo, animation, observateur et contexte sonore.

## Le raccord

`world/lib/voyage-orbit.js` réutilise la Terre de `planet.js` et sa projection orthographique. Une rotation place le repère au centre. Un changement d’échelle continu superpose trois vues nord en haut à bords progressifs. Une couche de nuages animée ouvre le champ sur la vidéo. Les dimensions des deux derniers niveaux sont des approximations locales. Le repère vise le centre de référence de la ville. Les prises de vue sont montées à des dates et des endroits distincts. Aucune garantie de continuité topographique, d’ouverture actuelle des transports ou de météo actuelle.

- Vue de 5 200 km. [NASA Blue Marble 2002](https://commons.wikimedia.org/wiki/File:Blue_Marble_2002.png), reprojection avec `world/tools/voyage-map.py` et GDAL. Globe, nuages, repères et polices repris de [Horizon](horizon.md#crédits).
- Vue de 320 km. NASA EOSDIS GIBS, MODIS/Terra, Corrected Reflectance (True Color). Kyoto le 23 novembre, Bangkok le 21 novembre, Lisbonne le 4 novembre 2026. We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS).
- Échelle urbaine. [Sentinel‑2 L2A](https://registry.opendata.aws/sentinel-2-l2a-cogs/) via Earth Search et les fichiers COG d’AWS. Kyoto 44 km le 22 décembre, Bangkok 50 km le 21 novembre, Lisbonne 24 km le 2 novembre 2026. [Contains modified Copernicus Sentinel data 2026](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice). Refaire les six vues avec `world/tools/voyage-tiles.py` depuis un dossier de préparation, avec Python, Pillow, curl et GDAL. Examiner nuages, centres et éventuels bords de mosaïque avant toute copie.
- Les couches locales sont chargées au lancement du voyage. La descente dure six secondes hors attente réseau. Si la réduction des mouvements est activée, le film choisi s’ouvre directement. Le cadre entier reste disponible sur petit écran. La partition instrumentale de `voyage-sound.js` est composée et synthétisée localement, désactivée par défaut. Les originaux ne fournissent aucun son au lecteur.

## Sources des films

Les titres, auteurs, dates et liens des plans sont disponibles dans le bouton d’information et dans `world/lib/voyage-reels.js`. Les dates Pexels indiquent la mise en ligne. Le lieu de résidence des passants et le nom des commerces ne sont pas déduits des images. Aucun témoignage. Aucune image générée dans les films. La journée qui suit à Kyoto est une simulation explicitement signalée.

### Kyoto

Nesnad, [Eizan ropeway 2022 1 1](https://commons.wikimedia.org/wiki/File:Eizan_ropeway_2022_1_1.webm) et [Eiden Main Line train 2022 1 1](https://commons.wikimedia.org/wiki/File:Eiden_Main_Line_train_2022_1_1.webm), 1ᵉʳ janvier 2022, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Stabilisation, étalonnage et recadrage. La cabine qui traverse le cadre masque le raccord au train. Deux étapes distinctes. Repères du [mont Hiei](https://www.hieizan.gr.jp/en/access/) et du [réseau Eizan](https://eizandensha.co.jp/en/). Le premier montage plongeait dans le noir. Le second suit la cabine. 20,167 s, 30 i/s.

### Bangkok

[LayG Traveller, toits](https://www.pexels.com/video/aerial-drone-view-of-bangkok-cityscape-29553755/) puis [circulation](https://www.pexels.com/video/bustling-bangkok-shopping-district-aerial-view-29927314/), publiés les 27 novembre et 26 décembre 2024. [David Tumpal, traversée à pied](https://www.pexels.com/video/morning-walk-through-bustling-city-streets-35608286/), publiée le 12 janvier 2026. Le boulevard conserve un axe visuel proche entre trois prises distinctes. Étalonnage, perspective, changement de mise au point, raccord resserré à environ deux images et marche ralentie de 30 à 25 i/s. La variante temple et canaux rompait cet axe. 20 s, 25 i/s.

### Lisbonne

[Musko io, toits](https://www.pexels.com/video/a-city-with-red-roofs-and-white-buildings-27404881/) et [Alina Chernii, voiture jaune](https://www.pexels.com/video/charming-lisbon-tram-ascends-historic-street-32018396/), publiés les 26 juillet 2024 et 13 mai 2025. Les deux prises sont accélérées de 25 à 30 i/s. Le premier essai restait sur le quai. La version retenue ajoute un point de vue embarqué dans un autre plan. [jazzcool, Lisbon Bica Funicular](https://commons.wikimedia.org/wiki/File:Lisbon_Bica_Funicular_-_Lissabon_Seilbahn_-_Lisszaboni_felvon%C3%B3_-_Lisboa_Carris.webm), [original](https://www.youtube.com/watch?v=yctIEXNBxc4), notice du 25 mars 2016, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Stabilisation, recadrage, étalonnage et deux raccords directionnels. Fort contraste de lumière à la sortie de l’ombre. 20 s, 30 i/s.

## Droits et remontage

La [licence Pexels](https://www.pexels.com/license/) et les [conditions](https://www.pexels.com/terms-of-service/) s’appliquent aux cinq extraits concernés. Les montages sont intégrés au pilote privé. Aucune redistribution d’originaux comme banque de vidéos. Les licences de droit d’auteur ne règlent pas à elles seules le droit à l’image des personnes ou les usages de marques. Avant toute diffusion commerciale, examiner visages, marques, enseignes, œuvres visibles et vignettes plan par plan. Recadrer, flouter, remplacer ou recueillir les autorisations nécessaires. Aucun soutien d’un auteur ou d’une personne filmée n’est supposé.

Les recettes de `world/tools/voyages/` utilisent des fichiers préparés hors du dépôt, dans un répertoire vide par film. Exécuter le script Bash correspondant avec FFmpeg, libvidstab, libx264, ffprobe et sha256sum. Kyoto attend `yuki.webm` et `eiden.webm`. Bangkok attend `p11-source.mp4`, `p12-source.mp4` et `p21-source.mp4` dans l’ordre des trois prises indiquées plus haut, en 1080p à 50, 25 et 30 i/s. Lisbonne attend `high.mp4`, `low.mp4` et `bica.webm`. Pour tout changement de source, revoir les coupes, les versions, les licences et les crédits. Ne pas traiter une différence d’empreinte comme une validation.

Dans la copie privée uniquement, placer les exports H.264 1280 × 720 optimisés pour la lecture progressive et les WebP dans `world/media/voyages`. Les vignettes `ID-still.webp` sont des photogrammes à 15 s, 7 s et 7,7 s respectivement, largeur 416 px. Le nom de chaque film doit figurer dans la liste du serveur et dans `voyage-status.js`. La publication demande une décision éditoriale et juridique séparée.


## Vérification de cette version

Depuis la copie complète, avec Chromium et Playwright Python, lancer `python3 -B world/tools/test_voyage.py --full`. Ajouter `WIGG_AXE` vers un fichier axe-core et `WIGG_SHOTS` vers un dossier local pour reproduire les contrôles d’accessibilité et les captures. Sans `--full`, la fin des films est accélérée et les images perdues de ce mode ne constituent pas une mesure de fluidité.

| Lecture à vitesse normale | Format Chromium | Images décodées / perdues | Film seul |
|---|---|---:|---:|
| Kyoto FR | 1 366 × 800, WebGL logiciel | 605 / 0 | 8 293 175 octets |
| Bangkok EN | 390 × 844 tactile émulé, WebGL logiciel | 500 / 0 | 7 284 314 octets |
| Lisbonne ES | 360 × 740 tactile émulé, WebGL désactivé | 600 / 0 | 6 638 422 octets |

Les compteurs de lecture Chromium concernent le film. La descente animée utilise son propre rendu. Lors d’un essai sans capture, premier mouvement filmé à environ 6,04 s en rendu 2D et 6,07 s avec SwiftShader. Quelques images espacées de 100 à 167 ms en début de vol. L’essai qui échelonnait les décodages et forçait la composition CSS a atteint 267 ms sur SwiftShader et a été écarté. Ces essais locaux ne prédisent ni le débit du lien distant ni les performances d’un appareil physique.

- Contrôles réussis sur le pilote local. Lecture volontaire, trois films complets, requêtes partielles et hors limites, pause sur l’orbite et le film, reprise, informations, bascule du son et du cadrage, fin, replay, passage direct à la ville, changement de ville, interruption réseau puis reprise, rotation du format, réduction des mouvements et sortie. Aucun échec des règles automatisées WCAG 2.0 et 2.1 A/AA sur les écrans audités. Il reste à écouter la partition sur de vrais haut-parleurs et à tester les lecteurs d’écran.
- Contrôle visuel des planches et des captures du navigateur. Suppression du bord de la couche de nuages. Sur Bangkok, contrôle des débordements importants en FR/EN/ES sur 19 formats de 320 × 568 à 1 440 × 900. Correction du bouton de sortie coupé à 320 px puis nouvelle passe sans débordement détecté.
- `world/tools/test_kyoto_thread.py` est également passé sur le pilote, avec les 48 cas budgétaires, l’échange préparé et la reprise de la journée dans un autre onglet.
- Les appareils testés sont émulés sous Linux. Il reste à vérifier Android et ChromeOS physiques, Safari/iOS, les connexions lentes et les droits des tiers avant d’envisager une diffusion publique.
