const MASK = '***';
const MIN_SECRET_LENGTH = 4;
// JSON keys whose values are always masked.
const SENSITIVE_KEY = /pass(word)?|pwd|token|secret|authorization|api[-_]?key|cookie|credential/i;
// Env var names whose values are auto-registered as secrets (works in every worker and the reporter).
const SENSITIVE_ENV_NAME = /(PASSWORD|PASSWD|PWD|TOKEN|SECRET|API_?KEY|CREDENTIALS?)$/i;

const secretValues = new Set<string>();

export function registerSecret(value: string): void {
  if (value.length >= MIN_SECRET_LENGTH) secretValues.add(value);
}

export function registerSecretsFromEnv(env: NodeJS.ProcessEnv = process.env): void {
  for (const [name, value] of Object.entries(env)) {
    if (value && SENSITIVE_ENV_NAME.test(name)) registerSecret(value);
  }
}

export function maskText(text: string): string {
  let out = text;
  for (const secret of secretValues) out = out.split(secret).join(MASK);
  return out.replace(/(bearer\s+)[\w.~+/=-]+/gi, `$1${MASK}`);
}

export function maskDeep(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return maskText(value);
  if (value === null || typeof value !== 'object' || depth > 8) return value;
  if (Array.isArray(value)) return value.map((item) => maskDeep(item, depth + 1));
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      SENSITIVE_KEY.test(key) ? MASK : maskDeep(item, depth + 1),
    ]),
  );
}

registerSecretsFromEnv();
