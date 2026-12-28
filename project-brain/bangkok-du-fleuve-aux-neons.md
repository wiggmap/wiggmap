# Bangkok · Du fleuve aux néons

Essai privé du 24 décembre 2026. La [boussole](boussole.md) reste prioritaire. La première version de [Premiers pas](premiers-pas.md) est restaurable sur `codex/entrees-vivantes` au commit `6bab427`. Ce nouvel essai concerne uniquement Bangkok. La branche locale `codex/bangkok-traversee` contient le montage. Sa sauvegarde GitHub `codex/bangkok-engine` garde uniquement le code et les références, avec la diffusion désactivée.

## Le choix de montage

On doit sentir qu’on traverse la ville. La descente de quatre secondes rejoint le Chao Phraya entre les tours. Wat Paknam reste à l’écran 2,6 secondes. Le motif de l’eau conduit à un bateau qui traverse le cadre. Un taxi jaune entre les tours répond à un autre taxi dans les embouteillages de Chinatown. La rue s’allume et un tuk-tuk bleu passe devant la caméra. Le toit d’un second tuk-tuk s’efface devant les étals. On se rapproche jusqu’au geste de la vendeuse qui tourne les brochettes.

Ces raccords associent neuf plans tournés séparément. Ils ne décrivent ni un itinéraire praticable ni la chronologie d’une journée réelle. Les tours sur le fleuve sont déjà filmées à la lumière du soir. Les lieux précis du canal, du boulevard et du gril ne sont pas établis. Aucun commerce ni passant n’est nommé. Le menu Étapes rejoint directement les plans, y compris à la fin. Les flèches gauche et droite changent de plan pendant la séance.

## Sources et projection

Les liens, auteurs et dates de publication Pexels sont dans `world/lib/voyage-reels.js` et dans Images et son. Vérifier la [licence](https://www.pexels.com/license/) et les [conditions](https://www.pexels.com/terms-of-service/) lors de toute nouvelle utilisation. Le dernier plan est explicitement légendé Bangkok sur Pexels. L’avant-dernier réunit le même gril et la même vendeuse d’après le montage des prises du même auteur et ses mots-clés. Les dates de tournage sont inconnues. L’examen des personnes reconnaissables, des enseignes, des autorisations de survol, de la sculpture et des droits commerciaux locaux reste ouvert avant diffusion publique. Conserver les médias, les vignettes et la bande-son en privé.

## Reproduction du montage

Les entrées contrôlées par empreinte se nomment <identifiant Pexels>.mp4. Utiliser les versions 1920 × 1080 sauf 34424654 en 1440 × 2560. Le fichier `world/tools/arrivals.json` fixe pour chaque prise la première image source, le nombre d’images de sortie, le pas d’échantillonnage, le cadrage et la couleur. La cadence de sortie est de 25 i/s. Selon la prise, la vitesse correspond environ à 83 %, 100 % ou 125 % de celle du tournage. Chaque coupe dispose d’une image clé. En portrait, les positions de cadrage successives de chaque séquence sont interpolées à intervalles réguliers. La planche des neuf vignettes est chargée à la demande.

La musique des 18 premières secondes est celle de Premiers pas. Une ambiance créée avec Sound, distincte du son des tournages, arrive à 7 s et prend le relais de la musique. Dans un répertoire privé vide, avec le pilote sur le port 3000 et les deux pistes WAV originales à 48 kHz, préparer le mix puis le film.

```sh
ffmpeg -v error -n -i "$MUSIQUE_18" -i "$AMBIANCE_23" \
  -filter_complex '[1:a]volume=12dB,afade=in:st=0:d=1.5,afade=out:st=21.8:d=1.2,adelay=7000:all=1[amb];[0:a][amb]amix=inputs=2:normalize=0:duration=longest[out]' \
  -map '[out]' -c:a pcm_s16le "$MIX"
python3 -B world/tools/arrival.py "$SORTIE" --orbit bangkok
python3 -B world/tools/arrival.py "$SORTIE" --assemble bangkok "$RUSHES" "$MIX"
```

Dans la copie de test uniquement, utiliser les sorties bangkok.mp4, bangkok-still.webp et bangkok-stops.webp dans `world/media/voyages`. Le serveur privé accepte les requêtes partielles. Les trois villes sont toujours soumises à la liste d’autorisation.

## Vérification

Les scripts `world/tools/test_voyage.py --full`, `world/tools/test_arrivals.py` et `world/tools/test_bangkok.py` utilisent Playwright et Chromium. Ajouter WIGG_SHOTS pour les captures et WIGG_AXE pour axe-core. La lecture complète a donné 750 images pour Bangkok, 6 perdues au cours d’un essai simultané avec la navigation par étapes. Le fichier mesure 12 378 851 octets. Les neuf accès, le retour depuis la fin, les flèches, les crédits et la relecture ont été testés sans WebGL en 1366 × 800 et en émulation tactile 390 × 844, 320 × 640 et 740 × 360. Aucun appareil Android, iOS ou Chromebook physique n’a été testé.
