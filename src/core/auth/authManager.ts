import path from 'node:path';
import { getConfig } from '../config';
import { secrets } from '../security/secrets';

export interface Credentials {
  username: string;
  password: string;
}

const key = (role: string): string => role.toUpperCase().replace(/[^A-Z0-9]/g, '_');

/** One storage-state file per environment and role so sessions never leak across them. */
export function storageStatePath(role: string): string {
  return path.resolve('.auth', `${getConfig().env}-${role}.json`);
}

export async function credentialsFor(role: string): Promise<Credentials> {
  return {
    username: await secrets.require(`${key(role)}_USERNAME`),
    password: await secrets.require(`${key(role)}_PASSWORD`),
  };
}
