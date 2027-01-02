# মতিহারের সবুজ চত্বরে স্বাগতম

রাজশাহী বিশ্ববিদ্যালয় ক্যাম্পাসের হেঁটে দেখার থ্রিডি ট্যুর: **https://ruvtour.vercel.app**

![শুরুর দৃশ্য](public/start-wide.webp)

An unofficial walkable 3D model of the University of Rajshahi campus. It is not made or endorsed by the university. `NOTES.md` says what is real and what is estimated.

© Alomgir Hossain, Department of Genetic Engineering and Biotechnology, session 2018-19 · [Website](https://alomgir-h.netlify.app/) · Map data © OpenStreetMap contributors (ODbL)

## Work on it

- `npm install`, then `npm run dev`. Build: `npm run build` (output in `dist/`, relative paths).
- `npm run single` writes `ru-campus-offline.html`, one file that opens with a double-click.
- Tests: `npm test`, `npm run check`. They need Playwright with Chromium.
- The site is on Vercel (project `rutour`, settings in `vercel.json`). A push does not publish by itself: deploy `main` to production in Vercel.
- People: bodies, skin, hair and some clothes come from MakeHuman (CC0 1.0); `node scripts/pack-people.mjs` packs them into `src/people/`.
- Visitor counter and guest book: `server/README.md`.
