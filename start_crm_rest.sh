#!/bin/bash

# Start CRM Employee Management MCP Server
# This script starts the CRM MCP server on port 8083

echo "Starting CRM Employee Management MCP Server..."
echo "=============================================="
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
    pip3 install -r requirements.txt
elif ! $PYTHON_CMD -c "import email_validator" 2>/dev/null; then
    echo "Installing missing email-validator package..."
    pip3 install email-validator
fi

# Start the server
echo "CRM MCP Server will be available at: http://localhost:8083"
echo "Health check: http://localhost:8083/health"
echo "API endpoints:"
echo "  - GET    /api/employees"
echo "  - GET    /api/employees/{id}"
echo "  - POST   /api/employees"
echo "  - PUT    /api/employees/{id}"
echo "  - DELETE /api/employees/{id}"
echo "  - GET    /api/employees/search?q={query}"
echo "  - GET    /api/employees/department/{dept}"
echo "  - GET    /api/employees/stats"
echo "  - GET    /api/departments"
echo ""
echo "Press CTRL+C to stop the server"
echo ""

$PYTHON_CMD crm_rest_server.py

