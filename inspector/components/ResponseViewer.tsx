"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { GraphQLResponse } from "@/lib/types"
import { Copy, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState } from "react"

interface ResponseViewerProps {
  response?: GraphQLResponse
  status?: number
  correlationId?: string
  duration?: number
  error?: string
}

export function ResponseViewer({
  response,
  status,
  correlationId,
  duration,
  error,
}: ResponseViewerProps) {
  const [copied, setCopied] = useState(false)

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const displayContent = error
    ? { error }
    : response
    ? response
    : { message: "No response yet" }

  const statusColor =
    status === undefined
      ? "text-muted-foreground"
      : status >= 200 && status < 300
      ? "text-green-600"
      : status >= 400
      ? "text-red-600"
      : "text-yellow-600"

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Response</CardTitle>
            <CardDescription>
              {status !== undefined && (
                <span className={statusColor}>Status: {status}</span>
              )}
              {duration !== undefined && ` • ${duration}ms`}
            </CardDescription>
          </div>
          {correlationId && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                Correlation ID: <code className="text-xs">{correlationId}</code>
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => copyToClipboard(correlationId)}
                className="h-8 w-8"
              >
                {copied ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="relative">
          <Button
            variant="ghost"
            size="sm"
            className="absolute top-2 right-2"
            onClick={() => copyToClipboard(JSON.stringify(displayContent, null, 2))}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 mr-2" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 mr-2" />
                Copy
              </>
            )}
          </Button>
          <pre className="bg-muted p-4 rounded-md overflow-auto text-sm font-mono max-h-[600px]">
            {JSON.stringify(displayContent, null, 2)}
          </pre>
        </div>
        
        {response?.errors && response.errors.length > 0 && (
          <div className="mt-4 p-4 bg-destructive/10 border border-destructive/20 rounded-md">
            <h4 className="font-semibold text-destructive mb-2">Errors:</h4>
            <ul className="list-disc list-inside space-y-1">
              {response.errors.map((err, idx) => (
                <li key={idx} className="text-sm text-destructive">
                  {err.message}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

