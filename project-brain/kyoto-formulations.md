# WiggMatch · 90 formulations issues des Chroniques

**Ce que mesure ce second essai.** Une personne qui écrit « Faut-il parler portugais pour vivre à Lisbonne ? » donne-t-elle son niveau de portugais ? Une question sur les arts traditionnels japonais suffit-elle à conclure qu’elle parle japonais ? Le test cherche ces déductions abusives avant tout classement. Le [premier jeu de tests](../world/tools/test_match_phrases.mjs) couvre séparément les préférences formulées à la première personne, les budgets et les refus.

Les 90 phrases sont des questions éditoriales de WiggMap déjà présentes dans [les Chroniques à la révision 1e5c693](https://github.com/wiggmap/wiggmap/tree/1e5c693aad2ed3a80625c85e2e98364c081c35cd/chronicles). Les 30 fichiers HTML concernés sont identiques à cette révision et à `fa66ff1`. Elles ne proviennent d’aucun journal de recherches de visiteurs. Les trois versions linguistiques partagent des thèmes traduits. On compte 30 formulations distinctes par langue, sans conclure qu’il s’agit de 90 intentions indépendantes.

## Provenance exacte

[Le script](../world/tools/test_kyoto_corpus.mjs) lit les questions visibles des éléments HTML `summary` à partir des fichiers du dépôt, sans importer les réponses ni leurs chiffres. Chaque élément est numéroté à partir de 1. Les chemins ci-dessous sont relatifs à `chronicles/`. Chaque nom est suivi de `-fr.html`, `-en.html` ou `-es.html`.

| N° dans chaque langue | Source | N° de question |
| --- | --- | --- |
| 1–4 | `villes/chronicle-kyoto-japan` | 1 à 4 |
| 5–9 | `villes/chronicle-bangkok-thailand` | 1 à 5 |
| 10–12 | `villes/chronicle-lisbonne-portugal` | 1, 3, 4 |
| 13–14 | `villes/chronicle-paris-france` | 1, 3 |
| 15–16 | `villes/chronicle-tokyo-japan` | 2, 4 |
| 17 | `villes/chronicle-rio-bresil` | 3 |
| 18 | `villes/chronicle-sydney-australia` | 3 |
| 19 | `villes/chronicle-toronto-canada` | 3 |
| 20–25 | `chronicle-elever-enfants-2026`, `chronicle-raise-children-2026`, `chronicle-criar-hijos-2026` selon la langue | 1 à 6 |
| 26–30 | `digital-nomads-2026` | 1 à 5 |

Depuis la racine, lancer `node world/tools/test_kyoto_corpus.mjs --details --strict`. Les détails donnent le numéro, la langue, le fichier, la ligne, le rang dans la FAQ, la décision et la phrase. Le script contrôle le nombre de questions, leur unicité et l’empreinte des phrases retenues. Il utilise `readLife` et `queryIssue` avec le catalogue des villes et la devise initiale EUR. Une alerte signale la possibilité de classer sur ce seul texte. L’option stricte fait échouer le contrôle s’il reste une alerte.

## Résultat initial du 22 décembre 2026

| Langue | Précisions demandées | Classements à examiner | N° des cas signalés |
| --- | ---: | ---: | --- |
| Français | 18 | 12 | 3, 7, 11, 14, 17, 21, 23, 25, 27, 28, 29, 30 |
| Anglais | 18 | 12 | 3, 8, 11, 14, 17, 20, 21, 25, 27, 28, 29, 30 |
| Espagnol | 22 | 8 | 11, 14, 17, 21, 25, 27, 29, 30 |

Ces **32 alertes sur 90** ont motivé un traitement spécifique. Outre les langues, le moteur pouvait prendre une demande de visa pour un objectif de télétravail, confondre l’assurance avec les soins ou réduire la gratuité de l’école à un critère d’éducation. Les questions 28 et 30 ont un sens géographique réel. Un classement mondial qui ignore la contrainte européenne pourrait pourtant induire en erreur. Il paraît préférable de préciser le périmètre et le budget.

La mesure porte sur l’abstention. Demander une précision ne garantit ni la compréhension du projet ni une réponse documentaire. Pour juger la pertinence des recommandations, il faudra aussi des recherches spontanées de personnes volontaires, recueillies avec leur accord et sans identifiants.

## Après correction

Nouvelle exécution stricte sur les mêmes empreintes. **30 demandes de précision sur 30 par langue, aucune autorisation de classement sur la seule FAQ.** Les 90 décisions identifient le motif `question`. Le jeu distinct de 90 formulations de test personnelles conserve ses résultats attendus, avec 14 clarifications en français, 15 en anglais et 15 en espagnol. Ce deuxième contrôle vérifie que le moteur sait encore avancer quand il dispose d’un critère exploitable.
