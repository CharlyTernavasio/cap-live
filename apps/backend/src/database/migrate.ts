import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
dotenv.config();

// eslint-disable-next-line @typescript-eslint/no-var-requires
const postgres = require('postgres');

const sql = postgres({
  host:     process.env.DB_HOST     ?? 'localhost',
  port:     parseInt(process.env.DB_PORT ?? '5432', 10),
  database: process.env.DB_NAME     ?? 'connected_assets',
  username: process.env.DB_USER     ?? 'postgres',
  password: process.env.DB_PASSWORD ?? 'postgres',
});

async function migrate() {
  const dir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(dir).filter((f: string) => f.endsWith('.sql')).sort();
  await sql`CREATE TABLE IF NOT EXISTS _migrations (id SERIAL PRIMARY KEY, filename TEXT NOT NULL UNIQUE, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
  for (const file of files) {
    const already = await sql`SELECT id FROM _migrations WHERE filename = ${file}`;
    if (already.length > 0) { console.log(`  [skip] ${file}`); continue; }
    await sql.unsafe(fs.readFileSync(path.join(dir, file), 'utf-8'));
    await sql`INSERT INTO _migrations (filename) VALUES (${file})`;
    console.log(`  [ok]   ${file}`);
  }
  console.log('Migrations complete.');
  await sql.end();
}

migrate().catch(err => { console.error(err); process.exit(1); });
