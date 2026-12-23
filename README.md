# Lanka Trek 3D

A 3D website for [Lanka Trek](https://www.lankatrek.com/), a trekking company in Sri Lanka. You scroll to walk a 3-day trek through the Knuckles mountains, then pick from 47 treks and tours on a 3D map of the island.

![The opening view of the Knuckles mountains](public/share.jpg)

## What it does

- **A walk through real mountains.** The land is shaped from satellite height data. Scrolling takes you past tea fields, cloud forest, a cardamom hut, waterfalls, a cave camp, grassland and rice fields.
- **Things to try.** Drag to look around, stir the camp fire, and use a head torch at night to find three things. Sound is off until you turn it on.
- **A trek finder.** Filter by place, time, difficulty and interest. Prices change with the size of your group.
- **An enquiry form.** It checks the details and writes a ready WhatsApp message or email. The visitor presses send. The site takes no payments and stores nothing.
- **Works for more people.** It has phone and tablet layouts, keyboard support and a calmer version for people who turn off motion. If 3D is not available, it shows photos instead.

![The loading screen: a contour map rising into the mountains](docs/loading.jpg)

While the page loads, a real contour map of the Knuckles rises into 3D and a hiker walks the trail to show how far it is. The real mountains then appear under the same lines. It stays for at least 3 seconds (`LEAST` in `src/loading/control.ts`), and a button opens the page early. After a refresh the visitor comes back to the same place on the page.

![Tea fields, cloud forest, the hut and the cave camp](docs/walk-desktop.jpg)

<details>
<summary>More pictures</summary>

![The night camp, trek finder, photos, what is included, reviews and footer](docs/pages-desktop.jpg)

![Trek details](docs/trek-details.jpg)

![Phone layout](docs/phone.jpg)

![Tablet layout](docs/tablet.jpg)

</details>

## Run it

You need [Node.js](https://nodejs.org/) 22.12 or newer.

```bash
git clone https://github.com/LokuBosilu/LankaTrek.git
cd LankaTrek
npm install
npm run build
npm start
```

Then open http://localhost:4190. To use another port, set `PORT` before `npm start`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Shows your changes as you save, at http://localhost:4191 |
| `npm run build` | Checks the types and builds the site into `dist` |
| `npm start` | Runs the built site |
| `npm test` | Checks prices, dates, tour data, the form and the server. Build first |
| `npm run e2e` | Goes through the site like a buyer, on six setups, then checks the loading screen |
| `npm run loading` | Checks only the loading screen, also when files are missing or 3D is off |
| `npm run smooth` | Measures how smooth the scrolling is |

`e2e` and `smooth` need the site running in another window, and a test browser. Install the browser once with `npx playwright install chromium`. Both were written on Windows and use its graphics system (Direct3D 11), so other systems may need different browser settings in `tests`.

## Where things are

| Path | What is inside |
| --- | --- |
| `src/world` | The 3D places and their shaders |
| `src/loading` | The loading screen. Its 3D scene runs in a web worker, so it keeps moving while the page builds the mountains |
| `src/stops.ts` | Where the camera goes at each stop |
| `src/ui` | The page: sections, trek finder, form and styles |
| `shared/tours.json` | Tours, prices and day plans |
| `shared/enquiry.js` | Price and form rules, contact details |
| `server/index.js` | The Node.js server |
| `public` | Photos, logo and map data |
| `scripts` | Tools that prepared the photos, tour data and map data |
| `tests` | All the tests |

`scripts/skyline.mjs` draws the mountain skyline above the footer from the same height data.

`scripts/loading.mjs` makes the small map and the contour lines for the loading screen from `public/data/knuckles.bin`.

`scripts/assets.mjs` and `scripts/terrain.mjs` need raw downloads that are not in this repo. You do not need them to run the site, because their results are already in `public` and `shared`.

## Built with

TypeScript, React, Three.js with custom shaders, Vite, Node.js and Express. Tested with Vitest, Playwright and axe.

## Limits

- Tested only in Chromium on one Windows laptop. Real phones, Safari and Firefox still need a check.
- The path in the 3D walk joins real places. It is not a GPS track, so do not use it to find your way.

## Credits

- Heights: Copernicus DEM GLO-30, © DLR and Airbus, provided under Copernicus by the European Union and ESA, and Mapzen terrain tiles
- Land cover: ESA WorldCover 2021, CC BY 4.0
- Place positions: © OpenStreetMap contributors
- Font: Kumbh Sans

The Lanka Trek name, logo, photos, tour text and reviews belong to Lanka Trek and their owners. This repo gives no right to reuse them, so ask Lanka Trek first. No open-source licence has been chosen for the code.
