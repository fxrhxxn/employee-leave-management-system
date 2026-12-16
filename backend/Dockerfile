# Use the same Python version as our local development environment.
FROM python:3.12.16-slim

# Copy the pinned uv binaries from the official uv image.
COPY --from=ghcr.io/astral-sh/uv:0.13.7 /uv /uvx /bin/

# Configure Python and uv.
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    UV_PYTHON_DOWNLOADS=never

# Set the application working directory.
WORKDIR /app

# Copy dependency configuration first for Docker layer caching.
COPY pyproject.toml uv.lock .python-version ./

# Install dependencies using the committed lockfile.
RUN uv sync --locked --no-dev --no-install-project

# Make the virtual environment available automatically.
ENV PATH="/app/.venv/bin:$PATH"

# Copy the remaining application source code.
COPY . .

# Document the backend port.
EXPOSE 8000

# Start the Django development server inside the container.
CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]