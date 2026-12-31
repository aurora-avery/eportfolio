# Wizard's Chess

3D battle chess with stone armies. Play someone online, play a bot at three
levels, or learn each piece in the tutorial. The rules, the bots, the lessons
and the match server are all Python.

A fan-made project, not connected with the makers of Harry Potter.

## Run it

    pip install -r requirements.txt
    uvicorn server.app:app --reload

Open http://localhost:8000. For an online match on your own computer, open it
in two browser windows and press "Find an opponent" in both.

## Where to look

| File | What it does |
|---|---|
| `engine/board.py` | The rules: how pieces move, check, castling, en passant, draws |
| `engine/bot.py` | The bot. `LEVELS` at the top sets how strong each difficulty is |
| `engine/clock.py` | The chess clock, with the time limits at the top |
| `engine/lessons.py` | The tutorial's rules text and exercises |
| `engine/game.py` | One game, described so the 3D board can act it out |
| `engine/bridge.py` | Lets the web page call the engine |
| `server/app.py` | Pairs up online players and referees. `MATCH_WAIT` is the five minutes, `GAME_TIME` the seconds each player starts with |
| `js/pieces.js` | Carves the 3D figures: crouching pawns, riders, tower guards and the rest |
| `js/animations.js` | How each kind of piece walks and fights |
| `js/chamber.js`, `js/brazier.js` | The castle dungeon, and its four torch pillars |
| `js/armour.js`, `js/crest.js` | The suits of armour on guard, and the coat of arms over each gate |
| `js/harness.js` | Fits the same armour to the chess pieces, and shades their crevices |
| `js/fire.js`, `js/globe.js` | The flames, and the wizard's globe |
| `js/music.js` | The background music, composed as it plays |
| `js/board3d.js`, `js/effects.js`, `js/sound.js` | The board and camera, rubble and dust, sounds |
| `js/main.js` | Menus and game flow |

## How the Python runs in two places

Bot games and the tutorial run `engine/` inside the visitor's browser, using
[Brython](https://brython.info). That needs no server, so it works on GitHub
Pages. Online games need something that both players can connect to, and GitHub
Pages cannot run Python, so `server/app.py` has to live on a host that can.

## Putting online play on the web

1. Host this folder somewhere that runs Python. `render.yaml`, in the top folder
   of this repository, is ready for Render.com; any host that runs `uvicorn` and allows WebSockets will do.
2. Put its address in `MATCH_SERVER` at the top of `js/online.js`, for example
   `wss://your-app.onrender.com/ws`.
3. Set `ALLOWED_ORIGINS` on the server to the address of your web page.

Games are kept in memory: run one server process, and expect a restart to end
games in progress.

## Tests

    pip install -r requirements-dev.txt
    python -m pytest

They compare the rules with published move counts and with the python-chess
library, solve every tutorial exercise, and play matches through the server.

The stone in `textures/` is by [Poly Haven](https://polyhaven.com) (Medieval Blocks 03 and
Large Grey Tiles) and the marble by [ambientCG](https://ambientcg.com) (Marble 006, 014 and
016). The globe's map is drawn from [Natural Earth](https://www.naturalearthdata.com), which
is in the public domain. The recordings in `sounds/` are mixed from packs on
[OpenGameArt](https://opengameart.org): 20 Sword Sound Effects by StarNinjas, 80 CC0 RPG SFX,
100 CC0 SFX #2, 75 CC0 breaking/falling/hit SFX, Horse Trotting, Dull Explosion, Chunky
Explosion, Catching Fire and Flare Ignition. All of it is CC0, free for any use.

In `vendor/`: [three.js](https://threejs.org) for the 3D graphics (MIT licence) and
[Brython](https://brython.info) for Python in the browser (BSD licence).
