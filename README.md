# echo-duel-word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/jay8824188241-afk/echo-duel-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/jay8824188241-afk/echo-duel-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Echo Duel** — a word-chain duel against the Echo, where letters that echo the last word pay double. The Echo plays a word; you answer with a word starting with its last letter, hunting for gold echo letters, rare-letter jackpots and streak multipliers, while the Echo scores back and grows bolder every round. First to the target wins; three lost hearts and the chain breaks.

![Echo Duel: how to play, with the echo-letter rule and a worked example](screenshots/1-howto.jpg)

## How to play

- **Answer the chain** — your word must start with the **last letter** of the Echo's word, be in the built-in word vault (2,400+ words), and be unused this duel. Minimum 3 letters.
- **Echo letters pay double** — any letter of your word that also appears in the Echo's word is gold and scores twice. `EMBER → RIVER`: R starts the chain, and E and R echo, so they pay double. The Echo gets the same bonus against your word, so every ending you leave is a gift or a trap.
- **Score big** — letter values (J/Q/X/Z are jackpots), +4 per letter beyond four, and a streak multiplier that climbs +15% per chained answer, up to ×1.75. The live preview shows exactly what your word is worth before you commit.
- **Beat the clock** — each turn is timed (45s / 30s / 20s by difficulty, shrinking a second per round). Invalid words are free: fix them and retry. A timeout or a pass costs a heart and your streak.
- **Silence the Echo** — end your word on a letter it cannot answer (X, Z and Q are deadly) and it is speechless: **+40 bonus**.
- **Win the race** — first to the target (200 / 250 / 300) wins the duel. The Echo scores too, picks richer words as rounds rise, and resonates louder (up to ×1.8), so coasting loses.

## Controls

- **Type** your word (tiles preview live: green first tile = chain matches, gold = echo letters), then **Enter** or **PLAY WORD** to submit.
- **WILD LETTER** — once per duel, play any starting letter for half points.
- **PASS −♥** — give up the turn at the cost of a heart.
- **Esc** or **PAUSE** pauses; **HOW TO PLAY** reopens the rules mid-duel; **SOUND** toggles the synthesized bleeps. Your best score is kept in the browser.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No install, no build step, no network: `game/` is plain static files (HTML, CSS and ES modules) that any static server can host. `node main.ts` with `MAKEFUN_OUTPUT_DIR` set writes the make.fun dossier locally.

---

<sub>Entered on [make.fun](https://make.fun/?ref=d1n6bjq8&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
