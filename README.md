# ByMap Moderation Console

A small web console for handling reports on posts and keeping a record of every moderation decision. Built for the ByMap PFE 2027 selection test (PRD-01). All data is synthetic.

## Demo video

[Watch the demo](https://youtu.be/62PI9yHeAWc)

## Screenshots

![Moderation queue](docs/queue.png)
![Filters](docs/filters.png)
![Filters](docs/filters1.png)
![Filters](docs/filters2.png)
![Statistics](docs/statistics.png)
![Audit log](docs/audit.png)


## Features

- Moderation queue: filters (status, reason, city), pagination, oldest first, report detail.
- Decisions: dismiss, remove post, warn author, suspend author (admin only), each with a written reason.
- Audit log page (admin only).
- Statistics: reports received and handled per day and per city, average handling time.

**Stack:** Node.js, Express, MongoDB, Mongoose, Angular, TypeScript, JWT, Jest, Supertest.

## Installation

### Requirements

- Node.js (an LTS release supported by Angular) and npm
- MongoDB Server (developed with 9.0) and MongoDB Shell (`mongosh`)

### 1. Configure MongoDB as a replica set

Decisions use transactions, which require a replica set. Add this to `mongod.cfg` (or `mongod.conf`):

```yaml
replication:
  replSetName: rs0
```

Restart MongoDB (Windows, as administrator: `Restart-Service MongoDB`), then initialize once:

```
mongosh --quiet --eval "rs.initiate({_id:'rs0', members:[{_id:0, host:'127.0.0.1:27017'}]})"
```

### 2. Backend

```
git clone https://github.com/Oumayma-miri/bymap-moderation-console.git
cd bymap-moderation-console/backend
npm install
copy .env.example .env      # macOS/Linux: cp .env.example .env
```

Edit `.env`: set `JWT_SECRET` to a long random value and `DEMO_PASSWORD` to a password of at least 8 characters. Then:

```
npm run seed
npm run dev
```

The API runs on `http://localhost:3000`.

> `npm run seed` resets the demo data, including the audit log. It is for development only.

### 3. Frontend

In a second terminal, from the project root:

```
cd frontend
npm install
npm start -- --proxy-config proxy.conf.json
```

Open `http://localhost:4200`.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@bymap.test` | your `DEMO_PASSWORD` |
| Moderator | `moderator@bymap.test` | your `DEMO_PASSWORD` |

Regular users cannot sign in to the console.

## Demo data

The seed creates 3 cities, 10 zones, 52 users (2 staff, 50 regular), 200 posts, 90 reports over the last 30 days and 30 audit entries. A fixed random seed keeps the content reproducible; dates are relative to the day you run it.

## Collection schema

| Collection | Main fields | Notes |
|---|---|---|
| `cities` | name, slug | slug is unique |
| `zones` | name, city | name is unique within a city |
| `users` | username, email, password, role, status, warningCount, city | roles: admin, moderator, user; status: active, suspended; password hashed with bcrypt |
| `posts` | author, city, zone, content, status, removedAt | status: active, removed; the zone must belong to the city |
| `reports` | post, city, reporter, reason, description, status, moderator, decision, decisionReason, handledAt | reasons: spam, scam, hateful_content, other; status: open, dismissed, resolved |
| `auditlogs` | actor, action, entityType, entityId, before, after, reason, createdAt | fields are immutable in Mongoose |

## API

All routes except login and health need the header `Authorization: Bearer <token>`.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /api/health` | public | Health check |
| `POST /api/auth/login` | public | `{ email, password }`, returns a token |
| `GET /api/auth/me` | admin, moderator | Current user |
| `GET /api/reports` | admin, moderator | Query: `status`, `reason`, `city`, `page`, `limit` (max 100) |
| `GET /api/reports/:id` | admin, moderator | Report with its post |
| `POST /api/reports/:id/decision` | admin, moderator | `{ action, reason }`; `suspend_author` is admin only |
| `GET /api/audit-logs` | admin | Newest first; `page`, `limit` |
| `GET /api/statistics` | admin, moderator | Daily and city totals, average handling time |

## Technical choices

- **Structure:** routes, controllers (input validation), services (business logic) and models are separated.
- **Transactions:** the sanction, the report updates and the audit entry succeed or fail together.
- **Permissions:** enforced by the API. The user's role and status are read from the database on each request, so a suspension applies immediately. Angular guards only adapt the interface.
- **Audit log:** the API has no route to change or delete entries.
- **City on reports:** copied from the post, to filter and aggregate without a join.
- **Statistics:** days are grouped in the `Africa/Tunis` timezone.
- **Three-click decision:** open the report, choose an action, confirm.

## Assumptions

- A decision applies to the post, so it closes all of that post's open reports.
- "Every action is logged" is read as every moderation decision.
- Both roles can see statistics.

## Tests

MongoDB must be running as a replica set.

```
cd backend
npm test
```

34 API tests in 6 suites cover authentication, permissions, reports, decisions, the audit log and statistics. The frontend has no automated tests.

Tests use a separate `bymap_test` database, which they erase. GitHub Actions runs the backend tests and the frontend build on each push. ESLint also checks the backend in CI; the frontend is not linted.

## Known limits

- Single-node replica set: enough for transactions, not highly available.
- Audit immutability is enforced by the application, not against direct database access.
- Sign-ins are not logged, and login has no rate limiting.
- The token is kept in `sessionStorage`, which injected scripts could read. An HttpOnly cookie with CSRF protection would be safer.
- CORS accepts all origins.
- Staff accounts cannot be sanctioned.
- Suspending an author closes reports on that post only, not on their other posts.
- Zone and city consistency is checked on document validation, not on every update query.
- Simultaneous decisions on the same post have not been tested.
- Pagination uses `skip`, which slows down on very large collections.
- Statistics cover all data, with no date range filter.
- The city filter lists only cities that have reports.
- The Angular proxy is for development; production needs its own `/api` forwarding.

## Use of AI

I used AI tools as assistants, each for a specific purpose:

- **ChatGPT:** understanding the requirements, planning the work within a short deadline and supporting the backend development.
- **GitHub Copilot:** coding assistance, fixing bugs and investigating failing tests.
- **Claude:** writing the Angular application from my API, setting up CI and linting, drafting this README, add caption to the demo video and helping with debugging.

I gave the tools project context, ran the code and tests on my own machine, and checked the main workflows and permissions. I am responsible for the final result and the choices described here.
