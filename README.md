# Live Sai Quiz

QR-based live quiz application for up to 200 participants.

## Features
- Public participant join page (name and city required).
- Admin login protected by environment credentials.
- Add, edit and delete multiple-choice questions before the quiz starts.
- Optional PNG/JPG/WEBP question image (up to 1.5 MB).
- Manual question publishing and per-question timer (5–300 seconds).
- One answer per participant per question.
- Correct answers are not sent to participant browsers until the timer expires.
- Live leaderboard and final top-three display.
- JSON-file persistence (hosting filesystem must be persistent for durable data).

## Requirements
- Node.js 18 or newer.

## Local setup
1. Extract this ZIP and open the project folder in a terminal.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Set a strong `ADMIN_PASSWORD` and a long random `ADMIN_SESSION_SECRET`.
5. For local testing, keep `PUBLIC_BASE_URL=http://localhost:3000`.
6. Run `npm start`.
7. Open `http://localhost:3000` and sign in using `ADMIN_PASSWORD`.
8. Open the projector at `http://localhost:3000/display`.
9. Participants join using the QR code or `http://localhost:3000/join`.

## Environment variables
- `PORT`: server port (default 3000).
- `NODE_ENV`: set to `production` on hosting.
- `ADMIN_PASSWORD`: admin login password (required in production).
- `ADMIN_SESSION_SECRET`: random secret used to sign admin sessions (required in production).
- `MAX_PARTICIPANTS`: maximum participant count, 1–200 (default 200).
- `PUBLIC_BASE_URL`: externally reachable base URL used to generate the join QR code.
- `DATA_FILE`: optional path for the JSON data file.

## Admin workflow
1. Add questions and select the correct option. Add an image if needed.
2. Set the event title and timer duration.
3. Let participants join.
4. Click **Start quiz** to close registration and publish question 1.
5. Click **Publish next question** to move forward when ready. The timer closes answers but does not automatically advance.
6. After the final question, click **Publish next question** once more to finish and show winners.
7. Use **Reset quiz** only when you intentionally want to clear all questions and participants.

## Production checklist
- Use HTTPS.
- Set strong, unique admin credentials in the hosting environment; never commit `.env`.
- Set `PUBLIC_BASE_URL` to the public HTTPS site URL.
- Use persistent storage for `data.json`. Some free hosting filesystems are temporary and may reset after restart/redeploy.
- Back up `data.json` before the event.
- Test registration, image display, answer submission, timer expiry, leaderboard and reset before the live event.
- The 200-participant setting is an application limit, not a hosting performance guarantee. Run a load test on the exact hosting plan and network before the event.
