import { SecretError } from '../errors';
import { registerSecret } from './masker';

/** Implement this to plug in a vault (Azure Key Vault, HashiCorp Vault, AWS Secrets Manager...). */
export interface SecretProvider {
  get(name: string): Promise<string | undefined>;
}

export class EnvSecretProvider implements SecretProvider {
  get(name: string): Promise<string | undefined> {
    const value = process.env[name];
    return Promise.resolve(value === '' ? undefined : value);
  }
}

export class SecretManager {
  private readonly cache = new Map<string, string>();

  constructor(private provider: SecretProvider = new EnvSecretProvider()) {}

  useProvider(provider: SecretProvider): void {
    this.provider = provider;
    this.cache.clear();
  }

  async get(name: string): Promise<string | undefined> {
    const cached = this.cache.get(name);
    if (cached !== undefined) return cached;
    const value = await this.provider.get(name);
    if (value !== undefined) {
      registerSecret(value);
      this.cache.set(name, value);
    }
    return value;
  }

  async require(name: string): Promise<string> {
    const value = await this.get(name);
    if (value === undefined) throw new SecretError(`Required secret "${name}" is not set`);
    return value;
  }
}

export const secrets = new SecretManager();
