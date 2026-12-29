# Task Management Application

A full-stack distributed task management system built with Go microservices backend and Next.js frontend.

**Live demo:** https://taskify.rayyanoumlil.com (sample data, no sign-up)

![A walk through the demo: the first page, tasks, projects, people, chats and documents](docs/demo.gif)

| First page | Tasks |
| --- | --- |
| ![The first page](docs/landing.png) | ![The task view, with sample data](docs/screenshot.png) |

## Architecture Overview

```
Browser (Next.js on Vercel)
   │  Bearer token for a private demo workspace
   ▼
API Gateway :8080          the only service reachable from outside
   ├── Task service          tasks and notes   → task-db
   ├── Project service       projects          → project-db
   ├── Chat service          chats, messages   → chat-db
   ├── Document service      files             → document-db
   └── Notification service  activity feed     → notification-db
```

The user and team services (`cmd/user-service`, `cmd/team-service`) are in the repo but the gateway does not expose them: the demo has no accounts.

### Demo workspaces

- `POST /session` creates a workspace, has each service fill it with sample data and returns that data with a token signed with `DEMO_TOKEN_SECRET`, valid for 7 days.
- Every other route needs that token. The gateway turns it into an `X-Workspace-ID` header, drops whatever the client sent, and every query filters on it.
- Data older than 8 days is deleted. Each workspace has row limits, and new sessions are rate limited.
- Files are kept in `document-db`: 3 MB each, 15 MB per workspace, 1 GB in all.
- A deleted task or file is only hidden, so it can be restored. It is removed for good later, once 10 minutes have passed.

## Technology Stack

**Backend:**
- Go 1.21+
- PostgreSQL 15
- Gin-Gonic
- Docker & Docker Compose

**Frontend:**
- Next.js 16
- TypeScript
- React 19
- Tailwind CSS
- Radix UI

## Project Structure

```
TaskAPP/
├── cmd/              # Microservices entry points
├── internal/         # Service logic (handler, service, repository)
├── pkg/              # Shared packages (database, config, middleware)
├── taskapp/          # Next.js frontend
├── docker-compose.yml
└── Dockerfile.*
```

## Setup

### Using Docker Compose

1. **Copy `env.example` to `.env`** and set `DEMO_TOKEN_SECRET`.

2. **Start all services:**
   ```bash
   docker-compose up --build
   ```

3. **Verify services:**
   ```bash
   docker-compose ps
   ```

4. **Check logs:**
   ```bash
   docker-compose logs -f [service-name]
   ```

### Running Frontend

1. **Navigate to frontend:**
   ```bash
   cd taskapp
   npm install
   ```

2. **Run development server:**
   ```bash
   npm run dev
   ```

The web app needs `NEXT_PUBLIC_API_URL` (locally `http://localhost:8080`). Without a reachable API it shows an error; it never falls back to made-up data. Run its tests with `npm test` (Node 22.6 or newer).

## API

Everything goes through the gateway. All routes but the first two need `Authorization: Bearer <token>`.

| Route | Purpose |
| --- | --- |
| `GET /health` | Health check |
| `POST /session` `{"today":"2026-12-29"}` | New demo workspace: its token and data |
| `GET /state` | Everything the web app shows, in one answer |
| `GET POST /tasks`, `PUT DELETE /tasks/:id` | Tasks, with assignee, project, due date, priority and checklist |
| `POST /tasks/:id/comments` | Comment on a task |
| `POST /tasks/:id/restore`, `POST /documents/:id/restore` | Undo a deletion |
| `GET POST /notes`, `PUT DELETE /notes/:id` | Notes |
| `GET POST /projects`, `PUT DELETE /projects/:id` | Projects. Deleting one deletes its tasks and documents |
| `GET POST /chats`, `POST /chats/:id/messages`, `PUT /chats/:id/read` | Chats |
| `GET POST /documents`, `DELETE /documents/:id` | Files. An upload carries its contents in base64; lists never do |
| `GET /documents/:id/contents` | One file, always as `application/octet-stream` |
| `GET POST /notifications` | Activity feed |

Tables are created and upgraded by each service when it starts (see `cmd/*/main.go`).

## Development

**Build services:**
```bash
go build -o bin/task-service ./cmd/task-service
go build -o bin/user-service ./cmd/user-service
go build -o bin/notification-service ./cmd/notification-service
go build -o bin/api-gateway ./cmd/api-gateway
```

**Run tests:**
```bash
go test ./...
# or, without Go installed:
docker compose -f docker-compose.test.yml run --rm test
```

GitHub Actions runs the Go checks and the web type check, tests and build on every push to `main`.

**Stop services:**
```bash
docker-compose down
```

## Troubleshooting

- **Port conflicts:** Change PORT environment variable
- **Database errors:** Verify PostgreSQL is running and credentials are correct
- **Service unreachable:** Check Docker network configuration
