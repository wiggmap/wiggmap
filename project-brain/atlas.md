# Atlas · première livraison isolée

Base 1e5c693. L’inventaire Git couvre 2 055 fichiers, 950 HTML et 348 commits accessibles toutes branches comprises. sprint-home-redesign et sprint-home-redesign-prototypes ajoutent respectivement un et quatre fichiers depuis leur ancêtre commun avec main. Le tunnel de sprint-home-tunnel est déjà intégré. Conserver les prototypes comme références, sans reprendre leur navigation.

## Diagnostic
- CLAUDE, architecture et AUDIT précèdent plusieurs livraisons. Les racines localisées existent, les anciennes restent servies selon les règles Netlify. Les fiches statiques ont remplacé le modèle unique pour la navigation. Garder les URL, métadonnées, captures newsletter et pages du sprint X en place pendant la comparaison des accueils.
- Trois tables de 161 pays. Les valeurs sont des chaînes avec des hypothèses différentes. Afficher les indications originales. Ne pas déduire une épargne nette de deux moyennes. Date Git distincte de la date des observations.
- Chroniques villes, 76 par langue. Quatre correspondances UAE par langue et quatre pages sans bloc standard nécessitent une adaptation locale. Régénérer uniquement le catalogue dérivé avec python atlas/index_cities.py. Aucun build au déploiement.
- Le globe déjà publié possède textures, recherche et couches. Conserver ce moteur et l’enrichir uniquement dans le parcours Atlas. Conserver une voie sans WebGL ni CDN.
- Le plan Z réduit distingue correctement compte Supabase et prototypes locaux. Le swipe utilise des profils fictifs. SUPABASE_SETUP.sql suppose des tables préexistantes, autorise SELECT général sur profiles, peut dériver le pseudo du courriel et ne garantit pas un vote unique. Le SQL versionné ne prouve pas les droits effectifs en production.

## Décisions
Le lieu précède le compte. Paysage plein écran, sérif pour le récit, sans sérif pour agir, vert clair pour la sélection. Les vues partagent langue et pays dans l’URL. Pas de migration. Tester /atlas.html avant toute substitution des quatre accueils. Les échanges privés restent entre les mains des participants.

Avant ouverture publique, tester sur une base isolée avec deux utilisateurs et un visiteur. Séparer profil privé et projection publique volontaire, vérifier les politiques par propriétaire sur tables et stockage, retrait du consentement, effacement, blocage réciproque, signalement, file de modération, limitation de débit et unicité de l’aide confirmée. Ne pas ouvrir les CV ou la messagerie avant ces contrôles.
