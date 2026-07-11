# PomoSync

**Team Name**: Team PomoSync (Team 1)

**Project Name**: PomoSync

**Team Members:** Alison Co, Eric Shuai, Helen Zhou, Leo Shang

## Project Description

An online study platform where you study in a virtual room with friends. Users can see live tasks and todos from peers in the session, listen to music together, and set a shared pomodoro timer.

## Instructions

1. Inside of `backend`, make a copy of `.env.example` and rename it to `.env`
2. Replace the API keys with the ones provided to you via email.
3. **If you have run this Docker instance before:** There have been changes to our data structures requiring a reset of our containers. From root directory, run: `docker compose down -v`.
3. From root directory, run: `docker compose up --build`
4. Navigate to http://127.0.0.1:5173

# Milestone 3: Alpha Release

For M3, we ensured that primary features revolving around collaborative studying are working. This includes multi-room support, text chat, and adjusting room settings. UI polish and lower priority features, like user profile and leaderboards, will come in later releases. As multi-room and text chat were larger features, we will maintain our implementation of the individual Spotify music player and move the shared music queue to the Beta release.

In this milestone, users are able to log in and signup and stay logged in with a login session (standard feature). Users can create or join a room, view a list of rooms that they are currently in, and quickly rejoin a room they were last part of (non-trivial + standard feature). They are also able to add and complete tasks on their own task board and view synced tasks that others have added to their boards (non-trivial feature). Users can start and stop a synced Pomodoro timer, switch between Study/Focus modes, and change the length of the Focus and Short Break times (non-trivial feature). Users can communicate through live text and audio chat (non-trivial + standard feature). Users can play their own music using the Spotify player built in the app. Scaffolding for music still exists from M2, but is not yet fully implemented - shared music queue, profile, leaderboard, and overall UI fixes are deferred to next milestones.

## Milestone 3 Functionality

### Non-trivial features

| Feature | Status | Notes | How to use it|
|---------|--------|-------|--------------|
| Real-time sync: participants | Completed (backend + frontend) | Participants show up as new task boards when joining and disappear when leaving through Socket.IO.| After creating two new accounts using two seperate types of browsers, logging in, and joining the same room, the todo lists for the respective users will appear.|
| Real-time sync: timer | Completed (backend + frontend) | Timer functionality (start/stop, focus/break, adjust timer length) sync across users using Socket.IO. Missing setting to change long timer. | Click Start/Stop in timer widget and it syncs across all users. Use Settings to change the length of timer. |
| Real-time sync: tasks | Completed (backend + frontend) | Basic task functionality (add task, complete task) sync across users using Socket.IO which met the goals for M2. Can add UI polish, edit task, delete functionality, as well as feature to keep completed tasks visible. | Add/complete tasks and its updates reflect across all users. |
| Real-time sync: text chat | Completed (backend + frontend) | Text chat functionality works, users can message and all users will receive message indicating sender, time sent, and message. | Once in a room, open the chat and send messages. |
| Live audio chat | Completed (backend + frontend) | LiveKit join/mute/leave works. Audio can be heard across joined users. Can add additional presence functionality (like deafen). | Join room and enable mic to speak with others. When speaking, avatars should light up |
| Music synchronization | Complete (backend), Partial (frontend) | Spotify API connections and shared queue endpoints complete on backend. Frontend music player implementation currently functions as an individual music player that displays current music playback and controls. Frontend shared queue will be completed in Beta. | Connect Spotify in a room and play music |
| Concurrent room architecture | Complete (backend + frontend) | Multi-room architecture is in place in the app. Users can join and create multiple rooms and switch between rooms. All room data, like tasks and chat, are isolated to a room. | On the home page, create multiple rooms and switch between them. |

### Standard features

| Feature | Status | Notes | How to use it|
|---------|--------|-------|--------------|
| Login and sign up | Complete | Data persistency and authentication through login is complete | Register a new account on the signup page. Open a second browser or incognito window to log in with a separate account. |
| Session management | Complete | Session restore and logout works. | Login once and refresh page to see that it keeps session active |
| Study room dashboard | Partial | Basic cards for Timer + task view/create + chat + voice call completed. Buttons for sharing, settings, and logout/exit are also added to the UI. Layouts and designs are categorized as polish and can be done in next milestones. | Follow instructions mentioned in the non trivial features for the various features of the study room dashboard |
| Profile editing | Not started | | |
| Room sharing (create/join/sharing link) | Mostly completed (backend + frontend) | Users can share a room code to others to join the room. Will add link functionality in next release. | Create a room, then press Share. Copy the code, and join using a different account. |
| Points and leaderboard | Not started | | |

### Test Plan

Find it under /doc: [M3 Test Plan](doc/m3-test-plan.md)

# Milestone 2: MVP Prototype

For M2, we prioritized a single-room collaborative study experience (auth, timer, tasks, voice) to demonstrate what the core experience would look like once completed.

At its current MVP stage, users are able to log in and signup, stay logged in with a login session, and enter a shared default study room as standard features. They are also able to add and complete tasks on their own task board and view synced tasks that others have added to their boards, one of our non trivial features. Another non trivial feature is that users can start and stop a synced Pomodoro timer, and switch between Study/Focus modes. Scaffolding for music and audio chat exist but are not yet fully implemented. Text chat, multi-room support, dashboard, profile, and leaderboard are deferred to next milestones.

## Milestone 2 Functionality

### Non-trivial features

| Feature | Status | Notes | How to use it|
|---------|--------|-------|--------------|
| Real-time sync: participants | Completed (backend + frontend) | Participants show up as new task boards when joining and disappear when leaving through Socket.IO.| After creating two new accounts using two seperate types of browsers and logging in, the todo lists for the respective users will appear.|
| Real-time sync: timer, tasks | Completed (backend + frontend) | Basic timer functionality (start/stop, focus/break) sync across users using Socket.IO which met the goals for M2.| Click Start/Stop in timer widget and it syncs across all users|
| Real-time sync: tasks | Completed (backend + frontend) | Basic task functionality (add task, complete task) sync across users using Socket.IO which met the goals for M2.| Add/complete tasks and its updates reflect across all users|
| Real-time sync: text chat | Not started | | |
| Live audio chat | Partial | LiveKit join/mute/leave works. Audio can be heard across joined users. Missing webhook-based server sync and additional presence functionality (like deafen). Although only partially completed, this exploration displays that live audio is feasible, meeting our needs for M2|  Join room and enable mic to speak with others. When speaking, avatars should light up |
| Music synchronization | Partial | Spotify API connections complete, shared queue in progress. Frontend music player only displays current music playback and controls. Although not usable yet, a strong foundation for this feature has been built | |
| Concurrent room architecture | Not started | Currently using a single default room for MVP. | |

### Standard features

| Feature | Status | Notes | How to use it|
|---------|--------|-------|--------------|
| Login and sign up | Completed (backend + frontend) | The data persistency and authentication through login meets our needs for M2  | Register a new account on the signup page. Open a second browser or incognito window to log in with a separate account. |
| Session management | Completed | Session restore and logout works. The successful restoration of sessions is enough to satisfy M2's goals, alongside the ability to logout | Login once and refresh page to see that it keeps session active |
| Study room dashboard | Partial | Basic cards for Timer + task view/create + voice call completed. Layouts and designs to do for next milestones. However, the foundational work done for the dashboard meets the goals of M2. | Follow instructions mentioned in the non trivial features for the various features of the study room dashboard |
| Profile editing | Not started | | |
| Room sharing (create/join/sharing link) | Not started | | |
| Points and leaderboard | Not started | | |

### Test Plan

Find it under /doc: [M2 Test Plan](doc/m2-test-plan.md)
