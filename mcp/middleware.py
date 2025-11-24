"""
MCP Tracing Middleware - Correlation ID generation and request logging
"""

import uuid
import time
import logging
from typing import Callable
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware

logger = logging.getLogger("mcp.middleware")


class TracingMiddleware(BaseHTTPMiddleware):
    """Middleware for request tracing with correlation IDs"""
    
    CORRELATION_ID_HEADER = "X-Correlation-ID"
    
    def __init__(self, app, enable_logging: bool = True):
        """
        Initialize tracing middleware
        
        Args:
            app: ASGI application
            enable_logging: Whether to enable request/response logging
        """
        super().__init__(app)
        self.enable_logging = enable_logging
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """
        Process request with correlation ID and logging
        
        Args:
            request: Incoming request
            call_next: Next middleware/handler
            
        Returns:
            Response with correlation ID header
        """
        # Get or generate correlation ID
        correlation_id = request.headers.get(self.CORRELATION_ID_HEADER)
        if not correlation_id:
            correlation_id = str(uuid.uuid4())
        
        # Add correlation ID to request state for access in handlers
        request.state.correlation_id = correlation_id
        
        # Log request start
        start_time = time.time()
        if self.enable_logging:
            logger.info(
                f"Request started: {request.method} {request.url.path}",
                extra={"correlation_id": correlation_id}
            )
        
        # Process request
        try:
            response = await call_next(request)
            
            # Add correlation ID to response headers
            response.headers[self.CORRELATION_ID_HEADER] = correlation_id
            
            # Calculate process time
            process_time = time.time() - start_time
            
            # Log request completion
            if self.enable_logging:
                logger.info(
                    f"Request completed: {request.method} {request.url.path} "
                    f"Status: {response.status_code} Process time: {process_time:.3f}s",
                    extra={"correlation_id": correlation_id, "status_code": response.status_code}
                )
            
            return response
            
        except Exception as e:
            process_time = time.time() - start_time
            if self.enable_logging:
                logger.error(
                    f"Request failed: {request.method} {request.url.path} "
                    f"Error: {str(e)} Process time: {process_time:.3f}s",
                    extra={"correlation_id": correlation_id},
                    exc_info=True
                )
            raise

