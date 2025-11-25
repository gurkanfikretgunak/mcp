"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, Trash2, RefreshCw, CheckCircle2, XCircle, AlertCircle, Settings } from "lucide-react"
import { MCPConnection, MCPResult, GraphQLRequest, RESTRequest } from "@/lib/types"
import { sendGraphQLRequest, sendMCPProxyRequest, sendRESTRequest } from "@/lib/api"
import { useToast } from "@/components/ui/use-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

interface MCPHubProps {
  connections: MCPConnection[]
  onConnectionsChange: (connections: MCPConnection[]) => void
  onTestConnection: (connection: MCPConnection, request: GraphQLRequest) => Promise<void>
  gatewayUrl: string
  gatewayAuthToken?: string
}

export function MCPHub({ connections, onConnectionsChange, onTestConnection, gatewayUrl, gatewayAuthToken }: MCPHubProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [newConnectionName, setNewConnectionName] = useState("")
  const [newConnectionType, setNewConnectionType] = useState<"gateway" | "context7" | "custom" | "rest" | "crm">("gateway")
  const [newConnectionUrl, setNewConnectionUrl] = useState("http://localhost:8080")
  const [newConnectionToken, setNewConnectionToken] = useState("")
  const [results, setResults] = useState<Record<string, MCPResult[]>>({})
  const { toast } = useToast()

  // Pre-fill URL based on connection type
  useEffect(() => {
    switch (newConnectionType) {
      case "gateway":
        setNewConnectionUrl("http://localhost:8080")
        break
      case "context7":
        setNewConnectionUrl("https://api.context7.com/graphql")
        break
      case "crm":
        setNewConnectionUrl("http://localhost:8083")
        break
      case "rest":
        setNewConnectionUrl("http://localhost:8083")
        break
      case "custom":
        setNewConnectionUrl("")
        break
    }
  }, [newConnectionType])

  // Reset form when dialog closes
  useEffect(() => {
    if (!isDialogOpen) {
      setNewConnectionName("")
      setNewConnectionType("gateway")
      setNewConnectionUrl("http://localhost:8080")
      setNewConnectionToken("")
    }
  }, [isDialogOpen])

  const handleAddConnection = () => {
    if (newConnectionName && newConnectionUrl) {
      const newConnection: MCPConnection = {
        id: Date.now().toString(),
        name: newConnectionName,
        type: newConnectionType,
        url: newConnectionUrl,
        authToken: newConnectionToken || undefined,
        enabled: true,
        status: "disconnected",
      }
      onConnectionsChange([...connections, newConnection])
      setIsDialogOpen(false)
      setNewConnectionName("")
      setNewConnectionUrl("")
      setNewConnectionToken("")
      toast({
        title: "Connection Added",
        description: `${newConnectionName} has been added successfully.`,
      })
    }
  }

  const handleDeleteConnection = (id: string) => {
    onConnectionsChange(connections.filter((c) => c.id !== id))
    const newResults = { ...results }
    delete newResults[id]
    setResults(newResults)
    toast({
      title: "Connection Removed",
      description: "Connection has been removed.",
    })
  }

  const handleTestConnection = async (connection: MCPConnection) => {
    if (!connection.enabled) {
      toast({
        title: "Connection Disabled",
        description: "Please enable the connection first.",
        variant: "destructive",
      })
      return
    }

    try {
      let result: { response: any; status: number; correlationId?: string; duration: number }
      let testRequest: GraphQLRequest | RESTRequest
      let mcpResult: MCPResult

      // Handle REST/CRM connections
      if (connection.type === "rest" || connection.type === "crm") {
        // For CRM, test with health endpoint
        const testUrl = connection.type === "crm" 
          ? `${connection.url}/health`
          : `${connection.url}/health`
        
        const restRequest: RESTRequest = {
          method: "GET",
        }

        result = await sendRESTRequest(
          gatewayUrl,
          testUrl,
          restRequest,
          gatewayAuthToken || connection.authToken
        )

        mcpResult = {
          connectionId: connection.id,
          timestamp: Date.now(),
          request: {
            query: `REST ${restRequest.method} ${testUrl}`,
          } as GraphQLRequest,
          response: result.response as any,
          status: result.status,
          duration: result.duration,
          error: result.status !== 200 ? (result.response?.error || "Unknown error") : undefined,
        }
      } else {
        // Handle GraphQL connections
        const graphqlRequest: GraphQLRequest = {
      query: "query { hello }",
      operationName: "TestQuery",
    }

        result = await sendMCPProxyRequest(
        gatewayUrl,
        connection.url,
          graphqlRequest,
        gatewayAuthToken || connection.authToken
      )

        mcpResult = {
        connectionId: connection.id,
        timestamp: Date.now(),
          request: graphqlRequest,
        response: result.response,
        status: result.status,
        duration: result.duration,
        error: result.status !== 200 && result.response?.errors?.[0]?.message,
        }
      }

      setResults((prev) => ({
        ...prev,
        [connection.id]: [...(prev[connection.id] || []), mcpResult].slice(-10), // Keep last 10
      }))

      // Update connection status based on actual result
      const isSuccess = result.status === 200 && 
        (connection.type === "rest" || connection.type === "crm" 
          ? !result.response?.error 
          : !result.response?.errors)
      
      const updatedConnections = connections.map((c) =>
        c.id === connection.id
          ? {
              ...c,
              status: isSuccess ? "connected" : "error",
              lastChecked: Date.now(),
            }
          : c
      )
      onConnectionsChange(updatedConnections)

      if (isSuccess) {
        toast({
          title: "Test Successful",
          description: `Connection to ${connection.name} is working.`,
        })
      } else {
        let errorMsg = "Unknown error"
        
        if (connection.type === "rest" || connection.type === "crm") {
          // Handle REST/CRM errors
          if (result.response?.error) {
            errorMsg = result.response.error
          } else if (result.response?.detail?.message) {
            errorMsg = result.response.detail.message
            // Add helpful hint for connection errors
            if (errorMsg.includes('not running') || errorMsg.includes('Connection refused')) {
              if (connection.type === "crm") {
                errorMsg += `\n\n💡 Tip: Start the CRM server with: ./start_crm_rest.sh`
              } else {
                errorMsg += `\n\n💡 Tip: Make sure the REST service is running at ${connection.url}`
              }
            }
          } else if (result.response?.detail?.error_code) {
            errorMsg = `Error ${result.response.detail.error_code}: ${result.response.detail.message || "Unknown error"}`
          } else if (result.status === 0) {
            errorMsg = "Network error - Could not connect to gateway. Make sure the gateway is running."
          } else if (result.status >= 400) {
            errorMsg = `HTTP ${result.status}: ${result.response?.message || "Request failed"}`
          } else {
            errorMsg = `Request failed with status ${result.status}`
          }
        } else {
          // Handle GraphQL errors
          errorMsg = result.response?.errors?.[0]?.message || 
                    result.response?.error || 
                    `Request failed with status ${result.status}`
        }
        
        toast({
          title: "Test Failed",
          description: `Connection to ${connection.name} failed: ${errorMsg}`,
          variant: "destructive",
        })
      }
    } catch (error) {
      const errorMessage = error instanceof Error 
        ? error.message 
        : typeof error === "string" 
        ? error 
        : `Unknown error: ${String(error)}`
      
      const mcpResult: MCPResult = {
        connectionId: connection.id,
        timestamp: Date.now(),
        request: {
          query: "Test request",
        } as GraphQLRequest,
        status: 0,
        duration: 0,
        error: errorMessage,
      }

      setResults((prev) => ({
        ...prev,
        [connection.id]: [...(prev[connection.id] || []), mcpResult].slice(-10),
      }))

      const updatedConnections = connections.map((c) =>
        c.id === connection.id
          ? { ...c, status: "error", lastChecked: Date.now() }
          : c
      )
      onConnectionsChange(updatedConnections)

      toast({
        title: "Test Failed",
        description: `Failed to connect to ${connection.name}: ${errorMessage}`,
        variant: "destructive",
      })
    }
  }

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case "connected":
        return <CheckCircle2 className="h-4 w-4 text-green-600" />
      case "error":
        return <XCircle className="h-4 w-4 text-red-600" />
      case "disconnected":
        return <AlertCircle className="h-4 w-4 text-gray-400" />
      default:
        return <AlertCircle className="h-4 w-4 text-gray-400" />
    }
  }

  const getStatusColor = (status?: string) => {
    switch (status) {
      case "connected":
        return "text-green-600"
      case "error":
        return "text-red-600"
      default:
        return "text-gray-400"
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>MCP Connection Hub</CardTitle>
            <CardDescription>Manage multiple MCP connections and test them</CardDescription>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add MCP
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add MCP Connection</DialogTitle>
                <DialogDescription>
                  Connect to a new MCP gateway or service
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="mcp-name">Connection Name</Label>
                  <Input
                    id="mcp-name"
                    placeholder="My MCP Gateway"
                    value={newConnectionName}
                    onChange={(e) => setNewConnectionName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mcp-type">Connection Type</Label>
                  <Select
                    value={newConnectionType}
                    onValueChange={(value: "gateway" | "context7" | "custom" | "rest" | "crm") =>
                      setNewConnectionType(value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gateway">MCP Gateway</SelectItem>
                      <SelectItem value="context7">Context7</SelectItem>
                      <SelectItem value="crm">CRM Employee Management</SelectItem>
                      <SelectItem value="rest">REST API</SelectItem>
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mcp-url">URL</Label>
                  <Input
                    id="mcp-url"
                    placeholder={
                      newConnectionType === "context7"
                        ? "https://api.context7.com/graphql"
                        : newConnectionType === "gateway"
                        ? "http://localhost:8080"
                        : newConnectionType === "crm"
                        ? "http://localhost:8083"
                        : newConnectionType === "rest"
                        ? "http://localhost:8083"
                        : "Enter your MCP service URL"
                    }
                    value={newConnectionUrl}
                    onChange={(e) => setNewConnectionUrl(e.target.value)}
                  />
                  {newConnectionType === "context7" && (
                    <p className="text-xs text-muted-foreground">
                      Context7 API endpoint. Update if using a different URL.
                    </p>
                  )}
                  {newConnectionType === "gateway" && (
                    <p className="text-xs text-muted-foreground">
                      MCP Gateway URL. Default is localhost:8080.
                    </p>
                  )}
                  {newConnectionType === "crm" && (
                    <p className="text-xs text-muted-foreground">
                      CRM Employee Management MCP Server URL. Default is localhost:8083.
                    </p>
                  )}
                  {newConnectionType === "rest" && (
                    <p className="text-xs text-muted-foreground">
                      REST API service URL. Default is localhost:8083.
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mcp-token">Auth Token (optional)</Label>
                  <Input
                    id="mcp-token"
                    type="password"
                    placeholder="Bearer token"
                    value={newConnectionToken}
                    onChange={(e) => setNewConnectionToken(e.target.value)}
                  />
                </div>
                <Button onClick={handleAddConnection} className="w-full">
                  Add Connection
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {connections.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-muted-foreground mb-4">
              No MCP connections yet. Add one to get started.
            </p>
          </div>
        ) : (
          <Tabs defaultValue="connections" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="connections">Connections</TabsTrigger>
              <TabsTrigger value="results">Results</TabsTrigger>
            </TabsList>
            <TabsContent value="connections" className="space-y-3 mt-4">
              {connections.map((connection) => (
                <div
                  key={connection.id}
                  className="p-4 border rounded-lg hover:bg-accent transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        {getStatusIcon(connection.status)}
                        <h4 className="font-semibold">{connection.name}</h4>
                        <span className="text-xs px-2 py-1 bg-muted rounded">
                          {connection.type}
                        </span>
                        <span className={`text-xs ${getStatusColor(connection.status)}`}>
                          {connection.status || "disconnected"}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground font-mono">
                        {connection.url}
                      </p>
                      {connection.lastChecked && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Last checked: {new Date(connection.lastChecked).toLocaleTimeString()}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleTestConnection(connection)}
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Test
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteConnection(connection.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </TabsContent>
            <TabsContent value="results" className="mt-4">
              <div className="space-y-4 max-h-[500px] overflow-y-auto">
                {Object.entries(results).length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No test results yet. Test a connection to see results here.
                  </p>
                ) : (
                  Object.entries(results).map(([connectionId, connectionResults]) => {
                    const connection = connections.find((c) => c.id === connectionId)
                    return (
                      <div key={connectionId} className="border rounded-lg p-4">
                        <h4 className="font-semibold mb-3">
                          {connection?.name || "Unknown Connection"}
                        </h4>
                        <div className="space-y-2">
                          {connectionResults.map((result, idx) => (
                            <div
                              key={idx}
                              className="p-3 bg-muted rounded-md text-sm"
                            >
                              <div className="flex items-center justify-between mb-2">
                                <span
                                  className={
                                    result.status === 200
                                      ? "text-green-600 font-medium"
                                      : "text-red-600 font-medium"
                                  }
                                >
                                  {result.status === 200 ? "Success" : "Failed"}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {result.duration}ms •{" "}
                                  {new Date(result.timestamp).toLocaleTimeString()}
                                </span>
                              </div>
                              {result.error ? (
                                <p className="text-red-600 text-xs">{result.error}</p>
                              ) : (
                                <pre className="text-xs overflow-auto max-h-[100px]">
                                  {JSON.stringify(result.response, null, 2)}
                                </pre>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  )
}

