"""
CRM Employee Management MCP Server (Model Context Protocol)

A Model Context Protocol server that exposes CRM employee management functions
as tools that LLMs can use. Compatible with Claude Desktop, Cursor, and other
MCP-compatible clients.

Usage:
    python crm_mcp_server_mcp.py
    or
    python -m mcp.server.stdio crm_mcp_server_mcp
"""

import sys
import os
import site

# Ensure we import the official MCP SDK, not the local mcp package
# Get site-packages and add to path before current directory
site_packages = site.getsitepackages()
if site_packages:
    # Insert site-packages at the beginning to prioritize official SDK
    for sp in site_packages:
        if sp not in sys.path:
            sys.path.insert(0, sp)
        # Also check if mcp package exists there
        mcp_sdk_path = os.path.join(sp, 'mcp')
        if os.path.exists(mcp_sdk_path) and os.path.isdir(mcp_sdk_path):
            server_path = os.path.join(mcp_sdk_path, 'server')
            if os.path.exists(server_path):
                # Found official SDK, ensure it's prioritized
                break

# Now import the official MCP SDK
try:
    from mcp.server.stdio import stdio_server
    from mcp.server import Server
    from mcp.types import Tool, TextContent, ImageContent
    from mcp.server.models import InitializationOptions
except ImportError as e:
    print(f"Error importing MCP SDK: {e}")
    print("\nPlease ensure the official MCP SDK is installed:")
    print("  pip install git+https://github.com/modelcontextprotocol/python-sdk.git")
    print("\nOr if using the package from PyPI:")
    print("  pip install modelcontextprotocol")
    sys.exit(1)

import asyncio
from typing import Any, Sequence
import json
from datetime import datetime, date

# Import CRM data models and functions from the REST API server
# We'll reuse the same data store
from crm_mcp_server import (
    employees_db,
    initialize_sample_data,
    EmployeeStatus,
    EmployeeCreate,
    EmployeeUpdate,
)

# Initialize sample data if not already initialized
if not employees_db:
    initialize_sample_data()

# Create MCP server instance
app = Server("crm-employee-management")

# Helper function to convert employee dict to JSON-serializable format
def serialize_employee(emp: dict) -> dict:
    """Convert employee dict to JSON-serializable format"""
    result = emp.copy()
    # Ensure dates are strings
    if 'hireDate' in result and isinstance(result['hireDate'], date):
        result['hireDate'] = result['hireDate'].isoformat()
    if 'createdAt' in result and isinstance(result['createdAt'], str):
        # Already a string
        pass
    if 'updatedAt' in result and isinstance(result['updatedAt'], str):
        # Already a string
        pass
    return result


@app.list_tools()
async def list_tools() -> list[Tool]:
    """List all available CRM tools"""
    return [
        Tool(
            name="list_employees",
            description="List all employees with optional filtering by department, status, or search query. Supports pagination and sorting.",
            inputSchema={
                "type": "object",
                "properties": {
                    "department": {
                        "type": "string",
                        "description": "Filter by department name (e.g., 'Engineering', 'Sales')"
                    },
                    "status": {
                        "type": "string",
                        "enum": ["active", "inactive", "on_leave", "terminated"],
                        "description": "Filter by employee status"
                    },
                    "search": {
                        "type": "string",
                        "description": "Search in employee name, email, or position"
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Maximum number of results (default: 100, max: 1000)",
                        "minimum": 1,
                        "maximum": 1000,
                        "default": 100
                    },
                    "skip": {
                        "type": "integer",
                        "description": "Number of results to skip for pagination",
                        "minimum": 0,
                        "default": 0
                    }
                }
            }
        ),
        Tool(
            name="get_employee",
            description="Get detailed information about a specific employee by their ID.",
            inputSchema={
                "type": "object",
                "properties": {
                    "employee_id": {
                        "type": "string",
                        "description": "The unique ID of the employee (e.g., 'emp-001')"
                    }
                },
                "required": ["employee_id"]
            }
        ),
        Tool(
            name="create_employee",
            description="Create a new employee record in the CRM system.",
            inputSchema={
                "type": "object",
                "properties": {
                    "firstName": {
                        "type": "string",
                        "description": "Employee's first name"
                    },
                    "lastName": {
                        "type": "string",
                        "description": "Employee's last name"
                    },
                    "email": {
                        "type": "string",
                        "format": "email",
                        "description": "Employee's email address"
                    },
                    "phone": {
                        "type": "string",
                        "description": "Employee's phone number (optional)"
                    },
                    "department": {
                        "type": "string",
                        "description": "Department name (e.g., 'Engineering', 'Sales', 'HR')"
                    },
                    "position": {
                        "type": "string",
                        "description": "Job position/title"
                    },
                    "salary": {
                        "type": "number",
                        "description": "Annual salary (optional)"
                    },
                    "hireDate": {
                        "type": "string",
                        "format": "date",
                        "description": "Hire date in YYYY-MM-DD format"
                    },
                    "status": {
                        "type": "string",
                        "enum": ["active", "inactive", "on_leave", "terminated"],
                        "description": "Employee status (default: 'active')",
                        "default": "active"
                    },
                    "address": {
                        "type": "string",
                        "description": "Street address (optional)"
                    },
                    "city": {
                        "type": "string",
                        "description": "City (optional)"
                    },
                    "country": {
                        "type": "string",
                        "description": "Country (optional)"
                    },
                    "managerId": {
                        "type": "string",
                        "description": "ID of the employee's manager (optional)"
                    },
                    "skills": {
                        "type": "array",
                        "items": {"type": "string"},
                        "description": "List of skills (optional)"
                    },
                    "notes": {
                        "type": "string",
                        "description": "Additional notes about the employee (optional)"
                    }
                },
                "required": ["firstName", "lastName", "email", "department", "position", "hireDate"]
            }
        ),
        Tool(
            name="update_employee",
            description="Update an existing employee's information. Only provide fields that need to be updated.",
            inputSchema={
                "type": "object",
                "properties": {
                    "employee_id": {
                        "type": "string",
                        "description": "The unique ID of the employee to update"
                    },
                    "firstName": {"type": "string"},
                    "lastName": {"type": "string"},
                    "email": {"type": "string", "format": "email"},
                    "phone": {"type": "string"},
                    "department": {"type": "string"},
                    "position": {"type": "string"},
                    "salary": {"type": "number"},
                    "hireDate": {"type": "string", "format": "date"},
                    "status": {
                        "type": "string",
                        "enum": ["active", "inactive", "on_leave", "terminated"]
                    },
                    "address": {"type": "string"},
                    "city": {"type": "string"},
                    "country": {"type": "string"},
                    "managerId": {"type": "string"},
                    "skills": {
                        "type": "array",
                        "items": {"type": "string"}
                    },
                    "notes": {"type": "string"}
                },
                "required": ["employee_id"]
            }
        ),
        Tool(
            name="delete_employee",
            description="Delete an employee from the system (soft delete - sets status to 'terminated').",
            inputSchema={
                "type": "object",
                "properties": {
                    "employee_id": {
                        "type": "string",
                        "description": "The unique ID of the employee to delete"
                    }
                },
                "required": ["employee_id"]
            }
        ),
        Tool(
            name="search_employees",
            description="Search for employees by name, email, position, or department using a natural language query.",
            inputSchema={
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "Search query - will search in name, email, position, and department"
                    }
                },
                "required": ["query"]
            }
        ),
        Tool(
            name="get_employee_stats",
            description="Get statistics and analytics about employees including total count, status breakdown, department distribution, and salary statistics.",
            inputSchema={
                "type": "object",
                "properties": {}
            }
        ),
        Tool(
            name="get_departments",
            description="Get a list of all departments in the organization.",
            inputSchema={
                "type": "object",
                "properties": {}
            }
        )
    ]


@app.call_tool()
async def call_tool(name: str, arguments: dict) -> Sequence[TextContent | ImageContent]:
    """Handle tool calls from the LLM"""
    
    if name == "list_employees":
        filtered = list(employees_db.values())
        
        # Apply filters
        if arguments.get("department"):
            filtered = [e for e in filtered if e["department"].lower() == arguments["department"].lower()]
        
        if arguments.get("status"):
            filtered = [e for e in filtered if e["status"] == arguments["status"]]
        
        if arguments.get("search"):
            search_lower = arguments["search"].lower()
            filtered = [
                e for e in filtered
                if search_lower in e["firstName"].lower()
                or search_lower in e["lastName"].lower()
                or search_lower in e["email"].lower()
                or search_lower in e.get("position", "").lower()
            ]
        
        # Pagination
        skip = arguments.get("skip", 0)
        limit = arguments.get("limit", 100)
        paginated = filtered[skip:skip + limit]
        
        result = {
            "total": len(filtered),
            "count": len(paginated),
            "employees": [serialize_employee(e) for e in paginated]
        }
        
        return [TextContent(type="text", text=json.dumps(result, indent=2, ensure_ascii=False))]
    
    elif name == "get_employee":
        employee_id = arguments.get("employee_id")
        if employee_id not in employees_db:
            return [TextContent(
                type="text",
                text=json.dumps({"error": f"Employee with ID {employee_id} not found"}, indent=2)
            )]
        
        return [TextContent(
            type="text",
            text=json.dumps(serialize_employee(employees_db[employee_id]), indent=2, ensure_ascii=False)
        )]
    
    elif name == "create_employee":
        import uuid
        
        employee_id = f"emp-{str(uuid.uuid4())[:3].upper()}"
        now = datetime.utcnow().isoformat() + "Z"
        
        # Parse hireDate if it's a string
        hire_date = arguments.get("hireDate")
        if isinstance(hire_date, str):
            hire_date = datetime.fromisoformat(hire_date.replace("Z", "+00:00")).date()
        
        new_employee = {
            "id": employee_id,
            "firstName": arguments["firstName"],
            "lastName": arguments["lastName"],
            "email": arguments["email"],
            "phone": arguments.get("phone", ""),
            "department": arguments["department"],
            "position": arguments["position"],
            "salary": arguments.get("salary"),
            "hireDate": hire_date.isoformat() if isinstance(hire_date, date) else hire_date,
            "status": arguments.get("status", "active"),
            "address": arguments.get("address", ""),
            "city": arguments.get("city", ""),
            "country": arguments.get("country", ""),
            "managerId": arguments.get("managerId"),
            "skills": arguments.get("skills", []),
            "notes": arguments.get("notes", ""),
            "createdAt": now,
            "updatedAt": now
        }
        
        employees_db[employee_id] = new_employee
        
        return [TextContent(
            type="text",
            text=json.dumps({
                "success": True,
                "message": f"Employee created successfully",
                "employee": serialize_employee(new_employee)
            }, indent=2, ensure_ascii=False)
        )]
    
    elif name == "update_employee":
        employee_id = arguments.get("employee_id")
        if employee_id not in employees_db:
            return [TextContent(
                type="text",
                text=json.dumps({"error": f"Employee with ID {employee_id} not found"}, indent=2)
            )]
        
        existing = employees_db[employee_id]
        update_data = {k: v for k, v in arguments.items() if k != "employee_id" and v is not None}
        
        # Handle date conversion
        if "hireDate" in update_data and isinstance(update_data["hireDate"], str):
            update_data["hireDate"] = datetime.fromisoformat(update_data["hireDate"].replace("Z", "+00:00")).date().isoformat()
        
        for key, value in update_data.items():
            existing[key] = value
        
        existing["updatedAt"] = datetime.utcnow().isoformat() + "Z"
        
        return [TextContent(
            type="text",
            text=json.dumps({
                "success": True,
                "message": f"Employee updated successfully",
                "employee": serialize_employee(existing)
            }, indent=2, ensure_ascii=False)
        )]
    
    elif name == "delete_employee":
        employee_id = arguments.get("employee_id")
        if employee_id not in employees_db:
            return [TextContent(
                type="text",
                text=json.dumps({"error": f"Employee with ID {employee_id} not found"}, indent=2)
            )]
        
        employees_db[employee_id]["status"] = "terminated"
        employees_db[employee_id]["updatedAt"] = datetime.utcnow().isoformat() + "Z"
        
        return [TextContent(
            type="text",
            text=json.dumps({
                "success": True,
                "message": f"Employee {employee_id} deleted (status set to terminated)"
            }, indent=2)
        )]
    
    elif name == "search_employees":
        query = arguments.get("query", "").lower()
        results = []
        
        for emp in employees_db.values():
            if (query in emp["firstName"].lower()
                or query in emp["lastName"].lower()
                or query in emp["email"].lower()
                or query in emp.get("position", "").lower()
                or query in emp.get("department", "").lower()):
                results.append(serialize_employee(emp))
        
        return [TextContent(
            type="text",
            text=json.dumps({
                "query": arguments.get("query"),
                "count": len(results),
                "employees": results
            }, indent=2, ensure_ascii=False)
        )]
    
    elif name == "get_employee_stats":
        total = len(employees_db)
        active = len([e for e in employees_db.values() if e["status"] == "active"])
        inactive = len([e for e in employees_db.values() if e["status"] == "inactive"])
        on_leave = len([e for e in employees_db.values() if e["status"] == "on_leave"])
        terminated = len([e for e in employees_db.values() if e["status"] == "terminated"])
        
        by_department = {}
        for emp in employees_db.values():
            dept = emp["department"]
            by_department[dept] = by_department.get(dept, 0) + 1
        
        salaries = [e.get("salary", 0) for e in employees_db.values() if e.get("salary") is not None]
        avg_salary = sum(salaries) / len(salaries) if salaries else None
        total_salary = sum(salaries) if salaries else None
        
        stats = {
            "total": total,
            "active": active,
            "inactive": inactive,
            "onLeave": on_leave,
            "terminated": terminated,
            "byDepartment": by_department,
            "averageSalary": round(avg_salary, 2) if avg_salary else None,
            "totalSalary": round(total_salary, 2) if total_salary else None
        }
        
        return [TextContent(
            type="text",
            text=json.dumps(stats, indent=2, ensure_ascii=False)
        )]
    
    elif name == "get_departments":
        departments = sorted(set(e["department"] for e in employees_db.values()))
        return [TextContent(
            type="text",
            text=json.dumps({"departments": departments}, indent=2)
        )]
    
    else:
        return [TextContent(
            type="text",
            text=json.dumps({"error": f"Unknown tool: {name}"}, indent=2)
        )]


async def main():
    """Run the MCP server using stdio transport"""
    from mcp.server.stdio import stdio_server
    
    async with stdio_server() as (read_stream, write_stream):
        await app.run(
            read_stream,
            write_stream,
            InitializationOptions(
                server_name="crm-employee-management",
                server_version="1.0.0",
                capabilities=app.get_capabilities(
                    notification_options=None,
                    experimental_capabilities=None,
                ),
            ),
        )


if __name__ == "__main__":
    print("Starting CRM Employee Management MCP Server...")
    print("This server exposes CRM functions as tools for LLMs.")
    print("Connect using Claude Desktop or other MCP-compatible clients.")
    print("\nPress CTRL+C to stop the server")
    asyncio.run(main())

