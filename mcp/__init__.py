"""
MCP (Microservice Communication Protocol) Package

A modular package for wrapping APIs with standardized tracing, authentication,
and error handling capabilities.
"""

from .errors import MCPError, create_error_response
from .auth import BearerTokenAuth, AuthMiddleware
from .middleware import TracingMiddleware
from .gateway import MCPGateway
from .models import (
    MCPErrorResponse,
    MCPRequest,
    MCPResponse,
    ErrorDetail,
)

__version__ = "0.1.0"
__all__ = [
    "MCPError",
    "create_error_response",
    "BearerTokenAuth",
    "AuthMiddleware",
    "TracingMiddleware",
    "MCPGateway",
    "MCPErrorResponse",
    "MCPRequest",
    "MCPResponse",
    "ErrorDetail",
]

