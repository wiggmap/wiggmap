# Kyoto, le prix d’une pause thé

Les fiches de promenade donnent un repère de budget à partir de deux menus officiels consultés le **20 décembre 2026**. Les établissements existent à Kyoto. Les vitrines, le jardin et le canal du parcours sont imaginaires. Leur position dans le décor ne permet pas de retrouver ces établissements ni d’estimer la distance entre eux.

## Prix retenus

| Haltes | Source officielle | Sélection par personne |
| --- | --- | --- |
| `tea`, `door`, `curtain` | [Ippodo, boutique principale de Kyoto](https://www.ippodo-tea.co.jp/pages/store-kyoto), rubrique 売り場, liste テイクアウトメニュー | Un thé à emporter. Matcha (抹茶) 972 ¥, sencha (煎茶) 864 ¥ ou hōjicha (ほうじ茶) 756 ¥. |
| `water`, `garden` | [Murin-an Café](https://murin-an.jp/en/cafe/), rubrique « Murin-an Drink and Sweets set » | Une boisson et une douceur pour 1 200 ¥. Le matcha chaud de Fukujuen et le hōjicha figurent parmi les boissons proposées. **L’entrée du jardin s’ajoute à ce prix.** |

La carte d’Ippodo propose aussi d’autres thés. Les trois prix retenus concernent exclusivement la vente à emporter. Ils excluent les pâtisseries et le service en salle. Oimatsu, cité dans le récit sur les confiseries de Nishijin, est une maison distincte. De même, le café Murin-an et le jardin du Tōfuku-ji évoqué dans le récit sur le damier de mousse sont deux lieux différents.

## Calcul et vérification

`world/lib/kyoto-taste.js` multiplie le prix du choix commun par le nombre de personnes, de 1 à 4. Trois senchas reviennent à 2 592 ¥. Quatre formules à Murin-an reviennent à 4 800 ¥ avant les droits d’entrée. L’affichage suit la langue du lecteur, en yens, sans conversion. Il ne chiffre ni un panier mixte ni le coût complet de la visite.

Le calcul reste dans la fiche. Les liens directs, sans affiliation, ouvrent les pages des établissements. Le module n’envoie aucune commande et ne vérifie pas les disponibilités. La date affichée indique la dernière lecture du menu. Les prix peuvent évoluer. Pour les actualiser, relire la rubrique du service concerné et vérifier les suppléments avant de modifier le tarif et la date. Si les deux lectures ont lieu à des dates différentes, conserver une date par établissement.

Le contrôle isolé dans Chromium a couvert les cinq haltes et les quatre effectifs pour chaque thé en français, anglais et espagnol, ainsi que les limites du compteur. Les vérifications de largeur à 320, 390 et 540 pixels ont porté sur la fiche avec les styles de la promenade.
