import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const source = resolve(root, 'prototype');
const output = resolve(root, 'dist');

function readLocalEnv() {
  try {
    return Object.fromEntries(readFileSync(resolve(root, '.env.local'), 'utf8').split(/\r?\n/).filter(line => line && !line.startsWith('#')).map(line => {
      const separator = line.indexOf('=');
      return [line.slice(0, separator), line.slice(separator + 1)];
    }));
  } catch {
    return {};
  }
}

const localEnv = readLocalEnv();
const publicConfig = {
  supabaseUrl: process.env.SUPABASE_URL || localEnv.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || localEnv.SUPABASE_ANON_KEY || '',
};

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
cpSync(source, output, { recursive: true });
cpSync(resolve(root, 'src'), resolve(output, 'src'), { recursive: true });
writeFileSync(resolve(output, 'runtime-config.js'), `window.momentumRuntimeConfig = ${JSON.stringify(publicConfig)};\n`, 'utf8');
console.log(`Static build ready at ${output}`);

