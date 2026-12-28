# Affiliation · contrôle du 20 décembre 2026

**Aucune radiation démontrée. L’admissibilité aux commissions reste inconnue pour les quatre marques.** Un serveur de redirection peut encore reconnaître une ancienne campagne après la fin d’un contrat. L’absence de vente ou de courriel de résiliation ne tranche pas non plus.

## Lecture des résultats

Les [quatre adresses du dépôt](AFFILIATE.md) ont été contrôlées sans identifiant de compte ni achat. Les requêtes directes aux liens de suivi peuvent avoir enregistré des clics techniques. Pas de relance automatique de ces requêtes, ni de publication d’identifiant de transaction, d’en-tête ou de cookie dans le dépôt.

| Programme | Observation réseau ponctuelle | Vérification encore nécessaire |
| --- | --- | --- |
| Airalo | En-têtes HTTP 302 → 302 → 301 → 200 sur Airalo. Identifiant de clic renseigné, source Impact, canal affiliate et campagne wiggmap. | Dans Impact, vérifier le contrat Airalo, les propriétés autorisées et les derniers événements attribués. |
| NordVPN | GET 302 vers visit.nordvpn.com avec identifiant de transaction, puis 302 et 200 sur nordvpn.com/special/ avec canal affiliate. Un simple contrôle HEAD de la première adresse ne révèle pas ce parcours. | Vérifier le statut du compte, de l’offre 15 et des statistiques pour cette campagne. |
| Wise | Redirection HTTP 302 vers Wise avec un identifiant partenaire, la source wiggmap et le canal affiliate. Champ clickref vide. La page d’arrivée renvoie un 403 Cloudflare depuis l’environnement de contrôle. | Contrôler le partenariat dans le portail de l’éditeur et vérifier l’arrivée dans un navigateur ordinaire. Le 403 seul n’indique aucune résiliation. |
| SafetyWing | L’URL directe avec referenceID répond 200 en HEAD. La réponse ne fournit aucun accusé d’attribution. | Comparer le lien fourni dans le portail Ambassador et vérifier le statut de la recommandation. |
| HousingAnywhere | Le guide pratique étudiant contenait trois boutons dont la cible était littéralement `[HOUSINGANY_LINK]`. Retirés des trois traductions de la branche. | Attendre une adresse réelle et un accord avant d’ajouter une offre. |

Le proxy du poste de contrôle a refusé la connexion HTTPS à wiggmap.com. Aucun constat de panne du site public ne peut en être déduit. L’inventaire ci-dessous est celui du code et du lecteur de prévisualisation. Aucun accès aux rapports de vente ou de paiement n’a été utilisé.

## Ce qu’affiche le produit

| Surface | Wise | SafetyWing | Airalo | NordVPN | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| 303 pages des 315 chroniques HTML | 321 | 321 | 312 | 309 | 1 263 |
| 18 pages des 315 chroniques du lecteur, six par langue | 18 | 18 | 9 | 6 | 51 |

Ces deux comptages portent sur les mêmes contenus dans deux modes de lecture. Les 1 212 liens de classe `aff-link` sont intégrés aux blocs génériques que le compilateur écarte déjà. L’écart n’est donc pas un indicateur de suppression de compte. Les 51 adresses restantes sont inchangées. Le compilateur conserve maintenant `rel="noopener noreferrer nofollow sponsored"`. Le lecteur annonce la possibilité d’une commission avant le texte et identifie chaque lien à l’écran et dans son nom accessible. Un article sans lien ne reçoit aucune bannière. Les chiffres commerciaux, tarifs, comparatifs de couverture et affirmations de supériorité des archives restent à vérifier individuellement.

## Contrôles de régression sans clic externe

À la racine du dépôt, `python world/tools/test_affiliations.py` vérifie les cibles exactes, attributs et volumes. `python world/tools/library.py` recompile les chroniques. Après toute modification du texte, contrôler les différences de l’index avec `python world/tools/verify_archive.py`. Avec le pilote sur le port 3000, `python world/tools/test_readers.py` ouvre les 795 textes dans Chromium et vérifie aussi la visibilité des mentions dans les trois langues.

## Décision de reprise

1. Relever pour chaque marque le contrat en vigueur, sa date, le site accepté, les pays et types d’utilisateurs éligibles, le lien recommandé et l’état du versement. Garder les justificatifs hors du dépôt. Un clic bloqué, automatisé ou dédupliqué peut être absent des rapports.
2. En cas de suspension confirmée, retirer uniquement le lien concerné, conserver le conseil indépendant et demander la réactivation via le canal officiel. Aucun achat d’essai, autoclic répété ou nouvel identifiant supposé.
3. Avant de réintroduire des placements, relire les garanties et exclusions, l’ancienneté des prix et les alternatives non rémunérées. Ne jamais intégrer la commission au calcul de WiggMatch ou de WiggLife. Évaluer les revenus dans les rapports agrégés des partenaires, sans ajouter de pixel aux parcours privés.
