# Final Release Test Plan

**Team Name**: Team PomoSync (Team 1)

**Project Name**: PomoSync

**Team Members:** Alison Co, Eric Shuai, Helen Zhou, Leo Shang

## Prerequisites

1. Follow installation instructions in [README.md](../README.md)
2. Open [http://127.0.0.1:5173](http://127.0.0.1:5173)
3. Use two browsers (normal + incognito) for real-time / multi-user tests.
4. For Spotify tests: Premium account linked in the Spotify developer dashboard (same caveats as M4).

## Automated Tests

Current automated tests cover room-scoped backend API routes and real-time socket events (multi-room create/join/leave/host/kick/capacity, tasks, timer, music queue + playlist context, chat, presence), plus user profile management (including profile photo upload), and the global leaderboard. Tests use **Jest + Supertest + socket.io-client** with an in-memory MongoDB (`tests/setup.js`).

Run:

```bash
cd backend && npm install && npm test
```

213 automated tests total.


| Test file             | Feature Tested                         | Tests | Covers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------- | -------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth.test.js`        | login/signup, session                  | 14    | **POST /auth/signup:** creates user (no password hash), session cookie, `400 MISSING_FIELDS`, `400 INVALID_EMAIL`, `400 WEAK_PASSWORD`, `409 USER_EXISTS` (duplicate email or username). **POST /auth/login:** success, wrong password / unknown email (`401`). **GET /auth/me:** `401` unauthenticated, returns user when authenticated. **POST /auth/logout:** destroys session, `401` when not logged in.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `users.test.js`       | profile, password, photos, deletion    | 18    | **PATCH /users/:userId:** updates name/username, changes email (normalized), `400 INVALID_EMAIL`, `409 EMAIL_TAKEN`, `403 FORBIDDEN` when updating another user. **POST /users/:userId/photo:** upload + resize to WebP, serve via **GET .../photo**, reject non-image / corrupt image, `403` for another user. **DELETE /users/:userId/photo:** clears photo + bytes; account delete cascade-cleans `UserPhoto`. **PATCH /users/:userId/password:** success (old password fails login, new works), `401 INVALID_PASSWORD`, `400 WEAK_PASSWORD`, `403` for another user. **DELETE /users/:userId:** deletes account + ends session, cascade-cleans hosted rooms and user data (memberships, tasks, study sessions, chat, photos), `403` when deleting another user.                                                                                                                                                                                                                                                                                                                   |
| `leaderboard.test.js` | global study leaderboard               | 3     | **GET /leaderboard:** `401` unauthenticated, ranks users by `hoursStudied` descending (includes `rank`, `pomodoroSessions`, `tasksCompleted`, `points`), includes users with no study activity stubbed to zero stats.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `room.test.js`        | multi-room lifecycle + host + capacity | 36    | **POST /rooms:** auth required, create with host + code, default name. **POST /rooms/join:** by code, invalid/missing code, idempotent re-join, `403 ROOM_FULL` **at max 10 members** (existing members can still rejoin), `room:updated` member count. **GET /rooms:** member list / empty. **GET /rooms/:roomId:** details + members + `maxMembers`, `403 NOT_A_MEMBER`. **PATCH /rooms/:roomId:** host rename / settings, non-host `403`. **POST .../leave:** participant leave, host blocked with others (`TRANSFER_HOST_FIRST`), last member closes room (`isActive: false`), re-join after leave. **PATCH .../host:** transfer, non-host `403`, former host can leave after transfer, `room:host_transferred` socket. **Kick / code reset / expiry.** **DELETE /rooms/:roomId:** host delete, non-host `403`, cascade tasks/messages, `room:deleted` socket.                                                                                                                                                                                                                    |
| `tasks.test.js`       | room-scoped tasks                      | 15    | **POST /rooms/:roomId/tasks:** `401` unauthenticated, creates task with defaults (`status: todo`, `priority: medium`, `roomId`), rejects empty title (`400 MISSING_TITLE`), accepts description/priority, non-member (`403 FORBIDDEN`). **GET /tasks:** `401` unauthenticated, returns empty `users` when no socket presence, scoped to room. **PATCH /tasks/:id:** owner can update, `404 TASK_NOT_FOUND`, `403 FORBIDDEN` for other user's task. **DELETE /tasks/:id:** owner can delete, `403` for other user, `404` for missing task.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `timer.test.js`       | room timer HTTP + sockets              | 30    | **GET/PATCH /rooms/:roomId/timer:** default state, start/pause/reset/configure (focus, short break, **long break**), invalid action/mode, already running, duration bounds, non-member `403`. **Sockets:** `timer:update`, `timer:started` / `paused` / `reset` / `configured` / `expired`. **hostControlsTimer:** member allowed when false; non-host blocked when true; host allowed; applies to configure. **Cross-room isolation:** starting timer in room A does not change room B state or leak `timer:started`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `timerState.test.js`  | TimerState model                       | 3     | **TimerState model:** `ensureDefault` creates paused focus timer upon room creation, does not overwrite existing state, `getDurationForMode` returns 25 min (focus) and 5 min (break).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `socket.test.js`      | presence + task sockets                | 13    | **Connection:** rejects unauthenticated sockets (`connect_error: UNAUTHENTICATED`), missing `roomId`, non-member rejected. Sends `room:participants` on connect. **Presence:** `user:joined` when second user connects, `user:left` on disconnect. **Tasks:** `task:created`, `task:updated`, `task:deleted` broadcast to room. **GET /tasks:** returns connected users grouped with tasks (including empty `tasks: []`) and by room.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `chat.test.js`        | room chat HTTP + sockets               | 16    | **POST /rooms/:roomId/messages:** auth, non-member, create + trim, empty/missing/too-long body. **GET .../messages:** empty history, chronological order, multi-member visibility, room scoping, **history cap at 50** (keeps newest). **Sockets:** `chat:message` to same-room members only; no cross-room delivery.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `music.test.js`       | shared room music queue / playlists    | 52    | **GET .../music/queue:** empty default, `401` / `403` membership gates. **POST .../music/queue:** add track (`201`), subsequent tracks go into remaining `queue` (current stays), any member can add (shared), Spotify `getTrack` metadata enrichment when linked, graceful bare meta when lookup fails, `400 MISSING_FIELDS`. **DELETE .../queue/:trackId:** remove, advance when current removed, keep current when later track removed, clear `isPlaying` when last track removed, any member can remove, `404 TRACK_NOT_FOUND`, `403` non-member. **PATCH .../queue/reorder:** reorder preserving current track identity, reject empty / unknown / incomplete `orderedTrackIds`, any member can reorder. **PATCH .../music/playback:** play/pause/skip + **playlist context** (queued tracks play before continuing playlist; reject missing `playlistId` / empty playlist), shared room state, `music:playback_updated`. **PATCH .../music/playback/sync:** device sync gates (`SPOTIFY_NOT_LINKED`, `SPOTIFY_PREMIUM_REQUIRED`, `SPOTIFY_NO_DEVICE`). **Cross-room isolation.** |
| `spotify.test.js`     | Spotify account endpoints              | 9     | **GET /spotify/login:** `401` unauthenticated, `500 SPOTIFY_NOT_CONFIGURED`, returns `redirectUrl` when configured (mocked). **GET /spotify/search:** `401` unauthenticated, `400 MISSING_QUERY`, `401 SPOTIFY_NOT_LINKED`, returns results for linked account (mocked). **POST /spotify/refresh:** `401` when not linked, refreshes token for linked account (mocked).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `audio.test.js`       | LiveKit token                          | 4     | **GET /audio/token:** `401` unauthenticated, `500 LIVEKIT_NOT_CONFIGURED` when env vars missing, returns JWT + `roomId` + `livekitUrl` when configured.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |




## Manual Tests

Manual tests cover happy paths plus short error / edge cases (invalid input, permission denials, empty states). Complete tests in order. M5 adds coverage for **profile photos**, **host controls**, **room capacity**, **Spotify playlist queue**, **customizable themes**, and **focus screen** (sections below), on top of M4 regression coverage.

### Authentication


| Title                        | Steps                                                             | Expected                                |
| ---------------------------- | ----------------------------------------------------------------- | --------------------------------------- |
| Register a new account       | Open site → Click Register → fill username, name, email, password | Account created, lands in home page     |
| Register with missing fields | Submit with empty email or password                               | An error occurs, stays on form          |
| Register invalid email       | Submit with an invalid email (e.g. `not-an-email`)                | An error occurs, stays on form          |
| Register weak password       | Submit with a weak password (e.g. `weak`)                         | An error occurs, stays on form          |
| Register duplicate email     | Register again with same email                                    | An error occurs, account not duplicated |
| Register duplicate username  | Register again with same username, different email                | An error occurs, account not duplicated |
| Login with valid account     | In an Incognito window → Login with prior credentials             | Login succeeds, lands in home page      |
| Login wrong password         | Login with correct email, wrong password                          | An error occurs, stays on login         |
| Login unknown email          | Login with never-registered email                                 | An error occurs, stays on login         |
| Session survives refresh     | While logged in, refresh the page                                 | Account still authenticated             |
| Logout                       | Create a room, then press Logout                                  | Session cleared, redirects to login     |




### Profile


| Title                           | Steps                                                                                                                                                        | Expected                                                                                          |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| Open Edit Profile               | On the home page, open the avatar menu → Edit Profile                                                                                                        | Edit Profile dialog opens with current name, username, and email                                  |
| Update name and username        | Change name and username → Save                                                                                                                              | Dialog closes; avatar / identity reflect the new name and username                                |
| Change email                    | In Edit Profile, press Change next to Email → enter a new valid email → Save                                                                                 | Email updates; user can log in later with the new email                                           |
| Change email (invalid)          | Press Change next to Email → enter an invalid email → Save                                                                                                   | An error occurs; email is not changed                                                             |
| Change password                 | In Edit Profile, press Change next to Password → enter current password and a strong new password → Update Password → Log out → log in with the new password | Password updated; old password fails login; new password succeeds                                 |
| Change password (wrong current) | Press Change next to Password → enter wrong current password and a valid new password → Update Password                                                      | An error occurs; password is not changed                                                          |
| Change password (weak new)      | Enter correct current password and a weak new password (e.g. `weak`) → Update Password                                                                       | An error occurs; password is not changed                                                          |
| Username already taken          | Change username to one used by another account → Save                                                                                                        | An error occurs; username is not changed                                                          |
| Email already taken             | Change email to one used by another account → Save                                                                                                           | An error occurs; email is not changed                                                             |
| Delete without confirm phrase   | In Delete account, type something other than `DELETE` (or leave blank)                                                                                       | Delete button stays disabled / account is not deleted                                             |
| Delete account                  | In Edit Profile, type `DELETE` in the confirm field → press Delete                                                                                           | Account is removed; user is redirected to the login/landing flow and cannot log in with old creds |




### Profile Photos


| Title                       | Steps                                                                                                    | Expected                                                                                                    |
| --------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Upload profile photo        | Avatar menu → Edit Profile → Upload photo → choose a valid image under 5MB                               | Photo appears immediately in Edit Profile (no Save needed); avatar menu shows the photo instead of initials |
| Change profile photo        | With an existing photo, press Change photo → pick a different image                                      | New photo replaces the old one in Edit Profile and the avatar menu                                          |
| Remove profile photo        | In Edit Profile, press Remove                                                                            | Photo clears; avatar falls back to initials                                                                 |
| Reject oversized image      | Try uploading an image larger than 5MB                                                                   | Error shown (e.g. “Image must be 5MB or smaller”); previous photo / initials unchanged                      |
| Reject non-image file       | Try uploading a non-image file (e.g. `.txt`) if the OS file picker allows it                             | Upload fails with an error; photo unchanged                                                                 |                                                                      |
| Cancel file picker          | Press Upload photo → cancel the OS file dialog without choosing a file                                   | No error toast; photo unchanged                                                                             |
| Photo on home / leaderboard | After uploading, close Edit Profile and view the home page Leaderboard (and avatar menu)                 | Uploaded photo appears where that user’s avatar is shown                                                    |
| Photo on task board         | Join a room with User A (photo uploaded) and User B; open the task board                                 | User A’s column header shows their photo (User B sees it too after refresh / rejoin if needed)              |
| Photo in chat               | User A (with photo) sends a chat message; User B views chat                                              | Message avatar shows User A’s photo instead of initials                                                     |
| Photo in call roster        | User A (with photo) joins the call; User B (not necessarily in call) looks at the join-call roster chips | Roster chip shows User A’s photo                                                                            |
| Photo in call sidebar       | Both users join the call                                                                                 | Call avatars show uploaded photos when available                                                            |
| Photo on Spotify queue      | User A (with photo) adds a track to the queue; User B opens the queue                                    | “Added by” avatar on that queue row shows User A’s photo                                                    |




### Rooms


| Title                    | Steps                                                                              | Expected                                                                                 |
| ------------------------ | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Create a room            | Logged-in User A creates a room                                                    | Room created, user is put into Room page                                                 |
| Share room code          | Press Share Room                                                                   | Code is visible, can press to copy, and usable for join                                  |
| Join by code             | User B enters User A’s code                                                        | User B joins, both are in the same room and see presence                                 |
| Join invalid code        | Enter nonsense code                                                                | User is not redirected to a room page                                                    |
| Join missing code        | Submit empty code                                                                  | User is not redirected to a room page                                                    |
| List my rooms            | Open lobby page                                                                    | Shows rooms the user belongs to                                                          |
| Two independent rooms    | User A creates Room 1; User B creates Room 2. Try to add tasks, chat, adjust timer | Separate codes, no data is shared                                                        |
| Change room name         | Create a room, select settings, and change the name. Press Save.                   | Select Settings again. Room name is changed. Select Leave Session. Room name is changed. |
| Delete Room              | Create a room, select settings, type in END ROOM, and press End.                   | App redirects to lobby page. Room disappears from All Rooms list.                        |
| End room without phrase  | Host opens Settings → leave confirm field empty or mistype → try End               | End stays disabled / room is not deleted                                                 |
| Non-host cannot rename   | As User B (participant), open Settings and try to change the room name             | Name is not editable / save does not change the room for others                          |
| Leave room (participant) | User B joins User A’s room, then leaves                                            | User B returns to lobby; User A remains in room                                          |




### Host Controls


| Title                              | Steps                                                                                                           | Expected                                                                                                                            |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Host settings visible to host only | User A (host) opens Room Settings; User B (participant) opens Room Settings                                     | Host sees editable Host Settings (e.g. “Only the host can control the timer”); participant cannot change host-only settings         |
| Enable host-only timer             | Host enables **Only the host can control the timer** → Save. On User B, try Start / Pause / Reset / mode switch | User B’s timer controls are disabled (tooltip about host control); host can still control the timer; countdown still syncs for both |
| Disable host-only timer            | Host turns the setting off → Save. User B presses Start                                                         | User B can control the timer again; both UIs sync                                                                                   |
| Transfer host                      | Host opens a participant’s task-board menu → **Make host**                                                      | New host badge moves; former host can leave; `room:host_transferred` reflected for both users                                       |
| Host blocked from leaving          | With other members present, host presses Leave                                                                  | Leave is blocked with guidance to transfer host or end the room                                                                     |
| Kick member                        | Host opens a participant’s menu → **Remove from room**                                                          | Kicked user is sent home with a removed-from-room message; they no longer appear on the task board                                  |
| Participant cannot kick / transfer | As User B (participant), open menus on other users                                                              | Make host / Remove from room actions are not available                                                                              |
| Participant cannot reset code      | As User B, open Share Room                                                                                      | Reset code control is missing or rejected                                                                                           |
| Reset invite code                  | Host opens Share Room → Reset code; User B tries the old code; User C tries the new code                        | Old code fails; new code works                                                                                                      |
| End room                           | Host opens Settings → type `END ROOM` → End                                                                     | All members leave; room disappears from lobby lists                                                                                 |




### Room Capacity


| Title                      | Steps                                                                                                                  | Expected                                                            |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Capacity shown in room     | Create/join a room and look at the Participants header on the task board                                               | Shows `{current}/{max} members` with max **10**                     |
| Join when room has space   | With fewer than 10 members, User B joins by code                                                                       | Join succeeds; member count increments for everyone                 |
| Join when room is full     | Fill a room to 10 members (or simulate via backend/dev helpers if needed). Have an 11th user try to join with the code | Join fails with a room-full error; user is not added to the room    |
| Existing member can rejoin | With a full room, an existing member who left / refreshed rejoins with the same code                                   | Rejoin succeeds even though the room is at capacity for new members |




### Presence, Timer, Tasks


| Title                                | Steps                                                                                                                                                         | Expected                                                                 |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Two users in room                    | On a regular browser, log in with the above credentials (User A). On an incognito browser, create a new account with a different email and username (User B). | Each sees two columns in the study page                                  |
| User A closes tab                    | User A closes tab                                                                                                                                             | User A's column is removed for User B                                    |
| User A rejoins                       | User A rejoins. Watch user B's screen                                                                                                                         | User A's column returns for User B                                       |
| Default timer                        | View timer length in room                                                                                                                                     | Paused focus timer at 25:00                                              |
| User B starts timer                  | Press Start for User B                                                                                                                                        | Countdown syncs both users                                               |
| User A pauses timer                  | Press Pause for User A                                                                                                                                        | Time frozen both users                                                   |
| User A resets                        | Press Reset for User A                                                                                                                                        | Timer reverts to full duration for both users                            |
| Switch Break/Focus when paused       | Press Break/Focus when paused                                                                                                                                 | Mode updates both users                                                  |
| Timer reaches 00:00                  | Switch to Break mode, and let timer run.                                                                                                                      | Upon timer completion, "Time's up!" message appears on both pages.       |
| Change Pomodoro Timer Length         | Create a room, select settings, and change the Pomodoro Timer length. Press Save.                                                                             | Timer is updated with correct length.                                    |
| Change Short Break Timer Length      | Create a room, select settings, and change the Short Break Timer length. Press Save. Navigate to Break                                                        | Timer is updated with correct length.                                    |
| User A adds a task                   | Under User A's column, select Add Task, write a name, and press Add                                                                                           | Task is added to User A's column only, and User B sees the update        |
| User B cannot add a task to User A   | On User B's screen, ensure no Add Task button is present under User A's column.                                                                               | User B cannot add a task                                                 |
| Add an empty task                    | Select Add Task, and then press Add                                                                                                                           | The Task title input remains, and no new task is added.                  |
| User A finishes task                 | On User A's screen, complete any task                                                                                                                         | Task disappears on both User A and User B's screen under User A's column |
| User A cannot complete User B's task | On User A's screen, complete any task on User B's screen                                                                                                      | Task stays, and button does not react                                    |
| Start timer when already running     | Press Start while the timer is already running                                                                                                                | No crash; timer keeps running (Start ignored / shows Pause)              |
| Invalid timer length                 | In Settings, set Pomodoro / break length to 0 or a non-number if the UI allows → Save                                                                         | Invalid value rejected or clamped; timer stays usable                    |




### Leaderboard & Stats


| Title                            | Steps                                                                                                                                      | Expected                                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Hours / rank after focus session | Stay in a room for a long period of time, then return to home. Repeat with a second user who studies less or not at all if comparing ranks | Your Stats hours studied increases; Leaderboard ranks the user with more hours higher; Rank on Your Stats matches |
| View Your Stats on home          | Log in as a new user and open the home page                                                                                                | Your Stats shows hours studied, tasks completed, rooms joined, points (zeros for a fresh account)                 |
| View Leaderboard on home         | On the home page, look at the Leaderboard card                                                                                             | Leaderboard lists users with rank, name, username, and hours studied                                              |
| Rooms joined updates             | Create or join a room, then return to the home page                                                                                        | Your Stats → Rooms joined increases                                                                               |
| Tasks completed updates          | In a room, add and complete a task, then return to the home page                                                                           | Your Stats → Tasks completed and Points increase                                                                  |




### Audio and Text Chat


| Title                          | Steps                                                                                                                                          | Expected                                                                                                                                          |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Send message                   | Log in as User A and User B on separate browsers. Join the same room. User A sends a message in room chat                                      | Message appears for all members in room                                                                                                           |
| "Your" messages correctly show | Log in as User A and User B on separate browsers. Join the same room. User A sends a message in room chat. User B sends a message in room chat | On User A's screen, User A's messages are prefaced with "You" and show on opposite sides with User B's messages. The same with User B in reverse. |                                                
| Join call                      | User A joins call                                                                                                                              | After some time, a microphone prompt appears. Then, the user sees the audio call UI.                                                              |
| Deny microphone permission     | Join call and deny the browser mic prompt                                                                                                      | Clear failure / toast; user is not stuck mid-connecting                                                                                           |
| Join call (second user)        | User B joins call                                                                                                                              | After some time, a microphone prompt appears. Then, both users see the audio call UI with both users present.                                     |
| User B toggles mute            | User B presses the mute button                                                                                                                 | The mute badge on User B's screen appears. Noise cannot be heard on the other side.                                                               |
| User A speaks with mic on      | Make noise in the microphone                                                                                                                   | User A should have a speaking highlight around their profile picture. No echo is heard (as User B is mute)                                        |
| User A leaves call             | User A leaves the call with leave button                                                                                                       | Join Call returns on User A's screen. User A disappears from User B's screen in the call                                                          |
| User B leaves call             | User B leaves the call with leave button                                                                                                       | Join Call returns on User B's screen.                                                                                                             |




### Customizable Themes


| Title                     | Steps                                                                                      | Expected                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| Open Theme picker         | On the home page (or room), open the avatar menu → Theme                                   | Theme dialog opens with options (Green, Pink, Purple, Blue) |
| Switch theme              | Select a non-default theme (e.g. Pink)                                                     | UI colors update immediately for that user                  |
| Theme persists on refresh | With a non-default theme selected, refresh the page                                        | Theme remains applied (saved on this device)                |
| Theme is local only       | User A picks Pink; User B (other browser / account) stays on Green and views the same room | Only User A sees Pink; User B’s theme is unchanged          |
| Restore default           | Select Green                                                                               | App returns to the default green theme                      |
| Close theme without change | Open Theme → close / dismiss without picking a new option                                 | Current theme stays the same; no error                      |




### Focus Screen


| Title                    | Steps                                                                 | Expected                                                                                                                |
| ------------------------ | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Enter focus mode         | In a room, press the Focus mode (fullscreen) control on the timer     | Focus overlay opens with large timer, mode label, and Start/Pause + Reset                                               |
| Current task in focus    | Star / mark a current task on your board, then enter focus mode       | Focus screen shows that task title (or a prompt to star a task if none)                                                 |
| Control timer from focus | In focus mode, press Start then Pause then Reset                      | Timer behaves the same as the main UI and syncs to other room members                                                   |
| Host lock still applies  | Enable host-only timer; as a non-host, enter focus mode and try Start | Controls remain blocked for the non-host                                                                                |
| Focus with no current task | Enter focus mode without starring a task                            | Shows empty/prompt state (e.g. star a task); no crash                                                                   |
| Exit with button         | Press Exit focus mode                                                 | Overlay closes; room UI returns                                                                                         |
| Exit with Escape         | Enter focus mode → press Esc                                          | Overlay closes                                                                                                          |
| Music docked in focus    | With Spotify playing, enter focus mode                                | Full music chrome is replaced by a compact / docked Now Playing (or hidden if locally muted), without breaking playback |




## Spotify Features

Note: Spotify Development APIs may not work if user is not added in the Spotify developer group. Moreover, user must have Spotify Premium to utilise features, including playing music and looking for songs. If issues arise, please let the group know and we can troubleshoot.


| Title                              | Steps                                                  | Expected                                                                                         |
| ---------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| Connect Spotify                    | In a room, select Connect Spotify                      | User authenticates with Spotify and returns successfully                                         |
| Music controls before linking      | Open Music without connecting Spotify                  | Connect prompt shown; play/search unavailable until linked                                       |
| Empty queue on new room            | Open Music on a new room after linking                 | Now playing shows nothing / empty queue; play does not start a track                             |
| Search with no results             | Search a nonsense query that returns nothing           | Empty results; no crash                                                                          |
| Search and add first track         | Search a song → press + / Add                          | Track is added to the queue                                                                      |
| Second track queues behind current | Add another song                                       | Queue list shows the second track; current track unchanged                                       |
| Shared queue visibility            | User B (same room, Spotify linked) opens Music / queue | Sees the same current track and queue as User A                                                  |
| Shared play (nothing is playing)   | User A presses play                                    | First song from queue plays, both linked members hear/see playback; shared `isPlaying` syncs     |
| Shared pause                       | User B presses pause                                   | Playback pauses for members; UI shows paused                                                     |
| Shared play (something is playing) | User A presses play                                    | First song from queue plays, both linked members hear/see playback; shared `isPlaying` syncs     |
| Shared skip                        | Either user presses skip                               | Next queued track becomes current (or clears if last); both UIs update                           |
| Local mute                         | Press mute on User A only                              | User A's volume mutes; User B is unaffected                                                      |
| Late joiner sync                   | User A queues + plays; User B joins the room afterward | User B's Music UI loads current track and queue and can sync playback once their player is ready |
| Play with empty queue              | Press play with no tracks                              | No track starts; empty-queue behavior (no crash)                                                 |
| Skip with empty / last track       | Press skip with no next track                          | Queue clears / stays empty; no crash                                                             |
| Control without Premium            | With a Free Spotify account (if available), try play   | Clear Premium-required error; room does not break                                                |




### Spotify Playlist Queue


| Title                        | Steps                                                                                                              | Expected                                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Open queue panel             | In a room with Spotify linked, open Music → Show queue                                                             | Queue panel opens with Songs / Playlists tabs (or equivalent)                                  |
| Drag-reorder queue           | Add at least two tracks to UP NEXT → drag one above/below another                                                  | Order updates for User A and User B                                                            |
| Remove queued track          | On a queued track, press Remove                                                                                    | Track disappears from both users’ queues; if it was current, playback advances appropriately   |
| Browse suggested playlists   | Open Playlists tab                                                                                                 | Suggested playlists are listed (e.g. study / lofi style options)                               |
| Play a playlist              | Select a suggested playlist (or search / paste a playlist link) → Play                                             | Playback starts from that playlist; UI shows a “Playing from {name}” (or similar) context chip |
| Queue priority over playlist | While a playlist is playing, add a track to UP NEXT → let the current track finish (or skip into the queued track) | Queued track plays before the playlist continues                                               |
| Shared playlist context      | User A starts a playlist; User B opens Music                                                                       | User B sees the same playback / context and can sync once their player is ready                |
| Empty / invalid playlist     | Attempt to play an empty playlist or a bad playlist id/link if available                                           | Error / no crash; playback does not enter a broken state                                       |
| Invalid playlist link        | Paste a garbage playlist URL / URI → Play                                                                          | Error shown; current queue / playback unchanged                                                |
| Playlist search no results   | On Playlists tab, search a nonsense query                                                                          | Empty results; no crash                                                                        |


