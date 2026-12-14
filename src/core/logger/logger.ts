import { maskDeep, maskText } from '../security/masker';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

export class Logger {
  constructor(
    private readonly scope: string,
    private readonly minLevel: LogLevel,
  ) {}

  debug(message: string, context?: unknown): void {
    this.write('debug', message, context);
  }

  info(message: string, context?: unknown): void {
    this.write('info', message, context);
  }

  warn(message: string, context?: unknown): void {
    this.write('warn', message, context);
  }

  error(message: string, context?: unknown): void {
    this.write('error', message, context);
  }

  private write(level: LogLevel, message: string, context?: unknown): void {
    if (ORDER[level] < ORDER[this.minLevel]) return;
    const suffix = context === undefined ? '' : ` ${JSON.stringify(maskDeep(context))}`;
    const line = `${new Date().toISOString()} [${level.toUpperCase()}] [${this.scope}] ${maskText(message)}${suffix}\n`;
    (level === 'error' ? process.stderr : process.stdout).write(line);
  }
}

export function createLogger(scope: string, level: LogLevel = 'info'): Logger {
  return new Logger(scope, level);
}
