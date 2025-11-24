"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { GraphQLRequest } from "@/lib/types"

interface RequestBuilderProps {
  request: GraphQLRequest
  onChange: (request: GraphQLRequest) => void
  onSend: () => void
  isLoading?: boolean
}

export function RequestBuilder({ request, onChange, onSend, isLoading }: RequestBuilderProps) {
  const [variablesText, setVariablesText] = useState(
    request.variables ? JSON.stringify(request.variables, null, 2) : ""
  )

  // Update variables text when request changes (e.g., when template is selected)
  useEffect(() => {
    if (request.variables) {
      setVariablesText(JSON.stringify(request.variables, null, 2))
    } else {
      setVariablesText("")
    }
  }, [request.variables])

  const handleVariablesChange = (value: string) => {
    setVariablesText(value)
    try {
      const parsed = value.trim() ? JSON.parse(value) : undefined
      onChange({ ...request, variables: parsed })
    } catch {
      // Invalid JSON, keep the text but don't update variables
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>GraphQL Request</CardTitle>
        <CardDescription>Build your GraphQL query, mutation, or subscription</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="operationName">Operation Name (optional)</Label>
          <Input
            id="operationName"
            placeholder="MyQuery"
            value={request.operationName || ""}
            onChange={(e) => onChange({ ...request, operationName: e.target.value || undefined })}
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="query">Query</Label>
          <Textarea
            id="query"
            placeholder="query { hello }"
            value={request.query}
            onChange={(e) => onChange({ ...request, query: e.target.value })}
            className="font-mono text-sm min-h-[200px]"
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="variables">Variables (JSON)</Label>
          <Textarea
            id="variables"
            placeholder='{ "key": "value" }'
            value={variablesText}
            onChange={(e) => handleVariablesChange(e.target.value)}
            className="font-mono text-sm min-h-[100px]"
          />
        </div>
        
        <Button onClick={onSend} disabled={isLoading || !request.query.trim()}>
          {isLoading ? "Sending..." : "Send Request"}
        </Button>
      </CardContent>
    </Card>
  )
}

