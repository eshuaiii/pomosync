# MVP Test Plan

**Team Name**: Team PomoSync (Team 1)

**Project Name**: PomoSync

**Team Members:** Alison Co, Eric Shuai, Helen Zhou, Leo Shang

## Prerequisites

1. Copy `backend/.env.example` to `backend/.env` and fill API keys.
2. Run `docker compose up --build` from repo root.
3. Open http://127.0.0.1:5173
4. Use two browsers (normal + incognito) for real-time tests.

## Automated Tests

Current automated tests cover all implemented backend API routes and real-time socket events. Tests use **Jest + Supertest + socket.io-client** with an in-memory MongoDB (`tests/setup.js`).

Run: 
```bash
cd backend && npm install && npm test
```

83 automated tests total.

| Test file | Feature Tested | Tests | Covers |
|-----------|----------|-------|--------|
| `auth.test.js` | login/signup, session management | 12 | **POST /auth/signup:** creates user (no password hash in response), sets session cookie, rejects missing fields (`400 MISSING_FIELDS`), rejects duplicate email/username (`409 USER_EXISTS`). **POST /auth/login:** success, wrong password (`401`), unknown email (`401`). **GET /auth/me:** `401` when unauthenticated, returns user when authenticated. **POST /auth/logout:** destroys session (`/auth/me` → `401` after), `401` when not logged in. |
| `tasks.test.js` | task events | 12 | **POST /tasks:** `401` unauthenticated, creates task with defaults (`status: todo`, `priority: medium`), rejects empty title (`400 MISSING_TITLE`), accepts description/priority. **GET /tasks:** `401` unauthenticated, returns empty `users` when no socket presence. **PATCH /tasks/:id:** owner can update, `404 TASK_NOT_FOUND`, `403 FORBIDDEN` for other user's task. **DELETE /tasks/:id:** owner can delete, `403` for other user, `404` for missing task. |
| `room.test.js` | participants in room | 6 | **GET /rooms:** returns default `mvp-room` with `participantCount`, `401` unauthenticated, `participantCount` reflects socket-connected users. **GET /rooms/:roomId:** room details + timer state + empty participants, includes connected participants, `404 ROOM_NOT_FOUND` for unknown room. |
| `timer.test.js` | timer events | 15 | **GET /rooms/:roomId/timer:** default paused 25-min focus timer, `404` unknown room, `401` unauthenticated. **PATCH /rooms/:roomId/timer:** start focus/break modes, pause freezes time, reset restores full duration, `400 INVALID_ACTION`, `400 ALREADY_RUNNING`, `400 INVALID_MODE`. **Sockets:** `timer:update` on connect, `timer:started`, `timer:expired` (auto-pause at 0), `timer:paused`, `timer:reset`. |
| `timerState.test.js` | timer saved time | 3 | **TimerState model:** `ensureDefault` creates paused focus timer for `mvp-room`, does not overwrite existing state, `getDurationForMode` returns 25 min (focus) and 5 min (break). |
| `socket.test.js` | real-time sync | 8 | **Connection:** rejects unauthenticated sockets (`connect_error: UNAUTHENTICATED`), sends `room:participants` on connect. **Presence:** `user:joined` when second user connects, `user:left` on disconnect. **Tasks:** `task:created`, `task:updated`, `task:deleted` broadcast to room. **GET /tasks:** returns connected users grouped with tasks (including empty `tasks: []`). |
| `audio.test.js` | audio endpoints health | 3 | **GET /audio/token:** `401` unauthenticated, `500 LIVEKIT_NOT_CONFIGURED` when env vars missing, returns JWT + `roomId` + `livekitUrl` when configured. |
| `music.test.js` | music events with mocked Spotify | 15 | **GET .../music/queue:** empty default queue, `401` unauthenticated. **POST .../music/queue:** add track (`201`), reject missing `trackId`/`uri` (`400`), `music:track_added` socket broadcast. **DELETE .../music/queue/:trackId:** remove track, `404 TRACK_NOT_FOUND`. **PATCH .../queue/reorder:** reorder tracks, reject empty/invalid `orderedTrackIds`. **PATCH .../music/playback:** `401` Spotify not linked, `400 QUEUE_EMPTY`, play/pause with mocked Spotify, `400 INVALID_ACTION`, `403 SPOTIFY_PREMIUM_REQUIRED`. |
| `spotify.test.js` | Spotify endpoints health | 9 | **GET /spotify/login:** `401` unauthenticated, `500 SPOTIFY_NOT_CONFIGURED`, returns `redirectUrl` when configured (mocked). **GET /spotify/search:** `401` unauthenticated, `400 MISSING_QUERY`, `401 SPOTIFY_NOT_LINKED`, returns results for linked account (mocked). **POST /spotify/refresh:** `401` when not linked, refreshes token for linked account (mocked). |



## Manual Tests

Current manual tests focus on happy path testing, i.e., minimal tests checking edge cases/failure conditions. This is intentional, and will be addressed in later milestones as features become fully implemented. Complete tests in order.

### Authentication

| Title | Steps | Expected |
|----|-------|----------|
| Register a new account correctly | Open the website. Select register. Fill in all fields accurately | Account creation successful, redirects to study room |
| Login with previously created account | Open an Incognito window and open the website. Login with above fields. | Login successful, redirects to study room |
| Refresh page | Refresh the page | User stays logged in |
| Login with incorrect password previously created account | Close and reopen an Incognito window. Login with correct email and incorrect password. | User should stay on login page |

## Presence, Timer, Tasks

| Title | Steps | Expected |
|----|-------|----------|
| Two users in room | On a regular browser, log in with the above credentials (User A). On an incognito browser, create a new account with a different email and username (User B). | Each sees two columns in the study page |
| User A closes tab | User A closes tab | User A's column is removed for User B |
| User A rejoins | User B rejoins | User A's column returns for User B |
| User B starts timer | Press Start for User B | Countdown syncs both users |
| User A pauses timer | Press Pause for User A | Time frozen both users |
| User A resets | Press Reset for User A | Timer reverts to full duration for both users |
| Switch Break/Focus when paused | Press Break/Focus when paused | Mode updates both users |
| Timer reaches 00:00 | Switch to Break mode, and let timer run. | Upon timer completion, "Time's up!" message appears on both pages. |
| User A adds a task | Under User A's column, select Add Task, write a name, and press Add | Task is added to User A's column only, and User B sees the update |
| User B cannot add a task to User A | On User B's screen, ensure no Add Task button is present under User A's column. | User B cannot add a task |
| Add an empty task | Select Add Task, and then press Add | The Task title input remains, and no new task is added. |
| User A finishes task | On User A's screen, complete any task | Task disappears on both User A and User B's screen under User A's column |
| User A cannot complete User B's task | On User A's screen, complete any task on User B's screen | Task stays, and button does not react |

## Voice Features

| Title | Steps | Expected |
|----|-------|----------|
| Join call | User A joins call | After some time, a microphone prompt appears. Then, the user sees the audio call UI. |
| Join call | User B joins call | After some time, a microphone prompt appears. Then, both users see the audio call UI with both users present. |
| User B toggles mute | User B presses the mute button | The mute badge on User B's screen appears. Noise cannot be heard on the other side. |
| User A speaks with mic on | Make noise in the microphone | User A should have a speaking highlight around their profile picture. No echo is heard (as User B is mute) |
| User A leaves call | User A leaves the call with leave button | Join Call returns on User A's screen. User A disappears from User B's screen in the call |
| User B leaves call | User B leaves the call with leave button | Join Call returns on User B's screen. |

## Spotify Features

Note: Spotify Development APIs may not work if user is not added in the Spotify developer group. Moreover, user must have Spotify Premium to utilise features. If issues arise, please let the group know and we can troubleshoot.

| Title | Steps | Expected |
|----|-------|----------|
| Connect Spotify | User selects Connect Spotify button | User authenticates with Spotify and is redirected back successfully. |
| Play Spotify | User presses play on UI | User is able to play currently playing song using UI, and music can be heard through the app |
| Pause Spotify | User presses pause on UI | User is able to pause currently playing song using UI |
| Play next track | User presses next track button on UI | User is able to skip to the next track using UI |
| Play previous track | User presses previous track button on UI | User is able to skip to the previous track using UI |
| Pause Spotify | User presses pause on UI | User is able to pause currently playing song using UI |
