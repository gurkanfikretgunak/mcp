"""
Mock GraphQL Backend Server for Testing

This is a simple GraphQL server for testing the MCP Gateway.
Run this server to test the gateway without a real backend.

Usage:
    python mock_backend.py
    or
    uvicorn mock_backend:app --reload --port 8081
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Dict, Any
import uvicorn

app = FastAPI(title="Mock GraphQL Backend", version="1.0.0")

# Add CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class GraphQLRequest(BaseModel):
    query: str
    operationName: Optional[str] = None
    variables: Optional[Dict[str, Any]] = None


class GraphQLResponse(BaseModel):
    data: Optional[Dict[str, Any]] = None
    errors: Optional[list] = None


@app.get("/")
async def root():
    return {
        "service": "Mock GraphQL Backend",
        "version": "1.0.0",
        "endpoint": "/graphql",
        "status": "running"
    }


@app.get("/health")
async def health():
    return {"status": "healthy", "service": "mock-graphql-backend"}


@app.post("/graphql")
async def graphql(request: GraphQLRequest):
    """
    Mock GraphQL endpoint that handles common queries
    """
    query = request.query.strip()
    
    # Handle introspection queries
    if "__typename" in query or "IntrospectionQuery" in query:
        return {
            "data": {
                "__typename": "Query"
            }
        }
    
    # Handle hello query
    if "hello" in query.lower():
        return {
            "data": {
                "hello": "Hello from Mock GraphQL Backend!"
            }
        }
    
    # Handle user queries
    if "user" in query.lower() or "users" in query.lower():
        variables = request.variables or {}
        user_id = variables.get("id", "1")
        
        if "users" in query.lower():
            # Return multiple users
            return {
                "data": {
                    "users": [
                        {
                            "id": "1",
                            "name": "John Doe",
                            "email": "john@example.com",
                            "posts": [
                                {
                                    "id": "1",
                                    "title": "First Post",
                                    "comments": [
                                        {"id": "1", "content": "Great post!"}
                                    ]
                                }
                            ]
                        },
                        {
                            "id": "2",
                            "name": "Jane Smith",
                            "email": "jane@example.com",
                            "posts": []
                        }
                    ]
                }
            }
        else:
            # Return single user
            return {
                "data": {
                    "user": {
                        "id": user_id,
                        "name": f"User {user_id}",
                        "email": f"user{user_id}@example.com",
                        "createdAt": "2024-01-01T00:00:00Z"
                    }
                }
            }
    
    # Handle mutations
    if "mutation" in query.lower() or "create" in query.lower():
        variables = request.variables or {}
        input_data = variables.get("input", {})
        
        return {
            "data": {
                "createUser": {
                    "id": "123",
                    "name": input_data.get("name", "New User"),
                    "email": input_data.get("email", "newuser@example.com"),
                    "createdAt": "2024-01-01T00:00:00Z"
                }
            }
        }
    
    # Default response for any other query
    return {
        "data": {
            "message": "Mock GraphQL response",
            "query": query[:100],  # First 100 chars
            "variables": request.variables
        }
    }


if __name__ == "__main__":
    print("Starting Mock GraphQL Backend Server...")
    print("Server will be available at: http://localhost:8081")
    print("GraphQL endpoint: http://localhost:8081/graphql")
    print("\nPress CTRL+C to stop the server")
    uvicorn.run(app, host="0.0.0.0", port=8081, log_level="info")

