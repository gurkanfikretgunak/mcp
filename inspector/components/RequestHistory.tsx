"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { RequestHistoryItem } from "@/lib/types"
import { Clock, Trash2 } from "lucide-react"
import { format } from "date-fns"

interface RequestHistoryProps {
  history: RequestHistoryItem[]
  onSelect: (item: RequestHistoryItem) => void
  onClear: () => void
}

export function RequestHistory({ history, onSelect, onClear }: RequestHistoryProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Request History</CardTitle>
            <CardDescription>{history.length} requests</CardDescription>
          </div>
          {history.length > 0 && (
            <Button variant="ghost" size="sm" onClick={onClear}>
              <Trash2 className="h-4 w-4 mr-2" />
              Clear
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            No requests yet
          </p>
        ) : (
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {history.map((item) => (
              <div
                key={item.id}
                className="p-3 border rounded-md hover:bg-accent cursor-pointer transition-colors"
                onClick={() => onSelect(item)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-xs font-medium ${
                          item.status >= 200 && item.status < 300
                            ? "text-green-600"
                            : item.status >= 400
                            ? "text-red-600"
                            : "text-yellow-600"
                        }`}
                      >
                        {item.status || "Error"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {item.duration}ms
                      </span>
                    </div>
                    <p className="text-sm font-mono truncate">
                      {item.request.operationName || item.request.query.substring(0, 50)}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(item.timestamp), "HH:mm:ss")}
                      </span>
                    </div>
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

