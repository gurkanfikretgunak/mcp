"""
CRM Employee Management MCP Server

A comprehensive REST API server for managing employee data.
This server demonstrates MCP (Microservice Communication Protocol) integration
with a full-featured CRM employee management system.

Usage:
    python crm_rest_server.py
    or
    uvicorn crm_rest_server:app --reload --port 8083
"""

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime, date
from enum import Enum
import uvicorn
import uuid

app = FastAPI(title="CRM Employee Management MCP Server", version="1.0.0")

# Add CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Enums
class EmployeeStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    ON_LEAVE = "on_leave"
    TERMINATED = "terminated"


# Pydantic Models
class EmployeeBase(BaseModel):
    firstName: str = Field(..., min_length=1, max_length=100)
    lastName: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    phone: Optional[str] = Field(None, max_length=20)
    department: str = Field(..., min_length=1, max_length=100)
    position: str = Field(..., min_length=1, max_length=100)
    salary: Optional[float] = Field(None, ge=0)
    hireDate: date
    status: EmployeeStatus = EmployeeStatus.ACTIVE
    address: Optional[str] = Field(None, max_length=200)
    city: Optional[str] = Field(None, max_length=100)
    country: Optional[str] = Field(None, max_length=100)
    managerId: Optional[str] = None
    skills: List[str] = Field(default_factory=list)
    notes: Optional[str] = Field(None, max_length=1000)


class EmployeeCreate(EmployeeBase):
    pass


class EmployeeUpdate(BaseModel):
    firstName: Optional[str] = Field(None, min_length=1, max_length=100)
    lastName: Optional[str] = Field(None, min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=20)
    department: Optional[str] = Field(None, min_length=1, max_length=100)
    position: Optional[str] = Field(None, min_length=1, max_length=100)
    salary: Optional[float] = Field(None, ge=0)
    hireDate: Optional[date] = None
    status: Optional[EmployeeStatus] = None
    address: Optional[str] = Field(None, max_length=200)
    city: Optional[str] = Field(None, max_length=100)
    country: Optional[str] = Field(None, max_length=100)
    managerId: Optional[str] = None
    skills: Optional[List[str]] = None
    notes: Optional[str] = Field(None, max_length=1000)


class Employee(EmployeeBase):
    id: str
    createdAt: datetime
    updatedAt: datetime

    class Config:
        from_attributes = True


class EmployeeStats(BaseModel):
    total: int
    active: int
    inactive: int
    onLeave: int
    terminated: int
    byDepartment: Dict[str, int]
    averageSalary: Optional[float]
    totalSalary: Optional[float]


# In-memory data store
employees_db: Dict[str, Dict[str, Any]] = {}

# Initialize with sample data
def initialize_sample_data():
    """Initialize the database with sample employee data"""
    sample_employees = [
        {
            "id": "emp-001",
            "firstName": "Ahmet",
            "lastName": "Yılmaz",
            "email": "ahmet.yilmaz@company.com",
            "phone": "+90 555 123 4567",
            "department": "Engineering",
            "position": "Senior Software Engineer",
            "salary": 85000.0,
            "hireDate": "2020-03-15",
            "status": "active",
            "address": "Atatürk Cad. No:123",
            "city": "Istanbul",
            "country": "Turkey",
            "managerId": None,
            "skills": ["Python", "JavaScript", "React", "Node.js"],
            "notes": "Team lead candidate",
            "createdAt": "2020-03-15T10:00:00Z",
            "updatedAt": "2024-01-15T10:00:00Z"
        },
        {
            "id": "emp-002",
            "firstName": "Ayşe",
            "lastName": "Demir",
            "email": "ayse.demir@company.com",
            "phone": "+90 555 234 5678",
            "department": "Sales",
            "position": "Sales Manager",
            "salary": 75000.0,
            "hireDate": "2019-06-01",
            "status": "active",
            "address": "İstiklal Cad. No:45",
            "city": "Istanbul",
            "country": "Turkey",
            "managerId": None,
            "skills": ["Sales", "CRM", "Negotiation"],
            "notes": "Top performer",
            "createdAt": "2019-06-01T09:00:00Z",
            "updatedAt": "2024-01-10T14:30:00Z"
        },
        {
            "id": "emp-003",
            "firstName": "Mehmet",
            "lastName": "Kaya",
            "email": "mehmet.kaya@company.com",
            "phone": "+90 555 345 6789",
            "department": "Engineering",
            "position": "Software Engineer",
            "salary": 65000.0,
            "hireDate": "2021-09-10",
            "status": "active",
            "address": "Cumhuriyet Bulvarı No:78",
            "city": "Ankara",
            "country": "Turkey",
            "managerId": "emp-001",
            "skills": ["Java", "Spring Boot", "PostgreSQL"],
            "notes": "Fast learner",
            "createdAt": "2021-09-10T08:00:00Z",
            "updatedAt": "2023-12-20T16:00:00Z"
        },
        {
            "id": "emp-004",
            "firstName": "Fatma",
            "lastName": "Şahin",
            "email": "fatma.sahin@company.com",
            "phone": "+90 555 456 7890",
            "department": "HR",
            "position": "HR Manager",
            "salary": 70000.0,
            "hireDate": "2018-11-20",
            "status": "active",
            "address": "Kızılay Mah. No:12",
            "city": "Ankara",
            "country": "Turkey",
            "managerId": None,
            "skills": ["Recruitment", "Employee Relations", "Training"],
            "notes": "Experienced HR professional",
            "createdAt": "2018-11-20T10:00:00Z",
            "updatedAt": "2024-01-05T11:00:00Z"
        },
        {
            "id": "emp-005",
            "firstName": "Can",
            "lastName": "Özkan",
            "email": "can.ozkan@company.com",
            "phone": "+90 555 567 8901",
            "department": "Marketing",
            "position": "Marketing Specialist",
            "salary": 60000.0,
            "hireDate": "2022-01-15",
            "status": "active",
            "address": "Bağdat Cad. No:234",
            "city": "Istanbul",
            "country": "Turkey",
            "managerId": None,
            "skills": ["Digital Marketing", "SEO", "Content Creation"],
            "notes": "Creative marketer",
            "createdAt": "2022-01-15T09:30:00Z",
            "updatedAt": "2023-11-30T13:00:00Z"
        },
        {
            "id": "emp-006",
            "firstName": "Zeynep",
            "lastName": "Aydın",
            "email": "zeynep.aydin@company.com",
            "phone": "+90 555 678 9012",
            "department": "Engineering",
            "position": "Frontend Developer",
            "salary": 60000.0,
            "hireDate": "2022-05-20",
            "status": "active",
            "address": "Kadıköy Sahil Yolu No:56",
            "city": "Istanbul",
            "country": "Turkey",
            "managerId": "emp-001",
            "skills": ["React", "TypeScript", "CSS", "UI/UX"],
            "notes": "UI/UX enthusiast",
            "createdAt": "2022-05-20T10:00:00Z",
            "updatedAt": "2024-01-08T15:00:00Z"
        },
        {
            "id": "emp-007",
            "firstName": "Emre",
            "lastName": "Çelik",
            "email": "emre.celik@company.com",
            "phone": "+90 555 789 0123",
            "department": "Sales",
            "position": "Sales Representative",
            "salary": 55000.0,
            "hireDate": "2023-02-01",
            "status": "active",
            "address": "Taksim Meydanı No:89",
            "city": "Istanbul",
            "country": "Turkey",
            "managerId": "emp-002",
            "skills": ["Sales", "Customer Relations"],
            "notes": "New team member",
            "createdAt": "2023-02-01T08:00:00Z",
            "updatedAt": "2023-12-15T10:00:00Z"
        },
        {
            "id": "emp-008",
            "firstName": "Selin",
            "lastName": "Yıldız",
            "email": "selin.yildiz@company.com",
            "phone": "+90 555 890 1234",
            "department": "Finance",
            "position": "Financial Analyst",
            "salary": 68000.0,
            "hireDate": "2021-04-10",
            "status": "active",
            "address": "Levent Mah. No:145",
            "city": "Istanbul",
            "country": "Turkey",
            "managerId": None,
            "skills": ["Financial Analysis", "Excel", "Accounting"],
            "notes": "Detail-oriented",
            "createdAt": "2021-04-10T09:00:00Z",
            "updatedAt": "2023-12-28T14:00:00Z"
        },
        {
            "id": "emp-009",
            "firstName": "Burak",
            "lastName": "Arslan",
            "email": "burak.arslan@company.com",
            "phone": "+90 555 901 2345",
            "department": "Engineering",
            "position": "DevOps Engineer",
            "salary": 72000.0,
            "hireDate": "2020-08-25",
            "status": "active",
            "address": "Beşiktaş Cad. No:67",
            "city": "Istanbul",
            "country": "Turkey",
            "managerId": "emp-001",
            "skills": ["Docker", "Kubernetes", "AWS", "CI/CD"],
            "notes": "Infrastructure expert",
            "createdAt": "2020-08-25T10:00:00Z",
            "updatedAt": "2024-01-12T09:00:00Z"
        },
        {
            "id": "emp-010",
            "firstName": "Elif",
            "lastName": "Koç",
            "email": "elif.koc@company.com",
            "phone": "+90 555 012 3456",
            "department": "HR",
            "position": "HR Specialist",
            "salary": 58000.0,
            "hireDate": "2023-06-01",
            "status": "active",
            "address": "Üsküdar Sahil No:23",
            "city": "Istanbul",
            "country": "Turkey",
            "managerId": "emp-004",
            "skills": ["Recruitment", "Onboarding"],
            "notes": "Recent graduate",
            "createdAt": "2023-06-01T08:00:00Z",
            "updatedAt": "2023-12-10T12:00:00Z"
        },
        {
            "id": "emp-011",
            "firstName": "Kerem",
            "lastName": "Tunç",
            "email": "kerem.tunc@company.com",
            "phone": "+90 555 123 4568",
            "department": "Marketing",
            "position": "Content Manager",
            "salary": 62000.0,
            "hireDate": "2021-11-15",
            "status": "on_leave",
            "address": "Nişantaşı Cad. No:34",
            "city": "Istanbul",
            "country": "Turkey",
            "managerId": None,
            "skills": ["Content Strategy", "Social Media", "Copywriting"],
            "notes": "Currently on maternity leave",
            "createdAt": "2021-11-15T10:00:00Z",
            "updatedAt": "2023-12-01T10:00:00Z"
        },
        {
            "id": "emp-012",
            "firstName": "Deniz",
            "lastName": "Kurt",
            "email": "deniz.kurt@company.com",
            "phone": "+90 555 234 5679",
            "department": "Sales",
            "position": "Sales Representative",
            "salary": 54000.0,
            "hireDate": "2023-09-01",
            "status": "active",
            "address": "Beyoğlu Cad. No:78",
            "city": "Istanbul",
            "country": "Turkey",
            "managerId": "emp-002",
            "skills": ["Sales", "Cold Calling"],
            "notes": "Eager to learn",
            "createdAt": "2023-09-01T09:00:00Z",
            "updatedAt": "2023-12-20T11:00:00Z"
        }
    ]
    
    for emp in sample_employees:
        employees_db[emp["id"]] = emp


# Initialize sample data on startup
initialize_sample_data()


@app.get("/")
async def root():
    return {
        "service": "CRM Employee Management MCP Server",
        "version": "1.0.0",
        "description": "REST API for managing employee data",
        "endpoints": {
            "employees": "/api/employees",
            "health": "/health",
            "stats": "/api/employees/stats",
            "departments": "/api/departments"
        }
    }


@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "service": "crm-employee-management",
        "total_employees": len(employees_db)
    }


@app.get("/api/employees", response_model=List[Employee])
async def get_employees(
    department: Optional[str] = Query(None, description="Filter by department"),
    status: Optional[EmployeeStatus] = Query(None, description="Filter by status"),
    search: Optional[str] = Query(None, description="Search in name, email, or position"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(100, ge=1, le=1000, description="Maximum number of records to return"),
    sort_by: Optional[str] = Query("firstName", description="Field to sort by"),
    order: Optional[str] = Query("asc", regex="^(asc|desc)$", description="Sort order")
):
    """Get all employees with optional filtering, searching, and pagination"""
    filtered_employees = list(employees_db.values())
    
    # Filter by department
    if department:
        filtered_employees = [e for e in filtered_employees if e["department"].lower() == department.lower()]
    
    # Filter by status
    if status:
        filtered_employees = [e for e in filtered_employees if e["status"] == status.value]
    
    # Search
    if search:
        search_lower = search.lower()
        filtered_employees = [
            e for e in filtered_employees
            if search_lower in e["firstName"].lower()
            or search_lower in e["lastName"].lower()
            or search_lower in e["email"].lower()
            or search_lower in e.get("position", "").lower()
        ]
    
    # Sort
    reverse_order = order == "desc"
    try:
        filtered_employees.sort(key=lambda x: x.get(sort_by, ""), reverse=reverse_order)
    except (KeyError, TypeError):
        # If sort_by field doesn't exist, sort by firstName
        filtered_employees.sort(key=lambda x: x.get("firstName", ""), reverse=reverse_order)
    
    # Paginate
    paginated = filtered_employees[skip:skip + limit]
    
    return paginated


@app.get("/api/employees/{employee_id}", response_model=Employee)
async def get_employee(employee_id: str):
    """Get a specific employee by ID"""
    if employee_id not in employees_db:
        raise HTTPException(status_code=404, detail=f"Employee with ID {employee_id} not found")
    
    return employees_db[employee_id]


@app.post("/api/employees", response_model=Employee, status_code=201)
async def create_employee(employee: EmployeeCreate):
    """Create a new employee"""
    employee_id = f"emp-{str(uuid.uuid4())[:3].upper()}"
    now = datetime.utcnow().isoformat() + "Z"
    
    new_employee = {
        "id": employee_id,
        **employee.dict(),
        "hireDate": employee.hireDate.isoformat(),
        "status": employee.status.value,
        "createdAt": now,
        "updatedAt": now
    }
    
    employees_db[employee_id] = new_employee
    return new_employee


@app.put("/api/employees/{employee_id}", response_model=Employee)
async def update_employee(employee_id: str, employee_update: EmployeeUpdate):
    """Update an existing employee"""
    if employee_id not in employees_db:
        raise HTTPException(status_code=404, detail=f"Employee with ID {employee_id} not found")
    
    existing = employees_db[employee_id]
    update_data = employee_update.dict(exclude_unset=True)
    
    # Convert date objects to strings
    if "hireDate" in update_data and isinstance(update_data["hireDate"], date):
        update_data["hireDate"] = update_data["hireDate"].isoformat()
    
    # Convert status enum to string
    if "status" in update_data and isinstance(update_data["status"], EmployeeStatus):
        update_data["status"] = update_data["status"].value
    
    # Update fields
    for key, value in update_data.items():
        if value is not None:
            existing[key] = value
    
    existing["updatedAt"] = datetime.utcnow().isoformat() + "Z"
    
    return existing


@app.delete("/api/employees/{employee_id}", status_code=204)
async def delete_employee(employee_id: str):
    """Delete an employee (soft delete by setting status to terminated)"""
    if employee_id not in employees_db:
        raise HTTPException(status_code=404, detail=f"Employee with ID {employee_id} not found")
    
    employees_db[employee_id]["status"] = EmployeeStatus.TERMINATED.value
    employees_db[employee_id]["updatedAt"] = datetime.utcnow().isoformat() + "Z"
    
    return None


@app.get("/api/employees/search", response_model=List[Employee])
async def search_employees(q: str = Query(..., min_length=1, description="Search query")):
    """Search employees by name, email, position, or department"""
    query_lower = q.lower()
    results = []
    
    for emp in employees_db.values():
        if (query_lower in emp["firstName"].lower()
            or query_lower in emp["lastName"].lower()
            or query_lower in emp["email"].lower()
            or query_lower in emp.get("position", "").lower()
            or query_lower in emp.get("department", "").lower()):
            results.append(emp)
    
    return results


@app.get("/api/employees/department/{department}", response_model=List[Employee])
async def get_employees_by_department(department: str):
    """Get all employees in a specific department"""
    results = [e for e in employees_db.values() if e["department"].lower() == department.lower()]
    return results


@app.get("/api/employees/stats", response_model=EmployeeStats)
async def get_employee_stats():
    """Get employee statistics"""
    total = len(employees_db)
    active = len([e for e in employees_db.values() if e["status"] == "active"])
    inactive = len([e for e in employees_db.values() if e["status"] == "inactive"])
    on_leave = len([e for e in employees_db.values() if e["status"] == "on_leave"])
    terminated = len([e for e in employees_db.values() if e["status"] == "terminated"])
    
    # Count by department
    by_department = {}
    for emp in employees_db.values():
        dept = emp["department"]
        by_department[dept] = by_department.get(dept, 0) + 1
    
    # Calculate salary statistics
    salaries = [e.get("salary", 0) for e in employees_db.values() if e.get("salary") is not None]
    avg_salary = sum(salaries) / len(salaries) if salaries else None
    total_salary = sum(salaries) if salaries else None
    
    return {
        "total": total,
        "active": active,
        "inactive": inactive,
        "onLeave": on_leave,
        "terminated": terminated,
        "byDepartment": by_department,
        "averageSalary": round(avg_salary, 2) if avg_salary else None,
        "totalSalary": round(total_salary, 2) if total_salary else None
    }


@app.get("/api/departments")
async def get_departments():
    """Get list of all departments"""
    departments = set(e["department"] for e in employees_db.values())
    return sorted(list(departments))


if __name__ == "__main__":
    print("Starting CRM Employee Management MCP Server...")
    print("Server will be available at: http://localhost:8083")
    print("API endpoints:")
    print("  - GET    /api/employees")
    print("  - GET    /api/employees/{id}")
    print("  - POST   /api/employees")
    print("  - PUT    /api/employees/{id}")
    print("  - DELETE /api/employees/{id}")
    print("  - GET    /api/employees/search?q={query}")
    print("  - GET    /api/employees/department/{dept}")
    print("  - GET    /api/employees/stats")
    print("  - GET    /api/departments")
    print("\nPress CTRL+C to stop the server")
    uvicorn.run(app, host="0.0.0.0", port=8083, log_level="info")

