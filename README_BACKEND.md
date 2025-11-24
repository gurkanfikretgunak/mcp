# Backend Connection Troubleshooting

## Problem: "Connection refused or service not available"

This error means the Gateway cannot connect to the backend GraphQL service.

## Solutions

### Solution 1: Using Mock Backend (For Testing)

You can run a simple mock backend service for testing:

```bash
# Terminal 1: Start the Mock Backend
python mock_backend.py
# or
uvicorn mock_backend:app --reload --port 8081
```

The mock backend supports these endpoints:
- `GET /` - Server information
- `GET /health` - Health check
- `POST /graphql` - GraphQL endpoint

Supported queries:
- `query { hello }` - Simple hello query
- `query { user(id: "1") { id name email } }` - User query
- `query { users { id name email posts { id title } } }` - Users list
- `mutation { createUser(input: {name: "John", email: "john@example.com"}) { id name } }` - Mutation

### Solution 2: Starting Real Backend Service

If you have a real GraphQL backend service:

1. Start your backend service (should run on port 8081)
2. Check the `TARGET_GRAPHQL_URL` value in the `.env` file:
   ```
   TARGET_GRAPHQL_URL=http://localhost:8081/graphql
   ```
3. Restart the Gateway

### Solution 3: Changing Backend URL

If your backend service runs on a different port or address:

1. Edit the `.env` file:
   ```bash
   TARGET_GRAPHQL_URL=http://your-backend-host:port/graphql
   ```
2. Restart the Gateway

### Solution 4: Temporarily Disabling Authentication

You can disable authentication for testing:

1. In the `.env` file:
   ```
   ENABLE_AUTH=false
   ```
2. Restart the Gateway

## Checklist

- [ ] Is the backend service running? (`curl http://localhost:8081/health`)
- [ ] Is the Gateway running? (`curl http://localhost:8080/health`)
- [ ] Is the `TARGET_GRAPHQL_URL` in the `.env` file correct?
- [ ] Is port 8081 in use? (another service might be running)
- [ ] Are there any firewall/network issues?

## Test Commands

```bash
# Test the mock backend
curl -X POST http://localhost:8081/graphql \
  -H "Content-Type: application/json" \
  -d '{"query": "query { hello }"}'

# Test through Gateway
curl -X POST http://localhost:8080/graphql \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer test-token" \
  -d '{"query": "query { hello }"}'
```

