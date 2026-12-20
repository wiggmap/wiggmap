# Connect · S’entraider avant le départ

## Décision de produit

Le premier parcours Chromium sur ordinateur et téléphone plaçait la connexion avant une première interaction utile. Les trajets miroirs invitaient le visiteur à ouvrir deux navigateurs. La refonte donne un usage immédiat à quelqu’un qui vient seul, en conservant la distinction entre la ville du quotidien et le pays des démarches.

## Parcours à essayer

1. Ouvrir `/world/?lang=fr&view=community&id=lisbon`. La lettre propose une question de la rédaction qui dépend du lieu et du jour. Parcourir les douze questions et passer en portugais, copier une phrase ou la transformer en brouillon. Les versions française, anglaise, espagnole, portugaise, japonaise, allemande et italienne sont écrites à l’avance. Les textes des personnes ne sont jamais traduits automatiquement. Faire relire les formulations par des locuteurs natifs avant diffusion.
2. Essayer `/world/?lang=es&view=community&id=kyoto&topic=transport`. Le paramètre `topic` sélectionne une question et ouvre un brouillon. Les sujets reconnus sont `housing`, `transport`, `care`, `culture`, `work`, `school`, `paper`, `budget`, `walk`, `hours`, `night` et `language`.
3. Préparer une offre, son besoin, sa situation et une langue d’échange. Sans compte, le texte est modifiable et copiable. Il disparaît en quittant la page. La publication auprès des membres demande une action distincte. L’association des quatre critères demande un consentement supplémentaire. Les retirer laisse le texte à relire et à modifier.
4. Dans le pilote, choisir « Aide réciproque » pour croiser besoin et offre dans les deux sens, ou « Même projet » pour un besoin et une situation identiques. Ces recherches exigent le même lieu et la même langue. Elles portent sur les publications indexées avec accord. Le serveur reçoit les critères de recherche sans les publier. Les autres filtres couvrent les journaux, les échanges de savoirs, ses propres publications et les questions sans aide confirmée par l’auteur. La sélection précède la pagination par douze. Les réponses et offres sont déclaratives, sans validation indépendante.
5. Ouvrir `/world/?lang=fr&view=connect&id=kyoto`. La réglette associe deux horloges pour demain dans la ville de départ. Chaque colonne représente trente minutes écoulées. Les fuseaux IANA du navigateur déterminent les dates, les heures et la longueur de la journée. Le vert indique la plage hypothétique de 8 h à 21 h dans les deux villes. Aucun agenda personnel n’est consulté. Cette projection reste accessible sans trajet activé. Un raccourci rejoint la communauté de la destination.

## Exploitation et confidentialité

Lancer depuis le dépôt avec Python et un répertoire privé hors racine web.

```sh
python3 pilot/server.py --port 3039 --community-db ../private-test/community.sqlite3
python3 pilot/community.py ../private-test/community.sqlite3 queue
```

Le serveur reconnaît l’option `--community-db`. L’interface d’écriture locale reste utilisable sans API. Le serveur de test Python crée au démarrage la table facultative `exchange_note` liée à `note` avec suppression en cascade. Les anciennes contributions gardent leur visibilité et leurs champs d’origine. Un serveur précédent ignore ces critères. Aucun déplacement de données de production, appel à Supabase ou changement de compte historique.

Les membres adultes du pilote peuvent lire les publications de chaque lieu. Les sessions communautaires expirent sous 24 h. Les contributions persistent jusqu’à suppression ou fin du pilote. Les trajets miroirs sont distincts et disparaissent sous 24 h ou au redémarrage. La messagerie privée exige l’accord des deux personnes. Le serveur peut lire les messages. Les blocages interrompent l’échange et les signalements peuvent être conservés pour décision de modération. La file et les décisions sont accessibles en ligne de commande. Les recherches excluent les auteurs suspendus et les blocages dans les deux sens. Le client transmet l’identifiant du compte affiché avec ses actions pour éviter l’envoi sous un autre compte après un changement de session dans un autre onglet.

### Effacement et consentement

- Le texte proposé pour publication est volontairement distinct des quatre critères. Décocher la case empêche la publication de la proposition. « Retirer les critères » permet de publier le texte seul. Le texte saisi à la main reste visible aux membres. L’action « Copier » dans l’atelier emporte explicitement la proposition détaillée dans le presse-papiers de l’appareil.
- Quitter la page fait perdre le brouillon. Une déconnexion communautaire reste possible même après épuisement du quota d’écriture. L’interface efface le fil et le brouillon des onglets communautaires connectés du même navigateur via `BroadcastChannel` lorsque disponible. Sans ce mécanisme, les vues déjà ouvertes peuvent rester affichées jusqu’à la prochaine requête.
- Supprimer le compte supprime aussi les contributions, les critères associés, les sessions de ce compte et les conversations. Si un message isolé pour modération perd son dernier signalement à cette occasion, la copie est supprimée. Les messages déjà recopiés ou affichés sur un autre appareil ne sont pas révocables.
- Quitter la vue des trajets miroirs laisse le trajet actif. Pour le retirer immédiatement, utiliser « Effacer mon trajet et mes échanges ». La déconnexion et la suppression du compte communautaire ne touchent pas cette session anonyme distincte.

Pilote réservé à un environnement fermé. Les limites comprennent l’âge autodéclaré, l’absence de récupération de compte et de chiffrement de bout en bout, le rafraîchissement manuel, les limites de débit en mémoire et la modération humaine en ligne de commande. Avant ouverture, définir les délais d’effacement et la gestion des signalements, garantir l’accès restreint au pilote, faire auditer l’identité, les permissions et le traitement des données, puis tester les restaurations et la charge.

## Vérifications

```sh
python3 -m unittest discover -s pilot -p 'test_*.py' -v
```

Les treize tests ont réussi ensemble. Ils utilisent des comptes jetables, des bases temporaires et des ports éphémères. Les suites couvrent les sessions, l’accord bilatéral, le blocage, la modération, les données invalides, l’annulation de transaction, les filtres par lieu et langue, la pagination, l’effacement, les brouillons, la déconnexion entre onglets et le retrait des critères. Le parcours presse-papiers dépend des permissions du navigateur et propose une sélection manuelle en cas de refus.

Vérifications visuelles Chromium sur des vues de 320 à 1 440 pixels. Le contrôle automatisé axe-core des critères WCAG 2.0 et 2.1 A/AA n’a relevé aucune violation sur les six écrans invités testés, dont deux pour les trajets. La navigation au clavier a également vérifié le changement de date Paris–Kyoto sur la réglette. Ces contrôles ne couvrent pas les lecteurs d’écran, les appareils physiques ni l’ensemble des états après connexion.
