# Imposter Game (prototype)

A simple multiplayer "Imposter" game prototype. One player is an imposter who only sees the topic. Everyone else sees the exact word (same topic). Players chat and submit a one-word guess which is broadcast to everyone.

Tech
- Node.js + Express
- Socket.IO for realtime chat & game events
- Plain HTML/CSS/JS client in /public

Setup (locally)
1. Install Node 18+.
2. Clone to your machine / push to GitHub.
3. Install:
   npm install
4. Start:
   npm start
5. Open http://localhost:3000 in multiple browser tabs to play.

How to play (basic)
- Set your name.
- Click "Start Game" (anyone can start).
- The server selects an imposter at random.
- Non-imposters get the secret word and the topic. Imposter only sees the topic.
- Use chat to discuss.
- Use the "Submit one word" box to submit your one-word guess. Submissions are broadcast to everyone.
- Click "Reveal" to show the real word and imposter (ends the round).

Next improvements you might want
- Rooms/lobbies
- Host/ready system & timers
- Persistent word/topic lists or an admin panel to add words
- Voting phase to eliminate someone (guess who the imposter is)
- Fancy UI, mobile-friendly layout
- Store game history/logs

License: MIT