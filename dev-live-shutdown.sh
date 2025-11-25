#!/bin/bash

# MCP Development Environment Shutdown Script
# Stops all services and frees up ports (8081, 8080, 8083, 3000)
# Author: Gurkan Fikret Gunak

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo ""
echo -e "${CYAN}╔══════════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║     MCP Development Environment - Shutting Down Services    ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Function to kill process on a port
kill_port() {
    local port=$1
    local service_name=$2
    
    # Find process using the port
    local pid=$(lsof -ti:$port 2>/dev/null)
    
    if [ -z "$pid" ]; then
        echo -e "${YELLOW}⚠ Port $port ($service_name) is not in use${NC}"
        return 0
    fi
    
    echo -e "${BLUE}Stopping $service_name on port $port (PID: $pid)...${NC}"
    
    # Kill the process
    if kill -9 $pid 2>/dev/null; then
        echo -e "${GREEN}✓ Successfully stopped $service_name${NC}"
        return 0
    else
        echo -e "${RED}✗ Failed to stop $service_name${NC}"
        return 1
    fi
}

# Function to kill processes by name pattern
kill_by_name() {
    local pattern=$1
    local service_name=$2
    
    # Find processes matching the pattern
    local pids=$(pgrep -f "$pattern" 2>/dev/null || true)
    
    if [ -z "$pids" ]; then
        echo -e "${YELLOW}⚠ No $service_name processes found${NC}"
        return 0
    fi
    
    echo -e "${BLUE}Stopping $service_name processes...${NC}"
    
    for pid in $pids; do
        if kill -9 $pid 2>/dev/null; then
            echo -e "${GREEN}✓ Stopped $service_name (PID: $pid)${NC}"
        else
            echo -e "${RED}✗ Failed to stop process $pid${NC}"
        fi
    done
}

# Stop Mock Backend (port 8081)
echo -e "${CYAN}[1/3] Stopping Mock Backend...${NC}"
kill_port 8081 "Mock Backend"
kill_by_name "mock_backend.py" "Mock Backend"
echo ""

# Stop Gateway (port 8080)
echo -e "${CYAN}[2/3] Stopping Gateway...${NC}"
kill_port 8080 "Gateway"
kill_by_name "gateway.main:app" "Gateway"
kill_by_name "uvicorn.*gateway" "Gateway"
echo ""

# Stop CRM REST Server (port 8083)
echo -e "${CYAN}[3/4] Stopping CRM REST Server...${NC}"
kill_port 8083 "CRM REST Server"
kill_by_name "crm_rest_server.py" "CRM REST Server"
echo ""

# Stop Inspector (port 3000)
echo -e "${CYAN}[4/4] Stopping Inspector...${NC}"
kill_port 3000 "Inspector"
kill_by_name "next dev" "Inspector"
kill_by_name "next-server" "Inspector"
echo ""

# Additional cleanup - kill any remaining uvicorn processes
echo -e "${BLUE}Cleaning up remaining processes...${NC}"
kill_by_name "uvicorn" "Uvicorn processes" || true

# Wait a moment for processes to fully terminate
sleep 1

# Verify ports are free
echo ""
echo -e "${BLUE}Verifying ports are free...${NC}"
ports_free=true

if lsof -ti:8081 >/dev/null 2>&1; then
    echo -e "${RED}✗ Port 8081 is still in use${NC}"
    ports_free=false
else
    echo -e "${GREEN}✓ Port 8081 is free${NC}"
fi

if lsof -ti:8080 >/dev/null 2>&1; then
    echo -e "${RED}✗ Port 8080 is still in use${NC}"
    ports_free=false
else
    echo -e "${GREEN}✓ Port 8080 is free${NC}"
fi

if lsof -ti:8083 >/dev/null 2>&1; then
    echo -e "${RED}✗ Port 8083 is still in use${NC}"
    ports_free=false
else
    echo -e "${GREEN}✓ Port 8083 is free${NC}"
fi

if lsof -ti:3000 >/dev/null 2>&1; then
    echo -e "${RED}✗ Port 3000 is still in use${NC}"
    ports_free=false
else
    echo -e "${GREEN}✓ Port 3000 is free${NC}"
fi

echo ""
if [ "$ports_free" = true ]; then
    echo -e "${GREEN}╔══════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${GREEN}║           All Services Stopped Successfully!                ║${NC}"
    echo -e "${GREEN}╚══════════════════════════════════════════════════════════════╝${NC}"
else
    echo -e "${YELLOW}╔══════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${YELLOW}║     Some ports may still be in use. Check manually.        ║${NC}"
    echo -e "${YELLOW}╚══════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "${YELLOW}To manually check ports:${NC}"
    echo "  lsof -ti:8081  # Mock Backend"
    echo "  lsof -ti:8080  # Gateway"
    echo "  lsof -ti:8083  # CRM MCP Server"
    echo "  lsof -ti:3000  # Inspector"
fi

echo ""
echo -e "${CYAN}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}Author: Gurkan Fikret Gunak${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════════════════════${NC}"
echo ""

