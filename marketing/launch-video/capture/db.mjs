// Read-mostly helper for the LOCAL Docker Postgres (container "postgres"). Never points anywhere else.
import { execFileSync } from 'node:child_process';
export const SCHEMA = 'cbt_preparation';
export const sql = (query) =>
  execFileSync('docker', ['exec', '-i', 'postgres', 'psql', '-U', 'postgres', '-d', 'cbt_prparation_Db', '-At', '-F', '\t', '-v', 'ON_ERROR_STOP=1'], {
    input: query,
    encoding: 'utf8',
  })
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => line.split('\t'));
export const STUDENT_ID = '652319e1-7989-40ec-bf8f-fe0f78f049d8';
