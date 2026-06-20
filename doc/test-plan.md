# MVP Test Plan

**Team Name**: Team PomoSync (Team 1)

**Project Name**: PomoSync

**Team Members:** Alison Co, Eric Shuai, Helen Zhou, Leo Shang

## 1 Introduction

PomoSync: shared study room, Pomodoro timer, tasks, voice (LiveKit), music (Spotify API). Jest+Supertest (not Mocha/Chai). Gaps: no logout UI, music UI stub.

## 2 Prerequisites

1. Copy `backend/.env.example` to `backend/.env` and fill API keys.
2. Run `docker compose up --build` from repo root.
3. Open http://127.0.0.1:5173
4. Use two browsers (normal + incognito) for real-time tests.

## 3 Automated Tests

```bash
cd backend && npm install && npm test
```

Expected: **6 suites, 49 tests** all pass. Uses in-memory MongoDB.

| Test file | Tests | Covers |
|-----------|-------|--------|
| auth.test.js | 11 | signup, login, logout, /auth/me |
| tasks.test.js | 12 | CRUD, ownership 403 |
| room.test.js | 5 | rooms, participants |
| timer.test.js | 11 | timer REST + sockets |
| timerState.test.js | 3 | defaults |
| socket.test.js | 7 | presence, task events |

Not covered: Spotify, LiveKit, frontend UI.

## 4 Manual Tests — Authentication

Mark Pass/Fail for each.

| ID | Steps | Expected |
|----|-------|----------|
| MAN-AUTH-01 | Register with all fields | Study room |
| MAN-AUTH-02 | Login | Study room |
| MAN-AUTH-03 | Refresh page | Stay logged in |
| MAN-AUTH-04 | Wrong password | Stay on login form |
| MAN-AUTH-05 | POST /auth/logout with cookie | Login screen after refresh |

## 5 Manual Tests — Presence, Timer, Tasks

| ID | Steps | Expected |
|----|-------|----------|
| MAN-PRES-01 | Two users in room | Each sees two columns |
| MAN-PRES-02 | User B closes tab | Column removed for User A |
| MAN-PRES-03 | User B rejoins | Column returns |
| MAN-TIMER-01 | User A starts timer | Countdown syncs both users |
| MAN-TIMER-02 | User A pauses | Time frozen both users |
| MAN-TIMER-03 | User A resets | Full duration both users |
| MAN-TIMER-04 | Switch Break/Focus when paused | Mode updates both users |
| MAN-TIMER-05 | Timer reaches 00:00 | "Time's up!" on both |
| MAN-TIMER-06 | Start while running | 400 ALREADY_RUNNING |
| MAN-TASK-01 | User A adds task | Syncs to User B live |
| MAN-TASK-02 | Inspect columns | Add only on "You" column |
| MAN-TASK-03 | Submit empty title | Rejected |
| MAN-TASK-04 | User A leaves | Column removed for B |
| MAN-TASK-05 | Click checkbox | Display-only |

## 6 Manual Tests — Voice, Music, Standard Features

| ID | Steps | Expected |
|----|-------|----------|
| MAN-VOICE-01 | Join call (LiveKit) | Call UI with avatar |
| MAN-VOICE-02 | Both join call | Each sees both avatars |
| MAN-VOICE-03 | Toggle mute | Badge updates |
| MAN-VOICE-04 | Leave call | Join Call returns |
| MAN-VOICE-05 | Speak with mic on | Speaking highlight |
| MAN-MUSIC-API-01 | GET /spotify/login | redirectUrl |
| MAN-MUSIC-API-02 | Complete OAuth | /?spotify=linked |
| MAN-MUSIC-API-03 | GET /spotify/search?q= | Track results |
| MAN-MUSIC-API-04 | POST music/queue | Track added 201 |
| MAN-MUSIC-API-05 | PATCH reorder | Queue reordered |
| MAN-MUSIC-API-06 | DELETE track | Track removed |
| MAN-MUSIC-API-07 | PATCH play | Music plays |
| MAN-MUSIC-API-08 | PATCH pause | Paused |
| MAN-MUSIC-API-09 | PATCH skip | Next track |
| MAN-MUSIC-API-10 | Play without Spotify | 401 |
| MAN-MUSIC-API-11 | Play without Premium | 403 |
| MAN-MUSIC-API-12 | Play with no device | 404 |
| MAN-MUSIC-UI-STUB-01..04 | TBD when Music UI ships | N/A |

### Standard Features Mapping

| Feature | Tests |
|---------|-------|
| Login and sign up | MAN-AUTH-*, auth.test.js |
| Session management | MAN-AUTH-03/05, auth.test.js |
| Study room dashboard | MAN-TIMER/TASK/VOICE-* |
| Real-time sync | MAN-PRES/TIMER/TASK-*, socket.test.js |
| RESTful API | All Jest suites |
| Docker deployment | docker compose up |
| Live audio chat | MAN-VOICE-* |
| Music synchronization | MAN-MUSIC-API-* |

### TA Checklist

**P1 (must pass):** docker up, :5173, npm test, MAN-AUTH 01-03, MAN-PRES 01-02, MAN-TIMER 01-03, MAN-TASK 01-02

**P2 (needs keys):** MAN-VOICE 01-02, MAN-MUSIC-API 02/04/07

## 7 Appendix
curl -c c.txt -X POST http://127.0.0.1:3000/auth/login -H "Content-Type: application/json" -d '{"email":"u@t.com","password":"pw"}'
curl -b c.txt -X POST http://127.0.0.1:3000/auth/logout
curl -b c.txt -X PATCH http://127.0.0.1:3000/rooms/mvp-room/timer -H "Content-Type: application/json" -d '{"action":"start","mode":"focus"}'
curl -b c.txt -X POST http://127.0.0.1:3000/tasks -H "Content-Type: application/json" -d '{"title":"Study for exam"}'
Sockets: timer:* user:* task:* music:*
Troubleshooting: ports 3000/5173/27017, LiveKit env, WS reconnect
