"""
MCP Error Handling - Standardized error codes and responses
"""

from typing import Optional, Dict, Any
from fastapi import HTTPException, status
from .models import MCPErrorResponse, ErrorDetail


class MCPError(Exception):
    """Base exception class for MCP errors"""
    def __init__(self, error_code: str, message: str, status_code: int = 500, details: Optional[Dict[str, Any]] = None):
        self.error_code = error_code
        self.message = message
        self.status_code = status_code
        self.details = details or {}
        super().__init__(self.message)


class AuthenticationError(MCPError):
    """Authentication-related errors"""
    def __init__(self, message: str = "Invalid or missing authentication", details: Optional[Dict[str, Any]] = None):
        super().__init__(
            error_code="MCP-401",
            message=message,
            status_code=status.HTTP_401_UNAUTHORIZED,
            details=details
        )


class BackendConnectionError(MCPError):
    """Backend service connection errors"""
    def __init__(self, message: str = "Backend service unavailable", details: Optional[Dict[str, Any]] = None):
        super().__init__(
            error_code="MCP-503",
            message=message,
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            details=details
        )


class BackendError(MCPError):
    """Backend service errors"""
    def __init__(self, message: str = "Backend service error", status_code: int = 500, details: Optional[Dict[str, Any]] = None):
        super().__init__(
            error_code="BACKEND-ERROR",
            message=message,
            status_code=status_code,
            details=details
        )


def create_error_response(error: MCPError) -> MCPErrorResponse:
    """Create a standardized error response from an MCPError"""
    return MCPErrorResponse(
        detail=ErrorDetail(
            error_code=error.error_code,
            message=error.message,
            details=error.details if error.details else None
        )
    )


def raise_mcp_exception(error: MCPError) -> HTTPException:
    """Raise an HTTPException from an MCPError"""
    error_response = create_error_response(error)
    return HTTPException(
        status_code=error.status_code,
        detail=error_response.detail.dict()
    )

