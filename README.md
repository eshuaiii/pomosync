# PomoSync

**Team Name**: Team PomoSync (Team 1)

**Project Name**: PomoSync

**Team Members:** Alison Co, Eric Shuai, Helen Zhou, Leo Shang

## Project Description

An online study platform where you study in a virtual room with friends. Users can see live tasks and todos from peers in the session, listen to music together, and set a shared pomodoro timer.

## Goals

Our original goals for our shared study platform were the following:

- Shared pomodoro timer at the top of the page to allow students to focus
  - Ability to switch between focus, short break, and long break times
- Individual task boards for each participant with a section on where they can add tasks 
- Live updates for task completion via socket.io
- Live chat
- Live audio chat
- State management: persisting sessions and rooms, generating invite links, etc.
- Profile customization
- Gamification: points on a shared leaderboard
- Listening to music together

Throughout this project, we have met all of these goals. We have implemented our core functionality: timer, tasks, and live communication with the server and users in the room. Users can add their own tasks, edit tasks, set tasks as current, and complete or delete tasks, which will be reflected across all users in the room. We have audio and text chat, and a shared leaderboard tracking hours studied and tasks completed. Users can update their profile name, username, and password. Users can listen to music together by connecting their Spotify account, and add songs to the built-in queue system.

Moreover, we wanted to push ourselves to implement additional stretch goals. Notably, we have accomplished the following:

- A dedicated focus screen that only shows the timer and current task
- Customizable themes
- Room security: participant limits, rotating join codes, kick features
- Adding playlists to music player



## Key Features

- Single-page room dashboard to view participants studying with you, their tasks, and a timer.

<img src="doc/readme-1.png" alt="Single-page room dashboard to view participants studying with you, their tasks, and a timer." width="600" />

- Live synchronization between users for tasks, timers, and other functionality

<img src="doc/readme-2.gif" alt="Live synchronization between users for tasks, timers, and other functionality" width="600" />

- Live audio and text chat

<table>
  <tr>
    <td><img src="doc/readme-3-1.png" alt="Live text chat" width="300" /></td>
    <td><img src="doc/readme-3-2.png" alt="Live audio chat" width="200" /></td>
  </tr>
</table>

- Share rooms via code or link

<img src="doc/readme-4.png" alt="Share rooms via code or link" width="400" />

- Leaderboard and personal stats

<img src="doc/readme-5.png" alt="Leaderboard and personal stats" width="400" />

- Room and timer customization

<img src="doc/readme-6.png" alt="Room and timer customization" width="400" />

## Non-Trivial Features


| Feature                      | Status   | Notes                                                                                                                                                                                                                    |
| ---------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Real-time sync: participants | Complete | Participants show up as new task boards when joining and disappear when leaving through Socket.IO.                                                                                                                       |
| Real-time sync: timer        | Complete | Timer functionality (start/stop, focus/short break/long break, adjust timer length) sync across users using Socket.IO.                                                                                                   |
| Real-time sync: tasks        | Complete | Add task, edit task, set task as current, complete task, and remove task functionality complete.                                                                                                                         |
| Real-time sync: text chat    | Complete | Text chat functionality works, users can message and all users will receive message indicating sender, time sent, and message.                                                                                           |
| Live audio chat              | Complete | LiveKit join/mute/leave works. Audio can be heard across joined users.                                                                                                                                                   |
| Music synchronization        | Complete | Spotify SDK enables app to be recognized as Spotify device - shared queue implemented with socket events broadcasting music play/pause, skip, and adding to queue events. Queue can be reordered, and music can be mute. |
| Concurrent room architecture | Complete | Multi-room architecture is in place in the app. Users can join and create multiple rooms and switch between rooms. All room data, like tasks and chat, are isolated to a room.                                           |




## Instructions

1. Inside of `backend`, make a copy of `.env.example` and rename it to `.env`
2. Replace the API keys with the ones provided to you via email.
3. **If you have run this Docker instance before:** There have been changes to our data structures requiring a reset of our containers. From root directory, run: `docker compose down -v`.
4. From root directory, run: `docker compose up --build`
5. Navigate to [http://127.0.0.1:5173](http://127.0.0.1:5173)



# Mielstone 5: Final Release

For our final release, we closed remaining functionality gaps and delivered stretch goals.


| Feature                                    | Notes                                                                                                                                                                                                             | How to use it                                                                                                                                                                              |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Host controls & host leave                 | Host role is fully implemented, including transferring host duties and handling edge cases when a host leaves an active study room.                                                                               | As host, open a participant’s menu on their task board → **Make host**. Host leave is handled so the room stays consistent.                                                                |
| Stretch goal: Rotating share codes & links | Room invite codes and links rotate automatically and can be reset by the host so old invites stop working.                                                                                                        | Open **Share Room**, copy the code or link, or use **Reset code** (host only) to invalidate the previous invite.                                                                           |
| Stretch goal: Kick participants            | Hosts can remove participants from an active study room.                                                                                                                                                          | As host, open a participant’s menu on their task board → **Kick**.                                                                                                                         |
| Room capacity limit                        | Rooms enforce a maximum number of participants who can join at once.                                                                                                                                              | Create or join a room as usual; joins are blocked once the room reaches its participant limit.                                                                                             |
| Stretch goal: Spotify playlist queue       | Users can add full Spotify playlists to the shared queue, with fixes so playback stays room-scoped and advances correctly to the next track. Certain study playlists are also available for users to select from. | In the Spotify player, press Playlists, and either select one from the list or paste a playlist link/URI to add it to the queue; playback should stop when leaving the room and auto-skip. |
| Spotify tweaks                             | Spotify player now correctly skips songs and stops playback when leaving the room.                                                                                                                                | In the Spotify player, add some songs, let it play, and leave the room.                                                                                                                    |
| Further design cleanup                     | Additional UI polish across the app for a cleaner, more cohesive experience.                                                                                                                                      | Navigate through the home page and study room to see the updated design.                                                                                                                   |
| Stretch goal: Customizable themes          | Users can switch colour themes across the app.                                                                                                                                                                    | Open the theme picker in Profile and select a theme; it applies immediately.                                                                                                               |
| Stretch goal: Dedicated focus screen       | A simplified focus view that shows only the timer and the user’s current task.                                                                                                                                    | In the study room, click the focus mode button on the timer; press **Escape** or exit to return to the full room.                                                                          |
| A fun easter egg :)                        | See for yourself!                                                                                                                                                                                                 | Hold t and press anywhere on the screen.                                                                                                                                                   |




# Milestone 4: Beta Release

For M4, we focused on polishing the overall experience, completing features that were deferred from earlier milestones, and giving the application a major visual redesign. Assessing our progress relative to our M1 design document, we are at approximately **90% complete**.

We have made **no scope changes**: all functionality originally planned in M1 remains in scope, and the remaining work is UI polish and finishing touches. Our stretch goals (beyond the original M1 scope) are still in progress and planned for future work:

- **Focus Mode UI** (a single, simplified view of one task, the timer, and all participant's current task)
- **Customizable UI themes**
- **Profile picture uploading**



## Milestone 4 Functionality



### New functionality


| Feature                       | Notes                                                                                                                                             | How to use it                                                                                                   |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Major design overhaul         | Redesigned the UI across the home page, study room, and shared components (buttons, inputs, avatars, menus) for a cleaner and more cohesive look. | Navigate through the app to see the updated design.                                                             |
| New timer type (long break)   | Added a Long Break interval to the Pomodoro timer, in addition to the existing Focus and Short Break modes.                                       | Open the timer settings to configure the long break; it is used after the configured number of focus intervals. |
| User profile editing          | Users can edit their username, email, and password, with validation on email format and password requirements.                                    | Click your avatar in the top-right corner → **Edit Profile** → update your details and save.                    |
| Spotify player improvements   | The shared song queue can now be reordered via drag and drop.                                                                                     | In the Spotify player queue, drag a song to a new position to reorder it.                                       |
| Leaderboard and points system | Users earn points for their study activity, and a leaderboard ranks users by points.                                                              | View the leaderboard and your personal stats on the home page.                                                  |




# Milestone 4: Security Testing (XSS)

For M4 we audited the application for **Cross-Site Scripting (XSS)** by attempting to inject JavaScript through text inputs in our application and then tracing where that data is rendered back to the DOM.

**Summary of results:** No exploitable XSS was found. React escapes all rendered text by default, so injected scripts show up as plain text instead of running. However, we added one mitigation to a spot that puts user input into an HTML attribute (the profile photo `<img src>`) as a precaution.

### Input points tested

Every free-text field and the form post / endpoint it flows into:


| #   | Input field(s)                            | Component              | Endpoint                                   | Rendered back as                            |
| --- | ----------------------------------------- | ---------------------- | ------------------------------------------ | ------------------------------------------- |
| 1   | Name, Email, Username, Password           | `RegisterCard`         | `POST /auth/signup`                        | Name/username shown as JSX text             |
| 2   | Email, Password                           | `LoginCard`            | `POST /auth/login`                         | Not reflected as HTML                       |
| 3   | Room name                                 | `CreateRoomCard`       | `POST /rooms`                              | Room name shown as JSX text                 |
| 4   | Room code                                 | `JoinRoomCard`         | `POST /rooms/join`                         | Not reflected (validated code)              |
| 5   | Task title (add + inline edit)            | `UserTaskList`, `Task` | `POST`/`PATCH /rooms/:roomId/tasks`        | Task title shown as JSX text                |
| 6   | Chat message body                         | `ChatInput`            | `POST /rooms/:roomId/messages` + Socket.IO | Message body shown as JSX text              |
| 7   | Display name, username, profile photo URL | Profile update         | `PATCH /users/:userId`                     | Name/username as text; photo as `<img src>` |




### Tests attempted and results


| Payload                                 | Injected into                                         | Expected sink | Result                                                                               |
| --------------------------------------- | ----------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------ |
| `<script>alert('xss')</script>`         | Chat body, task title, room name/code, name, username | JSX text node | **Not executed** as rendered as literal text (React escapes `<`/`>`)                 |
| `<img src=x onerror=alert(1)>`          | Chat body, task title, room name                      | JSX text node | **Not executed** as it was rendered as literal text                                  |
| `';alert(1);//`                         | All text fields                                       | JSX text node | **Not executed** as it was treated as data, not code                                 |
| `javascript:alert(document.cookie)`     | Profile photo URL                                     | `<img src>`   | Not executed by `img`                                                                |
| `<script>` payloads via error responses | Any request triggering a backend error                | Error banner  | **Not executed** as backend returns JSON, banner renders the message as escaped text |




### Mitigations / changes made

No working exploit was found, but we added one safeguard as a precaution:

- **Server-side URL validation** — `PATCH /users/:userId` now rejects any profile photo URL that isn't `http(s)` (returns `400 INVALID_PROFILE_PHOTO`), so a `javascript:`/`data:` URL can never be stored.



# Milestone 3: Alpha Release

For M3, we ensured that primary features revolving around collaborative studying are working. This includes multi-room support, text chat, shared Spotify functionality (listening together, queue), and adjusting room settings. UI polish and lower priority features, like user profile and leaderboards, will come in later releases.

In this milestone, users are able to log in and signup and stay logged in with a login session (standard feature). Users can create or join a room, view a list of rooms that they are currently in, and quickly rejoin a room they were last part of (non-trivial + standard feature). They are also able to add and complete tasks on their own task board and view synced tasks that others have added to their boards (non-trivial feature). Users can start and stop a synced Pomodoro timer, switch between Study/Focus modes, and change the length of the Focus and Short Break times (non-trivial feature). Users can communicate through live text and audio chat (non-trivial + standard feature). Users can add songs to a shared queue and listen to music synced with everyone in the room using the Spotify player built in the app, and can play/pause, skip, and mute the player (non-trivial feature). Profile, leaderboard, and overall UI fixes are deferred to next milestones.

## Milestone 3 Functionality



### Non-trivial features


| Feature                      | Status                        | Notes                                                                                                                                                                                                                                   | How to use it                                                                                                                                                     |
| ---------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Real-time sync: participants | Complete (backend + frontend) | Participants show up as new task boards when joining and disappear when leaving through Socket.IO.                                                                                                                                      | After creating two new accounts using two seperate types of browsers, logging in, and joining the same room, the todo lists for the respective users will appear. |
| Real-time sync: timer        | Complete (backend + frontend) | Timer functionality (start/stop, focus/break, adjust timer length) sync across users using Socket.IO. Missing setting to change long timer.                                                                                             | Click Start/Stop in timer widget and it syncs across all users. Use Settings to change the length of timer.                                                       |
| Real-time sync: tasks        | Complete (backend + frontend) | Basic task functionality (add task, complete task) sync across users using Socket.IO which met the goals for M2. Can add UI polish, edit task, delete functionality, as well as feature to keep completed tasks visible.                | Add/complete tasks and its updates reflect across all users.                                                                                                      |
| Real-time sync: text chat    | Complete (backend + frontend) | Text chat functionality works, users can message and all users will receive message indicating sender, time sent, and message.                                                                                                          | Once in a room, open the chat and send messages.                                                                                                                  |
| Live audio chat              | Complete (backend + frontend) | LiveKit join/mute/leave works. Audio can be heard across joined users. Can add additional presence functionality (like deafen).                                                                                                         | Join room and enable mic to speak with others. When speaking, avatars should light up                                                                             |
| Music synchronization        | Complete (backend + frontend) | Spotify SDK enables app to be recognized as Spotify device - shared queue implemented with socket events broadcasting music play/pause, skip, and adding to queue events. Can add queue reordering, volume control, and minor UI fixes. | Connect Spotify in a room and play music by adding songs to the queue                                                                                             |
| Concurrent room architecture | Complete (backend + frontend) | Multi-room architecture is in place in the app. Users can join and create multiple rooms and switch between rooms. All room data, like tasks and chat, are isolated to a room.                                                          | On the home page, create multiple rooms and switch between them.                                                                                                  |




### Standard features


| Feature                                 | Status                                | Notes                                                                                                                                                                                                                              | How to use it                                                                                                           |
| --------------------------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Login and sign up                       | Complete                              | Data persistency and authentication through login is complete                                                                                                                                                                      | Register a new account on the signup page. Open a second browser or incognito window to log in with a separate account. |
| Session management                      | Complete                              | Session restore and logout works.                                                                                                                                                                                                  | Login once and refresh page to see that it keeps session active                                                         |
| Study room dashboard                    | Partial                               | Basic cards for Timer + task view/create + chat + voice call completed. Buttons for sharing, settings, and logout/exit are also added to the UI. Layouts and designs are categorized as polish and can be done in next milestones. | Follow instructions mentioned in the non trivial features for the various features of the study room dashboard          |
| Profile editing                         | Not started                           |                                                                                                                                                                                                                                    |                                                                                                                         |
| Room sharing (create/join/sharing link) | Mostly completed (backend + frontend) | Users can share a room code to others to join the room. Will add link functionality in next release.                                                                                                                               | Create a room, then press Share. Copy the code, and join using a different account.                                     |
| Points and leaderboard                  | Not started                           |                                                                                                                                                                                                                                    |                                                                                                                         |




### Test Plan

Find it under /doc: [M3 Test Plan](doc/m3-test-plan.md)

# Milestone 2: MVP Prototype

For M2, we prioritized a single-room collaborative study experience (auth, timer, tasks, voice) to demonstrate what the core experience would look like once completed.

At its current MVP stage, users are able to log in and signup, stay logged in with a login session, and enter a shared default study room as standard features. They are also able to add and complete tasks on their own task board and view synced tasks that others have added to their boards, one of our non trivial features. Another non trivial feature is that users can start and stop a synced Pomodoro timer, and switch between Study/Focus modes. Scaffolding for music and audio chat exist but are not yet fully implemented. Text chat, multi-room support, dashboard, profile, and leaderboard are deferred to next milestones.

## Milestone 2 Functionality



### Non-trivial features


| Feature                      | Status                         | Notes                                                                                                                                                                                                                                                                            | How to use it                                                                                                                             |
| ---------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Real-time sync: participants | Completed (backend + frontend) | Participants show up as new task boards when joining and disappear when leaving through Socket.IO.                                                                                                                                                                               | After creating two new accounts using two seperate types of browsers and logging in, the todo lists for the respective users will appear. |
| Real-time sync: timer, tasks | Completed (backend + frontend) | Basic timer functionality (start/stop, focus/break) sync across users using Socket.IO which met the goals for M2.                                                                                                                                                                | Click Start/Stop in timer widget and it syncs across all users                                                                            |
| Real-time sync: tasks        | Completed (backend + frontend) | Basic task functionality (add task, complete task) sync across users using Socket.IO which met the goals for M2.                                                                                                                                                                 | Add/complete tasks and its updates reflect across all users                                                                               |
| Real-time sync: text chat    | Not started                    |                                                                                                                                                                                                                                                                                  |                                                                                                                                           |
| Live audio chat              | Partial                        | LiveKit join/mute/leave works. Audio can be heard across joined users. Missing webhook-based server sync and additional presence functionality (like deafen). Although only partially completed, this exploration displays that live audio is feasible, meeting our needs for M2 | Join room and enable mic to speak with others. When speaking, avatars should light up                                                     |
| Music synchronization        | Partial                        | Spotify API connections complete, shared queue in progress. Frontend music player only displays current music playback and controls. Although not usable yet, a strong foundation for this feature has been built                                                                |                                                                                                                                           |
| Concurrent room architecture | Not started                    | Currently using a single default room for MVP.                                                                                                                                                                                                                                   |                                                                                                                                           |




### Standard features


| Feature                                 | Status                         | Notes                                                                                                                                                                                        | How to use it                                                                                                           |
| --------------------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Login and sign up                       | Completed (backend + frontend) | The data persistency and authentication through login meets our needs for M2                                                                                                                 | Register a new account on the signup page. Open a second browser or incognito window to log in with a separate account. |
| Session management                      | Completed                      | Session restore and logout works. The successful restoration of sessions is enough to satisfy M2's goals, alongside the ability to logout                                                    | Login once and refresh page to see that it keeps session active                                                         |
| Study room dashboard                    | Partial                        | Basic cards for Timer + task view/create + voice call completed. Layouts and designs to do for next milestones. However, the foundational work done for the dashboard meets the goals of M2. | Follow instructions mentioned in the non trivial features for the various features of the study room dashboard          |
| Profile editing                         | Not started                    |                                                                                                                                                                                              |                                                                                                                         |
| Room sharing (create/join/sharing link) | Not started                    |                                                                                                                                                                                              |                                                                                                                         |
| Points and leaderboard                  | Not started                    |                                                                                                                                                                                              |                                                                                                                         |




### Test Plan

Find it under /doc: [M2 Test Plan](doc/m2-test-plan.md)