# Kyoto, une matinée qui mène à une vraie question

Lire [la boussole](boussole.md) en premier. La [vision du fondateur](vision.md) donne la direction à long terme. Ce pilote se limite au trajet vers un rendez-vous à Kyoto. L'expérience démarre dans `/world/`. L'accueil historique à la racine reste intact.

## Essayer la décision

Lancer `python3 pilot/server.py --port 3000` à la racine du dépôt. Ouvrir `http://127.0.0.1:3000/world/?lang=fr`. Utiliser le même navigateur et la même origine pour la reprise.

1. Essayer d'abord une phrase sans critère exploitable, comme « Je ne sais pas ». Le classement doit rester absent. Puis écrire « Je vis à Paris et je télétravaille. Je voudrais essayer Kyoto avec 3 000 yens par jour. »
2. Choisir « Essayer ma journée ». Lire la limite sur la connexion dans le logement, puis ouvrir « Vivre ma journée ». Une donnée nationale ne garantit aucun débit à cette adresse.
3. À 8 h 15, examiner les loyers de deux arrondissements à surface comparable. Donner à la pause et au transport un plafond de 1 050 ¥ si on veut essayer un dépassement. Rester dix minutes de plus.
4. Suivre la rue des lanternes, franchir le rideau et entrer au comptoir. Sélectionner le sencha. Recharger la page avant de confirmer. Le choix reste sélectionné et la tasse est comptée une seule fois.
5. Ressortir vers la croisée. En bus, arrivée à 8 h 55 pour 1 094 ¥, soit 44 ¥ de trop. Dans le bilan, essayer la marche. Arrivée à 9 h 10 pour 864 ¥, soit 186 ¥ sous le plafond. La décision porte sur quinze minutes contre 230 ¥.
6. Préparer une question ou un trajet miroir. Revenir au bilan. Fermer l'onglet puis rouvrir l'accueil. Le raccourci Kyoto et Mon monde redonnent accès au dernier état. Pour tester sans recherche, ouvrir `/world/?lang=fr&view=place&id=kyoto&scene=today`.

## Ruptures observées et corrections

| Avant | Décision pour ce trajet |
| --- | --- |
| Un mot isolé dans une question documentaire pouvait suffire à lancer un classement. | WiggMatch demande une priorité et, si nécessaire, le montant mensuel manquant. Le budget du jour en yens est traité séparément. |
| Le choix d'une ville faisait perdre la raison du choix. | La fiche Kyoto reprend le projet, un repère concret et une limite, avec accès aux sources. Essayer Kyoto reste indépendant du rang de la ville. |
| La visite au salon de thé ne modifiait aucun bilan. | Le comptoir et la croisée du parcours existant pilotent les mêmes choix que le bilan. L'horloge du scénario attend que la personne décide. |
| Les raccords des toits sortaient du cadre détaillé en portrait. Le troisième prix pouvait déborder sur petit écran. | Cadrage initial resserré pour la matinée, zoom libre, boutons des thés adaptés à 320 pixels. |
| Les échanges redémarraient sans sujet ni trajet. | Le bilan prépare une question liée au projet ou au transport et propose le miroir avec la ville de départ si elle est connue. Retour au bilan en un geste. |

## Ce qui circule et ce qui reste privé

- `life-query.js` interprète la phrase localement avec un vocabulaire fini. `life-search.js` et `compass.js` suspendent le classement si la demande reste ambiguë. Un accès manuel à l'atlas reste possible. `match-kyoto.js` conserve le contexte choisi, sans phrase brute ni montants mensuels dans son stockage persistant.
- `kyoto-thread.js` garde un seul état par navigateur pour ce trajet. `kyoto-day.js` relie l'appartement, le guidage du moteur existant, les deux choix et le bilan. `kyoto-math.js` recalcule chaque variante à partir des choix, sans cumul de tickets au retour. `kyoto-receipts.js` porte les prix et les périodes.
- Le stockage local du trajet comprend l'enveloppe en yens, la pause, le billet, le lieu et l'orientation. Ces valeurs ne figurent pas dans l'URL. « Effacer » supprime le trajet, le contexte Kyoto et le brouillon de l'onglet après confirmation. Sur un appareil partagé, utiliser cet effacement. Si le navigateur interdit le stockage, la reprise se limite à la page ouverte. Pas de synchronisation entre appareils ni de fusion de modifications simultanées dans plusieurs onglets.
- `kyoto-letter.js` prépare un brouillon modifiable dans la session de l'onglet. Après fermeture, le bilan peut régénérer la proposition. Les retouches personnelles ne sont pas garanties après fermeture. Aucun envoi automatique, aucun membre inventé, aucune mise en relation réelle testée.

## Chiffres et limites

Lire les [justificatifs](kyoto-justificatifs.md) pour les trois thés Ippodo, le bus municipal et les douze loyers d'enquête d'octobre 2023. Les loyers sont mensuels et servent à comparer des catégories de logements. L'appartement illustré n'a pas de loyer connu. Aucun revenu, repas, emploi ni budget mensuel complet n'est déduit.

Sans source terrain, les hypothèses sont le plafond modifiable de 1 200 ¥ à défaut de saisie, le réveil à 8 h 15, le rendez-vous à 9 h, la possibilité de rester dix minutes, cinq minutes de marche jusqu'au thé, dix de pause, quinze de bus ou trente à pied. L'attente réelle, le trafic et les détours libres ne sont pas mesurés. Les images IA et personnages sont fictifs. L'appartement est une scène illustrée interactive. La rue utilise le Cinéma 360° existant, avec arrêts et raccords parfois visibles en rotation. Choisir le transport simule son effet, sans trajet animé dans un véhicule.

Les [145 divergences de salaire](kyoto-145-salaires.md) restent à arbitrer. Les repères historiques hors de ce périmètre n'ont pas fait l'objet d'une nouvelle vérification générale.

## Contrôles à rejouer

Depuis la racine, Node pour les premières commandes, puis Python avec Playwright et Chromium, serveur local lancé. Définir éventuellement `WIGG_AXE` vers une copie locale d'axe-core et `WIGG_SHOTS` vers un dossier de captures existant.

```sh
node world/tools/test_kyoto_corpus.mjs --strict
node world/tools/test_match_phrases.mjs
node world/tools/test_life_query.mjs
python3 world/tools/test_match_kyoto.py
python3 world/tools/test_kyoto_thread.py
python3 world/tools/test_kyoto_thread_lite.py
python3 world/tools/test_kyoto_letter.py
python3 world/tools/test_boussole.py
python3 world/tools/test_guide_city.py
python3 world/tools/test_kyoto.py
python3 world/tools/test_load.py
```

Le [corpus documenté](kyoto-formulations.md) vérifie 30 questions éditoriales existantes dans chaque langue. Le jeu distinct de 30 profils par langue teste des projets formulés pour la validation. Aucun des deux ne mesure la compréhension de recherches spontanées d'utilisateurs.

## Résultats du 22 décembre 2026

Chromium a terminé la saisie, la visite, le bilan, la question, le miroir, la fermeture puis la réouverture et l'effacement en français tactile 390 × 844 et espagnol tactile 320 × 640 avec WebGL désactivé et mouvement réduit, puis en anglais 1 366 × 800 avec animations. Les trente états capturés sont passés sous axe-core pour les règles automatisées WCAG 2.0 et 2.1 A/AA. Cela ne vaut pas audit complet ni essai sur téléphone ou Chromebook physique. L'horloge et les montants ont passé 48 combinaisons. Les tests de la boussole, des fiches de ville, du salon de thé et du miroir restent au vert.

En ouverture directe locale, le test mobile léger sans thé ni bus obtient 8 h 50 et zéro dépense. Un passage avec cache initialement vide donne les mesures suivantes.

| Étape | Repère |
| --- | ---: |
| Interface de l'appartement visible après ouverture | 675 ms |
| Premier déplacement disponible après la sortie | 1 118 ms |
| Ressources cumulées dans l'appartement | 2,08 Mo |
| Au comptoir | 8,74 Mo |
| Au bilan | 15,86 Mo |

Somme des tailles de corps encodés via Resource Timing. Les entrées en cache peuvent compter plusieurs fois. Aucun appel de ressource externe pendant cette passe, hors consultation volontaire des justificatifs. Le poids complet reste élevé sur réseau mobile. Les temps proviennent d'un serveur local sans limitation de débit et varient avec la charge. L'accueil 390 pixels en mode léger a chargé 2,94 Mo de ressources décodées et initialisé son globe en 671 ms dans la mesure séparée de `test_load.py`.

## Arbitrages à proposer au fondateur

Aucun retrait appliqué. Trois simplifications possibles après observation des usages.

1. Regrouper les accès au calculateur historique et au séjour de repérage sous le bilan de Kyoto, en gardant leurs URL.
2. Mutualiser la fiche de dégustation libre et le sélecteur de thé de la matinée pour éviter deux présentations des mêmes tarifs.
3. Regrouper les accès à la recherche de ville qui se répètent entre l'accueil et les menus, tout en conservant la recherche directe d'une destination.

La branche de code `codex/kyoto-fil-engine` dérive de `codex/boussole-engine` à la révision `fa66ff1`. Les photographies Reality en attente de vérification restent exclues de la copie GitHub. Le pilote de travail local `codex/kyoto-fil` dérive de `5faa229`. Ne pas pousser ce dernier dans le dépôt public. Aucun changement de production.
