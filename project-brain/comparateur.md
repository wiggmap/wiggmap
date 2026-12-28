# Comparer avant de remplir son budget

Point de départ local — [Kyoto et Rio](http://localhost:3000/world/?view=compare&lang=fr&id=kyoto&to=rio-de-janeiro). La comparaison démarre sur une question concrète. Combien coûtent vingt tickets achetés séparément dans chaque réseau ? On peut changer le nombre de tickets, consulter les règles tarifaires, proposer le montant dans le budget d’une seule ville puis modifier ou refuser ce montant. Aucun revenu ni coût personnel ne passe dans l’URL. Les hypothèses restent en mémoire, sauf export volontaire d'un dossier.

## Ce qui a changé

- Le calculateur et les simulations restent accessibles sous la comparaison. L’ancien écran commençait par un formulaire et affichait douze mois payés, tous en vert, même sans montant.
- Le solde mensuel sur les postes saisis exige un revenu, un loyer et, en mode brut, un taux de prélèvement. La trajectoire de réserve exige en plus un montant d’installation et une réserve de départ. Le zéro explicite est admis. Une valeur absente reste inconnue. Un lieu incomplet n’entre pas dans la courbe ni dans une recommandation comparative.
- Les quatre lectures ont des unités et périmètres différents. Aucune ne produit de note de qualité de vie. Un tarif ponctuel ne suffit pas à estimer une enveloppe de transport tout compris.
- La sélection initiale sans favoris privilégie Lisbonne, Kyoto et Rio. Si moins de deux lieux ont des tarifs documentés, la première ouverture privilégie le panier national lorsque la série est disponible. Les données manquantes sont signalées ou le mode indisponible est retiré.

## Tarifs publics relevés le 20 décembre 2026

| Lieu | Produit adulte unitaire | Source |
|---|---|---|
| Kyoto | 230 JPY, bus municipal en zone à tarif fixe, hors express touristique | [Guide officiel de Kyoto](https://kyoto.travel/en/getting-around/getting-around-kyoto-by-bus/) |
| Rio de Janeiro | 7,90 BRL, métro lignes 1, 2 et 4. Le tarif public du 12 avril 2026 est distinct du tarif homologué et du tarif social | [MetrôRio](https://www.metrorio.com.br/como-pagar/meios-e-tarifas) |
| Lisbonne | 1,90 EUR, Carris/Metro pendant 60 min, sans trajets consécutifs dans le métro. Le forfait Navegante municipal à 30 EUR coûte moins que 16 tickets si le périmètre couvre les trajets | [Metropolitano de Lisboa](https://www.metrolisboa.pt/en/buy/) |
| Paris | 2,55 EUR, billet Métro-Train-RER en Île-de-France hors aéroports | [Île-de-France Mobilités](https://www.iledefrance-mobilites.fr/titres-et-tarifs/detail/ticket-metro-train-rer) |

Multiplication du plein tarif par le nombre de billets choisi, de 1 à 80, hors support, réduction ou forfait. Ce sont des produits différents, sans équivalence de distance, de durée ou de couverture. Le choix de vingt tickets illustre le calcul et ne suppose aucun mode de vie. Conversion du total au [cours de référence de la BCE](https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist.xml) du 18 décembre 2026, vérifié aussi dans le [fichier quotidien](https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml). Division par le nombre d’unités locales par euro, multiplication par les unités de destination par euro et arrondi final au centième. Change indicatif hors frais. Changer la devise recalcule les repères et réinterprète les saisies existantes selon la convention du dossier. Un montant accepté devient une hypothèse manuelle, à réviser en cas de changement de devise ou de scénario.

## Autres repères

Le fichier local `world/data/evidence.json` fournit les séries et les liens vers leurs producteurs. Couverture de l’édition du 19 décembre 2026, sans extrapolation des absences.

- **Panier témoin**. 137 pays sur 160 disposent des deux séries Banque mondiale en 2024. Le niveau relatif est `PA.NUS.PRVT.PP / PA.NUS.FCRF` pour chaque pays. La comparaison multiplie 100 unités de la devise affichée par le rapport destination sur référence. Il s’agit du niveau général des prix de consommation des ménages et des institutions sans but lucratif à leur service, à l’échelle nationale. Deux villes d’un même pays ont donc le même indice. Aucun loyer, prix de quartier ou revenu nécessaire n’en est déduit.
- **Salaires**. 36 pays couverts par la moyenne annuelle OCDE en équivalent temps plein en 2024, dollars PPA constants de 2025, avant prélèvements. L’unité reste fixe, y compris si le budget est exprimé en euros. Aucune conversion en salaire net local.
- **Climat**. 68 séries locales NOAA 1991–2020. Les courbes de janvier à décembre partagent la même échelle verticale. Le mois sélectionné, la station et sa distance sont consultables. Il s’agit de moyennes historiques.

## Maintenance et limites

Dans `world/lib/fares.js`, vérifier les pages des opérateurs et les dates d’effet avant une diffusion. En cas de tarif ambigu, retirer le produit. Pour une nouvelle ville, renseigner l’identifiant du catalogue, le tarif public, la devise, le nom du produit, son périmètre traduit et le lien de première main. Ajouter le taux courant de la devise au même jour de référence que les autres taux. Mettre à jour la date de relevé commune après relecture de tous les produits, conserver les références déjà publiées dans l’historique puis mettre à jour les tests chiffrés. Une revue avant chaque changement annoncé et au moins trimestrielle est souhaitable. Les instantanés sont locaux et aucune requête tierce n’est nécessaire à l’affichage.

Le loyer, les frais d’installation, les prélèvements et les revenus personnels continuent d’être renseignés à la main. Le pilote ne dispose pas de séries de marché homogènes par taille, quartier, type de contrat et période. Les anciennes estimations non documentées n’alimentent aucun calcul.

## Vérification en navigateur

Serveur local sur le port 3000, Chromium et Playwright Python. Les commandes suivantes partent de la racine du dépôt. La variable optionnelle `AXE_JS` désigne une copie locale d’axe-core.

```sh
python world/tools/test_compare.py -v
python world/tools/test_choices.py -v
python world/tools/test_world.py -v World.test_inputs World.test_plan_file World.test_math World.test_two_bases
```

- Les trois nouveaux tests passent. Ils couvrent les projections vides, partielles et complètes, le traitement du zéro et du brut, le calcul des quatre tarifs, le passage par plusieurs devises, l’annulation ou la validation d’un montant municipal, la référence du panier, les valeurs manquantes, l’ajout et le retrait des lieux.
- Les contrôles automatisés axe-core WCAG 2.0 et 2.1 A/AA n’ont retourné aucune violation sur les quatre lectures testées en français à 1 366 px, anglais à 768 px et espagnol à 360 px. Cela ne remplace pas un test avec lecteur d’écran.
- Inspection visuelle avant et après à 1 366 et 390 px, puis à 320 px en espagnol. La grille de trois villes présentait un décalage sur mobile. Les trois lieux s’affichent désormais sur des lignes homogènes à ces largeurs.
- Les trois tests de `test_choices.py` et les quatre tests ciblés de `test_world.py` indiqués ci-dessus passent. Le téléphone et la tablette sont des formats simulés, sans mesure sur Chromebook physique.
