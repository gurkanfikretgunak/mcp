"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, XCircle, AlertCircle, RefreshCw, Loader2, ChevronDown, ChevronUp } from "lucide-react"
import { checkGatewayHealth, HealthResponse } from "@/lib/health"

interface HealthStatusProps {
  gatewayUrl: string
}

export function HealthStatus({ gatewayUrl }: HealthStatusProps) {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)

  const fetchHealth = async () => {
    setIsLoading(true)
    setError(null)
    const result = await checkGatewayHealth(gatewayUrl)
    if (result.error) {
      setError(result.error)
      setHealth(null)
    } else {
      setHealth(result.health)
      setError(null)
    }
    setIsLoading(false)
  }

  useEffect(() => {
    if (gatewayUrl) {
      fetchHealth()
    }
  }, [gatewayUrl])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "ok":
        return <CheckCircle2 className="h-5 w-5 text-green-600" />
      case "warning":
        return <AlertCircle className="h-5 w-5 text-yellow-600" />
      case "error":
        return <XCircle className="h-5 w-5 text-red-600" />
      default:
        return null
    }
  }

  const getOverallStatusColor = (status: string) => {
    switch (status) {
      case "healthy":
        return "text-green-600"
      case "degraded":
        return "text-yellow-600"
      case "unhealthy":
        return "text-red-600"
      default:
        return "text-muted-foreground"
    }
  }

  if (!gatewayUrl) {
    return null
  }

  const getStatusBadgeVariant = () => {
    if (error) return "error"
    if (!health) return "secondary"
    switch (health.status) {
      case "healthy":
        return "success"
      case "degraded":
        return "warning"
      case "unhealthy":
        return "error"
      default:
        return "secondary"
    }
  }

  const getStatusText = () => {
    if (error) return "Error"
    if (!health) return "Unknown"
    return health.status.charAt(0).toUpperCase() + health.status.slice(1)
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsExpanded(!isExpanded)}
              className="h-7 w-7"
            >
              {isExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </Button>
            <CardTitle className="text-base">Gateway Health</CardTitle>
            {(health || error) && (
              <Badge variant={getStatusBadgeVariant() as any} className="ml-2">
                {getStatusText()}
              </Badge>
            )}
            {health && (
              <span className="text-xs text-muted-foreground ml-2">
                {health.summary.passed}/{health.summary.total_checks}
              </span>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={fetchHealth}
            disabled={isLoading}
            className="h-7 w-7"
          >
            {isLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      </CardHeader>
      {isExpanded && (
        <CardContent>
        {error && (
          <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-md mb-4">
            <div className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-destructive" />
              <div>
                <p className="font-semibold text-destructive">Connection Error</p>
                <p className="text-sm text-muted-foreground">{error}</p>
                <p className="text-xs text-muted-foreground mt-2">
                  Make sure the gateway is running at: <code className="bg-muted px-1 rounded">{gatewayUrl}</code>
                </p>
              </div>
            </div>
          </div>
        )}

        {health && (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-muted rounded-md">
              <div>
                <p className="text-sm font-medium">Overall Status</p>
                <p className={`text-lg font-bold ${getOverallStatusColor(health.status)}`}>
                  {health.status.toUpperCase()}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Service</p>
                <p className="text-sm font-medium">{health.service}</p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-semibold">System Checks:</p>
              {health.checks.map((check) => (
                <div
                  key={check.step}
                  className="flex items-start gap-3 p-3 border rounded-md"
                >
                  <div className="mt-0.5">{getStatusIcon(check.status)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono text-muted-foreground">
                        Step {check.step}:
                      </span>
                      <span className="text-sm font-medium">{check.name}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{check.message}</p>
                    {check.details && (
                      <div className="mt-2 text-xs text-muted-foreground">
                        <details>
                          <summary className="cursor-pointer hover:text-foreground">
                            View details
                          </summary>
                          <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-auto">
                            {JSON.stringify(check.details, null, 2)}
                          </pre>
                        </details>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}
        </CardContent>
      )}
    </Card>
  )
}

