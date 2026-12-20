# Essayer une autre vie · édition du 20 décembre 2026

**Suite de cette édition** — [Du globe à la rue, deux promenades et une enquête à pied](portes.md). L’accueil s’ouvre désormais en orbite. Le récit ci-dessous décrit le point de restauration `67e9ee1`. La vue de paysage reste accessible avec `?lang=fr&band=street`.

Branche `codex/atlas-connect`, référence avant travaux `72ffb05`, original `1e5c693`. La nouvelle entrée reste dans `/world/`, avec `noindex` et ressources locales. L’accueil historique, ses URL, les données brutes, les comptes et les réglages de publication restent à leur place. Dans les trois versions du guide étudiant, seul le bouton menant à un emplacement fictif a été retiré.

## La question que doit résoudre le produit

Le dimanche soir, à quelle heure rentrerais-je du travail à Kyoto et aurais-je encore le temps de sortir avant la nuit ? Il faut pouvoir partir d’une envie, formuler une telle question, apporter des observations, puis identifier ce qu’une personne sur place pourrait encore nous apprendre.

Pour démarrer localement depuis le dépôt, lancer `python3 pilot/server.py --bind 127.0.0.1 --port 3000 --community-db ../private/community.sqlite3` avec un dossier privé accessible hors du répertoire servi. Les liens suivants supposent cette adresse. Les trois langues utilisent `lang=fr`, `lang=en` et `lang=es`. Le paramètre `lite` active le rendu léger.

1. [Entrer dans une rue de Kyoto](http://localhost:3000/world/?lang=fr). Changer de paysage. Les flèches restent disponibles sur téléphone. L’heure est locale, les scènes sont des illustrations générées pour WiggMap. Les ambiances sonores sont synthétisées à la demande. Les images ne constituent ni un reportage ni une observation météo.
2. [Observer Rio en orbite](http://localhost:3000/world/?lang=fr&scene=rio&band=orbit). Revenir au sol, ouvrir Connect ou Comparer. Le lieu de l’accueil est repris. Les Lofoten ouvrent une simulation de la Norvège avec une indication explicite de la portée nationale.
3. [Regarder le premier rayon à Kyoto](http://localhost:3000/world/?lang=fr&view=globe&id=kyoto&pose=horizon&at=rise). Changer la direction, la date et la hauteur du regard. Vérifier la provenance du relief et revenir à la planète. Un lien direct vers le panorama économise le chargement des textures terrestres jusqu’au retour au globe. [Géométrie et approximations](expedition.md).
4. [Essayer le 4 avril 2028 à Kyoto](http://localhost:3000/world/?lang=fr&view=place&id=kyoto&scene=trial&date=2028-04-04). À titre d’exercice, saisir 20 minutes à l’aller, quatre allers-retours par semaine, une sortie du travail à 17 h 30 et une balade de 30 minutes. Le bilan calcule 2 h 40 de transport hebdomadaire et vérifie la fenêtre de jour. Comparer avec décembre. Les champs monétaires sont facultatifs. [Périmètre du carnet et transmission explicite du loyer](destinations.md).
5. [Explorer les compromis](http://localhost:3000/world/?lang=fr&view=match). Changer le minimum de la moyenne mensuelle, puis essayer une autre priorité et l’annuler. [Comparer deux projets](http://localhost:3000/world/?lang=fr&view=compare&id=paris&to=kyoto). Renseigner une réserve et un délai de paie, puis tester une hausse de dépenses. Le plafond de loyer indique une condition financière, sans prédire les annonces du marché. [Hypothèses](choix.md).
6. [Trouver trente minutes de jour en commun](http://localhost:3000/world/?lang=fr&view=game&challenge=light.2026-12-20). Faire glisser le soleil et préparer une promenade aux heures trouvées. [Règles et calendrier](jeu.md).
7. [Préparer une lettre pour Kyoto](http://localhost:3000/world/?lang=fr&view=community&id=kyoto&topic=work). Ouvrir « Demander à quelqu’un sur place ». Essayer le lien sans compte dans une autre fenêtre, ou utiliser un compte de test pour une réponse privée à usage unique pendant 48 heures. [Consentement, retrait et modération](entraide.md).
8. [Lire le guide du Portugal](http://localhost:3000/world/?lang=fr&view=reader&story=portugal). Suivre les repères de vérification et essayer le compteur Schengen. [État des sources](verification.md) et [contrôle de l’affiliation](affiliations-2026-12.md).

## Ce que l’audit a changé

Le parcours de départ a couvert 18 entrées avec quatre configurations Chromium. Les captures ont servi à revoir la composition et le nombre d’actions avant un premier résultat. Les corrections ont été reprises dans les scénarios fonctionnels, avec une seconde passe sur les entrées. Le bilan porte sur des parcours reproductibles. Ni un inventaire de liens ni une capture ne prouvent à eux seuls le fonctionnement de chaque interaction.

| Entrées examinées | Diagnostic et décision |
| --- | --- |
| Accueil, globe, relief | L’image de la planète dominait le premier écran. Le visiteur devait trouver lui-même comment essayer une destination. L’action principale mène maintenant à une journée. Le même globe interactif passe de la vignette à l’orbite. Trois cadrages ont été comparés sur chaque paysage mobile. |
| Fiche, journée, saisons, traversées | Les effets de la lumière étaient difficiles à relier au quotidien. Le carnet rassemble trajet, logement, panier et promenade. Le panorama calcule l’ombre du relief. Les parcours existants de saison et de traversée restent accessibles. |
| WiggMatch, WiggLife, vies parallèles, emploi | Le premier classement pouvait masquer un arbitrage ou une égalité. Une expérience réversible expose le changement de priorité. Le scénario financier cherche un seuil et conserve les montants de l’utilisateur. À 390 px en français, la vue initiale du comparateur passe de 3 779 à 1 917 px de hauteur. Les mentions de secteurs dans les guides restent des pistes à vérifier. |
| Communauté, miroir, carnet | Le réseau dépendait de la présence de membres au même endroit et au même moment. La lettre permet un premier échange avec un contact choisi. Les trajets miroirs et favoris restent disponibles. Aucun membre de démonstration. |
| Jeu | Une réussite s’arrêtait trop souvent au résultat. Le quatrième jeu produit une heure utilisable pour une vraie promenade, une invitation et un calendrier. |
| Chroniques, bibliothèque, lecteur | Des passages anciens, des montants et des conditions commerciales risquaient d’être pris pour des informations récentes. Repères contextualisés, export de vérifications, nouvelles sources et mention visible pour chacun des 51 liens conservés. |

## Condition économique

Commencer par vérifier si un foyer réutilise spontanément son bilan après une visite ou un premier échange local. Pour un pilote consenti, mesurer combien de participants peuvent nommer une décision modifiée par une information apprise, puis combien reviennent avec un loyer ou un trajet observé. Poser les questions en entretien sans collecter les montants. Aucun suivi de ce type n’a été installé.

Un premier service à tester serait un dossier privé partagé à durée limitée, payé une seule fois par un foyer ou un employeur. Le foyer choisit les éléments partageables. Exclure les réponses privées de Connect et garder gratuits la consultation des sources, les corrections et l’export personnel. Une commission commerciale ne doit changer ni le classement ni les critères de choix. La réactivation d’un partenariat dépend de son portail et des conditions réelles de l’offre.

## Vérifications et points de restauration

Le serveur de test utilise le port 3000. Les scripts sont dans `world/tools/`. Une copie locale d’axe-core 4.10.3, les navigateurs Playwright et les fichiers sources bruts de contrôle restent hors du dépôt.

| Contrôle | Résultat observé |
| --- | --- |
| `test_tour.py` | 18 entrées × 4 configurations à l’audit et à la seconde passe. Français 1 440 et 390 px, espagnol 360 px, anglais 768 px. |
| `test_street.py` | Quatre parcours Chromium, 320 à 1 440 px. Rue, orbite, rechargement, jour d’essai, changement de destination, Connect, comparaison et panorama. Aucun signalement axe sur les douze états contrôlés. |
| `test_engines.py` | WebKit 26.5 et Firefox 153.0, chacun à 390 et 1 024 px, 26 états par parcours avec rendu léger et mouvement réduit. |
| `test_layout.py`, `test_film.py`, `test_world.py` | Contrôle de 17 écrans par langue sur trois formats, vérification des transitions, de l’historique, des dates et du son. Les 14 tests de régression de la plateforme passent. |
| `test_descent.py`, `test_lookout.mjs` | 9 états de carte, relief et panorama dans les trois langues. Contrôles de géométrie sur 237 sites et cas synthétiques. |
| `test_trial.py`, `test_pivot.py`, `test_rent.mjs` | Échéancier, changement d’heure et export privé. Essai puis annulation des compromis. 1 600 cas de seuil financier. |
| `test_game_light.py` | Les 366 éditions de 2028 sont résolubles. 294 paires au total. |
| `test_readers.py`, `test_review.py`, `test_release.py`, `verify_archive.py --cache ../research` | 795 ouvertures, 1 860 comparaisons du compteur 90/180, 5 tests de publication locale, 39 empreintes et recompilation des séries sur copies locales. Les 34 211 occurrences de la file de revue restent des points à examiner et peuvent se recouper. |
| `python -m unittest discover -s pilot -p 'test_*.py' -v` | 17 tests sur bases isolées, y compris refus sans consentement, expiration, retrait, isolation et modération. |

Mesure ponctuelle de `test_load.py` sur serveur local. À 1 440 px, premier contenu à 296 ms et moteur 3D prêt à 1 508 ms. À 390 px en mode léger, 260 et 724 ms. Ressources décodées par le navigateur de 3,35 et 2,23 Mo, aucune requête externe sur ces chargements. Ces valeurs ne mesurent ni un réseau mobile ni la latence perçue d’un appareil physique.

Deux défauts reproduits pendant l’intégration ont été corrigés. L’ouverture des sources du panorama réutilisait un identifiant vide. Une optimisation de l’image d’accueil avait rompu le bouton d’entrée dans le carnet. Les contrôles incluent maintenant l’ouverture du panneau de sources et le passage de la rue au carnet sur trois moteurs.

Le pilote communautaire n’est pas destiné à une ouverture publique. L’opérateur peut lire les messages, la résidence est déclarative et les données expirées sont purgées à la prochaine opération prévue par le pilote. La migration vers les comptes de production, la revue indépendante des autorisations, les appareils physiques, les tests utilisateurs, la vérification exhaustive des contenus et la confirmation des contrats commerciaux restent à faire.

| Étape | Commit |
| --- | --- |
| État de départ | `72ffb05` |
| Carnet | `5c8b6fa` |
| Panorama | `0b1327e` |
| Jeu | `7458461` |
| Correspondance | `5f17833` |
| Comparaison et recherche de destination | `32ed53f` |
| Sources et affiliation | `88b141d` |
| Accueil et essais multi-navigateurs | `666c89a` |
