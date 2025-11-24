"use client"

import { useState, useEffect } from "react"
import { RequestBuilder } from "@/components/RequestBuilder"
import { ResponseViewer } from "@/components/ResponseViewer"
import { RequestHistory } from "@/components/RequestHistory"
import { EnvironmentSelector } from "@/components/EnvironmentSelector"
import { TemplateLibrary } from "@/components/TemplateLibrary"
import { HealthStatus } from "@/components/HealthStatus"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { GraphQLRequest, RequestHistoryItem, Environment, RequestTemplate, MCPConnection } from "@/lib/types"
import { storage } from "@/lib/storage"
import { sendGraphQLRequest } from "@/lib/api"
import { defaultTemplates } from "@/lib/default-templates"
import { Toaster } from "@/components/ui/toaster"
import { Download, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { MCPHub } from "@/components/MCPHub"
import { CRMEmployeeManager } from "@/components/CRMEmployeeManager"

export default function Home() {
  const [request, setRequest] = useState<GraphQLRequest>({
    query: "query { hello }",
  })
  const [response, setResponse] = useState<any>(undefined)
  const [status, setStatus] = useState<number | undefined>(undefined)
  const [correlationId, setCorrelationId] = useState<string | undefined>(undefined)
  const [duration, setDuration] = useState<number | undefined>(undefined)
  const [isLoading, setIsLoading] = useState(false)
  const [history, setHistory] = useState<RequestHistoryItem[]>([])
  const [environments, setEnvironments] = useState<Environment[]>([])
  const [currentEnvironment, setCurrentEnvironment] = useState<Environment | null>(null)
  const [templates, setTemplates] = useState<RequestTemplate[]>([])
  const [mcpConnections, setMcpConnections] = useState<MCPConnection[]>([])

  useEffect(() => {
    // Load from storage
    const loadedHistory = storage.getHistory()
    const loadedEnvs = storage.getEnvironments()
    const loadedTemplates = storage.getTemplates()
    const currentEnv = storage.getCurrentEnvironment()
    const loadedMCPConnections = storage.getMCPConnections()

    setHistory(loadedHistory)
    
    // Initialize default environment if none exist
    const defaultEnvs = loadedEnvs.length > 0 ? loadedEnvs : [
      {
        id: "default",
        name: "Local Development",
        gatewayUrl: "http://localhost:8080",
      },
    ]
    setEnvironments(defaultEnvs)
    
    // Initialize templates - use loaded templates or default templates if none exist
    if (loadedTemplates.length === 0) {
      // First time user - load default templates
      setTemplates(defaultTemplates)
      storage.saveTemplates(defaultTemplates)
    } else {
      setTemplates(loadedTemplates)
    }
    
    // Set current environment
    if (currentEnv) {
      setCurrentEnvironment(currentEnv)
    } else if (defaultEnvs.length > 0) {
      const envToUse = defaultEnvs.find((e) => e.id === "default") || defaultEnvs[0]
      setCurrentEnvironment(envToUse)
      storage.setCurrentEnvironment(envToUse.id)
    }
    
    // Load MCP connections
    setMcpConnections(loadedMCPConnections)
  }, [])

  useEffect(() => {
    if (currentEnvironment) {
      storage.setCurrentEnvironment(currentEnvironment.id)
    }
  }, [currentEnvironment])

  const handleSend = async () => {
    if (!currentEnvironment) {
      alert("Please select an environment")
      return
    }

    setIsLoading(true)
    setResponse(undefined)
    setStatus(undefined)
    setCorrelationId(undefined)
    setDuration(undefined)

    try {
      const result = await sendGraphQLRequest(
        currentEnvironment.gatewayUrl,
        request,
        currentEnvironment.authToken
      )

      setResponse(result.response)
      setStatus(result.status)
      setCorrelationId(result.correlationId)
      setDuration(result.duration)

      // Save to history
      const historyItem: RequestHistoryItem = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        request,
        response: result.response,
        status: result.status,
        duration: result.duration,
        correlationId: result.correlationId,
      }

      const newHistory = [historyItem, ...history]
      setHistory(newHistory)
      storage.addHistoryItem(historyItem)
    } catch (error) {
      setResponse({
        errors: [{ message: error instanceof Error ? error.message : "Unknown error" }],
      })
      setStatus(500)
    } finally {
      setIsLoading(false)
    }
  }

  const handleHistorySelect = (item: RequestHistoryItem) => {
    setRequest(item.request)
    setResponse(item.response)
    setStatus(item.status)
    setCorrelationId(item.correlationId)
    setDuration(item.duration)
  }

  const handleHistoryClear = () => {
    setHistory([])
    storage.clearHistory()
  }

  const handleEnvironmentChange = (envId: string) => {
    const env = environments.find((e) => e.id === envId)
    if (env) {
      setCurrentEnvironment(env)
      storage.setCurrentEnvironment(envId)
    }
  }

  const handleEnvironmentAdd = (env: Omit<Environment, "id">) => {
    const newEnv: Environment = {
      ...env,
      id: Date.now().toString(),
    }
    const newEnvs = [...environments, newEnv]
    setEnvironments(newEnvs)
    storage.saveEnvironments(newEnvs)
    setCurrentEnvironment(newEnv)
  }

  const handleEnvironmentUpdate = (envId: string, updates: Partial<Environment>) => {
    const newEnvs = environments.map((env) =>
      env.id === envId ? { ...env, ...updates } : env
    )
    setEnvironments(newEnvs)
    storage.saveEnvironments(newEnvs)
    
    // Update current environment if it's the one being updated
    if (currentEnvironment?.id === envId) {
      setCurrentEnvironment({ ...currentEnvironment, ...updates })
    }
  }

  const handleTemplateSelect = (template: RequestTemplate) => {
    setRequest(template.request)
  }

  const handleTemplateAdd = (template: Omit<RequestTemplate, "id">) => {
    const newTemplate: RequestTemplate = {
      ...template,
      id: Date.now().toString(),
    }
    const newTemplates = [...templates, newTemplate]
    setTemplates(newTemplates)
    storage.saveTemplates(newTemplates)
  }

  const handleTemplateDelete = (templateId: string) => {
    const newTemplates = templates.filter((t) => t.id !== templateId)
    setTemplates(newTemplates)
    storage.deleteTemplate(templateId)
  }

  const handleExport = () => {
    const data = {
      request,
      response,
      timestamp: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `mcp-request-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = () => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = "application/json"
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file) {
        const reader = new FileReader()
        reader.onload = (event) => {
          try {
            const data = JSON.parse(event.target?.result as string)
            if (data.request) {
              setRequest(data.request)
            }
            if (data.response) {
              setResponse(data.response)
            }
          } catch (error) {
            alert("Failed to import file")
          }
        }
        reader.readAsText(file)
      }
    }
    input.click()
  }

  const handleMCPConnectionsChange = (connections: MCPConnection[]) => {
    setMcpConnections(connections)
    storage.saveMCPConnections(connections)
  }

  const handleTestMCPConnection = async (connection: MCPConnection, request: GraphQLRequest) => {
    // This will be handled by MCPHub component
  }

  return (
    <>
      <Toaster />
      <div className="min-h-screen bg-background">
        <div className="container mx-auto p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">MCP Inspector</h1>
              <p className="text-muted-foreground">
                Test and monitor your MCP Gateway
              </p>
            </div>
            <div className="flex items-center gap-2">
              <EnvironmentSelector
                environments={environments}
                currentEnvironment={currentEnvironment}
                onEnvironmentChange={handleEnvironmentChange}
                onEnvironmentAdd={handleEnvironmentAdd}
                onEnvironmentUpdate={handleEnvironmentUpdate}
              />
              <Button variant="outline" onClick={handleExport}>
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
              <Button variant="outline" onClick={handleImport}>
                <Upload className="h-4 w-4 mr-2" />
                Import
              </Button>
            </div>
          </div>

          {currentEnvironment && (
            <HealthStatus gatewayUrl={currentEnvironment.gatewayUrl} />
          )}

          <MCPHub
            connections={mcpConnections}
            onConnectionsChange={handleMCPConnectionsChange}
            onTestConnection={handleTestMCPConnection}
            gatewayUrl={currentEnvironment?.gatewayUrl || "http://localhost:8080"}
            gatewayAuthToken={currentEnvironment?.authToken}
          />

          <Tabs defaultValue="graphql" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="graphql">GraphQL Inspector</TabsTrigger>
              <TabsTrigger value="crm">CRM Manager</TabsTrigger>
            </TabsList>
            <TabsContent value="graphql" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <RequestBuilder
                request={request}
                onChange={setRequest}
                onSend={handleSend}
                isLoading={isLoading}
              />
              <ResponseViewer
                response={response}
                status={status}
                correlationId={correlationId}
                duration={duration}
              />
            </div>

            <div className="space-y-6">
              <Tabs defaultValue="history" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="history">History</TabsTrigger>
                  <TabsTrigger value="templates">Templates</TabsTrigger>
                </TabsList>
                <TabsContent value="history">
                  <RequestHistory
                    history={history}
                    onSelect={handleHistorySelect}
                    onClear={handleHistoryClear}
                  />
                </TabsContent>
                <TabsContent value="templates">
                  <TemplateLibrary
                    templates={templates}
                    onSelect={handleTemplateSelect}
                    onAdd={handleTemplateAdd}
                    onDelete={handleTemplateDelete}
                  />
                </TabsContent>
              </Tabs>
            </div>
          </div>
            </TabsContent>
            <TabsContent value="crm" className="space-y-6">
              {(() => {
                const crmConnection = mcpConnections.find((c) => c.type === "crm")
                const crmUrl = crmConnection?.url || "http://localhost:8083"
                return (
                  <CRMEmployeeManager
                    gatewayUrl={currentEnvironment?.gatewayUrl || "http://localhost:8080"}
                    crmUrl={crmUrl}
                    authToken={currentEnvironment?.authToken || crmConnection?.authToken}
                  />
                )
              })()}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </>
  )
}
