# Jubba Airways Game (v15)

3D flight simulator: Aden Adde International Airport, Mogadishu, all of Somalia and the whole world (100 cities with airports).
Prepared by **Sayid Omar**.

## Files
| File | What it does |
|---|---|
| `src/index.html` | Page, HUD, buttons, panels, styles |
| `src/app.js` | Main game: loading, controls (keyboard, round stick, yoke, arrows), switching aircraft, cameras, HUD, map, sound, voice callouts, landing report, cabin announcements |
| `src/physics.js` | Flight model (lift, drag, thrust, easy flying, taxiing, reverse, takeoff, landing, crashes) |
| `src/autopilot.js` | Autopilot and autothrottle |
| `src/aircraft.js` | Shared aircraft parts and colours |
| `src/world.js` | Mogadishu: coastline, city, buildings, roads, airport, landmarks, sky, night lights |
| `src/somalia.js` | Country map: coastline, rivers, 32 towns, regional airports |
| `src/globe.js` | The rest of the world: countries, ground that follows the aircraft, 100 cities with airports and landmarks |
| `src/metro.js` | Builds each world city: districts, streets, façades, rivers, trees, traffic |
| `src/atlas.js` | World map: the turning globe, flight down to a city, street plan |
| `src/luxury.js` | Ten sports and luxury cars designed for the game |
| `src/airlines.js` | Nine airlines invented for the game, with their paint |
| `src/world_data.js`, `world_cities.js` | Country outlines (Natural Earth) and the city list |
| `src/people.js` | Realistic men and women: skeleton, animation, hands, blinking, clothes colours, crowds |
| `src/human_data.js` | The 15 characters and 18 recorded movements (packed) |
| `src/acc_data.js` | Helmet, visor, mask, headset, glasses, rifle |
| `src/fx.js` | Flares and display smoke |
| `src/airframe.js` | Aircraft kit: smooth fuselages, wing sections, painted skins, engines, propellers, wheels |
| `src/fleet.js` | Boeing 737, ATR 72, C-130, C-17, F-16 and MiG-21 built with the kit |
| `src/voice.js` | Talking to the first officer: speech or typing, Somali and English |
| `src/i18n.js` | Somali and English texts for the whole interface |
| `src/cabin.js` | Inside of the Boeing 737: seats, screens, galleys, passengers, working cabin crew |
| `src/cockpit.js` | Flight deck: overhead panel, autopilot panel, pedestal, first officer |
| `src/journey.js` | The three roles (pilot, passenger, cabin crew), cabin walking, check-in, service, objectives |
| `src/autoflight.js` | Flies the scheduled flights while you are in the cabin |
| `src/drive.js` | Rental cars, driving, satnav on the real street network |
| `src/hotel.js` | Two invented hotels (Jubba Stay KM4 and Jubba Stay Liido): lobby, room, balcony |
| `src/terminal.js`, `letters.js` | Aden Abdulle terminal, outside and inside |
| `src/city.js`, `life.js`, `troops.js`, `military.js`, `heli.js`, `weather.js` | City tiles, street life, soldiers, military aircraft, helicopters, weather |
| `src/logo.js` | Jubba Airways logo (embedded image) |
| `dist/index.html` | Ready-built game: one file, works offline |
| `dist/preview.jpg` | Link-preview image for social media |

## Run / build
1. Install Node.js, then in this folder: `npm install`
2. Test while editing: `npm run dev` and open the address it prints
3. Build one file for publishing: `npm run build` → `dist/index.html`

`src/index.html` loads three.js from cdn.jsdelivr.net, so it needs internet while developing. The built `dist/index.html` has everything inside it.

## Publish on Netlify
Upload the **dist** folder (index.html + preview.jpg + netlify.toml) at app.netlify.com/drop, then rename the site to `jubba-airways`.

## Data and licences
- `src/city_data.js`: Mogadishu streets, building footprints and coastline are © OpenStreetMap contributors, licensed under the ODbL 1.0 (https://www.openstreetmap.org/copyright). Extract dated May 2020. Keep the credit visible in the game (Settings and Map).
- `src/human_data.js`: characters and motion adapted from the Microsoft Rocketbox Avatar Library (https://github.com/microsoft/Microsoft-Rocketbox), MIT licence, full text in `LICENSE-Rocketbox.txt`. Keep the credit visible in the game (Settings).
- `src/acc_data.js`: helmet and headset parts derived from the MakeHuman base mesh, CC0.
- `src/letters.js`: letter outlines for the terminal signs, subsets of Helvetiker (MgOpen licence) and Gentium/Gentilis (SIL Open Font License 1.1), as shipped with three.js.
- `src/terminal.js`: the Aden Abdulle terminal, modelled by hand from photographs. No photograph is included in the game.

## Phones
Phones play in landscape only (`#rotate` and the `jbBoot` script in `src/index.html`). The Netlify version can be added to the home screen and opens full screen in landscape.

## Voice
Speech uses the browser's own recognition (Chrome, Edge, Safari) and needs https and the microphone permission. The browser may send the sound to its maker's service. Where it is not available the same commands can be typed.
