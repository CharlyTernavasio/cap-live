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

async function seed() {
  const dir = path.join(__dirname, 'seeds');
  for (const file of fs.readdirSync(dir).filter((f: string) => f.endsWith('.sql')).sort()) {
    await sql.unsafe(fs.readFileSync(path.join(dir, file), 'utf-8'));
    console.log(`  [seeded] ${file}`);
  }
  console.log('Seed complete.');
  await sql.end();
}

seed().catch(err => { console.error(err); process.exit(1); });
