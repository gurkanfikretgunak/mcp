"""
Gateway Configuration - Environment-based configuration management
"""

import os
from typing import Optional
from pydantic import Field
try:
    from pydantic_settings import BaseSettings
except ImportError:
    # Fallback for older pydantic versions
    from pydantic import BaseSettings


class Settings(BaseSettings):
    """Application settings loaded from environment variables"""
    
    # Target GraphQL API URL
    target_graphql_url: str = Field(
        default="http://localhost:8081/graphql",
        env="TARGET_GRAPHQL_URL",
        description="Target GraphQL API endpoint URL"
    )
    
    # Server configuration
    host: str = Field(
        default="0.0.0.0",
        env="HOST",
        description="Host to bind the server"
    )
    
    port: int = Field(
        default=8080,
        env="PORT",
        description="Port to bind the server"
    )
    
    # Gateway configuration
    request_timeout: int = Field(
        default=30,
        env="REQUEST_TIMEOUT",
        description="Request timeout in seconds"
    )
    
    # Logging configuration
    log_level: str = Field(
        default="INFO",
        env="LOG_LEVEL",
        description="Logging level (DEBUG, INFO, WARNING, ERROR)"
    )
    
    # Authentication configuration
    enable_auth: bool = Field(
        default=True,
        env="ENABLE_AUTH",
        description="Enable authentication validation"
    )
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False


# Global settings instance
settings = Settings()

