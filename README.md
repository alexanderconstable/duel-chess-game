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

Put the folder on any website that can serve files, such as GitHub Pages. There, **Play a friend** makes a link: whoever opens it lands in your game. The two browsers talk straight to each other, and the free PeerJS service only introduces them.

On your own computer (localhost) online play only links tabs of the same browser.

## Accounts on your own website

Accounts use Firebase, a free Google service. They are off until you connect a project:

1. In the [Firebase console](https://console.firebase.google.com/), create a project.
2. Under **Authentication**, turn on **Email/Password**.
3. Under **Firestore Database**, create a database, then paste `firestore.rules` into its **Rules** tab and publish it.
4. In the project settings, add a web app. Copy its `apiKey` and `projectId` into `key` and `project` at the top of `js/login.js`.

Both values are meant to be public. The rules decide who can read and change what: players can only read and change their own save. Firebase keeps the passwords, and the game never stores them.

## What's in it

- The campaign: 30 levels on a branching map, with prizes to pick, pieces to unlock, injuries, cards, boss moves for your king, rivals and secrets
- 42 cards in four families: Crown, Powder, Hedge and Road. Two of a kind give a small bonus and three a big one, and bosses wear a card you turned down
- Your castle: twelve buildings to raise to level five. The mine digs gold, also while you are away, and the others make your whole army stronger
- Road events between levels, and deals that make a level harder for an extra prize
- Soldiers with names, records and scars, rivals to finish or spare, a scrapbook, and a picture of your army to share
- 22 feats, such as a pawn beating a rook, that pay a little gold
- The classic campaign of 500 levels: four seasons, then hell, with a shop round between levels and goals of their own, such as holding a flag square
- An upgrade tree for each kind of piece, with abilities, and scopes to buy with gold, from 1.5x dots to an 8x sniper scope
- Ascension: start the campaign over for crowns, and spend them on blessings that last for good
- Quick games against five computer levels, or two players on one keyboard
- Premoves, and arrows on the board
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
| `js/spring.js`, `js/springmap.js`, `js/springui.js` | The campaign: its rules and save, its map, and its screens |
| `js/families.js`, `families.css` | The card families, their bonuses, and the cards bosses wear |
| `js/castle.js`, `castle.css` | The castle on the map, and the look of its screens |
| `js/soldiers.js` | Names and records of your pieces, rivals' posters, the scrapbook and the picture |
| `js/events.js`, `js/tally.js`, `js/juice.js` | Road events and deals, the count after a level with its feats, and hit effects in fights |
| `js/campaign.js`, `js/ascend.js` | The classic campaign, and ascension |
| `js/world.js`, `js/models.js`, `js/themes.js` | Valley, hall, pieces and their looks |
| `js/cosmetics.js`, `js/sights.js`, `js/shots.js` | Shop, player's account, scopes, and the shop's pictures |
| `js/ammo.js` | Bullets and their trails |
| `js/login.js`, `firestore.rules` | Accounts on your own website, and who may read or change what |
| `js/online.js`, `js/keys.js`, `js/fx.js`, `js/music.js` | Online play, controls, effects, music |