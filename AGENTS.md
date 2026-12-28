# WiggMap — instructions communes aux agents

Lire en premier `project-brain/constitution.md` puis, selon le périmètre, `project-brain/boussole.md`, `project-brain/CLAUDE.md`, `project-brain/editorial.md` et `project-brain/verification.md`. Les anciens documents de travail éclairent l'historique mais ne remplacent pas les consignes actuelles du fondateur. Appliquer le rôle demandé (direction produit, données, éditorial, UX/DA, développement ou audit) et produire son livrable distinct. Ne pas s'auto-attribuer un rôle d'auditeur indépendant sur son propre code.

- Avant de modifier : identifier le besoin visiteur, la branche et le déploiement effectivement servi. Isoler des changements réversibles ; pas de nouvelles fonctionnalités sans valeur immédiate.
- Préserver les données sources, URL, trois langues et contenus. Pas de donnée inventée, ni de réintroduction d'une estimation bloquée dans `world/lib/review.json`. Toute valeur nouvelle : périmètre, période, unité, source et limites. Pas de correction massive sans validation explicite.
- Concevoir pour quelqu'un qui découvre WiggMap sur téléphone et ordinateur : choix de ville évident, chiffres compréhensibles, contenu culturel, comparaison lisible avant les paramètres avancés. Immersion facultative, clairement identifiée, accessible même sans vidéo ou WebGL.
- Tester au moins trois destinations, les langues FR/EN/ES, la navigation et les états manquants. Vérifier les fichiers réellement générés par `pack.py`, pas uniquement le code source. Respecter l'empreinte de release et les exclusions médias.
- Pas de nouvel engagement payant, changement de sécurité ou fournisseur, collecte de données ni fausse communauté. Ne publier que le périmètre testé et demandé. Ne présenter jamais une branche ou une preview comme la production.
- Consigner le travail, résultats de tests, limitations, commit et procédure de restauration. Garder la route de retour ; toute modification non validée reste clairement indiquée.
