# Kyoto · Portraits en mouvement

Les trois passants partagent `world/lib/cinema-head.js`. Chaque tête tourne comme un seul volume. Des sections horizontales définissent la mâchoire, les pommettes, le nez et le crâne. Le cou, les oreilles et le chignon ont leurs propres surfaces. Le rendu Canvas conserve la surface la plus proche sur chaque rayon. Les paupières se ferment sur le visage en mouvement.

Les textures proviennent des illustrations générées de `rider.webp` et `friends.webp`. La vue de face fixe les traits. Le profil fournit les tempes et les oreilles. Les cheveux des deux hommes vus de dos sont extrapolés du profil. Les proportions restent artistiques et la projection locale est orthographique. La passante porte désormais un chemisier volumique texturé. Les manches suivent les articulations et les mains gardent des vues distinctes au guidon.

Avec le serveur local lancé, exécuter `python world/tools/test_cinema_head.py`. Chromium vérifie 361 orientations par personne à une distance simulée de 1,5 m, la jonction à ±180° et les clignements. Le contrôle visuel des raccords du cou et des cols reste nécessaire.
