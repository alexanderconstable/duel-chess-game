# Duel chess

A 3D chess game in the browser where every capture starts a first-person gunfight. Whoever wins the fight keeps the square, and you only win the game by beating the enemy king.

## Play it

**[Play in your browser](https://alexanderconstable.github.io/duel-chess-game/)**. There is nothing to install and no account to make.

### On your own computer

The game is plain HTML, CSS and JavaScript, with nothing to build. It loads Three.js and its fonts from the internet, so you need to be online.

On Windows, run this in the project folder and open http://localhost:8080/ :

```powershell
powershell -ExecutionPolicy Bypass -File play.ps1
```

Any other local web server works too.

## Your progress

Opened from claude.ai, the game signs you in with your Claude account and saves your progress there. On a website it can have accounts of its own, with a username and password (see below). Without either, progress stays in the browser you play in. A save code, under **Account** in the menu, moves your progress from one copy to another.

## Play with friends

Put the folder on any website that can serve files, such as GitHub Pages. There, **Play a friend** makes a link: whoever opens it lands in your game. The two browsers talk straight to each other, and the free PeerJS service only introduces them. **Ranked** finds other players the same way: the first one looking for a match keeps the list and the others join it, so it needs no server. The leaderboard works the same way: every open game tells the others its name, rating and results, **Online now** lists who is playing, and each browser remembers the players it has heard of and swaps that list with the others. Ratings are kept in each player's browser, so treat the board as friendly rather than cheat-proof. While the game is open it stays connected to the other open games, so a player's internet address can be seen by the page that keeps the list.

On your own computer (localhost) online play only links tabs of the same browser.

## Accounts on your own website

Accounts, and a leaderboard kept in one place instead of in the players' browsers, use Firebase, a free Google service. They are off until you connect a project:

1. In the [Firebase console](https://console.firebase.google.com/), create a project.
2. Under **Authentication**, turn on **Email/Password**.
3. Under **Firestore Database**, create a database, then paste `firestore.rules` into its **Rules** tab and publish it.
4. In the project settings, add a web app. Copy its `apiKey` and `projectId` into `key` and `project` at the top of `js/login.js`.

Both values are meant to be public. The rules decide who can read and change what: players can only change their own save and their own line on the leaderboard. Firebase keeps the passwords, and the game never stores them.

## What's in it

- A campaign of 500 levels: four seasons, then hell, with a shop round between levels and goals of their own, such as holding a flag square
- An upgrade tree for each kind of piece, with abilities, and scopes to buy with gold, from 1.5x dots to an 8x sniper scope
- Ascension: start the campaign over for crowns, and spend them on blessings that last for good
- Quick games against five computer levels, or two players on one keyboard
- Ranked games and premoves
- 73 achievements in five tiers, from Easy to Impossible, that pay gems
- A kill replay after every fight, following the last bullet
- Leaning, to peek and shoot round the edge of cover
- Controls you can change, with leaning and the scope each set to hold or toggle
- Hall hazards: chandeliers to shoot down, trapdoors, and fire that spreads
- A second weapon for every piece, with its own upgrade tree and abilities, to look through and try before you buy
- Boss kings with moves of their own on every tenth level
- A daily challenge with streaks, and boss kings to fight one on one
- Endless runs: fight after fight, with a gift after each win
- Skins, hats, bullets, bullet trails and knockouts to buy with gems

## Where things are

| File | What it does |
| --- | --- |
| `index.html`, `style.css`, `skin.css` | Page, layout and look |
| `js/main.js` | Menus, turns, saving |
| `js/chess.js` | Chess rules and the computer player |
| `js/duel.js`, `js/arena.js`, `js/replay.js` | Gunfight rules, drawing them, and the kill replay |
| `js/skills.js`, `js/tree.js`, `js/art.js` | Abilities, upgrade trees and icons |
| `js/arms.js` | Second weapons and their abilities |
| `js/bosses.js` | Boss kings and their moves |
| `js/trials.js` | The Challenges screen |
| `js/hazards.js` | Chandeliers, trapdoors and fire |
| `js/powers.js`, `js/awards.js` | How abilities look, and achievements |
| `js/campaign.js`, `js/ascend.js` | Levels, goals and the map, and ascension |
| `js/world.js`, `js/models.js`, `js/themes.js` | Valley, hall, pieces and their looks |
| `js/cosmetics.js`, `js/sights.js`, `js/shots.js` | Shop, player's account, scopes, and the shop's pictures |
| `js/ammo.js` | Bullets and their trails |
| `js/login.js`, `firestore.rules` | Accounts on your own website, and who may read or change what |
| `js/online.js`, `js/keys.js`, `js/fx.js`, `js/music.js` | Online play, controls, effects, music |