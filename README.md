# Christmas Village in Three.js

I used to balance the books. Now I keep a train on the rails while the whole village parties.

An interactive 3D Christmas village as an installable web app (PWA). It runs straight in your browser, on desktop and on your phone, and it also works offline. A snowy village with a Christmas market, a skating pond, a carousel, a steam train, and Santa and Mrs. Claus on their own stage. No 3D models, no image textures and no build step: every house, tree and reindeer is built from shapes in code.

**[Open the live demo](https://wesley-dev-tech.github.io/christmas_village/)**

![The Christmas village at dusk, with the lit tree, the church, the carousel and the steam train](docs/screenshot.webp)

## What's in the village

- **The village square:** a big Christmas tree, six market stalls and strings of lights, surrounded by stepped gables and half-timbered houses.
- **A live countdown:** the days, hours, minutes and seconds until Christmas, at the top of the page and on a sign above the village gate. After Boxing Day it counts down to New Year, and after Epiphany to the next Christmas. See [The calendar](#the-calendar).
- **The villagers:** they walk, chat, drink hot chocolate, stamp their feet against the cold and film it all with their phones. Children ride the carousel while their parents wave at them.
- **The ice show:** figure skaters, alone and in pairs, cross the pond with jumps, spins, lifts and a death spiral, without ever bumping into each other.
- **The elves:** they load the sleigh, wrap presents and take care of the reindeer.
- **The station:** the steam train stops at a real platform on every round. Passengers get off, others get on, a grandchild runs to grandma for a hug, a dad lifts his toddler over the step, and one elf is always late. The stationmaster blows his whistle, raises his disc, and the train leaves again. Four different stops, then it starts over.
- **Santa and Mrs. Claus:** Santa talks, and his mouth and beard move along with his voice.
- **Installable:** add it to the home screen of an iPhone or Android phone and it opens full screen like an app, also without internet.
- **A surprise on the big days:** on 25 and 26 December and from 1 to 6 January the village opens with a present on your screen. Unwrap it and the grand show starts, sound and picture together.
- **Day, dusk and night:** with northern lights after dark. The church clock shows your local time.

## The calendar

The village follows the date on your device, every year again. One function, `periode()` in `src/aftelklok.js`, decides everything:

| When | Clock | Show |
| --- | --- | --- |
| 1 - 24 December | Counts down to Christmas | "Vrolijk kerstfeest" |
| 25 and 26 December | A Christmas wish instead of the clock | Opens with a present and the Christmas show |
| 27 - 31 December | Counts down to New Year | "Fijne feestdagen" |
| 1 - 6 January | A New Year wish instead of the clock | Opens with a present and the New Year show |
| 7 January - 30 November | Counts down to Christmas | "Welkom in het kerstdorp" |

Santa's lines in the show, the sign above the gate, the greetings and the stamp on the postcard change along. The browser only downloads the soundtrack of the current period.

On New Year's Eve the last thirty seconds run on your real clock: the village gathers, a giant clock on the church tower counts down from ten, and at midnight sharp the New Year show bursts out. If the browser doesn't allow sound yet, a present asks for one tap first. If you're busy, for example in the sleigh or listening to a story, the show waits for you.

## Things to try

| Action | What it does |
| --- | --- |
| Button "Rondgang" (route) | Swipe up or scroll to follow a route through the whole village. Swipe sideways to look around |
| The same button on "Vrij" (free) | Move freely, like on a map: drag the village, pinch or scroll to zoom, twist with two fingers to turn |
| Tap the sleigh or the reindeer | Santa takes off, and you can look around the sleigh while it flies |
| Tap a house | Switch the lights on or off |
| Tap a villager | Get a wave and a greeting |
| Tap the snow | Throw a snowball, and yes, you can knock people over |
| Button "Trein" (train) | Ride along, and watch from the platform when the train comes in |
| Tap the train or the station | Blow the whistle: the train hurries to the station |
| Tap the church, the carousel or the snowman | Find out for yourself |
| Button "Kerstman" | Santa and Mrs. Claus dance a Christmas polka, the sleigh takes off with you beside it, or presents fall from the sky. Santa also tells one of three stories by the fire, poses for a photo postcard you can share, and reads the letter you write him. |
| Button "Feest" | Unwrap the present for the grand Christmas show, about a minute: countdown, the tree lights up, a light show on the music, fireworks, a sleigh fly-past and a greeting in the sky. Tap again to stop |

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
- Background music and the dance: small big band arrangements of traditional songs (Jingle Bells, We Wish You a Merry Christmas, O Christmas Tree, Silent Night and Deck the Halls), rendered beforehand by a small sampler in Python. Every note is a recording of a real instrument, from [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE), [VCSL](https://github.com/sgossner/VCSL), [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums) and [Meatbass](https://github.com/sfzinstruments/karoryfer.meatbass), all CC0
- The music of the shows is made the same way: Jingle Bells for Christmas, Auld Lang Syne for the New Year
- The crowd and some of the fireworks in the shows are real recordings, cut and mixed for this project. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): "audience ClapYell outoors 01", "audience clapping 02" and "audience clapping 06" by [klankbeeld](https://freesound.org/people/klankbeeld/) and "Clapping Small Room" by [sorohanro](https://freesound.org/people/sorohanro/). [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/): "Approx 850 - Enthusiast Audience" by lonemonk, edited by Wuzzy for [OpenSFX](https://github.com/OpenTTD/OpenSFX). CC0, with thanks to AlaskaRobotics, snakebarney, IENBA, soundmary and daveincamas
- Tuut's steam whistle and puffs in the fifth story are real recordings, pitched and cut for this project, via [OpenSFX](https://github.com/OpenTTD/OpenSFX), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/): "[steam train horn 01](https://freesound.org/people/eliasheuninck/sounds/170464/)" by eliasheuninck, edited by Wuzzy, and "Steam (of steam engine)" by Janis Lukss
- Sound effects and the carousel organ calculated in the browser
- The voices of Santa, Mrs. Claus, the children and the elves: computer voices, generated beforehand with [ElevenLabs](https://elevenlabs.io) (Flemish voices), then cut, timed and mixed with the music and sound effects for this project
- The laughing and playing children under the stories are real recordings from [Freesound](https://freesound.org), via the [FSD50K](https://huggingface.co/datasets/Fhrozen/FSD50k) dataset, all [CC0](https://creativecommons.org/publicdomain/zero/1.0/): clips by yacou, tuhinpaul, Iamgiorgio, FunWithSound and Ben Keaton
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
  station.js            The station: building, carriages, timetable and the passengers
  verhalen.js           The five children's stories as short films: cast, sets, shots and timing
  volk.js               What the villagers and the elf say when you tap them, and the pieces of the letter Santa reads out
  aftelklok.js          The calendar and the countdown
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
