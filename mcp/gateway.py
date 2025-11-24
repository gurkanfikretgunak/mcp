"""
MCP Gateway - Base gateway class for proxying requests
"""

import logging
from typing import Optional, Dict, Any
import requests
from requests.exceptions import HTTPError, RequestException
from fastapi import Request, Response
from fastapi.responses import JSONResponse

from .errors import BackendConnectionError, BackendError, create_error_response, raise_mcp_exception
from .models import MCPRequest, MCPResponse

logger = logging.getLogger("mcp.gateway")


class MCPGateway:
    """Base gateway class for proxying GraphQL requests"""
    
    def __init__(self, target_url: str, timeout: int = 30):
        """
        Initialize MCP Gateway
        
        Args:
            target_url: Target GraphQL API URL
            timeout: Request timeout in seconds
        """
        self.target_url = target_url
        self.timeout = timeout
    
    def _prepare_headers(self, request: Request) -> Dict[str, str]:
        """
        Prepare headers for backend request
        
        Args:
            request: Original FastAPI request
            
        Returns:
            Dictionary of headers to forward
        """
        headers = {}
        
        # Forward correlation ID if present
        correlation_id = getattr(request.state, "correlation_id", None)
        if correlation_id:
            headers["X-Correlation-ID"] = correlation_id
        
        # Forward Authorization header
        authorization = request.headers.get("Authorization")
        if authorization:
            headers["Authorization"] = authorization
        
        # Forward Content-Type
        content_type = request.headers.get("Content-Type")
        if content_type:
            headers["Content-Type"] = content_type
        
        return headers
    
    async def proxy_graphql_request(
        self,
        request: Request,
        graphql_request: MCPRequest,
        target_url: Optional[str] = None
    ) -> JSONResponse:
        """
        Proxy GraphQL request to backend service
        
        Args:
            request: Original FastAPI request
            graphql_request: Parsed GraphQL request
            target_url: Optional target URL (overrides self.target_url)
            
        Returns:
            JSONResponse with backend response or error
        """
        correlation_id = getattr(request.state, "correlation_id", None)
        
        # Use provided target_url or fall back to default
        url = target_url or self.target_url
        
        # Prepare request payload
        payload = {
            "query": graphql_request.query,
        }
        
        if graphql_request.operation_name:
            payload["operationName"] = graphql_request.operation_name
        
        if graphql_request.variables:
            payload["variables"] = graphql_request.variables
        
        # Prepare headers
        headers = self._prepare_headers(request)
        
        try:
            # Forward request to backend
            logger.info(
                f"Proxying GraphQL request to {url}",
                extra={"correlation_id": correlation_id}
            )
            
            response = requests.post(
                url,
                json=payload,
                headers=headers,
                timeout=self.timeout
            )
            
            # Handle successful response
            if response.status_code == 200:
                response_data = response.json()
                
                # Add correlation ID to response if not present
                if correlation_id:
                    if isinstance(response_data, dict):
                        response_data["correlation_id"] = correlation_id
                
                return JSONResponse(content=response_data)
            
            # Handle backend errors
            else:
                logger.error(
                    f"Backend returned error: {response.status_code}",
                    extra={"correlation_id": correlation_id, "status_code": response.status_code}
                )
                
                error = BackendError(
                    message=f"Backend service returned error: {response.status_code}",
                    status_code=response.status_code,
                    details={"backend_response": response.text}
                )
                
                error_response = create_error_response(error)
                return JSONResponse(
                    status_code=response.status_code,
                    content=error_response.dict()
                )
        
        except HTTPError as e:
            logger.error(
                f"HTTP error from backend: {str(e)}",
                extra={"correlation_id": correlation_id},
                exc_info=True
            )
            
            error = BackendError(
                message=f"Backend HTTP error: {str(e)}",
                status_code=e.response.status_code if e.response else 500,
                details={"error": str(e)}
            )
            
            error_response = create_error_response(error)
            return JSONResponse(
                status_code=error.status_code,
                content=error_response.dict()
            )
        
        except RequestException as e:
            logger.error(
                f"Connection error to backend: {str(e)}",
                extra={"correlation_id": correlation_id},
                exc_info=True
            )
            
            error = BackendConnectionError(
                details={"error": str(e), "target_url": url}
            )
            
            error_response = create_error_response(error)
            return JSONResponse(
                status_code=error.status_code,
                content=error_response.dict()
            )

