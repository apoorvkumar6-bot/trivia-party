# 🎉 Trivia Party

A real-time multiplayer trivia game you share with friends through a link. One person hosts, everyone else joins on their phones and answers the same question at the same time.

- Rooms get a 4-letter code and an invite link (`https://your-app/?room=ABCD`).
- The host picks a category and 5, 10 or 15 questions.
- Each question has a 15-second timer. A correct answer is worth 500 points plus a speed bonus of up to 500.
- After each question you see the correct answer, a short explanation (where one exists) and a live leaderboard that animates as ranks change.
- The game ends with a top-3 podium and confetti. **Play again** keeps the same room.
- If someone closes the tab or loses signal, they reopen the link and are back in the game with their score. If the host leaves for more than 20 s, the next player becomes host.
- The layout is built for phones: big tappable buttons, sound effects and a 🔊 mute toggle.

## Categories and where the questions come from

| Category | Source |
|---|---|
| Marvel Cinematic Universe | [The Trivia API](https://the-trivia-api.com) (`work:marvel-cinematic-universe`) |
| Harry Potter | The Trivia API (`work:harry-potter`) |
| Food | The Trivia API (`food_and_drink`) |
| Ophthalmology | [MedMCQA](https://huggingface.co/datasets/openlifescienceai/medmcqa) (Pal et al., PMLR 2022): about 4,600 single-answer ophthalmology questions from AIIMS/NEET-PG exams, fetched through the Hugging Face datasets API |
| Attack on Titan | Open Trivia DB anime questions that mention AoT, plus a built-in set |
| Demon Slayer | Built-in set |

The built-in Demon Slayer and Attack on Titan questions were written from facts on the Wikipedia articles for each series, and each question links to its source. Every category also has a built-in fallback set (`questions/bank.js`), so the game still works if an API is down.

MedMCQA has some noisy rows. The server keeps only rows whose explanation names the keyed answer, drops picture-based and "all of the above"-style questions, and fixes the dataset's dropped-"rt" typos (e.g. "aery" → "artery").

## Run it locally

You need [Node.js](https://nodejs.org) 18 or newer.

```powershell
npm install
```

```powershell
npm start
```

Open http://localhost:3000. To play with phones on the same Wi-Fi, open `http://<your-PC's-IP>:3000` on them. Find your IP with `ipconfig`, and allow Node through Windows Firewall when it asks.

### Tests

```powershell
npm test
```

This starts its own server on port 3123 with short timers. A host and 3 bot players then:

- play a full game,
- disconnect and rejoin mid-game,
- check scoring, the podium, Play again, host hand-off and empty-room cleanup,
- check that each category can supply 15 questions.

To test the offline fallback bank, set `TRIVIA_OFFLINE=1` first (`$env:TRIVIA_OFFLINE='1'; npm test`).

### Settings (environment variables)

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | 3000 | HTTP port (Render/Railway set this for you) |
| `QUESTION_MS` | 15000 | time per question |
| `REVEAL_MS` | 8000 | time on the answer + leaderboard screen |
| `HOST_GRACE_MS` | 20000 | how long before a disconnected host is replaced |
| `EMPTY_ROOM_TTL_MS` | 300000 | an empty room is deleted after this long |
| `TRIVIA_OFFLINE` | 0 | `1` = use only built-in questions |

## Deploy for free and get a public link

### Option A: Render (recommended, free)

1. **Put the code on GitHub.**
   - Create a free account at https://github.com, then click **New repository**. Name it `trivia-party`, set it to Public or Private, and don't add a README.
   - In this folder, run:
     ```powershell
     git remote add origin https://github.com/<your-username>/trivia-party.git
     ```
     ```powershell
     git push -u origin main
     ```
     The repo is already initialised and committed. Git will open a browser window to sign in the first time.
2. **Create the Render service.**
   - Sign up at https://render.com with your GitHub account.
   - Click **New + → Blueprint**, pick the `trivia-party` repo, then **Apply**. This uses `render.yaml`.
   - Alternatively, click **New + → Web Service**, pick the repo, and fill in:
     - Runtime: Node
     - Build command: `npm install`
     - Start command: `npm start`
     - Instance type: Free
3. Wait for the first deploy to finish (2–3 minutes). Your link is shown at the top, e.g. `https://trivia-party-xxxx.onrender.com`.
4. Open it, tap **Host a new game**, then **Share invite link** to send it to friends.

Free-tier notes:
- The app sleeps after 15 minutes with no visitors. The first visit after that takes about 30–60 s to wake it, so open the link yourself a minute before game night.
- Rooms live in memory, so a redeploy or restart ends any games in progress.
- Every `git push` redeploys automatically.

### Option B: Railway

Railway gives new accounts trial credit, then needs a paid plan (about $5/month). It doesn't sleep.

1. Push the code to GitHub (step 1 above).
2. At https://railway.app, choose **New Project → Deploy from GitHub repo** and pick `trivia-party`. Railway detects Node and runs `npm install` and `npm start`.
3. Open the service, go to **Settings → Networking**, and click **Generate Domain** to get your public `*.up.railway.app` link.

WebSockets work on both platforms with no extra setup.

## Project layout

```
server.js            Express + Socket.IO server, rooms, game loop, reconnects, cleanup
questions/sources.js Fetches and filters The Trivia API, Open Trivia DB and MedMCQA, with fallback
questions/bank.js    Built-in questions (Demon Slayer, AoT, ophthalmology, and fallbacks)
public/              Mobile web client (no build step): index.html, style.css, app.js, sound.js
test/simulate.js     Multi-player end-to-end simulation
render.yaml          Render blueprint
```

## Credits

- Questions from [The Trivia API](https://the-trivia-api.com) (free for non-commercial use) and [Open Trivia DB](https://opentdb.com) (CC BY-SA 4.0).
- [MedMCQA](https://medmcqa.github.io) (Apache-2.0).
- Built-in anime questions based on facts from Wikipedia (CC BY-SA 4.0).
