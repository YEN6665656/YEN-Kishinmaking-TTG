# YEN! // BOSS WORLD

## Static GitHub build

This version does **not** use Render, a mini-server, SQLite, or `game-server/`.

The site is a static GitHub Pages project. Accounts are defined manually in `accounts.js`.

## Game versions and UI sounds

On first visit, choose **OG Version** to keep the original interface or **New Version** for the redesigned menu, target select, battle UI, animations, and yen background. The choice is saved in browser storage and can be changed from Settings. The new UI uses `assets/ClickSound.wav` for interface actions and `assets/Notification.wav` for confirmations and errors.

## Account editing

Open `accounts.js` and add/edit objects inside `window.YEN_ACCOUNTS`.

```js
{
  username: "player",
  password: "password",
  dox: "500000",
  ownedSkills: ["15", "Astral Nova 001"],
  attacks: [
    {
      id: "my-attack",
      name: "MY ATTACK",
      power: 90000,
      rarity: "CUSTOM",
      color: "#ff355e",
      description: "My custom account attack."
    }
  ],
  potions: {
    minor: 2,
    soul: 1
  }
}
```

`dox` may be a quoted number for extremely large balances so JavaScript does not round it.

## Boss separation

Each boss has its own script:

- `bosses/korthas.js` — Korthas phase two, trident skill destruction, Finish Him, Empress.
- `bosses/argus.js` — shield, parry, reload, rapid blast and healing.
- `bosses/azael.js` — Judgment Game, Tears, Domain and five Domain-only attacks.

The shared `script.js` is only the battle/UI engine. Boss-specific behavior belongs in the boss file.

## Red Mantle Gauntlet

The three gauntlet bosses unlock in order: Vaelor, Draven Alucard, then Aurelius. Defeating each boss unlocks its free four-skill Kishin in Helmet's shop for the current signed-in session.

- Vaelor has five 1,000,000-HP overkill-proof plates over 5,000,000 HP. Each plate raises his attack damage by 35% and adds a lasting 10% Soul-damage penalty for the rest of the gauntlet.
- Draven has three 50,000,000-HP barriers over 750,000,000 HP. He heals from damage dealt to the player, chains three attack cards every other turn, and unleashes five extra attacks whenever a barrier breaks.
- Aurelius has 999,999,999,999 HP and five stages, nine 25,000,000,000-HP petals, attack-card taxation, two-turn card scrambling/deletion, Paralyze, Soul Crush, Chain Lightning (which bypasses PERFECT_PARRY only in Stage 4), regeneration, and a 179,999-damage final Judgment.

Boss behavior lives in `bosses/vaelor.js`, `bosses/draven-alucard.js`, and `bosses/aurelius.js`. Their Helmet Kishin skills and distinct full-screen VFX live in the matching `skills/*-kishin.js` files. The existing static account setup does not persist defeated-boss progress between sign-ins.

## Azael

- 150 ★
- 2,300,000 HP
- 25,000,000 DOX reward
- Judgment Game: failure deals heavy damage; success gives one free attack while Azael is stunned.
- Tears: heavy damage.
- Domain: 10% chance, black transition, deep-red UI and `assets/domain-background.svg` for 4 minutes.
- Five additional Domain attacks are available to Azael during Domain.

## Merchant

- The core vault includes 10 endgame attacks and 100 themed swords.
- Sword attacks deal 25,000,000–990,250,000 base damage and use color-tinted slash VFX.
- Sword prices range from 1,000,000,000 to 149,500,000,000 DOX.
- Healing potions are available in the vault.
- Owned skills from `accounts.js` automatically become battle buttons.
- Custom account attacks from `accounts.js` automatically become battle buttons.

## Victory / defeat

Winning a boss shows the full-screen **VICTORIOUS!** sequence with an animated DOX counter, then returns to the lobby.

Losing shows the defeat sequence with retry/lobby controls.

## Character art

Character images are forced to remain fully visible. A missing image no longer changes its opacity to a faded state.


## Public Rivals // Render Web Service

This update adds Socket.IO room matchmaking while keeping the existing `accounts.js` sign-in flow. Players do not create accounts. The browser sends the username from the already signed-in local account to the room service; the server checks that the username exists in `accounts.js`, and eligible Kishins are checked against the current account's `ownedSkills` in the browser.

### Deploy on Render

1. Push this folder's contents to your GitHub repository (the folder containing `package.json`, `server.js`, and `index.html` must be the service root).
2. In Render choose **New + → Web Service** and connect that repository.
3. Set **Root Directory** to `KorthasBoss-main` only if the repository contains the outer ZIP-extracted folder. If you upload the contents of this folder as the repository root, leave Root Directory blank.
4. Runtime: Node. Build Command: `npm install`. Start Command: `npm start`.
5. Create the service. Render supplies `PORT` automatically. Do not use a Static Site for Public Rivals; Socket.IO requires a running Web Service.
6. Open the Render `onrender.com` URL. Both players must use that same URL. Test `/health`; it should return `{"ok":true,"service":"yen-public-rivals"}`.

### Important account limitation

`accounts.js` remains the existing client-side account list and is not migrated. This preserves the current login behavior, but client-side passwords, DOX, and ownership are visible/editable by anyone who can inspect the site. The room server can coordinate turns and room state, but it cannot securely authenticate those static accounts or prevent a modified browser from claiming a Kishin. Secure anti-cheat would require server-side account verification, which this update intentionally does not introduce.

### Public Rivals rules in this build

- Room codes are randomly generated for each new room.
- A room accepts two different usernames.
- Players can choose only owned Helmet Kishins shown by their local account.
- Kishin HP becomes the fighter's HP; only that Kishin's attacks are available.
- Four-second countdown, alternating turns, and server-broadcast damage.
- JorkaPrime has three separate attacks; its supplied voice lines play with their respective attacks.
- JorkaPrime, K,Z,X, and Oculumbra are marked OFF-SALE in Helmet's shop.
- Oculumbra is an A-SHEN-TADES-owned, two-quadrillion-HP Kishin with six horror attacks. Her screams are nonlethal, and Rivals attacks against her have a 45% chance to be parried and reflected nonlethally.

For local testing: `npm install` then `npm start`, then open `http://localhost:3000` in two browser windows.


A-SHEN-TADES owns Oculumbra through the existing `accounts.js` account entry. The browser automatically adds the Kishin's configured moves to the signed-in account.
