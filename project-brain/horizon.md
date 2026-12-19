# WiggMap · Une planète. Mille vies.

> Archive de l’étape `d6f03fa`. [Les parcours, les calculs et les tests à jour](profondeur.md) couvrent la version suivante, y compris les deux lieux de vie et le pilote Connect.

## La décision à rendre possible

« Si je partais à Kyoto, est-ce que je pourrais encore appeler ma famille à Lisbonne chaque dimanche ? » Deux loyers ne suffisent pas pour choisir une vie. Une contrainte de temps peut écarter une ville, une conversation peut en révéler une autre. Le nouveau parcours part de cette question.

Un même lieu relie la carte, le récit, le calcul, le jeu et la rencontre. Un lecteur peut entrer par une énigme de distance, garder une ville, confronter son choix au quotidien et demander à quelqu’un qui fait le trajet inverse ce qui lui a échappé.

## Essayer la branche

Depuis la racine du dépôt, avec Python 3.10 ou plus récent, lancer `python3 pilot/server.py` puis ouvrir [l’accueil local](http://localhost:3000/world/?lang=fr). Conserver le serveur en local ou derrière un accès privé authentifié. Le front fonctionne aussi avec un serveur de fichiers à la racine. Dans ce cas la publication Connect est désactivée.

| Point d’entrée sous `/world/` | Expérience à vérifier |
| --- | --- |
| `?lang=fr` | Tourner la Terre, chercher avec la touche /, changer de langue, enregistrer une escale. Ajouter `&lite` pour forcer le rendu allégé. |
| `?lang=fr&view=place&id=portugal` | Déplier le salaire et son avertissement, passer à Porto par la carte, ouvrir le récit et le guide. |
| `?lang=fr&view=parallel&id=lisbon&to=kyoto` | Changer la date entre janvier et juillet. Régler les deux plages, trouver un créneau, télécharger le rappel de 15 minutes. Le bouton Terre trace le grand cercle. |
| `?lang=fr&view=globe&id=lisbon&to=kyoto` | Afficher les frontières et les loyers. Essayer Jour et nuit puis déplacer l’heure. Les zones sans valeur gardent leur apparence naturelle. |
| `?lang=fr&view=match` | Choisir le lieu de ses proches et leur heure d’appel. Combiner loyer maximal, durée du jour en hiver et horaires communs. Ouvrir un résultat dans Vies parallèles. |
| `?lang=fr&view=compare` | Comparer jusqu’à quatre lieux. Saisir un revenu personnel et les autres dépenses en USD, puis basculer vers le salaire de chaque guide. Enregistrer seulement les lieux. |
| `?lang=fr&view=stories&id=lisbon` | Lire les premières lignes, passer d’un fuseau à l’autre, chercher « Bairro Alto » puis ouvrir le texte intégral à son URL existante. |
| `?lang=fr&view=work` | Chercher « robotique », ajouter une piste et exporter ses notes. Ouvrir WiggMatch avec le critère de secteur ou Connect avec la question Travail. |
| `?lang=fr&view=game` | Localiser le signal en cinq essais sur la sphère, utiliser le cap et les cercles de distance. Une réponse dans un rayon de 350 km ajoute un tampon au passeport local. Essayer également le duel de loyers. |
| `?lang=fr&view=connect&id=kyoto` | Créer Paris → Kyoto. Dans un second profil de navigateur autorisé, ouvrir `?lang=en&view=connect&id=paris` et choisir Kyoto au départ. Actualiser le premier profil, faire une demande, actualiser le second et accepter. Échanger une question puis confirmer l’aide et effacer le trajet. |

Les langues sont `fr`, `en` et `es`. Le menu Plus rend les parcours secondaires accessibles depuis chaque écran. Le défi et les escales du jour utilisent le jour UTC. Une URL de défi transmet la même cible, sans compte ni classement central. Le calendrier exporte un rendez-vous personnel sans destinataire. Un lien de Vies parallèles transporte les deux lieux. Il ne contient ni disponibilités ni notes.

## Choix de conception

- L’ancienne piste Atlas reste consultable à `/atlas.html`. Le parcours `/world/` utilise son propre moteur et sa propre navigation. Les expériences ne partagent aucun script de présentation. Le catalogue des villes réutilise les correspondances établies dans Atlas.
- Le ciel et les images donnent l’échelle. Le vert menthe identifie la sélection et les actions, le blanc porte les chiffres, l’abricot signale une restriction. DM Sans pour l’interface et Instrument Serif italique pour les titres. Le repère terrestre et la ligne de liaison restent en dehors des noms pour garder visibles les petites villes voisines.
- Les modules ES, le CSS et les médias sont locaux. Aucun framework, traqueur, service de tuiles, modèle distant ou compilation obligatoire. Les vues de lecture et de calcul ne chargent les textures que lorsque la Terre est demandée. Les transitions respectent la réduction des mouvements. Le ciel procédural, identique pour tout le monde, est précalculé en WebP pour éviter de redessiner des milliers d’étoiles sur le téléphone.
- Projection orthographique commune au shader WebGL 2, au moteur Canvas et au calcul inverse de sélection. Les frontières suivent un masque indicatif de 4 096 × 2 048 cellules compressé par plages. Pour les enclaves, les petits polygones sont dessinés en dernier. Une cellule côtière ambiguë portant le point exact d’une ville privilégie son pays de rattachement. Pour les archipels, le nom peut être centré entre les îles. Les repères masqués ou trop petits restent accessibles dans la recherche. Les distances utilisent une Terre sphérique de rayon 6 371,0088 km. Elles n’indiquent ni trajet aérien commercial ni durée de voyage.
- L’éclairage d’accueil est artistique. L’option solaire estime la position du Soleil à l’heure UTC affichée. Les nuages, les lumières urbaines et les illustrations ne sont pas des images en direct. Les quatre couches sont les loyers, les repas, les jours de soleil et l’indice de criminalité du catalogue. La couleur correspond au rang parmi les valeurs disponibles. Les différences de définition et de date interdisent d’interpréter ces rangs comme des mesures officielles de qualité de vie.

## Provenance et calculs

Les trois tables sous `data/countries*.json` comportent 161 lignes chacune. Saint-Domingue est rattachée à la République dominicaine dans l’index dérivé. Les 160 autres entrées représentent des pays ou territoires. Avec 76 chroniques urbaines par langue, on obtient 237 lieux. Les 77 destinations urbaines incluent donc une fiche antérieure au format des chroniques. L’image et les mots d’ouverture proviennent du dépôt. Les indications de date correspondent au champ disponible ou à la date Git du catalogue pays, le 17 mars 2026. La date d’observation peut être antérieure.

L’audit parcourt 711 pages, 480 fichiers de détail et les trois versions de 480 mentions sectorielles. Il compare les montants traduits, les liens canoniques, les illustrations, les blocs de données et les résumés SEO du catalogue. Cette vérification interne laisse ouverte la validation par les sources primaires.

- 145 des 148 salaires chiffrés dans les résumés SEO diffèrent des champs utilisés par les fiches. Le [tableau de revue](revue-salaires.csv) conserve les deux valeurs et la note française. Dans la nouvelle expérience, les montants concernés sont visibles avec avertissement et écartés des calculs. Le loyer soudanais d’avant-guerre est également écarté. La couche salariale attend la réconciliation. Aucun remplacement en masse.
- Sydney dans les trois langues et Salvador de Bahia en anglais manquent de chiffres urbains structurés. Les récits restent lisibles. Un montant absent ne vaut jamais zéro. Les ajustements d’affichage de noms, de notes et de codes restent dans `language.js` et `catalog.py`.
- WiggLife calcule le revenu saisi ou le salaire exploitable de la fiche moins le loyer indiqué et les dépenses saisies. Pas de conversion de devise, de projection fiscale ou d’hypothèse automatique de dépenses. Types de logements, moyennes, médianes et salaires bruts ou nets peuvent différer.
- WiggMatch évalue le premier dimanche de chacun des douze mois à venir à l’heure choisie par les proches. Une case verte signifie que l’heure locale à destination est comprise entre 8 h inclus et 22 h exclus. Les zones IANA du navigateur gèrent les changements d’heure. Le jour le plus court est estimé au solstice d’hiver local avec une obliquité de 23,44°, un horizon horizontal et le centre du Soleil, hors relief et météo. L’outil retient les villes disposant d’une chronique et d’un loyer lisible.
- Le secteur est une recherche textuelle insensible aux accents dans les trois mentions nationales de la langue choisie. Aucun poste vacant, besoin de recrutement ou droit au travail n’est déduit. Les pistes, le métier et les notes restent en mémoire jusqu’au rechargement. Un export texte local les conserve sur demande. Aucune candidature n’est envoyée.

## Connect et sécurité

Le service Python est un pilote privé à un processus, isolé des comptes Supabase. Il vérifie la provenance navigateur, un en-tête applicatif, le type et la taille des requêtes, les valeurs autorisées et le consentement. Un secret aléatoire dans un cookie Secure, HttpOnly et SameSite Strict identifie la session. Utiliser localhost ou HTTPS. Les cartes et messages restent dans la mémoire du processus au plus 24 heures et disparaissent au redémarrage. Le serveur peut lire les messages. Ne pas utiliser de données sensibles.

Le serveur ne présente que les trajets dont les pays sont inversés. Pour les déplacements intérieurs, les deux lieux doivent se correspondre exactement. Les villes, langues, thèmes offerts et recherchés et le secteur ordonnent les résultats. Le destinataire doit accepter la demande avant le premier message. Seule une réponse reçue peut être marquée utile. Le blocage ferme l’échange des deux côtés. Le signalement ajoute un blocage et deux sessions distinctes déclenchent une quarantaine pour le reste de la session visée. Les signalements sont transitoires. L’actualisation des échanges est manuelle.

Le pilote ne vérifie pas les identités. Une personne peut recommencer avec une autre session. Les filtres de coordonnées et les quotas limitent des cas simples. L’ouverture publique nécessitera une équipe de modération, des procédures de recours, une politique d’âge, la gestion des abus intersessions, une protection des mineurs et une validation indépendante des règles de lecture et d’écriture. Avant toute intégration Supabase, tester les politiques RLS et le stockage sur une base isolée avec deux membres et un tiers. Conserver les données de compte hors de la projection volontaire. Les CV et le contact recruteur demandent un consentement et une durée de conservation spécifiques.

Le navigateur conserve la langue choisie, les favoris, la sélection WiggLife si demandée et les essais et tampons du jeu. Les revenus, frais et conditions de vie saisis sont exclus du stockage persistant. Le front est compatible avec un hébergement statique à la racine du dépôt. Le serveur privé ne fait pas partie d’un déploiement Netlify. Les routes historiques, la PWA et les intégrations continuent d’exister séparément. La nouvelle entrée est en noindex et n’est pas déclarée dans le sitemap.

## Reproduire les contrôles

Depuis la racine, garder le serveur sur le port 3000 pour les tests du front. Il faut Python, Playwright Python et Chromium. Le dernier test prend en argument une copie locale d’axe-core 4.10.3. Le script est intercepté dans le navigateur de test et reste absent de la page livrée.

```sh
python3 world/tools/audit.py
python3 world/tools/test_world.py -v
python3 pilot/test_connect.py -v
python3 world/tools/test_layout.py /chemin/vers/axe.min.js
```

Six scénarios Chromium couvrent le parcours, les deux moteurs, le clavier, les couches, le calendrier, le changement d’heure, la comparaison, les jeux, la lecture et les secteurs. Trois tests Connect couvrent les accès, les échanges et la quarantaine avec un serveur éphémère. Le contrôle complémentaire examine 11 vues en français à 1 366 px, espagnol à 360 px et anglais à 768 px. Il exécute les règles automatisées WCAG 2 A/AA et 2.1 A/AA sur la version française. Restent à réaliser des essais sur Safari et Firefox, des appareils modestes réels et une revue avec lecteur d’écran.

Pour reconstruire les index, installer à part Beautiful Soup, NumPy, Pillow et geonamescache 3.0.2. Les artefacts sont versionnés afin de servir la branche sans installation.

```sh
python3 atlas/index_cities.py
python3 world/tools/catalog.py /chemin/ne_50m_admin_0_countries.geojson
python3 world/tools/sectors.py
python3 world/tools/audit.py
python3 world/tools/icons.py /chemin/lucide-static/icons
python3 world/tools/sky.py
```

## Crédits

- [Solar System Scope](https://www.solarsystemscope.com/textures/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Cartes [diurne](https://www.solarsystemscope.com/textures/download/8k_earth_daymap.jpg), [nocturne](https://www.solarsystemscope.com/textures/download/8k_earth_nightmap.jpg) et [nuages](https://www.solarsystemscope.com/textures/download/8k_earth_clouds.jpg) redimensionnées en WebP et combinées par le moteur.
- [Natural Earth Admin 0 à 1:50 millions](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson), domaine public. Raster dérivé, coordonnées de placement et affectation aux fiches. SHA-256 du GeoJSON utilisé `3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb`.
- [GeoNames](https://www.geonames.org/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), sélection de coordonnées et fuseaux via geonamescache. Bali utilise le repère de Denpasar.
- [DM Sans](../world/media/dm.txt) et [Instrument Serif](../world/media/is.txt), SIL OFL, WOFF2 locaux. Icônes [Lucide](../world/media/lucide.txt) 0.468.0. Illustrations et textes historiques WiggMap, droits et datation des images à confirmer avant réutilisation commerciale.

## Un pari à cinq ans

Commencer par un axe où deux communautés peuvent effectivement se répondre. Paris et Lisbonne sont un candidat à tester. Réunir les questions qui ont changé un choix de ville, vérifier les réponses avec des sources datées et rémunérer à terme le travail éditorial. Un signal de succès serait le nombre de personnes qui confirment avoir résolu une question de départ. Le suivi doit distinguer les réponses, l’aide confirmée et les incidents de sécurité. Aucune télémétrie n’est activée.

| Étape | Hypothèse à tester | Décision associée |
| --- | --- | --- |
| Première communauté | Les membres reviennent pour préparer une décision concrète et apporter leur propre expérience. | Ouvrir un nouvel axe seulement quand les deux sens trouvent des réponses et que la modération suit. |
| Base de connaissances | Des loyers comparables, datés et documentés améliorent réellement les choix des ménages. | Publier par quartier, type de bail et taille du logement. Séparer chaque donnée mesurée, estimation et témoignage. |
| Activité économique | Des équipes de mobilité paieraient pour des dossiers de décision actualisés et exportables. | Tester une offre professionnelle sur invitation. Ni vente de données personnelles, ni classement acheté. |
| Réseau international | Des guides locaux peuvent entretenir les connaissances et recevoir une part transparente des revenus. | Développer les partenariats après validation de la fiabilité, des coûts de modération et de la demande réelle. |

Les prochaines décisions de lancement concernent les preuves de qualité des données, la densité des échanges réciproques et le coût par personne effectivement aidée. Les espaces publics, les événements, les récits de membres, les offres d’emploi vérifiées et les dépôts de CV restent à construire.

## Points de restauration

Le projet initial reste au commit `1e5c693`. La première approche Atlas reste au commit `1f2c82c`. Depuis ce dernier point, les ajouts sont confinés à `world/`, `pilot/` et à cette documentation. Les commits isolent la Terre, l’accueil, les calculs, les horaires, le jeu, les échanges puis les outils éditoriaux. Rouvrir un commit dans un worktree distinct permet de comparer les versions sans migration de base ni réécriture de branche.
