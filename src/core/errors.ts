export class FrameworkError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = new.target.name;
  }
}

export class ConfigError extends FrameworkError {}

export class SecretError extends FrameworkError {}

export class ApiError extends FrameworkError {
  constructor(
    message: string,
    readonly details: { method: string; url: string; status?: number; body?: unknown },
  ) {
    super(message);
  }
}
