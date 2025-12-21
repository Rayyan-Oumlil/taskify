# Task Management Application

A full-stack distributed task management system built with Go microservices backend and Next.js frontend, demonstrating microservice architecture patterns, service decomposition, and containerization.

## Architecture Overview

This application follows the microservice architecture pattern with the following components:

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
       ▼
┌─────────────────┐
│   API Gateway   │ (Port 8080)
│  (Entry Point)  │
└────────┬─────────┘
         │
    ┌────┴────┬──────────────┐
    │         │              │
    ▼         ▼              ▼
┌────────┐ ┌────────┐ ┌──────────────┐
│  Task  │ │  User  │ │ Notification │
│Service │ │Service │ │   Service   │
│ :8081  │ │ :8082  │ │    :8083     │
└───┬────┘ └───┬────┘ └──────┬───────┘
    │          │             │
    ▼          ▼             ▼
┌────────┐ ┌────────┐ ┌──────────────┐
│Task DB│ │User DB │ │Notification  │
│ :5433  │ │ :5434  │ │    DB :5435  │
└────────┘ └────────┘ └──────────────┘
```

### Microservices

1. **API Gateway** (`cmd/api-gateway/`)
   - Single entry point for all client requests
   - Routes requests to appropriate microservices
   - Handles CORS and request proxying
   - Port: 8080

2. **Task Service** (`cmd/task-service/`)
   - Manages task CRUD operations
   - Owns task data model and business logic
   - PostgreSQL database for task storage
   - Port: 8081

3. **User Service** (`cmd/user-service/`)
   - Handles user management
   - User registration and authentication
   - PostgreSQL database for user storage
   - Port: 8082

4. **Notification Service** (`cmd/notification-service/`)
   - Handles task-related notifications
   - Can be extended for email/SMS notifications
   - PostgreSQL database for notification storage
   - Port: 8083

## Technology Stack

### Backend
- **Language**: Go 1.21+
- **Database**: PostgreSQL 15
- **HTTP Framework**: Gin-Gonic
- **Database Driver**: lib/pq
- **Containerization**: Docker & Docker Compose
- **Architecture Pattern**: Microservices with API Gateway

### Frontend
- **Framework**: Next.js 16
- **Language**: TypeScript
- **UI Library**: React 19
- **Styling**: Tailwind CSS
- **Components**: Radix UI (shadcn/ui)
- **State Management**: React Hooks

## Project Structure

```
TaskAPP/
├── cmd/                      # Go microservices entry points
│   ├── api-gateway/          # API Gateway service
│   ├── task-service/         # Task management service
│   ├── user-service/         # User management service
│   ├── notification-service/ # Notification service
│   ├── project-service/      # Project management service
│   ├── team-service/         # Team management service
│   ├── document-service/     # Document management service
│   └── chat-service/         # Chat service
├── internal/                 # Internal Go packages
│   ├── gateway/              # API Gateway handlers and routing
│   ├── task/                 # Task service logic
│   ├── user/                 # User service logic
│   ├── notification/         # Notification service logic
│   ├── project/              # Project service logic
│   ├── team/                 # Team service logic
│   ├── document/             # Document service logic
│   └── chat/                 # Chat service logic
├── pkg/                      # Shared Go packages
│   ├── database/             # Database connection utilities
│   ├── config/               # Configuration management
│   └── middleware/           # HTTP middleware
├── taskapp/                  # Next.js frontend application
│   ├── app/                  # Next.js app directory (pages)
│   ├── components/           # React components
│   ├── lib/                  # Utility functions and API hooks
│   └── package.json          # Frontend dependencies
├── docker-compose.yml        # Docker Compose configuration
├── Dockerfile.*              # Dockerfiles for each service
├── go.mod                    # Go module dependencies
└── README.md                 # This file
```

## Prerequisites

- Go 1.21 or higher
- Node.js 18+ and npm/yarn
- Docker and Docker Compose
- PostgreSQL (if running services locally without Docker)

## Setup Instructions

### Option 1: Using Docker Compose (Recommended)

1. **Clone the repository** (if applicable) or navigate to the project directory

2. **Start all services**:
   ```bash
   docker-compose up --build
   ```

   This will:
   - Build all service Docker images
   - Start PostgreSQL databases for each service
   - Start all microservices
   - Set up networking between services

3. **Verify services are running**:
   ```bash
   docker-compose ps
   ```

4. **Check logs**:
   ```bash
   docker-compose logs -f [service-name]
   ```

### Option 2: Running Locally (Without Docker)

1. **Install dependencies**:
   ```bash
   go mod download
   ```

2. **Set up PostgreSQL databases**:
   - Create three databases: `taskdb`, `userdb`, `notificationdb`
   - Or use the default `taskapp` database name

3. **Set environment variables** for each service:

   **Task Service**:
   ```bash
   export PORT=8081
   export DB_HOST=localhost
   export DB_PORT=5432
   export DB_USER=postgres
   export DB_PASSWORD=postgres
   export DB_NAME=taskdb
   ```

   **User Service**:
   ```bash
   export PORT=8082
   export DB_HOST=localhost
   export DB_PORT=5432
   export DB_USER=postgres
   export DB_PASSWORD=postgres
   export DB_NAME=userdb
   ```

   **Notification Service**:
   ```bash
   export PORT=8083
   export DB_HOST=localhost
   export DB_PORT=5432
   export DB_USER=postgres
   export DB_PASSWORD=postgres
   export DB_NAME=notificationdb
   ```

   **API Gateway**:
   ```bash
   export PORT=8080
   export TASK_SERVICE_URL=http://localhost:8081
   export USER_SERVICE_URL=http://localhost:8082
   export NOTIFICATION_SERVICE_URL=http://localhost:8083
   ```

4. **Run each service** in separate terminals:
   ```bash
   # Terminal 1 - Task Service
   go run cmd/task-service/main.go

   # Terminal 2 - User Service
   go run cmd/user-service/main.go

   # Terminal 3 - Notification Service
   go run cmd/notification-service/main.go

   # Terminal 4 - API Gateway
   go run cmd/api-gateway/main.go
   ```

### Option 3: Running Frontend

1. **Navigate to frontend directory**:
   ```bash
   cd taskapp
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set environment variables**:
   Create a `.env.local` file:
   ```bash
   NEXT_PUBLIC_API_URL=http://localhost:8080
   ```

4. **Run development server**:
   ```bash
   npm run dev
   ```

   The frontend will be available at `http://localhost:3000`

5. **Build for production**:
   ```bash
   npm run build
   npm start
   ```

## API Documentation

All API requests should be made through the API Gateway at `http://localhost:8080`.

### User Service Endpoints

#### Register a User
```http
POST /users/register
Content-Type: application/json

{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "securepassword123"
}
```

**Response:**
```json
{
  "id": 1,
  "username": "john_doe",
  "email": "john@example.com",
  "created_at": "2024-01-15T10:30:00Z"
}
```

#### Login
```http
POST /users/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "securepassword123"
}
```

**Response:**
```json
{
  "user": {
    "id": 1,
    "username": "john_doe",
    "email": "john@example.com",
    "created_at": "2024-01-15T10:30:00Z"
  },
  "token": "dummy-token"
}
```

#### Get User by ID
```http
GET /users/:id
```

**Response:**
```json
{
  "id": 1,
  "username": "john_doe",
  "email": "john@example.com",
  "created_at": "2024-01-15T10:30:00Z"
}
```

### Task Service Endpoints

#### Get All Tasks
```http
GET /tasks
```

**Response:**
```json
[
  {
    "id": 1,
    "title": "Complete project documentation",
    "description": "Write comprehensive README and API docs",
    "status": "pending",
    "user_id": 1,
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:30:00Z"
  }
]
```

#### Get Task by ID
```http
GET /tasks/:id
```

#### Create Task
```http
POST /tasks
Content-Type: application/json

{
  "title": "Complete project documentation",
  "description": "Write comprehensive README and API docs",
  "user_id": 1
}
```

**Response:**
```json
{
  "id": 1,
  "title": "Complete project documentation",
  "description": "Write comprehensive README and API docs",
  "status": "pending",
  "user_id": 1,
  "created_at": "2024-01-15T10:30:00Z",
  "updated_at": "2024-01-15T10:30:00Z"
}
```

#### Update Task
```http
PUT /tasks/:id
Content-Type: application/json

{
  "title": "Complete project documentation",
  "description": "Write comprehensive README and API docs",
  "status": "completed"
}
```

#### Delete Task
```http
DELETE /tasks/:id
```

**Response:**
```json
{
  "message": "task deleted successfully"
}
```

### Notification Service Endpoints

#### Create Notification
```http
POST /notifications
Content-Type: application/json

{
  "user_id": 1,
  "message": "Your task has been created",
  "task_id": 1
}
```

**Response:**
```json
{
  "id": 1,
  "user_id": 1,
  "message": "Your task has been created",
  "task_id": 1,
  "read": false,
  "created_at": "2024-01-15T10:30:00Z"
}
```

#### Get Notifications by User ID
```http
GET /notifications/:userId
```

**Response:**
```json
[
  {
    "id": 1,
    "user_id": 1,
    "message": "Your task has been created",
    "task_id": 1,
    "read": false,
    "created_at": "2024-01-15T10:30:00Z"
  }
]
```

### Health Check

```http
GET /health
```

**Response:**
```json
{
  "status": "healthy",
  "service": "api-gateway"
}
```

## Usage Examples

### Using cURL

1. **Register a user**:
   ```bash
   curl -X POST http://localhost:8080/users/register \
     -H "Content-Type: application/json" \
     -d '{"username":"john_doe","email":"john@example.com","password":"password123"}'
   ```

2. **Create a task**:
   ```bash
   curl -X POST http://localhost:8080/tasks \
     -H "Content-Type: application/json" \
     -d '{"title":"Learn Go","description":"Master Go programming","user_id":1}'
   ```

3. **Get all tasks**:
   ```bash
   curl http://localhost:8080/tasks
   ```

4. **Create a notification**:
   ```bash
   curl -X POST http://localhost:8080/notifications \
     -H "Content-Type: application/json" \
     -d '{"user_id":1,"message":"Task created successfully","task_id":1}'
   ```

### Using Postman or Similar Tools

Import the following collection structure:

- **Base URL**: `http://localhost:8080`
- **Headers**: `Content-Type: application/json`

## Database Schema

### Tasks Table
```sql
CREATE TABLE tasks (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    user_id INTEGER NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

### Users Table
```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

### Notifications Table
```sql
CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    message TEXT NOT NULL,
    task_id INTEGER,
    read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

## Key Features Demonstrated

1. **Microservice Patterns**:
   - Service decomposition and separation of concerns
   - API Gateway pattern for routing
   - Database per service pattern
   - Service-to-service communication

2. **Go Best Practices**:
   - Clean architecture (handler → service → repository)
   - Proper error handling
   - Context usage
   - Dependency injection

3. **RESTful APIs**:
   - Proper HTTP methods and status codes
   - JSON request/response format
   - Resource-based URLs

4. **Containerization**:
   - Multi-stage Docker builds
   - Docker Compose orchestration
   - Service networking
   - Health checks

5. **Configuration Management**:
   - Environment-based configuration
   - Service discovery via environment variables

## Development

### Running Tests

```bash
go test ./...
```

### Building Services

```bash
# Build all services
go build -o bin/task-service ./cmd/task-service
go build -o bin/user-service ./cmd/user-service
go build -o bin/notification-service ./cmd/notification-service
go build -o bin/api-gateway ./cmd/api-gateway
```

### Stopping Services

**Docker Compose:**
```bash
docker-compose down
```

**With volumes (removes database data):**
```bash
docker-compose down -v
```

## Troubleshooting

1. **Port already in use**: Change the PORT environment variable for the conflicting service
2. **Database connection errors**: Ensure PostgreSQL is running and credentials are correct
3. **Service not reachable**: Check Docker network configuration and service health
4. **Migration errors**: Ensure database exists and user has proper permissions

## Future Enhancements

- JWT-based authentication
- Service mesh integration (Istio/Linkerd)
- Message queue for async communication (RabbitMQ/Kafka)
- Distributed tracing (Jaeger/Zipkin)
- API rate limiting
- Request validation middleware
- Unit and integration tests
- CI/CD pipeline configuration

## License

This project is created for portfolio/CV demonstration purposes.

## Author

Created to demonstrate Go microservice architecture knowledge and best practices.

