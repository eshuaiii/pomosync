# PomoSync

**Team Name**: Team PomoSync (Team 1)

**Project Name**: PomoSync

**Team Members:** Alison Co, Eric Shuai, Helen Zhou, Leo Shang

## Project Description

An online study platform where you study in a virtual room with friends. Users can see live tasks and todos from peers in the session, listen to music together, and set a shared pomodoro timer.

## Instructions

1. Inside of `backend`, make a copy of `.env.example` and rename it to `.env`
2. Replace the API keys with the ones provided to you.
3. From root directory, run: `docker compose up --build`
4. Navigate to http://127.0.0.1:5173

## Milestone 2: MVP Prototype

For M2, we prioritized a single-room collaborative study experience (auth, timer, tasks, voice) to demonstrate what the core experience would look like once completed.

At its current MVP stage, users are able to log in and signup, and enter a shared default study room. They are able to add and complete tasks on their own task board and view tasks that others have added to their boards. Users can start and stop a synced Pomodoro timer, and switch between Study/Focus modes. Scaffolding for music and audio chat exist but are not yet fully implemented. Text chat, multi-room support, dashboard, profile, and leaderboard are deferred to next milestones.

### Non-trivial features

| Feature | Status | Notes |
|---------|--------|-------|
| Real-time sync: participants, timer, tasks | Working (backend + frontend) | Socket.IO sync for basic timer and tasks functionality is working.|
| Real-time sync: text chat, advanced timer/task functionality | Not started| |
| Live audio chat | Partial | LiveKit join/mute/leave works. Missing webhook-based server sync not enabled and additional presence functionality. |
| Music synchronization | Partial | Spotify API connections complete, shared queue in progress. Frontend music player only displays current music playback and controls. |
| Concurrent room architecture | Not started | Currently using a single default room for MVP. |

### Standard features

| Feature | Status | Notes |
|---------|--------|-------|
| Login and sign up | Working (backend + frontend) | |
| Session management | Partial | Session restore works; logout UI missing. |
| Study room dashboard | Partial | Basic cards for Timer + task view/create + voice call working. Layouts and designs for next milestones. |
| Profile editing | Not started | |
| Room sharing (create/join/rejoin) | Not started | |
| Points and leaderboard | Not started | |

### Test Plan

Find it under /doc: [Test Plan](doc/test-plan.md)