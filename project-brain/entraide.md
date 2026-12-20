# Connect · S’entraider avant le départ

## Décision de produit

Le premier parcours Chromium sur ordinateur et téléphone plaçait la connexion avant une première interaction utile. Les trajets miroirs invitaient le visiteur à ouvrir deux navigateurs. La refonte donne un usage immédiat à quelqu’un qui vient seul, en conservant la distinction entre la ville du quotidien et le pays des démarches.

## Parcours à essayer

1. Ouvrir `/world/?lang=fr&view=community&id=lisbon`. La lettre propose une question de la rédaction qui dépend du lieu et du jour. Parcourir les douze questions et passer en portugais, copier une phrase ou la transformer en brouillon. Les versions française, anglaise, espagnole, portugaise, japonaise, allemande et italienne sont écrites à l’avance. Les textes des personnes ne sont jamais traduits automatiquement. Faire relire les formulations par des locuteurs natifs avant diffusion.
2. Essayer `/world/?lang=es&view=community&id=kyoto&topic=transport`. Le paramètre `topic` sélectionne une question et ouvre un brouillon. Les sujets reconnus sont `housing`, `transport`, `care`, `culture`, `work`, `school`, `paper`, `budget`, `walk`, `hours`, `night` et `language`.
3. Préparer une offre, son besoin, sa situation et une langue d’échange. Sans compte, le texte est modifiable et copiable. Il disparaît en quittant la page. La publication auprès des membres demande une action distincte. L’association des quatre critères demande un consentement supplémentaire. Les retirer laisse le texte à relire et à modifier.
4. Dans le pilote, choisir « Aide réciproque » pour croiser besoin et offre dans les deux sens, ou « Même projet » pour un besoin et une situation identiques. Ces recherches exigent le même lieu et la même langue. Elles portent sur les publications indexées avec accord. Le serveur reçoit les critères de recherche sans les publier. Les autres filtres couvrent les journaux, les échanges de savoirs, ses propres publications et les questions sans aide confirmée par l’auteur. La sélection précède la pagination par douze. Les réponses et offres sont déclaratives, sans validation indépendante.
5. Ouvrir `/world/?lang=fr&view=connect&id=kyoto`. La réglette associe deux horloges pour demain dans la ville de départ. Chaque colonne représente trente minutes écoulées. Les fuseaux IANA du navigateur déterminent les dates, les heures et la longueur de la journée. Le vert indique la plage hypothétique de 8 h à 21 h dans les deux villes. Aucun agenda personnel n’est consulté. Cette projection reste accessible sans trajet activé. Un raccourci rejoint la communauté de la destination.

## Montre-moi ton mardi

L’entrée `/world/?lang=fr&view=community&id=kyoto&topic=tuesday` ouvre la lecture. Le lien figure sous le nom de la ville dans Connect. Dans la visite immersive, l’action rejoint ce même carnet. Kyoto et Rio offrent un chemin de retour direct vers la visite. Le catalogue accepte aussi les autres destinations urbaines. Depuis un pays, choisir d’abord une ville.

### Un moment, plusieurs voix

Le premier audit visuel faisait apparaître une feuille à remplir, avant toute possibilité de se représenter les journées des autres. Choisir maintenant le matin, la pause ou le retour. Kyoto, Rio et Bangkok disposent de trois illustrations IA distinctes et de questions locales. Les images sont éditoriales et indépendantes du contenu des membres. Ailleurs, le carnet garde l’illustration de la destination.

- En visiteur, choisir un moment puis « Préparer ma question ». Le formulaire de la table locale reprend une question de la rédaction que l’on peut modifier et copier. La préparation n’envoie rien. Le retour aux récits conserve le brouillon dans cette page. En l’absence de récit visible, aucun témoignage ni compteur de membres ne remplit l’espace.
- Avec une session adulte, la lecture montre le dernier récit approuvé d’un autre membre, s’il en existe. Chaque changement de moment souligne la scène correspondante. Dès que la page de récits contient deux auteurs distincts, « Croiser les récits » affiche le même moment chez chacun d’eux. Le choix d’un extrait ouvre l’ensemble du récit et ses commandes de sécurité. Les moments ne sont ni simultanés ni datés. L’auteur peut autoriser les invitations, sans que cela dispense ensuite d’un accord bilatéral.
- Le passage d’une voix à une autre s’appuie sur la page du pilote déjà chargée, dans la limite de douze récits visibles. Le choix de l’auteur et les extraits ne vont ni dans un lien ni dans le stockage local. Les récits sous pseudonyme décrivent des souvenirs individuels. La résidence n’est pas vérifiée. Le rafraîchissement tente de garder le même récit s’il reste visible. Une décision de modération ou un blocage prend effet à la prochaine réponse du serveur.

### Expérience et consentement

- Raconter trois scènes de mémoire, le matin, la pause et le retour. Chaque entrée comprend un rythme et un récit de 8 à 180 caractères. Le texte reste dans cet onglet jusqu’à une action explicite. Quitter la vue efface le brouillon. Copier le texte et télécharger le carnet HTML sont possibles sans compte. Le fichier contient le texte brut mis en page, sans script, image distante ni auteur ajouté. Le presse-papiers et le fichier restent sous le contrôle de l’utilisateur.
- La lecture des récits des autres membres et le dépôt au pilote demandent une session adulte. L’inscription ne transmet pas le brouillon. La première case consent à la lecture par l’opérateur puis à la visibilité auprès des membres sous pseudonyme après modération. La deuxième, facultative, autorise les demandes de dialogue. Même dans ce cas, chaque demande nécessite une acceptation avant l’envoi de messages.
- Le bouton « Copier le lien vers ce carnet » fournit l’adresse de lecture d’une ville sans texte ni identifiant de membre. La session du destinataire détermine ce qu’il peut lire. Aucun envoi externe. Un récit remis au pilote reste visible de son auteur avec son état de modération. Il peut être retiré à tout moment. Une nouvelle soumission exige de retirer le récit précédent dans la même ville. La limite est de douze récits par compte, toutes villes confondues.
- Le pilote ne demande pas le GPS, la date du récit, une adresse, un horaire ni une pièce jointe. La table `walk` stocke l’auteur, la ville choisie, les trois textes et rythmes, la langue d’interface, le choix relatif aux invitations et l’état. Le serveur refuse les champs supplémentaires dans le récit et ses étapes, les chiffres et les liens les plus courants. Le texte libre peut néanmoins permettre une réidentification. La relecture humaine est impérative. Les récits restent des expériences personnelles. Ni la résidence ni les faits ne sont certifiés. Les autres fonctionnalités ont leurs propres horodatages.

### Modération des récits

Le pilote ajoute la table au prochain démarrage avec `--community-db`. L’API renvoie le carnet seulement si un membre le demande pour une ville. La lecture des autres auteurs exclut les contenus en attente, refusés ou signalés, les comptes suspendus et les blocages dans les deux sens. La sélection précède la pagination par douze. Le visiteur sans compte ne reçoit aucun récit.

La file de modération et les décisions sont réservées à la console de l’opérateur. Utiliser uniquement une base de test autorisée et remplacer `ID` par l’identifiant du récit dans la file.

```sh
python3 pilot/community.py ../private-test/community.sqlite3 queue
python3 pilot/community.py ../private-test/community.sqlite3 approve-walk ID
python3 pilot/community.py ../private-test/community.sqlite3 decline-walk ID
```

Vérifier les trois textes et le pseudonyme. Refuser toute localisation précise, école, nom de tiers, habitude identifiable, horaire, date, contact, lien, publicité ou incitation à une rencontre non consentie. Examiner la sécurité des personnes citées. Un signalement retire le récit de la lecture des autres membres dès la prochaine requête et le remet dans la file. Il bloque également l’auteur pour la personne ayant signalé. Un blocage interrompt les échanges comme dans le reste du pilote. Une suspension impose une nouvelle décision avant réapparition des récits. Le retrait par l’auteur ou l’effacement du compte supprime le récit. Fermer les nouvelles demandes laisse les conversations existantes en place. Les copies déjà effectuées ne sont pas révocables.

### Vérifications du carnet

`python3 pilot/test_tuesday.py -v` utilise uniquement des bases temporaires et des comptes jetables. Trois scénarios contrôlent la minimisation, les droits de publication et de retrait, les frontières entre villes, le signalement, la suspension, le blocage et le double accord avant dialogue. Le scénario Chromium relie le brouillon privé, l’export hors ligne, l’inscription, l’accord de publication, la validation en console, la lecture dans une autre session, l’invitation, le signalement et l’effacement. Un premier essai a montré que la vérification de session faisait perdre le carnet à la connexion. La requête de vérification inclut désormais cette vue lorsqu’elle est active. Les quatre tests ont ensuite réussi ensemble.

Les captures ont été examinées sur ordinateur, tablette et téléphone. Les sept états initiaux en français, anglais et espagnol, de 320 à 1 440 pixels, n’ont produit aucune violation automatisée axe-core WCAG A/AA 2.0 et 2.1. Une deuxième passe Chromium sur le brouillon, le consentement, le récit en attente et la lecture par un autre membre n’a relevé aucune violation automatique sur ces quatre écrans. Les essais ne couvrent pas les lecteurs d’écran ni les navigateurs mobiles physiques. Aucune activité communautaire n’est inventée pour remplir la vue de lecture.

### Contrôles de la lecture par moment

Le parcours étendu de `pilot/test_tuesday.py` vérifie le passage d’une question au brouillon privé sans publication, le filtrage avant modération, la lecture croisée après approbation, la stabilité de l’auteur choisi, le texte traité littéralement et l’absence de pseudonyme dans l’adresse et le stockage Web. Les quatre tests du carnet, puis les quatorze tests des suites `test_community`, `test_exchanges` et `test_postcards`, ont réussi sur des bases temporaires isolées. Aucune inscription dans la base de prévisualisation.

Sur Chromium, les vues d’entrée, de lecture et d’écriture sans compte ont été inspectées à 1 440, 390, 820 et 320 px en français, espagnol et anglais. Aucun débordement horizontal ni violation axe-core WCAG A/AA 2.0 ou 2.1 relevé sur ces douze états. La variable facultative `AXE_JS` permet de répéter le contrôle avec une copie locale du script. Les deux vues de lecture connectées, extraits croisés et récit complet à 360 px, sont également passées sans violation détectée.

## Courrier de terrain

Les essais à Kyoto sur ordinateur et Lisbonne sur téléphone montraient une limite de la première carte. Elle aidait à poser une question, mais une personne connaissant le lieu devait rejoindre le pilote pour répondre sur le site. Le courrier de terrain permet de solliciter une connaissance sans attendre qu’une communauté locale se forme.

Ouvrir `/world/?lang=fr&view=community&id=kyoto&topic=work`, puis « Demander à quelqu’un sur place ». La question affichée amorce une lettre. Choisir jusqu’à trois sujets, puis la langue des questions parmi sept. Seuls des énoncés éditoriaux prédéfinis sont proposés. Aucune identité ni activité fictive n’est ajoutée.

### Deux circuits à tester séparément

1. « Lien sans compte » prépare une adresse que le visiteur copie lui-même. Exemple testable dans une autre fenêtre, `/world/?lang=fr&view=community&id=kyoto#field-ask=ja.work.walk.housing`. Le lien transporte seulement le lieu, les langues et les clés de questions. Son destinataire peut changer la langue des questions, rédiger et copier sa réponse. Ce parcours n’envoie ni demande ni réponse à l’API du pilote. Le destinataire choisit son canal de retour. Le lien est réutilisable et ne contient aucun secret.
2. Après connexion au pilote, ouvrir « Recevoir une réponse ici ». Accepter la conservation, créer le lien et le copier immédiatement. L’ouvrir dans un autre profil de navigateur autorisé à voir le pilote. Une personne peut répondre une seule fois après consentement, sans créer de compte. Au moins une réponse est nécessaire, chaque réponse est limitée à 240 caractères. De retour côté auteur, actualiser le courrier du même lieu. La réponse est traitée comme un récit personnel non vérifié. La traduction automatique des réponses est exclue.

Le produit n’envoie aucun courriel, SMS ou message externe. Une invitation privée expire 48 heures après sa création. L’acte de consulter ne la consomme pas. Toute personne ayant le lien peut répondre en premier. L’identité et la présence locale ne sont pas attestées. Le lien ne donne aucun droit de lire la réponse ou d’accéder au compte créateur. L’auteur peut supprimer la lettre et invalider le lien à tout moment. La personne qui a répondu reçoit un autre lien, réservé au retrait. Ce dernier efface la lettre entière après confirmation. Les copies déjà effectuées restent hors de contrôle.

### Stockage et droits du courrier

Le serveur crée la table SQLite `postcard` au démarrage du pilote. Une base antérieure doit avoir été ouverte par cette version avant d’utiliser sa file de modération. L’interface de courrier individuel est activée seulement lorsque le serveur fournit le champ `cards` au membre. Les clients précédents ignorent ce champ. Aucun service supplémentaire n’est requis.

- Les deux secrets sont générés avec `secrets.token_urlsafe(32)`. Seules leurs empreintes sont stockées côté serveur. Les codes passent par le fragment du lien puis par le corps d’une requête JSON sur la même origine. Le navigateur remplace l’adresse courante dès l’ouverture. Aucun secret n’est écrit dans le stockage local par cette fonctionnalité. Prudence avec les historiques synchronisés et le presse-papiers de l’appareil.
- L’ouverture renvoie les seules clés des questions et l’échéance. Le serveur vérifie le lieu et l’expiration puis invalide l’invitation au moment de la remise. Le courrier reste séparé du fil, des messages privés ordinaires et des propositions d’entraide. Dix lettres en cours au maximum par auteur, tous lieux confondus.
- Le texte est lisible par l’opérateur du pilote. Si la personne qui répond est connectée, le serveur conserve son identifiant interne pour appliquer les blocages et l’effacement. Il n’affiche pas son pseudonyme au créateur. Un visiteur déconnecté n’est pas identifiable par le mécanisme de blocage. Supprimer un compte supprime par cascade les lettres qui lui sont liées.
- Le créateur peut masquer et signaler une réponse. Une lettre signalée est visible dans la file de modération jusqu’à suppression ou expiration. La commande `python3 pilot/community.py ../private-test/community.sqlite3 discard-card ID` supprime une lettre signalée après revue. Le service refuse l’accès aux lettres expirées. Le nettoyage physique de la table intervient à la prochaine requête communautaire ou opération de modération. Un serveur inactif ne purge pas tout seul ses fichiers. Un traitement planifié indépendant sera nécessaire avant ouverture publique.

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

Les tests utilisent des comptes jetables, des bases temporaires et des ports éphémères. Les suites couvrent les sessions, l’accord bilatéral, le blocage, la modération, les données invalides, l’annulation de transaction, les filtres par lieu et langue, la pagination, l’effacement, les brouillons, la déconnexion entre onglets et le retrait des critères. Le parcours presse-papiers dépend des permissions du navigateur et propose une sélection manuelle en cas de refus.

Les treize tests existants et trois nouveaux tests de droits, d’expiration et de modération du courrier ont réussi ensemble. Le parcours Chromium supplémentaire de `pilot/test_postcards.py` a été vérifié séparément avec deux profils. Il couvre la génération de liens, le parcours sans API, le consentement, la réponse unique, l’isolation du fil, l’affichage du texte littéral, le refus de réutilisation et le retrait. Le bureau de composition a été inspecté à 320, 820 et 1 380 pixels, le destinataire à 360 pixels. La première passe a fait ressortir un contraste insuffisant au survol d’un sujet et un aperçu placé trop bas sur mobile. Les deux points ont été corrigés. La seconde passe axe-core WCAG 2.0 et 2.1 A/AA sur la carte, le bureau, l’invitation, la réponse et le reçu n’a détecté aucune violation.

Vérifications visuelles Chromium sur des vues de 320 à 1 440 pixels. Le contrôle automatisé axe-core des critères WCAG 2.0 et 2.1 A/AA n’a relevé aucune violation sur les six écrans invités testés, dont deux pour les trajets. La navigation au clavier a également vérifié le changement de date Paris–Kyoto sur la réglette. Ces contrôles ne couvrent pas les lecteurs d’écran, les appareils physiques ni l’ensemble des états après connexion.
