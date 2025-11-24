"""
FastAPI Gateway Application - Main entry point
"""

import logging
from fastapi import FastAPI, Request, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from mcp import TracingMiddleware, AuthMiddleware, MCPGateway
from mcp.models import MCPRequest
from mcp.errors import raise_mcp_exception, AuthenticationError

from .config import settings

# Configure logging
logging.basicConfig(
    level=getattr(logging, settings.log_level.upper()),
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)

logger = logging.getLogger("gateway")

# Initialize FastAPI app
app = FastAPI(
    title="MCP Gateway",
    description="Microservice Communication Protocol Gateway for GraphQL APIs",
    version="0.1.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Add tracing middleware
app.add_middleware(TracingMiddleware, enable_logging=True)

# Initialize gateway
gateway = MCPGateway(
    target_url=settings.target_graphql_url,
    timeout=settings.request_timeout
)

# Initialize auth middleware
auth_middleware = AuthMiddleware() if settings.enable_auth else None


@app.get("/")
async def root():
    """Root endpoint - API information"""
    return {
        "service": "MCP Gateway",
        "version": "0.1.0",
        "description": "Microservice Communication Protocol Gateway for GraphQL and REST APIs",
        "endpoints": {
            "graphql": "/graphql",
            "mcp_proxy": "/mcp/proxy",
            "mcp_rest_proxy": "/mcp/rest-proxy",
            "health": "/health",
            "docs": "/docs",
            "openapi": "/openapi.json"
        }
    }


@app.get("/health")
async def health_check():
    """
    Comprehensive health check endpoint with step-by-step system verification
    """
    import time
    import requests
    from datetime import datetime
    
    checks = []
    overall_status = "healthy"
    
    # Step 1: Gateway Service Check
    try:
        gateway_check = {
            "step": 1,
            "name": "Gateway Service",
            "status": "ok",
            "message": "Gateway is running",
            "timestamp": datetime.utcnow().isoformat()
        }
        checks.append(gateway_check)
    except Exception as e:
        overall_status = "unhealthy"
        checks.append({
            "step": 1,
            "name": "Gateway Service",
            "status": "error",
            "message": f"Gateway check failed: {str(e)}",
            "timestamp": datetime.utcnow().isoformat()
        })
    
    # Step 2: Configuration Check
    try:
        config_check = {
            "step": 2,
            "name": "Configuration",
            "status": "ok",
            "message": "Configuration loaded successfully",
            "details": {
                "target_url": settings.target_graphql_url,
                "timeout": settings.request_timeout,
                "auth_enabled": settings.enable_auth,
                "log_level": settings.log_level
            },
            "timestamp": datetime.utcnow().isoformat()
        }
        checks.append(config_check)
    except Exception as e:
        overall_status = "unhealthy"
        checks.append({
            "step": 2,
            "name": "Configuration",
            "status": "error",
            "message": f"Configuration check failed: {str(e)}",
            "timestamp": datetime.utcnow().isoformat()
        })
    
    # Step 3: Backend Connection Check
    try:
        start_time = time.time()
        # Try to connect to backend GraphQL endpoint with a simple OPTIONS or HEAD request
        # If that fails, try a minimal GraphQL query
        try:
            backend_response = requests.post(
                settings.target_graphql_url,
                json={"query": "{ __typename }"},
                timeout=5,
                headers={"Content-Type": "application/json"}
            )
            duration = round((time.time() - start_time) * 1000, 2)
            
            backend_check = {
                "step": 3,
                "name": "Backend Connection",
                "status": "ok" if backend_response.status_code < 500 else "warning",
                "message": f"Backend GraphQL endpoint reachable (HTTP {backend_response.status_code})",
                "details": {
                    "url": settings.target_graphql_url,
                    "response_time_ms": duration,
                    "status_code": backend_response.status_code
                },
                "timestamp": datetime.utcnow().isoformat()
            }
            checks.append(backend_check)
            if backend_response.status_code >= 500:
                overall_status = "degraded"
        except requests.exceptions.Timeout:
            raise requests.exceptions.Timeout("Backend connection timeout")
        except requests.exceptions.ConnectionError:
            raise requests.exceptions.ConnectionError("Backend connection refused")
    except requests.exceptions.Timeout:
        overall_status = "degraded"
        checks.append({
            "step": 3,
            "name": "Backend Connection",
            "status": "warning",
            "message": "Backend connection timeout",
            "details": {
                "url": settings.target_graphql_url,
                "error": "Connection timeout after 5 seconds"
            },
            "timestamp": datetime.utcnow().isoformat()
        })
    except requests.exceptions.ConnectionError:
        overall_status = "degraded"
        checks.append({
            "step": 3,
            "name": "Backend Connection",
            "status": "warning",
            "message": "Backend service unreachable",
            "details": {
                "url": settings.target_graphql_url,
                "error": "Connection refused or service not available"
            },
            "timestamp": datetime.utcnow().isoformat()
        })
    except Exception as e:
        overall_status = "degraded"
        checks.append({
            "step": 3,
            "name": "Backend Connection",
            "status": "error",
            "message": f"Backend check failed: {str(e)}",
            "details": {
                "url": settings.target_graphql_url
            },
            "timestamp": datetime.utcnow().isoformat()
        })
    
    # Step 4: Middleware Check
    try:
        middleware_check = {
            "step": 4,
            "name": "Middleware",
            "status": "ok",
            "message": "All middleware initialized",
            "details": {
                "tracing": "enabled",
                "cors": "enabled",
                "auth": "enabled" if settings.enable_auth else "disabled"
            },
            "timestamp": datetime.utcnow().isoformat()
        }
        checks.append(middleware_check)
    except Exception as e:
        overall_status = "unhealthy"
        checks.append({
            "step": 4,
            "name": "Middleware",
            "status": "error",
            "message": f"Middleware check failed: {str(e)}",
            "timestamp": datetime.utcnow().isoformat()
        })
    
    # Step 5: Gateway Instance Check
    try:
        gateway_instance_check = {
            "step": 5,
            "name": "Gateway Instance",
            "status": "ok",
            "message": "Gateway instance ready",
            "details": {
                "target_url": gateway.target_url,
                "timeout": gateway.timeout
            },
            "timestamp": datetime.utcnow().isoformat()
        }
        checks.append(gateway_instance_check)
    except Exception as e:
        overall_status = "unhealthy"
        checks.append({
            "step": 5,
            "name": "Gateway Instance",
            "status": "error",
            "message": f"Gateway instance check failed: {str(e)}",
            "timestamp": datetime.utcnow().isoformat()
        })
    
    return {
        "status": overall_status,
        "service": "mcp-gateway",
        "version": "0.1.0",
        "timestamp": datetime.utcnow().isoformat(),
        "checks": checks,
        "summary": {
            "total_checks": len(checks),
            "passed": len([c for c in checks if c["status"] == "ok"]),
            "warnings": len([c for c in checks if c["status"] == "warning"]),
            "errors": len([c for c in checks if c["status"] == "error"])
        }
    }


@app.post("/graphql")
async def graphql_proxy(request: Request, graphql_request: MCPRequest):
    """
    GraphQL proxy endpoint
    
    Proxies GraphQL requests to the target backend service with:
    - Authentication validation
    - Correlation ID tracing
    - Standardized error handling
    """
    correlation_id = getattr(request.state, "correlation_id", None)
    
    # Authentication check
    if auth_middleware:
        try:
            auth_middleware.validate_request(request)
        except HTTPException as e:
            logger.warning(
                f"Authentication failed: {e.detail}",
                extra={"correlation_id": correlation_id}
            )
            raise
    
    # Proxy request to backend
    return await gateway.proxy_graphql_request(request, graphql_request)


@app.post("/mcp/proxy")
async def mcp_proxy(request: Request):
    """
    Dynamic MCP proxy endpoint for Inspector
    
    Proxies GraphQL requests to any MCP service (Context7, Custom, etc.) with:
    - Correlation ID tracing
    - Standardized error handling
    - Target URL specified in request body
    
    Request body should include:
    - query: GraphQL query string
    - operationName: Optional operation name
    - variables: Optional variables
    - target_url: Target MCP service URL
    """
    correlation_id = getattr(request.state, "correlation_id", None)
    
    # Get target URL and GraphQL request from request body
    try:
        body = await request.json()
        target_url = body.get("target_url")
        
        if not target_url:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "error_code": "MCP-400",
                    "message": "target_url is required in request body",
                    "details": None
                }
            )
        
        # Validate target_url format
        if not (target_url.startswith("http://") or target_url.startswith("https://")):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "error_code": "MCP-400",
                    "message": "target_url must be a valid HTTP/HTTPS URL",
                    "details": None
                }
            )
        
        # Parse GraphQL request from body
        if "query" not in body:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "error_code": "MCP-400",
                    "message": "query is required in request body",
                    "details": None
                }
            )
        
        graphql_request = MCPRequest(
            query=body["query"],
            operation_name=body.get("operationName"),
            variables=body.get("variables")
        )
        
        # Ensure target_url ends with /graphql if it doesn't already
        if not target_url.endswith("/graphql") and not target_url.endswith("/graphql/"):
            # Check if it's a base URL that needs /graphql appended
            if not any(path in target_url for path in ["/graphql", "/api", "/v1", "/v2"]):
                target_url = f"{target_url.rstrip('/')}/graphql"
        
        logger.info(
            f"Proxying MCP request to {target_url}",
            extra={"correlation_id": correlation_id}
        )
        
        # Proxy request to target MCP service
        return await gateway.proxy_graphql_request(request, graphql_request, target_url=target_url)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            f"Error processing MCP proxy request: {str(e)}",
            extra={"correlation_id": correlation_id},
            exc_info=True
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={
                "error_code": "MCP-500",
                "message": f"Internal server error: {str(e)}",
                "details": None
            }
        )


@app.api_route("/mcp/rest-proxy", methods=["GET", "POST", "PUT", "DELETE", "PATCH"])
async def mcp_rest_proxy(request: Request):
    """
    REST API proxy endpoint for Inspector
    
    Proxies REST API requests to any MCP service (CRM, Custom REST APIs, etc.) with:
    - Correlation ID tracing
    - Standardized error handling
    - Target URL specified in request body
    - Support for all HTTP methods (GET, POST, PUT, DELETE, PATCH)
    
    Request body should include:
    - target_url: Target REST API URL (full path including endpoint)
    - method: HTTP method (GET, POST, PUT, DELETE, PATCH) - defaults to request method
    - body: Optional request body (for POST, PUT, PATCH)
    - headers: Optional additional headers
    - query_params: Optional query parameters (for GET requests)
    """
    import requests as req_lib
    from urllib.parse import urlencode
    
    correlation_id = getattr(request.state, "correlation_id", None)
    
    try:
        body = await request.json()
        target_url = body.get("target_url")
        
        if not target_url:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "error_code": "MCP-400",
                    "message": "target_url is required in request body",
                    "details": None
                }
            )
        
        # Validate target_url format
        if not (target_url.startswith("http://") or target_url.startswith("https://")):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "error_code": "MCP-400",
                    "message": "target_url must be a valid HTTP/HTTPS URL",
                    "details": None
                }
            )
        
        # Get HTTP method from body or use request method
        http_method = body.get("method", request.method).upper()
        if http_method not in ["GET", "POST", "PUT", "DELETE", "PATCH"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "error_code": "MCP-400",
                    "message": f"Unsupported HTTP method: {http_method}",
                    "details": None
                }
            )
        
        # Prepare headers
        headers = {}
        
        # Forward Authorization header if present
        authorization = request.headers.get("Authorization")
        if authorization:
            headers["Authorization"] = authorization
        
        # Forward Content-Type
        content_type = request.headers.get("Content-Type")
        if content_type:
            headers["Content-Type"] = content_type
        
        # Add correlation ID
        if correlation_id:
            headers["X-Correlation-ID"] = correlation_id
        
        # Add custom headers from body if provided
        custom_headers = body.get("headers", {})
        if isinstance(custom_headers, dict):
            headers.update(custom_headers)
        
        # Prepare query parameters
        query_params = body.get("query_params", {})
        if query_params and isinstance(query_params, dict):
            query_string = urlencode(query_params)
            if query_string:
                separator = "&" if "?" in target_url else "?"
                target_url = f"{target_url}{separator}{query_string}"
        
        # Prepare request body for POST, PUT, PATCH
        request_body = None
        if http_method in ["POST", "PUT", "PATCH"]:
            request_body = body.get("body")
            if request_body is not None:
                # If it's a dict, convert to JSON
                if isinstance(request_body, dict):
                    headers["Content-Type"] = "application/json"
                elif isinstance(request_body, str):
                    # Keep as string, assume JSON
                    if "Content-Type" not in headers:
                        headers["Content-Type"] = "application/json"
        
        logger.info(
            f"Proxying REST {http_method} request to {target_url}",
            extra={"correlation_id": correlation_id}
        )
        
        # Make the request
        try:
            response = req_lib.request(
                method=http_method,
                url=target_url,
                headers=headers,
                json=request_body if isinstance(request_body, dict) else None,
                data=request_body if isinstance(request_body, str) else None,
                timeout=gateway.timeout
            )
            
            # Prepare response
            response_data = None
            try:
                response_data = response.json()
            except ValueError:
                # Not JSON, return as text
                response_data = {"text": response.text}
            
            # Add correlation ID to response if not present
            # Handle both dict and list responses
            if correlation_id:
                if isinstance(response_data, dict):
                    response_data["correlation_id"] = correlation_id
                elif isinstance(response_data, list):
                    # For list responses, wrap in a dict with data field
                    response_data = {"data": response_data, "correlation_id": correlation_id}
            
            return JSONResponse(
                content=response_data,
                status_code=response.status_code,
                headers={"X-Correlation-ID": correlation_id} if correlation_id else {}
            )
            
        except req_lib.exceptions.Timeout:
            logger.error(
                f"Timeout connecting to {target_url}",
                extra={"correlation_id": correlation_id}
            )
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail={
                    "error_code": "MCP-504",
                    "message": f"Request timeout to {target_url}",
                    "details": None
                }
            )
        except req_lib.exceptions.ConnectionError as e:
            logger.error(
                f"Connection error to {target_url}: {str(e)}",
                extra={"correlation_id": correlation_id}
            )
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail={
                    "error_code": "MCP-503",
                    "message": f"Backend service unavailable: {str(e)}",
                    "details": None
                }
            )
        except req_lib.exceptions.RequestException as e:
            logger.error(
                f"Request error to {target_url}: {str(e)}",
                extra={"correlation_id": correlation_id},
                exc_info=True
            )
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail={
                    "error_code": "MCP-502",
                    "message": f"Bad gateway: {str(e)}",
                    "details": None
                }
            )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            f"Error processing REST proxy request: {str(e)}",
            extra={"correlation_id": correlation_id},
            exc_info=True
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={
                "error_code": "MCP-500",
                "message": f"Internal server error: {str(e)}",
                "details": None
            }
        )


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Global exception handler for unhandled errors"""
    correlation_id = getattr(request.state, "correlation_id", None)
    
    logger.error(
        f"Unhandled exception: {str(exc)}",
        extra={"correlation_id": correlation_id},
        exc_info=True
    )
    
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "detail": {
                "error_code": "MCP-500",
                "message": "Internal server error",
                "details": {"error": str(exc)} if settings.log_level == "DEBUG" else None
            }
        }
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "gateway.main:app",
        host=settings.host,
        port=settings.port,
        reload=True
    )

