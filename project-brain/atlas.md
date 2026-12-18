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

## Vérification de la tranche

Depuis la racine, servir les fichiers sur le port 3000. Avec Playwright Python et Chromium installés, lancer `python atlas/test_atlas.py`. Le test bloque les requêtes externes et vérifie aussi les chemins des guides et images. Les dépendances de test ne sont pas nécessaires sur Netlify.

- /atlas.html?lang=fr puis Porto, Portugal, fiche, quatre chroniques et comparaison préremplie.
- /fr/globe.html?atlas=1&focus=japan puis sélection d’un territoire et ouverture du panneau. Tester sans unpkg pour le repli. La carte ne couvre pas tous les petits territoires. La recherche de l’accueil reste exhaustive.
- /atlas.html?lang=fr&country=japan&view=connect puis exporter une carte sans données sensibles, inverser le trajet et importer le fichier. Les cartes JSON sont lisibles par leur détenteur, sans chiffrement ni vérification d’identité. Les langues sont des codes déclaratifs et les métiers comparés à libellé identique. Aucun stockage du formulaire dans la base.

Les expériences suivantes restent à livrer progressivement. Commencer par une communauté pilote privée avec modération, puis un simulateur par ville fondé sur des postes de dépenses comparables et datés. Faire dépendre WiggLife et WiggMatch de ce socle. Le catalogue des villes peut aussi alimenter un parcours de jeu et des lectures géographiques. Le recrutement nécessite un consentement distinct avec durée de conservation des CV.

Retour arrière par retrait des commits Atlas dans l’ordre inverse. Aucun changement de schéma ni migration à annuler.
