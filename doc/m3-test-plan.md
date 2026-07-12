# Alpha Release Test Plan

**Team Name**: Team PomoSync (Team 1)

**Project Name**: PomoSync

**Team Members:** Alison Co, Eric Shuai, Helen Zhou, Leo Shang

## Prerequisites

1. Follow installation instructions in [README.md](../README.md)
3. Open [http://127.0.0.1:5173](http://127.0.0.1:5173)
4. Use two browsers (normal + incognito) for real-time / multi-user tests.

## Automated Tests

Current automated tests cover room-scoped backend API routes and real-time socket events (multi-room create/join/leave/host, tasks, timer, music, chat, presence). Tests use **Jest + Supertest + socket.io-client** with an in-memory MongoDB (`tests/setup.js`).

Run:

```bash
cd backend && npm install && npm test
```

175 automated tests total.

| Test file | Feature Tested | Tests | Covers |
|-----------|----------------|-------|--------|
| `auth.test.js` | login/signup, session | 12 | **POST /auth/signup:** creates user (no password hash), session cookie, `400 MISSING_FIELDS`, `409 USER_EXISTS`. **POST /auth/login:** success, wrong password / unknown email (`401`). **GET /auth/me:** `401` unauthenticated, returns user when authenticated. **POST /auth/logout:** destroys session, `401` when not logged in. |
| `room.test.js` | multi-room lifecycle | 29 | **POST /rooms:** auth required, create with host + code, default name. **POST /rooms/join:** by code, invalid/missing code, idempotent re-join. **GET /rooms:** member list / empty. **GET /rooms/:roomId:** details + members, `403 NOT_A_MEMBER`. **PATCH /rooms/:roomId:** host rename, non-host `403`. **POST .../leave:** participant leave, host blocked with others (`TRANSFER_HOST_FIRST`), last member closes room (`isActive: false`), re-join after leave, member list updates. **PATCH .../host:** transfer, non-host `403`, former host can leave after transfer, `room:host_transferred` socket. **DELETE /rooms/:roomId:** host delete, non-host `403`, cascade tasks/messages, `room:deleted` socket. |
| `tasks.test.js` | room-scoped tasks | 15 | **POST /rooms/:roomId/tasks:** `401` unauthenticated, creates task with defaults (`status: todo`, `priority: medium`, `roomId`), rejects empty title (`400 MISSING_TITLE`), accepts description/priority, non-mmber (`403 FORBIDDEN`). **GET /tasks:** `401` unauthenticated, returns empty `users` when no socket presence, scoped to room. **PATCH /tasks/:id:** owner can update, `404 TASK_NOT_FOUND`, `403 FORBIDDEN` for other user's task. **DELETE /tasks/:id:** owner can delete, `403` for other user, `404` for missing task. |
| `timer.test.js` | room timer HTTP + sockets | 26 | **GET/PATCH /rooms/:roomId/timer:** default state, start/pause/reset/configure, invalid action/mode, already running, duration bounds, non-member `403`. **Sockets:** `timer:update`, `timer:started` / `paused` / `reset` / `configured` / `expired`. **hostControlsTimer:** member allowed when false; non-host blocked when true; host allowed; applies to configure. **Cross-room isolation:** starting timer in room A does not change room B state or leak `timer:started`. |
| `timerState.test.js` | TimerState model | 3 | **TimerState model:** `ensureDefault` creates paused focus timer upon room creation, does not overwrite existing state, `getDurationForMode` returns 25 min (focus) and 5 min (break). |
| `socket.test.js` | presence + task sockets | 13 | **Connection:** rejects unauthenticated sockets (`connect_error: UNAUTHENTICATED`), missing `roomId`, non-member rejected. Sends `room:participants` on connect. **Presence:** `user:joined` when second user connects, `user:left` on disconnect. **Tasks:** `task:created`, `task:updated`, `task:deleted` broadcast to room. **GET /tasks:** returns connected users grouped with tasks (including empty `tasks: []`) and by room. |
| `chat.test.js` | room chat HTTP + sockets | 16 | **POST /rooms/:roomId/messages:** auth, non-member, create + trim, empty/missing/too-long body. **GET .../messages:** empty history, chronological order, multi-member visibility, room scoping, **history cap at 50** (keeps newest). **Sockets:** `chat:message` to same-room members only; no cross-room delivery. |
| `music.test.js` | shared room music queue / player sync | 48 | **GET .../music/queue:** empty default, `401` / `403` membership gates. **POST .../music/queue:** add track (`201`), subsequent tracks go into remaining `queue` (current stays), any member can add (shared), Spotify `getTrack` metadata enrichment when linked, graceful bare meta when lookup fails, `400 MISSING_FIELDS`. **DELETE .../queue/:trackId:** remove, advance when current removed, keep current when later track removed, clear `isPlaying` when last track removed, any member can remove, `404 TRACK_NOT_FOUND`, `403` non-member. **PATCH .../queue/reorder:** reorder preserving current track identity, reject empty / unknown / incomplete `orderedTrackIds`, any member can reorder. **PATCH .../music/playback:** updates **shared room state only** (does not call Spotify device APIs) — `401 SPOTIFY_NOT_LINKED`, `400 QUEUE_EMPTY`, play/pause/skip state, clear on skip past last, `400 INVALID_ACTION`, any linked member can control, `music:playback_updated`. **PATCH .../music/playback/sync:** applies shared state to the member's Web Playback device — play current URI / pause with `deviceId`, auth + membership gates, `401` when unlinked, `403 SPOTIFY_PREMIUM_REQUIRED`, `404 SPOTIFY_NO_DEVICE`. **Sockets:** `music:track_added`, `track_removed`, `queue_updated`, `playback_updated`. **Lifecycle:** `MusicQueue` created with room, reloads from Mongo after unload, cascaded on room delete. **Cross-room isolation:** queue + playback state/broadcasts do not leak room A → room B. |
| `spotify.test.js` | Spotify account endpoints | 9 | **GET /spotify/login:** `401` unauthenticated, `500 SPOTIFY_NOT_CONFIGURED`, returns `redirectUrl` when configured (mocked). **GET /spotify/search:** `401` unauthenticated, `400 MISSING_QUERY`, `401 SPOTIFY_NOT_LINKED`, returns results for linked account (mocked). **POST /spotify/refresh:** `401` when not linked, refreshes token for linked account (mocked). |
| `audio.test.js` | LiveKit token | 4 | **GET /audio/token:** `401` unauthenticated, `500 LIVEKIT_NOT_CONFIGURED` when env vars missing, returns JWT + `roomId` + `livekitUrl` when configured. |

## Manual Tests

Current manual tests continue to focus on happy path testing, i.e., minimal tests checking edge cases/failure conditions. This is intentional, and will be addressed in Beta milestone as features become fully implemented. Complete tests in order.


### Authentication

| Title | Steps | Expected |
|-------|-------|----------|
| Register a new account | Open site → Click Register → fill username, name, email, password | Account created, lands in home page |
| Register with missing fields | Submit with empty email or password | An error occurs, stays on form |
| Register duplicate email | Register again with same email | An error occurs, account not duplicated |
| Login with valid account | In an Incognito window → Login with prior credentials | Login succeeds, lands in home page |
| Login wrong password | Login with correct email, wrong password | An error occurs, stays on login |
| Login unknown email | Login with never-registered email | An error occurs, stays on login |
| Session survives refresh | While logged in, refresh the page | Account still authenticated |
| Logout | Create a room, then press Logout | Session cleared, redirects to login |

### Rooms

| Title | Steps | Expected |
|-------|-------|----------|
| Create a room | Logged-in User A creates a room | Room created, user is put into Room page |
| Share room code | Press Share Room | Code is visible, can press to copy, and usable for join |
| Join by code | User B enters User A’s code | User B joins, both are in the same room and see presence |
| Join invalid code | Enter nonsense code | User is not redirected to a room page |
| Join missing code | Submit empty code | User is not redirected to a room page |
| List my rooms | Open lobby page | Shows rooms the user belongs to |
| Two independent rooms | User A creates Room 1; User B creates Room 2. Try to add tasks, chat, adjust timer | Separate codes, no data is shared |
| Change room name | Create a room, select settings, and change the name. Press Save. | Select Settings again. Room name is changed. Select Leave Session. Room name is changed. |
| Delete Room | Create a room, select settings, type in END ROOM, and press End. | App redirects to lobby page. Room disappears from All Rooms list. |
| Leave room (participant) | User B joins User A’s room, then leaves | User B returns to lobby; User A remains in room |

### Presence, Timer, Tasks

| Title | Steps | Expected |
|-------|-------|----------|
| Two users in room | On a regular browser, log in with the above credentials (User A). On an incognito browser, create a new account with a different email and username (User B). | Each sees two columns in the study page |
| User A closes tab | User A closes tab | User A's column is removed for User B |
| User A rejoins | User A rejoins. Watch user B's screen | User A's column returns for User B |
| Default timer | View timer length in room | Paused focus timer at 25:00 |
| User B starts timer | Press Start for User B | Countdown syncs both users |
| User A pauses timer | Press Pause for User A | Time frozen both users |
| User A resets | Press Reset for User A | Timer reverts to full duration for both users |
| Switch Break/Focus when paused | Press Break/Focus when paused | Mode updates both users |
| Timer reaches 00:00 | Switch to Break mode, and let timer run. | Upon timer completion, "Time's up!" message appears on both pages. |
| Change Pomodoro Timer Length | Create a room, select settings, and change the Pomodoro Timer length. Press Save. | Timer is updated with correct length. |
| Change Short Break Timer Length | Create a room, select settings, and change the Short Break Timer length. Press Save. Navigate to Break | Timer is updated with correct length. |
| User A adds a task | Under User A's column, select Add Task, write a name, and press Add | Task is added to User A's column only, and User B sees the update |
| User B cannot add a task to User A | On User B's screen, ensure no Add Task button is present under User A's column. | User B cannot add a task |
| Add an empty task | Select Add Task, and then press Add | The Task title input remains, and no new task is added. |
| User A finishes task | On User A's screen, complete any task | Task disappears on both User A and User B's screen under User A's column |
| User A cannot complete User B's task | On User A's screen, complete any task on User B's screen | Task stays, and button does not react |

### Audio and Text Chat

| Title | Steps | Expected |
|-------|-------|----------|
| Send message | Log in as User A and User B on separate browsers. Join the same room. User A sends a message in room chat | Message appears for all members in room |
| "Your" messages correctly show | Log in as User A and User B on separate browsers. Join the same room. User A sends a message in room chat. User B sends a message in room chat | On User A's screen, User A's messages are prefaced with "You" and show on opposite sides with User B's messages. The same with User B in reverse. |
| Join call | User A joins call | After some time, a microphone prompt appears. Then, the user sees the audio call UI. |
| Join call (second user) | User B joins call | After some time, a microphone prompt appears. Then, both users see the audio call UI with both users present. |
| User B toggles mute | User B presses the mute button | The mute badge on User B's screen appears. Noise cannot be heard on the other side. |
| User A speaks with mic on | Make noise in the microphone | User A should have a speaking highlight around their profile picture. No echo is heard (as User B is mute) |
| User A leaves call | User A leaves the call with leave button | Join Call returns on User A's screen. User A disappears from User B's screen in the call |
| User B leaves call | User B leaves the call with leave button | Join Call returns on User B's screen. |

## Spotify Features

Note: Spotify Development APIs may not work if user is not added in the Spotify developer group. Moreover, user must have Spotify Premium to utilise features, including playing music and looking for songs. If issues arise, please let the group know and we can troubleshoot.

| Title | Steps | Expected |
|-------|-------|----------|
| Connect Spotify | In a room, select Connect Spotify | User authenticates with Spotify and returns successfully |
| Empty queue on new room | Open Music on a new room after linking | Now playing shows nothing / empty queue; play does not start a track |
| Search and add first track | Search a song → press + | Track is added to the queue |
| Second track queues behind current | Add another song | Queue list shows the second track; current track unchanged |
| Shared queue visibility | User B (same room, Spotify linked) opens Music / queue | Sees the same current track and queue as User A |
| Shared play (nothing is playing) | User A presses play | First song from queue plays, both linked members hear/see playback; shared `isPlaying` syncs |
| Shared pause | User B presses pause | Playback pauses for members; UI shows paused |
| Shared play (something is playing) | User A presses play | First song from queue plays, both linked members hear/see playback; shared `isPlaying` syncs |
| Shared skip | Either user presses skip | Next queued track becomes current (or clears if last); both UIs update |
| Local mute | Press mute on User A only | User A's volume mutes; User B is unaffected |
| Late joiner sync | User A queues + plays; User B joins the room afterward | User B's Music UI loads current track and queue and can sync playback once their player is ready |
| Play with empty queue | Press play with no tracks | No track starts; empty-queue behavior (no crash) |