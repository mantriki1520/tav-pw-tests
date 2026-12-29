# Base image tag must match the @playwright/test version in package-lock.json.
ARG PLAYWRIGHT_VERSION=1.66.0
FROM mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-noble

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ENV CI=true \
    HEADLESS=true

# Override the command to select tests, e.g. `--project=api` or `--grep @smoke`.
ENTRYPOINT ["npx", "playwright", "test"]
CMD ["--project=chromium", "--project=api"]
