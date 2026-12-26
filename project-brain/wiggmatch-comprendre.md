# WiggMatch comprend les phrases du quotidien

Travail de Claude sur `wiggmap-next`, 26 décembre 2026. La [boussole](boussole.md) reste prioritaire.

- **Compris en FR, EN et ES :** soleil, chaleur, peur du froid, vie ou loyer pas cher, revenu mensuel, métiers courants, ouverture d’une activité, sécurité, enfants, proximité.
- **Négations :** « pas cher », « pas loin » ou « je ne suis pas bien ici » ne refusent plus la suite de la phrase.
- **Envies à ajouter :** huit choix en mots simples quand la phrase ne suffit pas, puis après chaque résultat.
- **Kyoto :** proposée si elle est citée ou si aucun critère ne s’y oppose.

## Limites affichées au visiteur

- Aucune heure d’ensoleillement sourcée. Repère utilisé : mois le plus froid ≥ 10 °C et jour d’hiver ≥ 9 h.
- Aucun loyer sourcé pour les 76 villes. Comparaison des niveaux de prix nationaux.
- Le métier cherche une mention du secteur dans le guide du pays. Aucune promesse d’emploi.
- Le revenu ne sert ni de budget ni de plafond. Il est converti en pouvoir d’achat national, à revenu conservé.

Tests : `node world/tools/test_everyday_phrases.mjs`, puis les tests WiggMatch existants.
