#!/bin/bash

# Start Mock GraphQL Backend Server
# This script starts the mock backend on port 8081

echo "Starting Mock GraphQL Backend Server..."
echo "========================================"
echo ""

# Check if Python is available
if command -v python3 &> /dev/null; then
    PYTHON_CMD=python3
elif command -v python &> /dev/null; then
    PYTHON_CMD=python
else
    echo "Error: Python is not installed or not in PATH"
    exit 1
fi

# Check if required packages are installed
if ! $PYTHON_CMD -c "import fastapi" 2>/dev/null; then
    echo "Installing required packages..."
    pip3 install fastapi uvicorn
fi

# Start the server
echo "Mock Backend will be available at: http://localhost:8081"
echo "Health check: http://localhost:8081/health"
echo "GraphQL endpoint: http://localhost:8081/graphql"
echo ""
echo "Press CTRL+C to stop the server"
echo ""

$PYTHON_CMD mock_backend.py

