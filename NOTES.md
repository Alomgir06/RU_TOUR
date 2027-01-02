# Notes: University of Rajshahi campus

Unofficial model, not made or endorsed by the university. This file says what is real and what is a guess.

## Map data

- Source: OpenStreetMap, © OpenStreetMap contributors, ODbL. One download of the whole campus, kept unchanged in `data/osm-campus.xml`.
- `scripts/convert-osm.mjs` turns it into `src/data/scene.json`: 1 unit = 1 m, axes are true east and north, origin 24.367725 N, 88.634766 E (middle of the road).
- Real, from the map: Paris Road (way 204839297), other roads, paths, building outlines, ponds, fields, two mapped walls, three gate positions, seat positions tagged as picnic sites, and the names.
- The map holds no individual trees here.

## Satellite data (`scripts/satellite.py`, results in `data/satellite`)

- Trees: Meta and World Resources Institute, 1 m Canopy Height, CC BY 4.0. About 3,200 crowns are real tree tops; the others fill the canopy the data shows, so their exact stems are guesses. About 23,500 trees stand in the model. Species away from Paris Road are guesses.
- Buildings the map lacks, and approximate heights: Google Open Buildings v3 and Temporal v1, CC BY 4.0. Their outlines are rougher than the mapped ones.
- Ground colour: contains modified Copernicus Sentinel data 2025.

## How long is Paris Road?

- The way named "Paris Road" is 516 m, from near Zuberi Bhaban to Shamsuzzoha Square.
- News reports give about 1 km, from Kazla Gate to Sher-e-Bangla Hall. The mapped roads support that route: way 204852238 (about 370 m) joins Kazla Gate to the west end, and ways 1559288473 and 326480304 continue east of the square. Those roads are included with avenue trees, but the distance counter covers only the 516 m that the map names.

## Names

- Kazla Gate: officially renamed Shaheed Sakib Anjum Gate by the 539th Syndicate (22 May 2025). The label uses Kazla Gate, the name in everyday use, at the project owner's request; the official name is in the note under the place button.
- The same meeting renamed Administration Building 1, the Senate Building and Jamal Nazrul Building (formerly Wazed Miah). Reported by The Daily Star Bangla, Prothom Alo, The Business Standard and others; read as search summaries because the news sites could not be opened from the build machine.
- Zuberi House, the Vice-Chancellor's residence and Administration Building 1 are unnamed in OSM. They were matched with the campus map "Map of university of rajshahi" on Wikimedia Commons. That map is a sketch, so the match is by order along the road, not by coordinates.

## Buildings

Outlines are always OSM. "Photo" means shaped by eye from published pictures; bay widths and heights in metres are still approximate.

| Building (OSM id) | Floors | Look |
|---|---|---|
| Administration Building 1 (553976136) | 3, photo | Photo: blue-grey walls, yellow bays, stepped tower |
| Central Library (553976145) | 4, OSM | Photo: white frame, brick with perforated strips, name in green on a white band. Entrance side is a guess |
| Senate Building (204839300) | 1, photo | Photo: cream walls, maroon canopy. Entrance side is a guess |
| Shahidullah (553976143) | 4, OSM | Photo: red concrete grid, mesh on the ground floor |
| Momtazuddin (553976144) | 4 from a photo; OSM says 3 | Photo: as above |
| Zuberi House (553499543, 553499545) | 3, photo | Photo: cream bands, dark red grid strips, royal palms |
| Central Mosque (204833652) | 1, photo | Stills of three videos: wide flat arches, sky-blue roof edge, dome on a stepped drum, upright fins on the domed part, free-standing minaret. Which wing carries the dome and where the minaret stands are estimates |
| Vice-Chancellor's residence (553499557) | Guess | Guess; no photo could be opened |
| Deans Complex, Siraji building (553976142, 1095670058) | 3 and 4, photo | Photo: grey-cream with perforated panels and canopy; violet-white galleries round two garden courts |
| Tagore building, Third Science (1095670059, 1095670066) | See OSM | Photo of the Tagore building; Third Science is a guess, no clear picture was found |
| First and Second Science (1095670064, 1095670065) | 3 and 4, photo | Photo: red columns, white perforated balustrades, steel cube on the lawn |
| Fourth Science (r7911373) | 4, OSM | Photo: ochre. The side of the canopy is a guess |
| Administration Building 2 (554378059) | 4, photo | Photo: cream frame, arched windows, navy rails; the bank's advertising boards are left out |
| Agriculture, IBA, Agrani Bank, sub post office | Photo or OSM | Broad form and colours from photos, details simplified |
| Auditorium (205107715) | Photo | Photo: red fins, boxed windows, arched gable, leaning buttresses |
| Gymnasium (554378066) | Photo | Photo: pilasters, rusty pitched roof; direction of the roof ridge and the small front porch are guesses |
| Medical centre and unit 2 | 1, photo | Photo: yellow, barrel vaults side by side |
| RU Model School, cafeteria | 1 and 5 floors, photo | Photo |
| Central Temple (1046815146) | 1, photo | Photo; which footprint it is was worked out from the GPS tags of four photos |
| Habibur Rahman, Madar Bux, Shah Makhdum, Ameer Ali, Tapashi Rabeya halls, RU School | Satellite, OSM or photo | Colours from photos, windows simplified |
| 20-storey academic building, Bijoy-71 Hall | Guess | Drawn as unfinished frames; how high they stand today is not known |
| Shaheed Minar (1096871575) | - | Photo: four blades, diamond frames, steps to the south, mural behind |
| Martyrs' Memorial Museum (1096871574) | - | Photo: pinkish brick, portico and name board; side of the portico is an estimate |
| Stadium (204840413) | - | Oval from OSM, pavilion from a photo |
| Swimming pool | - | Gallery from photos; the basin's place and size are guesses |
| Bidyarghya (1189562048) | - | Photo; portrait bust left out |
| Shamsuzzoha plaque, memorial wall at Zoha Hall, Intellectuals' memorial | - | Photo; portraits left out; the last two have approximate positions |
| Golden Jubilee Tower | - | Photo: pipes, gears and blue pool rebuilt piece by piece in simplified form; placed by the main gate as written accounts say, but one photo's GPS tag is about 150 m further north |
| Book sculpture, museum vehicle | - | Photo; exact positions unknown |
| Mass-killing site memorial (1117638178) | - | From written descriptions only; the site is the likely one |
| Water tank | - | Position from height data; usual form |
| Every other building | OSM where tagged, otherwise a guess from its area | Guess, in muted campus colours |
| Main gate nameplate | - | Photo; emblem left as a plain ring; exact spot between the two roads is a guess |
| Kazla Gate | - | Position from OSM; the shape is a guess |
| Shabash Bangladesh (553682530) | - | Photos and video stills: two figures with rifle and flag, plinth, side walls and steps, shaped by hand and still simpler than the original. Direction it faces, and the side with the royal palms, are guesses |
| Shamsuzzoha Square (281987736) | - | Ring road from OSM; walls, lawn and tomb from photos, simplified |

## Auditorium

Rebuilt from the project owner's two photos and seven Commons photos: gallery of leaning piers, deep beam with the name, window band, corrugated barrel roof, seven white bays between eight red fins. Footprint from Google Open Buildings; heights scaled from the photos. The east side is assumed to mirror the west side.

## Poshchim Para (western quarter)

- Halls, roads and ponds: mapped positions. Gates and fronts of Monnujan, Rokeya, Tapashi Rabeya, Khaleda Zia, Rahamatunnesa and July-36 halls: from still frames of YouTube videos. No photo was found of the Aparajita Hall gate, so that one is a plain type.
- Rokeya Hall's front is put on the east side because the drone picture shows the entrance block across the ends of the long wings, and the footprint has it there.
- Guesses: where each gate stands on its boundary, the line and kind of the walls between gates, wall colours in the shade, all carts, stalls, seats, poles and parked autos, and the trees that fill gaps along the two roads. The portrait panel at Rokeya Hall is left blank. The blue name board at the turn to Monnujan Hall is an added signpost, and the trees between the road and that hall are thinned so that it can be seen.

## Front of the university

- Highway, gates, main avenue and Zoha Square: mapped positions. Forms from video stills and photographs: name plate, sunburst grilles, stepped wings, forecourt with blue rail, IN and OUT piers with lantern caps; Kazla Gate without an overhead beam, with coconut palms behind it; Y-shaped lamps on the highway median; Zoha Square's wall, ring walk and beds; the memorial's steps, relief slab and marble band.
- Binodpur Gate: only a dark still of red iron leaves was found. Piers and wall are the plain campus type.
- Footbridge at Binodpur: white steel with star lattice, from stills; its exact place is estimated.
- Martyred Intellectuals' Memorial: heads and the raised hand are plain masses, no likeness.
- Bus yard: open ground east of Administration Building 1, sheds and transport office are mapped. The double row beside the building, the shed and buses under trees are seen in aerial stills. 46 buses are parked, in line with the 40 to 45 the project owner gave; how they are split over the rows is estimated.
- Mango orchard: the area is mapped as trees and named by the project owner; single trees are estimated.
- Traffic: one-way lanes, invented vehicles, no company names.

## Inner roads

- Course of the roads: mapped. Look of the edges (worn asphalt, dust, fallen leaves, brick drains, wide trees leaning over the road): from video stills of the campus.
- Trees already in the satellite canopy data near a road are shown as wide rain-tree types; gaps along the roads are filled. Species, single positions and sizes beside the inner roads are estimated.
- Bridge between the Second and Third Science buildings beside Aynal Tea Store: named by the project owner. It is not on the map and no photo was found. Its place follows the tea stall and the line of the lake; the channel, the railings and all sizes are estimated.

## Play

- Figure choice, footballs, cats, gate guards and the play card are invented for fun. The card says that it is not a real ID and carries no university name or emblem.

## Counter

- "Now" and "Visits" come from a small Cloudflare Worker (`server/`). A build without `VITE_LIVE` sends nothing and shows no numbers.

## Shops

- Names on signs belong to shops that OpenStreetMap names at that place (Kazla, main gate, Binodpur). Every other sign states only a trade ("Pharmacy", "Photocopy") and its shop is typical.
- Which mapped building along the highway has shop fronts, open or closed shutters, goods, sellers and customers: estimated. Poribohon Market's outline is mapped, the rows inside are typical. Small shops near the halls are typical and their places estimated.

## Interiors

- Library, auditorium, cafeteria, central mosque, a classroom, a hall corridor with a room, and a university bus. Colours, materials and furniture come from video stills and photographs; sizes and arrangement are estimated.
- One classroom stands for all academic buildings and one corridor for all halls; the list says so.
- Other buildings cannot be entered.

## Also on campus

- Railway line and station position from OSM; platform, building and train are typical forms.
- Tea stalls: the names are real, taken from news and social pages; positions are near the place each source mentions, and the look is a guess.
- Not placed, because no position was found: fire station, press club, Tukitaki Chattar, Amtala.

## Paris Road

- Species: Gagan Shirish, *Albizia richardiana*, planted in the mid-1960s according to news reports.
- Read off photos and video stills: low-forking trunks, layered crowns, limewashed bases with a red band, kerb and red footpath on the north side, dusty south edge with tall poles, second footpath and brick wall further south, cycle rickshaws and green battery autos, cool-white lamps at night.
- Guesses: position, size and number of every tree, lamp, bush and bin; carriageway width (about 6.6 m); benches on the south side; the south wall's exact line; all planting away from the road.

## Reference pictures

Looked at only, none copied into the project: about 170 Wikimedia Commons photos (first set: Paris Road by day and night, the buildings above, Iblish Chattar, the main gate; second set: the rest of the campus) and still frames from about 13 YouTube videos of the campus. The videos themselves could not be played; only their published still frames were seen.

## Assets and licences

- Models, textures and icon: generated by code in this project.
- Font: Hind Siliguri, SIL Open Font License 1.1. Library: Three.js, MIT. Build tool: Vite, MIT.

## Checks

- `npm run check`: trees, lamps, benches and walls against roads, paths, buildings and water; collision.
- `npm test`: real keyboard, mouse and touch input in headless Chromium, desktop and phone size.
- `scripts/every-place.mjs`: a picture from every entry of the place list, looked through by eye.
- `npm run shots`: refreshes `screenshots/`.
- Not measured: frame rate on a real phone. The test machine has no graphics card. The page starts with the full picture; below 27 fps it leaves out shadows and far detail step by step, but keeps the resolution. The menu has a button for a sharp, light or automatic picture.

## Fields, courts and the hall road (December 2026)

- Shabash Bangladesh field: outline mapped. Worn patches, football, seated spectators, the "ru.ac.bd" letters on a pebble-dash base and the tall trees along the gate road follow video stills (YouTube 4d0sseaolHw, QRzE86lcrQ4, nkXNMZcR98k). The letters' exact spot, the position of the goals and the species of the trees are estimates. Trees by the gate road keep the positions of the canopy data; close neighbours were thinned.
- Habibur Rahman field: outline mapped. Sandy margins and cricket follow stills of a night match there (tZXILBVoS30); the place of the strip and the paths are estimates.
- Badminton courts at Deans Complex, the mango orchard, Poribohon market, and the Third and Fourth Science buildings come from a former student's description, the one by the Siraji building from news reports. Size and markings are standard; exact spots are estimates, the most open level place near by.
- The earth road past the mulberry garden and the sugarcane beside the road to the mass-grave memorial come from the same description; plot outlines are estimates.
- Roadside trees are now only added where the canopy data shows trees near by, so open stretches stay open.
- Players, spectators and all other people are invented.

## Entrances and people (December 2026)

- Entrances (`src/world/porches.js`) shaped by eye from published pictures: Agriculture, Deans Complex, First, Second and Fourth Science, IBA, Madar Bux, Shah Makhdum, Ameer Ali, Rajshahi University School (Wikimedia Commons), Abdul Latif Hall (YouTube CneDyDH3q-M), the board at Second Science (YouTube 07TxPLxyAL0). Sizes in metres are estimates, and the entrance stands on the side nearest a road. IBA's deep portico is cut short because the mapped road passes right in front of it.
- No usable picture of the gate was found for Habibur Rahman, Ziaur Rahman, Matihar, Sher-e-Bangla, Zoha, Suhrawardy and Bijoy-24 halls, the international dormitory, Third Science, Siraji, Tagore, Geology and the model school: they have the usual campus porch with their own name; colours of these porches are estimates.
- The portrait mosaic beside Sher-e-Bangla Hall is left out, as no real person is modelled.
- People (`src/world/figure.js`) are invented: heads, hands and clothes are generated, faces and cloth are painted by code. The detailed figures are used within 15 m.
- Walkers, bicycles and rickshaws step aside for one another and for the visitor; the visitor slides round people and vehicles. If the way stays blocked for about a second the visitor may pass, so nobody gets stuck.

## Campus life (January 2027)

- Everything here is a game with invented people: the evening groups, the proctor's round, dining room, canteen, hall room, bus ride and selfie. Seats, menus, rooms and courtyard are typical, not copies of one hall.
- The bus (`src/bus.js`) drives its whole round, can be stopped anywhere and is seen from above, from the road or from the seat. Prices of tea and meals are approximate.
- The proctor's team only runs, whistles and asks for the ID card. Nobody is hit.
- The blast (`src/boom.js`, fire and smoke in `src/blast.js`) is a game scene: everybody leaves first (people nearby are cleared too), the visitor stands at a safe distance, and the building is put back with a button or after 26 seconds. Only the buildings in the list at the top of the file can be picked; memorials, places of worship, halls, homes, schools and the medical centre are not in it, and nobody fires from beside a memorial. The sound is computed in `blast()` in `src/sound.js`.
- Meeting friends (`src/mates.js`, `server/adda/`): a room has a five-letter code and at most eight people. Name, figure and position go to the others in the room and nowhere else; nothing is stored. There are ready-made sentences only, no free chat. The room has one fixed meeting place, which anyone in it can change. After meeting, friends walk together: whoever moves goes ahead and the others keep beside, also into rooms, onto seats and into the bus.
