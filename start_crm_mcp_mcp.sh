#!/bin/bash

# Start CRM Employee Management MCP Server (Model Context Protocol)
# This script starts the MCP server for LLM integration

echo "Starting CRM Employee Management MCP Server (MCP)..."
echo "====================================================="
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

# Get the script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
MCP_SERVER_PATH="$SCRIPT_DIR/crm_mcp_server_mcp.py"

# Check if MCP SDK is installed
if ! $PYTHON_CMD -c "import sys; import site; sys.path.insert(0, site.getsitepackages()[0] if site.getsitepackages() else ''); from mcp.server.stdio import stdio_server" 2>/dev/null; then
    echo "MCP SDK not found. Installing..."
    pip3 install git+https://github.com/modelcontextprotocol/python-sdk.git
fi

# Check if the MCP server file exists
if [ ! -f "$MCP_SERVER_PATH" ]; then
    echo "Error: MCP server file not found at $MCP_SERVER_PATH"
    exit 1
fi

echo "MCP Server will communicate via stdio (standard input/output)"
echo "This server is designed to be used by MCP clients like Claude Desktop or Cursor"
echo ""
echo "To use with Claude Desktop:"
echo "  1. Open Claude Desktop settings"
echo "  2. Add MCP server configuration (see MCP_SETUP.md)"
echo "  3. Restart Claude Desktop"
echo ""
echo "Server file: $MCP_SERVER_PATH"
echo ""
echo "Press CTRL+C to stop the server"
echo ""

# Run the MCP server
$PYTHON_CMD "$MCP_SERVER_PATH"

