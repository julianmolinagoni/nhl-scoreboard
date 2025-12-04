# Use Python slim image for Raspberry Pi compatibility
FROM python:3.9-slim

# Set working directory
WORKDIR /app

# Copy application files
COPY . .

# Set environment variable for Docker detection
ENV DOCKER_CONTAINER=1

# Expose port 8000
EXPOSE 8000

# Run the server
CMD ["python", "server.py"]