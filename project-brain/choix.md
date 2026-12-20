# Deux décisions de départ

## Quels compromis accepter ?

Dans `/world/?view=match&lang=fr`, WiggMatch propose une ville de départ modifiable. Paris est un réglage initial, aucune géolocalisation n’est demandée. La langue initiale est celle de l’interface.

1. Choisir le projet, le foyer et la ville de départ. Le changement de projet ou de foyer rétablit les priorités proposées. « Mes priorités » permet de les remplacer.
2. « Changer de pays », le périmètre administratif, la présence obligatoire d’un secteur et les appels imposés agissent avant le tri. Les pays autorisés sont déclarés par le visiteur. Une mention du métier dans un guide national ne prouve ni recrutement ni droit au travail.
3. Chaque critère actif reçoit une réponse positive, négative ou inconnue. Au niveau de priorité le plus élevé, on compare le nombre de réponses positives, puis le plus petit nombre de réponses négatives. On ne passe au niveau suivant qu’en cas d’égalité. La distance à vol d’oiseau départage les résultats à égalité. Les niveaux de priorité sont ordinaux. Il n’y a aucune note sur cent.
4. « Tous les critères confirmés » exige des réponses positives pour chaque critère actif. Les pistes à un seul compromis ont exactement un désaccord identifié et **aucune inconnue**. Chaque filtre indique sa population. Il ne modifie aucun droit ni aucune préférence.
5. Ouvrir la fiche, vivre une journée, confronter le calendrier à celui du foyer ou comparer les deux scénarios dans WiggLife. On peut aussi comparer n’importe quelle autre piste avec le premier résultat du classement non filtré par compromis.

Les normales mensuelles sont celles d’une station NOAA proche, sur 1991–2020. Le graphique indique les mois dont la moyenne est dans la plage demandée. Les langues sont officielles ou de fait à l’échelle nationale. Les critères de santé et d’éducation décrivent les dépenses du pays. Les seuils restent des conventions modifiables en désactivant chaque critère. Le détail donne le seuil et la source. « Pourquoi ces villes ? » donne accès aux références du catalogue.

Le panier indicatif reprend les niveaux de prix nationaux WDI 2024. On divise la PPA des ménages par le taux officiel de change avant de rapporter les deux pays. Ce repère ne prévoit aucun prix local. Deux villes d’un même pays ont le même niveau national par construction. Aucun chiffre issu de cette approximation ne devient automatiquement un loyer dans WiggLife.

## Puis-je attendre ma première paie ?

Dans `/world/?view=compare&lang=fr&id=paris&to=kyoto`, le budget commun s’applique aux deux hypothèses. « Adapter » remplace les postes choisis pour un seul lieu. La hausse des coûts est appliquée une fois à la somme mensuelle. Le délai ne concerne que la section « Ma réserve dans le temps ». Un premier emploi plus tardif signifie des mois sans revenu principal, sans rappel de salaire. Les revenus secondaires nets continuent. L’outil d’estimation d’une offre fonctionne dès que le loyer et l’épargne cible sont fournis, même sans montant de salaire.

- **Réserve à la fin du mois i** = réserve initiale − installation + i × solde mensuel à plein revenu − min(i, délai) × revenu principal net.
- **Réserve minimale** = montant qui ramène à zéro le point bas théorique en partant sans épargne. Le mois zéro comprend déjà l’installation.
- **Délai supportable** = dernier délai entier de l’horizon qui évite tout solde négatif. On vérifie les extrémités de chaque segment. Sans réserve ou montant d’installation explicitement renseigné, cette réponse est masquée.
- **Revenu principal net à négocier** = [installation + durée × (dépenses après hausse + épargne cible − revenus secondaires nets)] / mois payés, arrondi au centime supérieur et borné à zéro. L’avance minimale à constituer couvre les frais de départ et les mois précédant la première paie. Aucun salaire ne résout un manque de trésorerie antérieur à sa perception.

Le modèle suppose une seule devise et des flux mensuels constants. Il ignore les dates exactes de versement, les dépôts récupérables, les intérêts et les variations futures de change. Les cases vides sont exclues et signalées. Lorsqu’un indice Eurostat manque, le calcul garde le montant commun et le précise. Le seuil obtenu est personnel, il ne renseigne ni sur les salaires offerts ni sur le loyer d’un quartier.

Le navigateur conserve les montants en mémoire vive. Le téléchargement explicite du dossier local en clair inclut le délai. Un ancien dossier sans délai s’ouvre avec zéro mois d’attente. L’import rejette un délai négatif, fractionnaire ou supérieur à l’horizon. L’effacement des montants supprime également le budget de WiggMatch. Aucun nouveau service ni suivi externe.

## Vérification

Depuis la racine avec le serveur local sur le port 3000, exécuter `python world/tools/test_choices.py`. Cette suite inspecte l’ordre des préférences, l’absence de faux compromis, le revenu brut, les charges, le délai de paie, l’inversion pour négocier une offre, la confidentialité et le passage de WiggMatch à WiggLife dans les trois langues. Elle vérifie les bornes du délai dans 80 configurations contre un parcours exhaustif des soldes mensuels. Les valeurs d’essai sont synthétiques et ne décrivent aucune ville.

L’audit initial sur navigateur montrait une note de 100 ambiguë et un long formulaire avant tout résultat sur téléphone. Le contrôle visuel après modification porte sur Chromium en 1 440, 820, 390 et 320 pixels. Les contrôles automatisés d’accessibilité portent sur les états affichés de WiggMatch et la projection WiggLife. Ils ne remplacent pas un essai au lecteur d’écran ni un test sur téléphone physique.

### Résultats de la passe locale

- `test_choices.py` a réussi ses deux tests, dont 80 contrôles du calcul de délai et les parcours français, anglais et espagnol.
- Axe, règles WCAG 2.0 et 2.1 A/AA, n’a relevé aucune violation sur les huit états inspectés (deux pages × quatre largeurs).
- Les six scénarios historiques ciblés de `test_world.py` ont réussi au premier passage. À la reprise pendant les modifications simultanées de l’accueil, les assertions des six parcours sont passées, avec deux échecs au contrôle final des requêtes HTTP pour `evening.js` absent sur l’accueil. Un essai isolé de transition vers les Chroniques a aussi échoué pendant ces modifications. La validation intégrée de l’accueil est à distinguer du test ciblé des outils de décision.
