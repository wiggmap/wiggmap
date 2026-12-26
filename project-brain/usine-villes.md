# La fabrique de villes

Objectif : toutes les villes de WiggMap avec leur mardi jouable, au niveau de Bangkok, Kyoto et Rio.
État à tout moment : `python3 world/tools/living-status.py --all`.

## Qui fait quoi
| Étape | Qui | Résultat |
|---|---|---|
| Cinq images par ville | Astra | un dossier `lisbon/` avec `home.png`, `street.png`, `river.png`, `market.png`, `night.png` |
| Boucles vidéo (facultatif) | Astra | mêmes noms en `.mp4`, 5 à 8 s |
| Relief, compression, import | Claude | `python3 world/tools/living-import.py lisbon dossier modele.onnx` |
| Chiffres vérifiés | Claude | `world/lib/<ville>-facts.js`, une source lue et datée par chiffre |
| Texte et décisions, en trois langues | Claude | `world/lib/living-<ville>.js` |
| Contrôle | Claude | `python3 world/tools/test_living_cities.py` |

Une ville entre sur le site seulement quand ses cinq images et ses chiffres sont là. Pas de version au rabais avec une seule photo.

## Les cinq moments
Les noms de fichiers ne changent pas, même si la scène change.
1. `home` : le matin, chez toi. Décision : habiter cher et près, ou moins cher et loin.
2. `street` : manger dehors ou chez soi. La personne qui te sert.
3. `river` : le trajet. Lent et beau, ou rapide.
4. `market` : fin de journée. Cuisiner pour quelqu'un, ou garder sa soirée.
5. `night` : une table, un inconnu, et la maison qui appelle.

## Consigne commune à coller avant chaque image
> Photorealistic cinematic still, 16:9, at least 1920 px wide, eye level, 28 mm lens, natural light, ordinary weekday, lived-in and slightly imperfect. Strong depth: one object very close at the bottom right, people or street in the middle, city far behind. The left third stays darker and calm, because text sits there. People seen from behind or from the side, never a recognisable face. No text, no readable signs, no logos, no brand, no flags, no famous person. No tourist cliché as the main subject: a monument may appear far away.

Pour une boucle vidéo, donner l'image à l'outil vidéo et ajouter :
> Locked camera, no zoom, no pan, no cut. Only small natural movement: steam, leaves, water, fabric, people walking slowly. First and last frame identical, 6 seconds, no sound.
La caméra doit rester immobile : le relief de l'image sert aussi à la vidéo.

## Première série : dix villes
L'ordre suit ce qu'un francophone qui cherche à partir regarde vraiment. À discuter librement.

### 1. Lisbonne (`lisbon`)
- home : small tiled kitchen in Graça, open window over terracotta roofs and the Tagus, espresso and toast on a worn wooden table, bottom right
- street : neighbourhood pastelaria counter, waiter from behind at the coffee machine, custard tarts under glass close to camera
- river : commuter ferry deck to Cacilhas at 8 am, wet railing in front, the bridge far away in mist
- market : small covered market, fishmonger weighing sardines from the side, lemons and coriander in the foreground
- night : steep cobbled lane, four people around a small table outside a tasca, warm doorway, tram lights far below

### 2. Porto (`porto`)
- home : tall narrow room, peeling shutters, granite balcony, river fog over the roofs, coffee pot close to camera
- street : old café with mirrors, baker setting down warm bread, marble table in the foreground
- river : metro crossing the upper deck of the iron bridge at dawn, river far below
- market : produce hall, woman tying a bunch of kale, chestnuts in the foreground
- night : riverside steps after rain, two people sharing a plate, reflections on the water

### 3. Barcelone (`barcelona`)
- home : Eixample flat, patterned cement floor tiles, plants on a narrow balcony, inner courtyard with laundry
- street : corner bar, cook sliding a tortilla on the counter, glass of orange juice close to camera
- river : bicycle lane along the sea at 8 am, handlebars in the foreground, towers far away
- market : neighbourhood market in Gràcia, tomatoes and peppers in front, seller from the side
- night : small square, neighbours on benches and folding chairs, string lights, children playing far behind

### 4. Valence (`valencia`)
- home : bright flat in Ruzafa, ceiling fan, oranges in a bowl close to camera, tiled balcony
- street : horchata and fartons on a pavement table, waiter from behind, awning shade
- river : cycling through the green riverbed park under old stone bridges, early light
- market : iron and glass market hall, rice sacks in the foreground, seller scooping beans
- night : outdoor table on a village-like street in Cabanyal, low tiled houses, paella pan on the table

### 5. Málaga (`malaga`)
- home : whitewashed room, shutters half closed, sea between two buildings, coffee glass close to camera
- street : churros counter in the morning, cook from the side, paper cone in the foreground
- river : seafront bus stop at 8 am, palm trees, port cranes far away
- market : market hall with a stained-glass wall, olives in barrels in front
- night : beach grill, sardines on sticks over embers in an old boat, people from behind

### 6. Bali, Canggu et Denpasar (`bali`)
- home : simple room opening on rice fields, mosquito net, papaya on a tray close to camera
- street : family warung, cook from behind at the wok, banana leaf plate in the foreground
- river : scooter handlebars in the foreground, narrow road between rice fields, morning traffic ahead
- market : morning market at first light, flower offerings in baskets close to camera, seller from the side
- night : beach at dusk, low wooden table, lantern, neighbours playing guitar, waves behind

### 7. Chiang Mai (`chiang-mai`)
- home : wooden house, ceiling fan, mountain behind the trees, coffee dripper close to camera
- street : khao soi stall, steam, cook from the side, bowl in the foreground
- river : red shared truck interior looking out the back, passengers from the side, moat and old wall behind
- market : evening market with herbs and northern sausages, seller fanning a grill
- night : temple lane at night, two plastic stools, tea glasses, one lamp

### 8. Medellín (`medellin`)
- home : brick flat on a slope, green valley and clouds, arepa and coffee close to camera
- street : corner bakery, warm cheese bread on the tray in front, baker from behind
- river : cable car cabin at 7 am, city below, passenger's shoulder in the foreground
- market : fruit stall with lulo, guava and passion fruit close to camera, seller cutting a fruit
- night : small park, dominoes on a table, people from behind, hillside lights

### 9. Montréal (`montreal`)
- home : brick flat, tall window with snow on an outside iron staircase, maple syrup jar and mug close to camera
- street : diner counter, cook at the griddle from behind, bagel plate in the foreground
- river : metro platform in winter coats, blue train arriving, wet boots, long perspective
- market : indoor farmers' market, squash and apples in front, seller in a wool hat from the side
- night : snowy residential street, lit porch, friends arriving with a pot, breath in the cold

### 10. Mexico (`mexico-city`)
- home : flat in Narvarte, terrazzo floor, jacaranda in the window, pan dulce close to camera
- street : tamales cart at dawn, steam, seller from behind, corn husks in the foreground
- river : metro carriage at 8 am, passengers from behind, orange light, long perspective
- market : market aisle, dried chillies and limes in front, woman pressing tortillas
- night : taqueria on the pavement, glowing grill, small stools, rain on the street

## Chiffres à trouver pour chaque ville
Loyer près et loin (même type de logement), prix d'un repas simple, ticket de transport, salaire moyen, condition de séjour, températures (déjà dans nos données). Une page lue et datée par chiffre. Sinon l'interface écrit « Hypothèse du scénario ».
