# CSC337 Lab Mid — FA23-BCS-006 — Variant 2 (6 mod 4 = 2)
A = Study Room · B = Booking (startTime, endTime) · 409 = time slot overlaps another booking · live event = `slot:taken`

## 1. Application diagram
Clients (Student web, Staff web, Admin) --HTTPS REST + JWT--> Express API
  Express API: [Auth router] [Rooms router] [Bookings router] -> middleware: authenticate (JWT) -> authorize (role) -> cache (rooms GET)
  -> Service layer (overlap check, state machine) -> Data layer (DB) ; Cache (Redis) ; Socket.IO hub (emits events)
Clients <--WebSocket (Socket.IO, JWT handshake)-- Socket.IO hub

## 2. Infrastructure diagram
Browser -> CDN/Load balancer (HTTPS, sticky sessions for WS) -> 2+ Node.js app instances (Express + Socket.IO)
  app instances -> MongoDB/PostgreSQL (primary, + replica)
  app instances -> Redis (cache for rooms + Socket.IO Redis adapter pub/sub so events reach clients on all instances)

## 3. Data model
User(id PK, name, email UNIQUE, passwordHash, role ENUM[student,staff,admin], createdAt)
Room(id PK, name, building, capacity INT>0, features[], isActive BOOL, createdAt, updatedAt)
Booking(id PK, roomId FK->Room, studentId FK->User, startTime, endTime, purpose,
        status ENUM[pending,confirmed,completed,cancelled], createdAt, updatedAt)
Relations: User 1—N Booking ; Room 1—N Booking
Constraints: startTime < endTime ; no two pending/confirmed bookings of same room where (s1 < e2 AND s2 < e1)
Index: Booking(roomId, startTime, endTime) ; Booking(studentId)

## 4. API contract (base /api, JSON, Authorization: Bearer <JWT>)
| Method | URI | Role | Body | Success | Errors |
|---|---|---|---|---|---|
| POST | /auth/register | public | name,email,password | 201 | 400, 409 email exists |
| POST | /auth/login | public | email,password | 200 {token,user} | 401 |
| GET | /rooms?building=&minCapacity= | any logged in | – | 200 (cached) | 401 |
| GET | /rooms/:id | any | – | 200 (cached) | 401, 404 |
| POST | /rooms | staff, admin | name,building,capacity,features | 201 + Location | 400, 401, 403 |
| PUT | /rooms/:id | staff, admin | full room | 200 | 400, 403, 404 |
| PATCH | /rooms/:id | staff, admin | partial | 200 | 403, 404 |
| DELETE | /rooms/:id | staff, admin | – | 204 | 403, 404, 409 active bookings |
| GET | /rooms/:id/availability?date= | any | – | 200 {taken[]} | 404 |
| GET | /rooms/:id/bookings?status= | staff, admin | – | 200 | 403, 404 |
| POST | /bookings | student | roomId,startTime,endTime,purpose | 201 status=pending | 400, 403, 404, **409 overlap** |
| GET | /bookings/me | student | – | 200 own list | 403 |
| GET | /bookings?status=&roomId= | staff, admin | – | 200 all | 403 |
| GET | /bookings/:id | owner student, staff, admin | – | 200 | 404 (also for other student's) |
| PATCH | /bookings/:id/status | staff: confirmed/completed/cancelled ; student: cancelled (own) | {status} | 200 | 403, 404, 422 illegal transition |

State machine: pending -> confirmed -> completed ; pending|confirmed -> cancelled. Anything else = 422.

## 5. Auth & RBAC matrix (JWT {sub, role}, expires 1h)
| Action | Student | Staff | Admin |
|---|---|---|---|
| Read rooms / availability | ✔ | ✔ | ✔ |
| Create / update / delete room | ✘ | ✔ | ✔ |
| Create booking | ✔ | ✘ | ✘ |
| Read own bookings | ✔ | – | – |
| Read any / all bookings | ✘ | ✔ | ✔ |
| List bookings of a room (nested) | ✘ | ✔ | ✔ |
| Cancel booking | own only | ✔ | ✔ |
| Confirm / complete booking | ✘ | ✔ | ✔ |
401 = no/invalid token, 403 = wrong role, 404 = not owner (hide existence).

## 6. Real-time event catalogue (Socket.IO, JWT in handshake)
| Event | Trigger | Audience (room) | Payload |
|---|---|---|---|
| slot:taken | booking created (pending) | everyone (broadcast) | bookingId, roomId, startTime, endTime |
| slot:released | booking cancelled | everyone | bookingId, roomId, startTime, endTime |
| room:changed | room created/updated/deleted | everyone | action, room |
| booking:created | new booking | `staff` | full booking |
| booking:updated | status change | `user:<studentId>` + `staff` | bookingId, roomId, from, to, updatedAt |
On connect: socket joins `user:<id>`; staff/admin also join `staff`. So a student only gets their own booking updates.

## 7. Caching plan
| What | Where | Key | TTL | Invalidation |
|---|---|---|---|---|
| Room list | Redis (cache-aside) + HTTP Cache-Control: public, max-age=60 | rooms:/api/rooms?<query> | 60 s | DEL rooms:* on POST/PUT/PATCH/DELETE room |
| Single room | Redis | rooms:/api/rooms/:id | 60 s | same |
| Availability | not cached (changes per booking; pushed live via slot:taken/released) | – | – | – |
| Bookings | never cached (private, per user) | – | – | Cache-Control: no-store |
Flow: GET -> check Redis -> HIT return (X-Cache: HIT) ; MISS -> DB -> store with TTL -> return.
