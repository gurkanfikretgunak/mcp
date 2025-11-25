# Quick Start Guide

## Backend Connection Error Solution

If you're getting a `Connection refused or service not available` error, you need to start the mock backend.

## Quick Start

### 1. Start the Mock Backend

**Terminal 1** (open a new terminal and navigate to the project root):

```bash
# Method 1: Using the script
./start_mock_backend.sh

# Method 2: Manually
python3 mock_backend.py
# or
uvicorn mock_backend:app --reload --port 8081
```

When the mock backend starts, you will see:
```
INFO:     Uvicorn running on http://0.0.0.0:8081
```

### 2. Start the Gateway (skip if already running)

**Terminal 2** (another terminal, navigate to the project root):

```bash
uvicorn gateway.main:app --reload --host 0.0.0.0 --port 8080
```

### 3. Start the Inspector (skip if already running)

**Terminal 3** (another terminal, navigate to the inspector directory):

```bash
cd inspector
npm run dev
```

## Testing

### Test the Mock Backend

```bash
# Health check
curl http://localhost:8081/health

# GraphQL test
curl -X POST http://localhost:8081/graphql \
  -H "Content-Type: application/json" \
  -d '{"query": "query { hello }"}'
```

### Test Through Gateway

```bash
# Health check
curl http://localhost:8080/health

# GraphQL test (auth token required)
curl -X POST http://localhost:8080/graphql \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer test-token" \
  -d '{"query": "query { hello }"}'
```

## Troubleshooting

### Port 8081 in use

If port 8081 is already in use:

```bash
# Check the port
lsof -ti:8081

# If there is another process, stop it or use a different port
# Change the port number in mock_backend.py file
```

### Python not found

```bash
# Check if Python3 is installed
python3 --version

# Install Python if necessary (macOS)
brew install python3
```

### Missing dependencies

```bash
pip3 install fastapi uvicorn
```

## Mock Backend Supported Queries

- `query { hello }` - Simple test
- `query { user(id: "1") { id name email } }` - Single user
- `query { users { id name email posts { id title } } }` - Users list
- `mutation { createUser(input: {name: "John", email: "john@example.com"}) { id name } }` - Create user

## CRM MCP Server Endpoints

The CRM Employee Management server provides REST API endpoints:

**Employee Management:**
- `GET /api/employees` - List all employees (supports filtering, pagination, sorting)
- `GET /api/employees/{id}` - Get employee by ID
- `POST /api/employees` - Create new employee
- `PUT /api/employees/{id}` - Update employee
- `DELETE /api/employees/{id}` - Delete employee (soft delete)

**Search and Filtering:**
- `GET /api/employees/search?q={query}` - Search employees by name, email, position, or department
- `GET /api/employees/department/{dept}` - Get employees by department
- `GET /api/employees/stats` - Get employee statistics

**Other:**
- `GET /api/departments` - List all departments
- `GET /health` - Health check

**Example: Get all employees**
```bash
curl http://localhost:8083/api/employees
```

**Example: Create employee**
```bash
curl -X POST http://localhost:8083/api/employees \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@company.com",
    "department": "Engineering",
    "position": "Software Engineer",
    "hireDate": "2024-01-15",
    "status": "active"
  }'
```

## Important Notes

1. **Mock backend must be running** - The mock backend must be running for the Gateway to connect to the backend
2. **Port 8081** - Mock backend runs on port 8081 by default
3. **Gateway port 8080** - Gateway runs on port 8080
4. **CRM MCP Server port 8083** - CRM Employee Management server runs on port 8083
5. **Inspector port 3000** - Inspector runs on port 3000

## Starting All Services (Single Command)

### Option 1: Using the Development Launcher Script (Recommended)

The easiest way to start all services is using the `dev-live.sh` script:

```bash
# Make sure you're in the project root directory
./dev-live.sh
```

This script will:
- Check dependencies (Python, Node.js, npm)
- Check if ports are available
- Start all four services (Mock Backend, Gateway, CRM MCP Server, Inspector) in separate terminal windows
- Display informative status messages and service URLs

**Note:** On macOS, the script opens new Terminal windows for each service. On Linux, it uses `gnome-terminal`.

### Option 2: Manual Start (Alternative)

If you prefer to start services manually:

```bash
# Terminal 1 - Mock Backend
./start_mock_backend.sh

# Terminal 2 - Gateway
uvicorn gateway.main:app --reload --host 0.0.0.0 --port 8080

# Terminal 3 - CRM REST API Server
./start_crm_rest.sh
# or
python3 crm_rest_server.py

# Terminal 4 - Inspector
cd inspector && npm run dev
```

**Note:** Each service should run in a different terminal. Make sure you're in the project root directory before running these commands.

## Stopping All Services

To stop all services and free up ports:

```bash
./dev-live-shutdown.sh
```

This script will:
- Stop Mock Backend (port 8081)
- Stop Gateway (port 8080)
- Stop CRM MCP Server (port 8083)
- Stop Inspector (port 3000)
- Clean up any remaining processes
- Verify that all ports are free

**Note:** The script uses `kill -9` to forcefully terminate processes. Make sure you've saved your work before running it.

