"""
MCP Authentication - Bearer token validation and middleware
"""

import re
from typing import Optional, Callable
from fastapi import Request, HTTPException
from .errors import AuthenticationError, raise_mcp_exception


class BearerTokenAuth:
    """Bearer token authentication validator"""
    
    BEARER_PATTERN = re.compile(r'^Bearer\s+(.+)$', re.IGNORECASE)
    
    @classmethod
    def extract_token(cls, authorization_header: Optional[str]) -> Optional[str]:
        """
        Extract Bearer token from Authorization header
        
        Args:
            authorization_header: The Authorization header value
            
        Returns:
            Token string if valid, None otherwise
        """
        if not authorization_header:
            return None
            
        match = cls.BEARER_PATTERN.match(authorization_header.strip())
        if match:
            return match.group(1)
        return None
    
    @classmethod
    def validate(cls, authorization_header: Optional[str]) -> str:
        """
        Validate Bearer token format
        
        Args:
            authorization_header: The Authorization header value
            
        Returns:
            Token string if valid
            
        Raises:
            AuthenticationError: If token is invalid or missing
        """
        token = cls.extract_token(authorization_header)
        if not token:
            raise AuthenticationError()
        return token


class AuthMiddleware:
    """Authentication middleware for request validation"""
    
    def __init__(self, auth_validator: Optional[Callable[[str], bool]] = None):
        """
        Initialize authentication middleware
        
        Args:
            auth_validator: Optional custom validator function that takes a token
                          and returns True if valid. If None, only format is validated.
        """
        self.auth_validator = auth_validator
        self.bearer_auth = BearerTokenAuth()
    
    def validate_request(self, request: Request) -> str:
        """
        Validate authentication in request
        
        Args:
            request: FastAPI request object
            
        Returns:
            Validated token string
            
        Raises:
            HTTPException: If authentication fails
        """
        authorization = request.headers.get("Authorization")
        
        try:
            token = self.bearer_auth.validate(authorization)
        except AuthenticationError as e:
            raise raise_mcp_exception(e)
        
        # If custom validator provided, use it
        if self.auth_validator and not self.auth_validator(token):
            raise raise_mcp_exception(AuthenticationError())
        
        return token

