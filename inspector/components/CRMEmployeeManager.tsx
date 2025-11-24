"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Plus, Search, Edit, Trash2, RefreshCw, X } from "lucide-react"
import { Employee, EmployeeCreate, EmployeeUpdate, EmployeeStats, RESTRequest } from "@/lib/types"
import { sendRESTRequest } from "@/lib/api"
import { useToast } from "@/components/ui/use-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface CRMEmployeeManagerProps {
  gatewayUrl: string
  crmUrl: string
  authToken?: string
}

export function CRMEmployeeManager({ gatewayUrl, crmUrl, authToken }: CRMEmployeeManagerProps) {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [stats, setStats] = useState<EmployeeStats | null>(null)
  const [departments, setDepartments] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null)
  const [formData, setFormData] = useState<EmployeeCreate>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    department: "",
    position: "",
    salary: undefined,
    hireDate: new Date().toISOString().split("T")[0],
    status: "active",
    address: "",
    city: "",
    country: "",
    managerId: "",
    skills: [],
    notes: "",
  })
  const { toast } = useToast()

  useEffect(() => {
    loadEmployees()
    loadStats()
    loadDepartments()
  }, [selectedDepartment, searchQuery])

  const loadEmployees = async () => {
    setIsLoading(true)
    try {
      let url = `${crmUrl}/api/employees`
      const params: Record<string, string> = {}
      
      if (selectedDepartment !== "all") {
        params.department = selectedDepartment
      }
      if (searchQuery) {
        params.search = searchQuery
      }

      const queryString = new URLSearchParams(params).toString()
      if (queryString) {
        url += `?${queryString}`
      }

      const request: RESTRequest = {
        method: "GET",
      }

      const result = await sendRESTRequest(gatewayUrl, url, request, authToken)
      
      if (result.status === 200) {
        // Handle different response formats
        if (Array.isArray(result.response)) {
          setEmployees(result.response)
        } else if (result.response?.data && Array.isArray(result.response.data)) {
          setEmployees(result.response.data)
        } else if (result.response?.data) {
          // Single employee wrapped in data
          setEmployees([result.response.data])
        } else {
          setEmployees([])
        }
      } else {
        // Extract detailed error message
        let errorMsg = `Failed to load employees (HTTP ${result.status})`
        if (result.response?.error) {
          errorMsg = result.response.error
        } else if (result.response?.detail?.message) {
          errorMsg = result.response.detail.message
        } else if (result.response?.detail?.error_code) {
          errorMsg = `${result.response.detail.error_code}: ${result.response.detail.message || "Unknown error"}`
        } else if (result.status === 0) {
          errorMsg = "Network error - Could not connect to gateway. Make sure the gateway is running."
        }
        throw new Error(errorMsg)
      }
    } catch (error) {
      const errorMessage = error instanceof Error 
        ? error.message 
        : typeof error === "string" 
        ? error 
        : "Failed to load employees"
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const loadStats = async () => {
    try {
      const url = `${crmUrl}/api/employees/stats`
      const request: RESTRequest = {
        method: "GET",
      }

      const result = await sendRESTRequest(gatewayUrl, url, request, authToken)
      
      if (result.status === 200 && result.response) {
        // Handle response that might be wrapped in data field
        const statsData = result.response.data || result.response
        setStats(statsData as EmployeeStats)
      }
    } catch (error) {
      // Silently fail for stats
    }
  }

  const loadDepartments = async () => {
    try {
      const url = `${crmUrl}/api/departments`
      const request: RESTRequest = {
        method: "GET",
      }

      const result = await sendRESTRequest(gatewayUrl, url, request, authToken)
      
      if (result.status === 200) {
        // Handle different response formats
        if (Array.isArray(result.response)) {
          setDepartments(result.response)
        } else if (result.response?.data && Array.isArray(result.response.data)) {
          setDepartments(result.response.data)
        } else {
          setDepartments([])
        }
      }
    } catch (error) {
      // Silently fail for departments
    }
  }

  const handleCreateEmployee = async () => {
    try {
      const url = `${crmUrl}/api/employees`
      const request: RESTRequest = {
        method: "POST",
        body: formData,
      }

      const result = await sendRESTRequest(gatewayUrl, url, request, authToken)
      
      if (result.status === 201 || result.status === 200) {
        toast({
          title: "Success",
          description: "Employee created successfully",
        })
        setIsDialogOpen(false)
        resetForm()
        await loadEmployees()
        await loadStats()
      } else {
        const errorMsg = result.response?.error || 
                        (typeof result.response === 'string' ? result.response : "Failed to create employee")
        throw new Error(errorMsg)
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create employee",
        variant: "destructive",
      })
    }
  }

  const handleUpdateEmployee = async () => {
    if (!editingEmployee) return

    try {
      const url = `${crmUrl}/api/employees/${editingEmployee.id}`
      const updateData: EmployeeUpdate = { ...formData }
      const request: RESTRequest = {
        method: "PUT",
        body: updateData,
      }

      const result = await sendRESTRequest(gatewayUrl, url, request, authToken)
      
      if (result.status === 200) {
        toast({
          title: "Success",
          description: "Employee updated successfully",
        })
        setIsDialogOpen(false)
        setEditingEmployee(null)
        resetForm()
        await loadEmployees()
        await loadStats()
      } else {
        const errorMsg = result.response?.error || 
                        (typeof result.response === 'string' ? result.response : "Failed to update employee")
        throw new Error(errorMsg)
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update employee",
        variant: "destructive",
      })
    }
  }

  const handleDeleteEmployee = async (id: string) => {
    if (!confirm("Are you sure you want to delete this employee?")) return

    try {
      const url = `${crmUrl}/api/employees/${id}`
      const request: RESTRequest = {
        method: "DELETE",
      }

      const result = await sendRESTRequest(gatewayUrl, url, request, authToken)
      
      if (result.status === 204 || result.status === 200) {
        toast({
          title: "Success",
          description: "Employee deleted successfully",
        })
        await loadEmployees()
        await loadStats()
      } else {
        const errorMsg = result.response?.error || 
                        (typeof result.response === 'string' ? result.response : "Failed to delete employee")
        throw new Error(errorMsg)
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete employee",
        variant: "destructive",
      })
    }
  }

  const handleEdit = (employee: Employee) => {
    setEditingEmployee(employee)
    setFormData({
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email,
      phone: employee.phone || "",
      department: employee.department,
      position: employee.position,
      salary: employee.salary,
      hireDate: employee.hireDate.split("T")[0],
      status: employee.status,
      address: employee.address || "",
      city: employee.city || "",
      country: employee.country || "",
      managerId: employee.managerId || "",
      skills: employee.skills || [],
      notes: employee.notes || "",
    })
    setIsDialogOpen(true)
  }

  const resetForm = () => {
    setFormData({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      department: "",
      position: "",
      salary: undefined,
      hireDate: new Date().toISOString().split("T")[0],
      status: "active",
      address: "",
      city: "",
      country: "",
      managerId: "",
      skills: [],
      notes: "",
    })
    setEditingEmployee(null)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800"
      case "inactive":
        return "bg-gray-100 text-gray-800"
      case "on_leave":
        return "bg-yellow-100 text-yellow-800"
      case "terminated":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Employees</CardDescription>
              <CardTitle className="text-2xl">{stats.total}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Active</CardDescription>
              <CardTitle className="text-2xl text-green-600">{stats.active}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>On Leave</CardDescription>
              <CardTitle className="text-2xl text-yellow-600">{stats.onLeave}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Average Salary</CardDescription>
              <CardTitle className="text-2xl">
                {stats.averageSalary ? `$${stats.averageSalary.toLocaleString()}` : "N/A"}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>
      )}

      {/* Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Employee Management</CardTitle>
              <CardDescription>Manage your CRM employee database</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={loadEmployees}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  resetForm()
                  setIsDialogOpen(true)
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Employee
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search employees..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="All Departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((dept) => (
                  <SelectItem key={dept} value={dept}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Employee Table */}
          {isLoading ? (
            <div className="text-center py-8">Loading...</div>
          ) : employees.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No employees found
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2">Name</th>
                    <th className="text-left p-2">Email</th>
                    <th className="text-left p-2">Department</th>
                    <th className="text-left p-2">Position</th>
                    <th className="text-left p-2">Status</th>
                    <th className="text-right p-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((employee) => (
                    <tr key={employee.id} className="border-b hover:bg-muted/50">
                      <td className="p-2">
                        {employee.firstName} {employee.lastName}
                      </td>
                      <td className="p-2">{employee.email}</td>
                      <td className="p-2">{employee.department}</td>
                      <td className="p-2">{employee.position}</td>
                      <td className="p-2">
                        <Badge className={getStatusColor(employee.status)}>
                          {employee.status}
                        </Badge>
                      </td>
                      <td className="p-2">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(employee)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteEmployee(employee.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingEmployee ? "Edit Employee" : "Add New Employee"}
            </DialogTitle>
            <DialogDescription>
              {editingEmployee
                ? "Update employee information"
                : "Fill in the details to add a new employee"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name *</Label>
                <Input
                  id="firstName"
                  value={formData.firstName}
                  onChange={(e) =>
                    setFormData({ ...formData, firstName: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name *</Label>
                <Input
                  id="lastName"
                  value={formData.lastName}
                  onChange={(e) =>
                    setFormData({ ...formData, lastName: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="department">Department *</Label>
                <Input
                  id="department"
                  value={formData.department}
                  onChange={(e) =>
                    setFormData({ ...formData, department: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="position">Position *</Label>
                <Input
                  id="position"
                  value={formData.position}
                  onChange={(e) =>
                    setFormData({ ...formData, position: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="salary">Salary</Label>
                <Input
                  id="salary"
                  type="number"
                  value={formData.salary || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      salary: e.target.value ? parseFloat(e.target.value) : undefined,
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="hireDate">Hire Date *</Label>
                <Input
                  id="hireDate"
                  type="date"
                  value={formData.hireDate}
                  onChange={(e) =>
                    setFormData({ ...formData, hireDate: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value: "active" | "inactive" | "on_leave" | "terminated") =>
                  setFormData({ ...formData, status: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="on_leave">On Leave</SelectItem>
                  <SelectItem value="terminated">Terminated</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                rows={3}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={editingEmployee ? handleUpdateEmployee : handleCreateEmployee}
              >
                {editingEmployee ? "Update" : "Create"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

