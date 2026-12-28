# Fenêtres sur Kyoto et Rio

Relevé documentaire du 20 décembre 2026. Deux villes pilotes. Les références et les conditions des éditeurs peuvent évoluer. Ce relevé guide les choix techniques et ne vaut pas autorisation de réutilisation.

## Une heure à partager

La fenêtre associe l’heure locale à une illustration WiggMap explicitement fixe. Le prochain lever ou coucher du soleil apparaît dans deux fuseaux horaires, avec leurs dates civiles respectives. Un coucher à Rio peut tomber le lendemain chez le lecteur. `rhythm.js` fournit le calcul solaire approximatif à partir des coordonnées de la ville. Relief, nuages, immeubles et visibilité depuis la caméra restent inconnus. Le fuseau de l’appareil et son horloge déterminent l’heure chez soi. Aucune géolocalisation.

Le fichier `.ics` se construit dans le navigateur. Il réserve quinze minutes en UTC, en mode privé et disponible, et contient le lien de la page caméra, sans alarme ni participant. L’import reste volontaire. Un calendrier synchronisé peut transmettre le rendez-vous à son propre fournisseur.

## Sources consultées

Les 14 URL distinctes proposées par la fenêtre, variantes linguistiques comprises, ont répondu en HTTP 200 au contrôle des pages et de leurs titres. Aucun test de disponibilité continue, de latence ou d’authenticité des images. Les pages peuvent demander JavaScript, des cookies ou un consentement et rester dans la langue locale. L’ouverture du panneau ne contacte aucun de ces services. Chaque lien externe ouvre un nouvel onglet sans référent et sans accès à la fenêtre d’origine.

### Kyoto

- La [carte de Kyoto Travel](https://global.kyoto.travel/en/comfort/) distingue prévisions d’affluence et caméras. Dans Gion / Kiyomizu, elle référence notamment Hanamikoji et Kiyomizusaka. Les cinq couleurs mesurent une prévision. L’état présent de chaque rue reste à vérifier chez l’éditeur. Le lecteur vidéo n’a pas été validé. La [rubrique Copyright](https://kyoto.travel/en/privacy-policy/) interdit la réutilisation sans autorisation des images et textes de Kyoto Travel. Aucun droit distinct de rediffusion des caméras identifié.
- Les [prévisions de la JMA](https://www.jma.go.jp/bosai/forecast/#lang=en&area_type=offices&area_code=260000) concernent la préfecture. Le [bureau de Kyoto](https://www.data.jma.go.jp/kyoto/), le [référentiel géographique](https://www.jma.go.jp/bosai/common/const/area.json) et le [bulletin](https://www.jma.go.jp/bosai/forecast/data/forecast/260000.json) permettent de recouper le code `260000`. Aucun chiffre n’est extrapolé pour une rue.
- [Bus et métro municipaux](https://www2.city.kyoto.lg.jp/kotsu/webguide/en/), [photographies UNESCO](https://whc.unesco.org/en/list/688/gallery/) et [monuments de l’ancienne Kyoto](https://whc.unesco.org/fr/list/688/). Le périmètre patrimonial dépasse la ville.

### Rio de Janeiro

- [EarthCam](https://www.earthcam.com/world/brazil/riodejaneiro/) identifie sa caméra comme Copacabana South. L’entreprise prévoit une [procédure de licence](https://www.earthcam.com/company/mediapriorityaccess/). Pour Ipanema, le lien ouvre l’[album documentaire de Riotur](https://www.flickr.com/photos/riotur/albums/72157632922584936) référencé depuis le [site touristique municipal](https://www.riotur.rio/en/). Aucune caméra d’Ipanema suffisamment documentée pour être proposée. SkylineWebcams a renvoyé 403 lors du contrôle. Rio ao Vivo présentait un projet avec des liens vers un contact.
- [Prévision et radar du centre opérationnel municipal](https://cor.rio/previsao-do-tempo/), qui relaie Alerta Rio. Les accès directs à Alerta Rio et à INMET ont échoué pendant le contrôle. [Réseau et trajets MetrôRio](https://www.metrorio.com.br/), [paysages culturels UNESCO](https://whc.unesco.org/fr/list/1100/).

## Options techniques examinées

| Solution | Conditions et décision |
| --- | --- |
| [Windy Webcams](https://account.windy.com/agreements/windy-webcams-api-terms-of-use) | Clé à protéger côté serveur, URL fournies par le service, image liée ou lecteur autorisé, attribution visible avec liens vers Windy et l’ajout de caméra. Pas de redistribution indépendante ni de captures dérivées. L’offre gratuite exclut un accès réservé aux seuls clients payants. Une caméra dite active peut avoir une image vieille de plusieurs heures. La [documentation](https://api.windy.com/webcams/docs) et la [grille tarifaire](https://api.windy.com/webcams/pricing) indiquaient des durées de validité gratuites différentes, dix et quinze minutes. À clarifier avec le fournisseur avant intégration. |
| [Mapillary](https://www.mapillary.com/terms?locale=en_US) | Imagerie de rue datée, [accès par jeton](https://www.mapillary.com/developer/api-documentation). Vérifier les §§ 11 et 12, le logo et les liens requis, l’usage commercial envisagé et la licence de chaque lot. CC BY-SA par défaut, exceptions dont CC BY-NC-SA. Conserver les floutages et exclure toute identification de personnes ou de véhicules. |
| [CesiumJS](https://raw.githubusercontent.com/CesiumGS/cesium/main/LICENSE.md) | Bibliothèque Apache 2.0. Préserver la licence, les mentions applicables et signaler les modifications. Les images et terrains ont leurs propres droits. Les [conditions d’ion](https://cesium.com/legal/terms-of-service/) et le [plan Community](https://cesium.com/platform/cesium-ion/pricing/) ne permettent pas de présumer un usage commercial gratuit en production. Une expérimentation avec des fonds autonomes reste possible. |
| [Overture Maps](https://docs.overturemaps.org/attribution/) | Préparer des extraits bornés hors ligne avec version, thèmes, sources et attribution. ODbL pour Base, Buildings, Divisions et Transportation. Vérifier les contributeurs de Places, notamment CDLA Permissive 2.0, et les licences hétérogènes des adresses. Séparer les bases aux obligations différentes. |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | Données ODbL, attribution visible, lien de licence et partage à l’identique des bases dérivées lorsque applicable. La [politique des tuiles](https://operations.osmfoundation.org/policies/tiles/) impose notamment un référent valide depuis un navigateur, le respect du cache et interdit le préchargement massif et hors ligne. Préférer des extraits hébergés par WiggMap au branchement direct du serveur public. |

Aucun compte fournisseur, abonnement, jeton, SDK tiers ou changement de politique de sécurité requis ici. Avant toute intégration d’un lecteur, vérifier par écrit les usages, territoires, conditions commerciales, conservation et crédits, puis revoir consentement, confidentialité et politique de sécurité des contenus.

## Recontrôler

- Servir le dépôt à `http://localhost:3000/` et lancer `python world/tools/test_city_window.py` avec Chromium et Playwright Python. Les options `--axe chemin/axe.js` et `--shots chemin/dossier` ajoutent un contrôle automatisé WCAG et des captures.
- Le test importe le module dans le navigateur avec le catalogue réel. Il isole la fenêtre de son bouton d’entrée. Six cas couvrent Kyoto et Rio, en français sur ordinateur, anglais sur tablette et espagnol sur mobile. L’horloge de test traverse le Nouvel An entre Paris et Kyoto. Les assertions portent sur les horaires et les deux choix, le fichier téléchargé, les liens, l’absence de requête distante, la largeur et la fermeture par Échap.
- Avant chaque diffusion, ouvrir les cinq destinations externes de chaque ville, contrôler la localisation et les langues, réexaminer les licences. Ne mettre à jour `checked` dans `world/lib/window-city.js` qu’après ce contrôle. Si une source disparaît, retirer le lien et laisser les fonctionnalités locales disponibles.
