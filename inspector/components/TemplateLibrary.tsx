"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { RequestTemplate, GraphQLRequest } from "@/lib/types"
import { FileText, Trash2 } from "lucide-react"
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
import { Textarea } from "@/components/ui/textarea"
import { useState, useEffect } from "react"

interface TemplateLibraryProps {
  templates: RequestTemplate[]
  onSelect: (template: RequestTemplate) => void
  onAdd: (template: Omit<RequestTemplate, "id">) => void
  onDelete: (templateId: string) => void
}

export function TemplateLibrary({
  templates,
  onSelect,
  onAdd,
  onDelete,
}: TemplateLibraryProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [newTemplateName, setNewTemplateName] = useState("")
  const [newTemplateDesc, setNewTemplateDesc] = useState("")
  const [newTemplateQuery, setNewTemplateQuery] = useState("")
  const [newTemplateVariables, setNewTemplateVariables] = useState("")

  const handleAdd = () => {
    if (newTemplateName && newTemplateQuery) {
      let variables: Record<string, any> | undefined
      if (newTemplateVariables.trim()) {
        try {
          variables = JSON.parse(newTemplateVariables)
        } catch (e) {
          alert("Invalid JSON in variables field. Please check your syntax.")
          return
        }
      }
      
      onAdd({
        name: newTemplateName,
        description: newTemplateDesc || undefined,
        request: {
          query: newTemplateQuery,
          variables: variables,
        },
      })
      setIsDialogOpen(false)
    }
  }
  
  // Reset form when dialog closes
  useEffect(() => {
    if (!isDialogOpen) {
      // Reset form when dialog closes
      setNewTemplateName("")
      setNewTemplateDesc("")
      setNewTemplateQuery("")
      setNewTemplateVariables("")
    }
  }, [isDialogOpen])
  
  const handleDialogChange = (open: boolean) => {
    setIsDialogOpen(open)
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Templates</CardTitle>
            <CardDescription>Saved request templates</CardDescription>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={handleDialogChange}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <FileText className="h-4 w-4 mr-2" />
                New Template
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Template</DialogTitle>
                <DialogDescription>
                  Save a GraphQL request as a reusable template
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="template-name">Name</Label>
                  <Input
                    id="template-name"
                    placeholder="Get Users"
                    value={newTemplateName}
                    onChange={(e) => setNewTemplateName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="template-desc">Description (optional)</Label>
                  <Input
                    id="template-desc"
                    placeholder="Fetch all users"
                    value={newTemplateDesc}
                    onChange={(e) => setNewTemplateDesc(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="template-query">Query</Label>
                  <Textarea
                    id="template-query"
                    placeholder="query { users { id name } }"
                    value={newTemplateQuery}
                    onChange={(e) => setNewTemplateQuery(e.target.value)}
                    className="font-mono text-sm min-h-[150px]"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="template-variables">Variables (JSON, optional)</Label>
                  <Textarea
                    id="template-variables"
                    placeholder='{ "id": "1", "name": "value" }'
                    value={newTemplateVariables}
                    onChange={(e) => setNewTemplateVariables(e.target.value)}
                    className="font-mono text-sm min-h-[100px]"
                  />
                  <p className="text-xs text-muted-foreground">
                    Enter variables as valid JSON. Leave empty if not needed.
                  </p>
                </div>
                <Button onClick={handleAdd} className="w-full">
                  Create Template
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {templates.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            No templates yet. Create one to get started.
          </p>
        ) : (
          <div className="space-y-2">
            {templates.map((template) => (
              <div
                key={template.id}
                className="p-3 border rounded-md hover:bg-accent transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium">{template.name}</h4>
                    {template.description && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {template.description}
                      </p>
                    )}
                    <p className="text-xs font-mono text-muted-foreground mt-2 truncate">
                      {template.request.query}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onSelect(template)}
                    >
                      Use
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDelete(template.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

