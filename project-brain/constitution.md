# WiggMap — Constitution de produit et protocole de travail

Décision du 27 décembre 2026. À lire avant toute intervention. Ce document complète [la boussole](boussole.md), [la vision](vision.md), [les règles techniques](CLAUDE.md), [la voix Wigg](editorial.md) et [le registre de vérification](verification.md) ; il ne remplace ni les sources ni leurs historiques. En cas de conflit, demander un arbitrage au responsable produit, sans supprimer ni publier une donnée non vérifiée.

## Notre mission

WiggMap est un atlas vivant : il aide toute personne, curieuse ou en projet de départ, à **explorer, comprendre et comparer le monde**, puis à ressentir et préparer sa vie dans un lieu. Pas besoin d'envisager une expatriation pour en tirer de la valeur. Un visiteur ordinaire doit comprendre sans tutoriel où il est, ce qu'il peut faire et ce qu'il apprend. Le lieu, les connaissances et les décisions utiles priment sur la démonstration technologique.

- Explorer : trouver un pays ou une ville en un geste, sur le globe ou par recherche.
- Comprendre : lire des chiffres utiles, leurs limites, un contexte culturel et un récit spécifique au lieu.
- Comparer : voir immédiatement 2–3 destinations et quelques critères de vie quotidienne cohérents, avant tout calcul avancé.
- Ressentir : explorer une scène ou un quartier lisible, découvrir une histoire, écouter ou naviguer à son rythme. Toujours distinguer document authentique et illustration générée ; pas de vidéo amateur imposée, pas de fausse visite à 360°, pas de scène présentée comme une observation réelle.
- Échanger/construire : garder le lieu et son contexte ; préparer une question et un départ sans simuler une communauté ou des services indisponibles.

## Organisation : six rôles, une direction

Le responsable produit est garant de la cohérence. Florent reste propriétaire de l'arbitrage stratégique et des décisions engageantes. Les rôles ci-dessous peuvent être des agents séparés ou des étapes distinctes d'une mission ; ils ne supposent ni installation ni automatisation active.

| Rôle | Mission | Livrable |
| --- | --- | --- |
| Direction produit | Choisir le problème visiteur, limiter le périmètre, gérer les dépendances et la priorité. | Brief, critères d'acceptation, décisions de fusion/retrait, backlog. |
| Données | Inventorier l'existant, recouper les références, signaler les inconnues, préserver les historiques. | Liste des champs avant/après, sources, dates, unités, périmètres et alertes. |
| Éditorial | Raconter la singularité du lieu et sa réalité quotidienne en FR/EN/ES, avec la voix Wigg. | Article ou fiche spécifique, anecdotes documentées, nuances et liens vers les données. |
| UX / DA | Concevoir le premier écran, la navigation et les états de repli avant la sophistication. | Parcours en 3 gestes maximum vers la réponse principale, mobile et ordinateur, captures. |
| Développement | Mettre en œuvre en HTML/CSS/JS vanilla et préserver les contrats, routes et données. | Branche/commit isolé, tests, procédure de build et restauration. |
| Audit indépendant | Relire sans complaisance l'usage, la fidélité des chiffres, l'accessibilité et le déploiement. | Régressions vérifiées, preuves, statut OK/bloqué, limites. Le développeur n'auto-valide pas sa propre refonte. |

## Contrat éditorial et données

Une fiche idéale répond aux questions : où est-ce, à quoi ressemble le quotidien, qu'y apprend-on, que coûte la vie, comment y travaille-t-on, quels sont les avantages/difficultés, qu'est-ce qui distingue ce lieu ? Prévoir identité, économie/emploi, salaire (et métiers lorsque disponible), loyers/courses/transports, santé, sécurité, climat, fiscalité/visas, culture et histoire, 5–10 anecdotes spécifiques sourcées à terme, nuances et liens. Cible indicative : 40–60 indicateurs pertinents lorsque les sources le permettent. La profondeur et la justesse priment sur un quota de champs ou de mots.

- Chaque chiffre porte période, unité, portée (ville/pays), définition et provenance ; écart brut/net, mensuel/annuel et nominal/PPA explicite. Pour une estimation : fourchette, hypothèses, date et confiance. Les visas et taxes exigent une source officielle actuelle.
- N'inventer ni prix, anecdotes, témoignages, membres ni note. En cas d'incertitude, écrire « non vérifié » ou ne rien calculer. Ne pas traiter des valeurs historiques comme des faits actuels. Présenter l'archive dans un contexte lisible (et permettre d'ouvrir le détail), sans réintroduire les salaires bloqués, notamment `world/lib/review.json`, ni convertir un salaire brut/PPA en salaire net local.
- Les fichiers originaux `data/countries*.json`, `data/details*/`, les chroniques et les archives sont à préserver ; toute migration ou correction massive demande l'accord explicite de Florent et un inventaire avant/après. Une valeur remplacée conserve un historique et sa raison. L'édition vérifiée doit être la couche affichée en premier ; une archive reste accessible et correctement étiquetée.
- Une traduction FR/EN/ES ne change pas les faits, les valeurs, ni leur portée. Une anecdote est un fait sourcé, pas une scène inventée ; les scènes illustratives et simulations sont signalées.

## Définition de « prêt à publier »

Une fonctionnalité est meilleure seulement si elle résout un besoin mesurable. Avant : écrire le scénario, la décision rendue possible et les critères de réussite. Après : présenter les changements et le test avant/après ; si rien ne s'améliore, ne pas déployer.

- Aucun lien public ancien cassé, langue ou contenu perdu, source effacée, réduction non justifiée d'une fiche. Les trois langues, le lien partagé, retour, rafraîchissement, favoris et passage ville/pays restent opérationnels. Les outils avancés peuvent passer au second plan sans disparaître.
- Test manuel visiteur : depuis l'accueil choisir une ville et l'ouvrir ; trouver ses chiffres et un contenu culturel ; entrer dans l'immersion et revenir à la fiche ; comparer 2–3 destinations et comprendre les unités sans remplir un formulaire. Aucun blocage vidéo, lecture ou téléchargement lourd imposé ; état clair si la ville n'a pas d'immersion.
- Tester au minimum les trois langues, 390/1366 px, mobile + desktop, clavier, reduced-motion et mode léger sans WebGL ; trois destinations représentatives (Lisbonne, Kyoto, Angola), un cas de donnée manquante, un lien historique. Vérifier l'absence de débordement horizontal et erreurs console, positions de défilement, et le comportement si images/réseau échouent.
- Les modules communautaires non disponibles en production statique restent des brouillons locaux identifiés comme tels. Pas de nouvel envoi de données, tracking, clé/API, installation payante ou changement de service sans décision explicite et vérification de confidentialité/licences.
- La branche `release/wiggmap-2026-12-26` publie `public/` via `python3 -B pack.py`, à partir d'une source Git figée puis transformée ; une modification de fichiers `world/` dans la branche release n'est pas forcément servie. Refaire le build de revue (`--review` selon pack.py), mettre à jour l'empreinte `release.sha256` uniquement après inspection, vérifier les pages générées et médias libres, produire un point de retour Git et Netlify. Ne pas neutraliser le contrôle d'empreinte ni l'exclusion des médias à droits incertains pour faire passer un build. Lors d'un upload Netlify, conserver la provenance exacte de l'artefact publié.
- Note de livraison courte, datée : ce que le visiteur peut faire, fichiers/commit, tests réellement exécutés, résultats, inconnues, points restant à valider et retour arrière. Une prévisualisation n'est pas une production ; tester la version publique après publication.

## Backlog de refonte (priorité à la valeur)

**P0 – Simplifier avant d'ajouter**
1. Dresser l'inventaire des URL, données et médias de la version servie et conserver une base de restauration. Interdire les nouvelles fonctions gratuites en complexité.
2. Première livraison : entrée directe ville (depuis la recherche/globe), film/immersion facultative et clairement étiquetée, retour sur la fiche. Réduire les distractions et les intitulés ambigus. Comparateur : sélection visible et comparaison visuelle de quelques indicateurs utiles d'abord ; détails de sources, budget, trajets et stress tests ensuite. Préserver les données existantes et ne pas afficher de prix inventés.
3. Vérifier la régression sur les pages publiques générées, y compris les routes de l'ancienne plateforme.

**P1 – Rétablir la profondeur**
4. Fiches modèles : Portugal (Lisbonne), Japon (Kyoto), France, Suisse, Géorgie et Thaïlande ; prioriser Portugal/Japon/Angola pour contrôler la couverture hétérogène. Restaurer les champs archivés seulement avec contexte, relire les données bloquées, concevoir un affichage utile même quand un chiffre manque. Commencer petit, puis valider le modèle.
5. Replacer en premier plan les Chroniques et les anecdotes authentiques ; elles ne doivent pas rester un onglet contenant seulement un lien. Pour la journée d'immersion, privilégier des scènes pratiques (matin, transport, travail, repas, soirée) avec contexte local particulier ; conserver les calculs horaires comme outil avancé.

**P2 – Cohérence transversale**
6. Revoir WiggMatch : résultat et logique des recommandations lisibles, contraintes décisives, couverture et inconnues signalées. Harmoniser WiggLife et les 60 premiers jours : un seul parcours budgétaire, mêmes lieux et hypothèses, pas de saisie répétée.
7. Mesurer la compréhension avec cinq personnes qui ne connaissent pas WiggMap. Leur demander de trouver une ville, de dire ce que compare le tableau et de citer un fait appris. Observer les échecs sans les guider ; ne pas inventer de statistiques d'usage.

**P3 – Étendre après validation**
8. Déployer la structure éditoriale pays et villes par lots revus (FR/EN/ES). Réviser les sources selon leur volatilité. N'ajouter de nouvelles immersions que si elles passent le même seuil de qualité, performance, droits et clarté.
9. Développer Connect avec de vrais volontaires, modération et sécurité ; aucune promesse de messagerie active si le serveur ne l'est pas. Retarder monétisation et services nouveaux tant que la valeur et la confiance de base ne sont pas démontrées.
