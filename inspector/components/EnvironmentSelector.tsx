"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Plus, Settings } from "lucide-react"
import { Environment } from "@/lib/types"
import { checkGatewayHealth } from "@/lib/health"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useState, useEffect } from "react"

interface EnvironmentSelectorProps {
  environments: Environment[]
  currentEnvironment: Environment | null
  onEnvironmentChange: (envId: string) => void
  onEnvironmentAdd: (env: Omit<Environment, "id">) => void
  onEnvironmentUpdate: (envId: string, env: Partial<Environment>) => void
}

export function EnvironmentSelector({
  environments,
  currentEnvironment,
  onEnvironmentChange,
  onEnvironmentAdd,
  onEnvironmentUpdate,
}: EnvironmentSelectorProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [newEnvName, setNewEnvName] = useState("")
  const [newEnvUrl, setNewEnvUrl] = useState("http://localhost:8080")
  const [newEnvToken, setNewEnvToken] = useState("")
  const [editEnvToken, setEditEnvToken] = useState("")
  const [healthStatus, setHealthStatus] = useState<"healthy" | "degraded" | "unhealthy" | "checking" | null>(null)

  const handleAdd = () => {
    if (newEnvName && newEnvUrl) {
      onEnvironmentAdd({
        name: newEnvName,
        gatewayUrl: newEnvUrl,
        authToken: newEnvToken || undefined,
      })
      setIsDialogOpen(false)
    }
  }
  
  // Reset form when dialog closes
  useEffect(() => {
    if (!isDialogOpen) {
      // Reset form when dialog closes
      setNewEnvName("")
      setNewEnvUrl("http://localhost:8080")
      setNewEnvToken("")
    }
  }, [isDialogOpen])
  
  const handleDialogChange = (open: boolean) => {
    setIsDialogOpen(open)
  }
  
  const handleEditDialogChange = (open: boolean) => {
    setIsEditDialogOpen(open)
    if (open && currentEnvironment) {
      setEditEnvToken(currentEnvironment.authToken || "")
    }
  }
  
  const handleUpdateToken = () => {
    if (currentEnvironment) {
      onEnvironmentUpdate(currentEnvironment.id, {
        authToken: editEnvToken || undefined,
      })
      setIsEditDialogOpen(false)
    }
  }
  
  // Reset edit token when dialog closes
  useEffect(() => {
    if (!isEditDialogOpen && currentEnvironment) {
      setEditEnvToken(currentEnvironment.authToken || "")
    }
  }, [isEditDialogOpen, currentEnvironment])

  // Check health status when environment changes
  useEffect(() => {
    if (currentEnvironment?.gatewayUrl) {
      setHealthStatus("checking")
      checkGatewayHealth(currentEnvironment.gatewayUrl)
        .then((result) => {
          if (result.health) {
            setHealthStatus(result.health.status)
          } else {
            setHealthStatus("unhealthy")
          }
        })
        .catch(() => {
          setHealthStatus("unhealthy")
        })
    }
  }, [currentEnvironment])

  const handleStatusClick = async () => {
    if (currentEnvironment?.gatewayUrl) {
      setHealthStatus("checking")
      const result = await checkGatewayHealth(currentEnvironment.gatewayUrl)
      if (result.health) {
        setHealthStatus(result.health.status)
      } else {
        setHealthStatus("unhealthy")
      }
    }
  }

  const getStatusDotColor = () => {
    switch (healthStatus) {
      case "healthy":
        return "bg-green-500"
      case "degraded":
        return "bg-yellow-500"
      case "unhealthy":
        return "bg-red-500"
      case "checking":
        return "bg-blue-500"
      default:
        return "bg-gray-400"
    }
  }

  return (
    <div className="flex items-center gap-2">
      {currentEnvironment && (
        <button
          type="button"
          onClick={handleStatusClick}
          className="relative flex items-center justify-center p-1 hover:bg-accent rounded transition-colors"
          title={`Gateway status: ${healthStatus || "unknown"}. Click to refresh.`}
        >
          <div className="relative">
            <div
              className={`h-3 w-3 rounded-full ${getStatusDotColor()} ${
                healthStatus ? "animate-pulse" : ""
              }`}
            />
            {healthStatus === "checking" && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="h-3 w-3 rounded-full bg-blue-400 animate-ping opacity-75" />
              </div>
            )}
          </div>
        </button>
      )}
      <Select
        value={currentEnvironment?.id || ""}
        onValueChange={onEnvironmentChange}
      >
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder="Select environment" />
        </SelectTrigger>
        <SelectContent>
          {environments.map((env) => (
            <SelectItem key={env.id} value={env.id}>
              {env.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      
      {currentEnvironment && (
        <Dialog open={isEditDialogOpen} onOpenChange={handleEditDialogChange}>
          <DialogTrigger asChild>
            <Button variant="outline" size="icon" title="Edit environment settings">
              <Settings className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Environment: {currentEnvironment.name}</DialogTitle>
              <DialogDescription>
                Update authentication token for this environment
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-env-token">Auth Token</Label>
                <Input
                  id="edit-env-token"
                  type="password"
                  placeholder="Bearer token (e.g., my-valid-token-123)"
                  value={editEnvToken}
                  onChange={(e) => setEditEnvToken(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Enter your Bearer token. This will be sent in the Authorization header as: <code className="bg-muted px-1 rounded">Bearer YOUR_TOKEN</code>
                </p>
                <div className="mt-3 p-3 bg-muted rounded-md">
                  <p className="text-xs font-semibold mb-1">How to get a token:</p>
                  <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                    <li>Contact your API administrator</li>
                    <li>Check your authentication service documentation</li>
                    <li>Look for token in your application settings</li>
                    <li>Token format: Bearer token (without "Bearer" prefix)</li>
                  </ul>
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={handleUpdateToken} className="flex-1">
                  Save Token
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setEditEnvToken("")
                    handleUpdateToken()
                  }}
                >
                  Clear
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
      
      <Dialog open={isDialogOpen} onOpenChange={handleDialogChange}>
        <DialogTrigger asChild>
          <Button variant="outline" size="icon">
            <Plus className="h-4 w-4" />
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Environment</DialogTitle>
            <DialogDescription>
              Configure a new gateway environment
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="env-name">Name</Label>
              <Input
                id="env-name"
                placeholder="Development"
                value={newEnvName}
                onChange={(e) => setNewEnvName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="env-url">Gateway URL</Label>
              <Input
                id="env-url"
                placeholder="http://localhost:8080"
                value={newEnvUrl}
                onChange={(e) => setNewEnvUrl(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="env-token">Auth Token (optional)</Label>
              <Input
                id="env-token"
                type="password"
                placeholder="Bearer token (e.g., my-valid-token-123)"
                value={newEnvToken}
                onChange={(e) => setNewEnvToken(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Enter Bearer token without "Bearer" prefix. Leave empty if authentication is disabled.
              </p>
            </div>
            <Button onClick={handleAdd} className="w-full">
              Add Environment
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

