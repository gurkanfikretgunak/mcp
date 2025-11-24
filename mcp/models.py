"""
MCP Models - Pydantic models for request/response handling
"""

from typing import Any, Optional, Dict
from pydantic import BaseModel, Field


class ErrorDetail(BaseModel):
    """Standardized error detail structure"""
    error_code: str = Field(..., description="MCP error code")
    message: str = Field(..., description="Human-readable error message")
    details: Optional[Dict[str, Any]] = Field(None, description="Additional error details")


class MCPErrorResponse(BaseModel):
    """Standardized error response format"""
    detail: ErrorDetail = Field(..., description="Error details")


class MCPRequest(BaseModel):
    """MCP request wrapper"""
    query: str = Field(..., description="GraphQL query string")
    operation_name: Optional[str] = Field(None, alias="operationName", description="GraphQL operation name")
    variables: Optional[Dict[str, Any]] = Field(None, description="GraphQL variables")
    
    class Config:
        populate_by_name = True


class MCPResponse(BaseModel):
    """MCP response wrapper"""
    data: Optional[Dict[str, Any]] = Field(None, description="Response data")
    errors: Optional[list] = Field(None, description="GraphQL errors if any")
    correlation_id: Optional[str] = Field(None, description="Correlation ID for tracing")
    
    class Config:
        populate_by_name = True

