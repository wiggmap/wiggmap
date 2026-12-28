# Livraison du 27 décembre 2026 — P0 clarté

Base : release/wiggmap-2026-12-26, commit 5b485a9c; déploiement Netlify de référence 6b30226929aa07f286126521 (upload API). L'empreinte pack de référence 37198146275101a32039bec2a613a9e716f734de1bc596c9c3f8195ad62aea99 a été reproduite localement. Nouvelle empreinte a791d1f13fa749257dc44dac64855b01a47c7850ca84e3877dfce8437a5aad4c. 3798 fichiers dans les deux builds, aucun fichier supprimé/ajouté ; 12 fichiers JS/CSS modifiés uniquement. Les données, archives, chroniques, pages pays et médias restent byte-identiques. Aucun média interdit réactivé.

Changements : découverte ville directe, villes avant simulations, survol géographique facultatif (77 villes munies de terrain et maillage), arrivée sur la fiche, simulation et parcours illustré explicitement séparés. Comparaison rapide de 6 critères, portée et sources explicites, archives datées non vérifiées et états manquants, outils avancés conservés. Gouvernance et six rôles définis dans constitution.md.

Contrôles effectués : `git diff --check`, syntaxe JS et Python, test Node test_immersion.mjs, comparaison SHA-256 de l'inventaire des deux builds, revue indépendante statique des données/UX. Les tests Playwright sont adaptés mais non exécutés dans cet environnement (binaire Chromium absent). Ne pas publier en production tant que le parcours réel et le comparateur n'ont pas été vérifiés dans une preview. Vérifier FR/EN/ES, mobile et bureau, liens anciens, retour/skip, et les champs inconnus.

Retour : conserver la publication Netlify du 26/12 et la branche release d'origine. Ne pas fusionner main sans analyse du différentiel de la branche de release ; ce changement part d'une publication manuelle et conserver la provenance est impératif.
