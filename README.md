# Christmas Village in Three.js

I used to balance the books. Now I keep a train on the rails while the whole village parties.

An interactive 3D Christmas village as an installable web app (PWA). It runs straight in your browser, on desktop and on your phone, and it also works offline. A snowy village with a Christmas market, a skating pond, a carousel, a steam train, and Santa and Mrs. Claus on their own stage. No 3D models, no image textures and no build step: every house, tree and reindeer is built from shapes in code.

**[Open the live demo](https://wesley-dev-tech.github.io/christmas_village/)**

![The Christmas village at dusk, with the lit tree, the church, the carousel and the steam train](docs/screenshot.webp)

## What's in the village

- **The village square:** a big Christmas tree, six market stalls and strings of lights, surrounded by stepped gables and half-timbered houses.
- **A live countdown:** the days, hours, minutes and seconds until Christmas, at the top of the page and on a sign above the village gate. At midnight the grand Christmas show starts by itself, and after Boxing Day the clock starts counting down to the next Christmas.
- **The villagers:** they walk, chat, drink hot chocolate, stamp their feet against the cold and skate laps around the pond, with a pirouette now and then.
- **Santa and Mrs. Claus:** Santa talks, and his mouth and beard move along with his voice.
- **Installable:** add it to the home screen of an iPhone or Android phone and it opens full screen like an app, also without internet.
- **A Christmas surprise:** on 25 and 26 December the village opens with the show, sound and picture together. If your browser wants a touch before it plays sound, you unwrap a present first.
- **Day, dusk and night:** with northern lights after dark. The church clock shows your local time.

## Things to try

| Action | What it does |
| --- | --- |
| Drag, pinch or scroll | Look around and zoom |
| Tap a house | Switch the lights on or off |
| Tap a villager | Get a wave and a greeting |
| Tap the snow | Throw a snowball, and yes, you can knock people over |
| Tap the train, the church, the carousel or the snowman | Find out for yourself |
| Button "Kerstman" | Santa dances, flies his sleigh, takes you along, drops presents, lights fireworks or turns into a giant |
| Button "Feest" | The grand Christmas show, about a minute: countdown, the tree lights up, a light show on the music, fireworks, a sleigh fly-past and a greeting in the sky. Tap again to stop |

The interface and Santa's lines are in Dutch.

## Install it on your iPhone

1. Open the [live demo](https://wesley-dev-tech.github.io/christmas_village/) in Safari.
2. Tap the Share button and choose **Add to Home Screen** (in Dutch: _Zet op beginscherm_).
3. Open Kerstdorp from your home screen.

An installed app always fetches the newest version by itself, when you open it and when you come back to it. You never have to add it to your home screen again.

## Built with

- HTML, CSS and JavaScript (ES modules, no framework, no bundler)
- [Three.js](https://threejs.org/) 0.187, loaded through an import map and hosted with the app
- Merged and instanced geometry, so the whole village stays under a hundred draw calls
- Custom GLSL shaders for the bouncing houses, the lights, the snow, the smoke, the fireworks and the northern lights
- A small pose system with hips, knees, shoulders and elbows for every figure
- Music and sound effects calculated in the browser: Jingle Bells, Silent Night, O Christmas Tree and a carousel organ, all traditional tunes
- Santa's voice: a computer voice, generated beforehand with [Supertonic 3](https://github.com/supertone-inc/supertonic)
- A web app manifest and a small handwritten service worker for the PWA
- The fonts Grenze Gotisch and Alegreya Sans, hosted with the app via [Fontsource](https://fontsource.org) (no request to Google)

## Run it locally

ES modules don't load from `file://`, so serve the folder with any static web server:

```bash
git clone https://github.com/Wesley-dev-tech/christmas_village.git
cd christmas_village
python3 -m http.server 8000
```

Then open http://localhost:8000. Everything the village needs is in the repository, so it runs without an internet connection.

## Project structure

```text
index.html              Entry point, buttons and import map
style.css               Styling of the title, countdown and buttons
manifest.webmanifest    Name, colours and icons of the installed app
sw.js                   Service worker for offline use
src/
  main.js               The village: scene, figures, sound and interaction
  aftelklok.js          The countdown to Christmas
  pwa.js                Offline use, automatic updates and an install tip on iPhone
  scherm.js             Uses the full screen height of an installed app on iPhone
stem/                   Voice lines of Santa and Mrs. Claus (mp3)
vendor/three/           Three.js and the three add-ons that are used
fonts/, icons/          Fonts and app icons
docs/                   Screenshot and link preview
```

## How it was made

Built together with Claude Opus 5.6. I gave the direction, tested it on my iPhone and sent back what wasn't right: music that stayed silent, a flickering screen, a carousel that spun far too fast and a first Santa voice that sounded like nothing at all. Claude wrote the code.

## Author

Wesley Bogaerts, Full Stack & AI automation student at SyntraPXL.
See more of my work in my [portfolio](https://wesley-dev-tech.github.io/).
