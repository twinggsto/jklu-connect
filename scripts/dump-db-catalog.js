import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// Read database schema info from previous steps or run queries
const columnsFilePath = 'C:\\Users\\techs\\.gemini\\antigravity\\brain\\3ed3be26-7c18-41a5-be31-37fdbbc595ed\\.system_generated\\steps\\16025\\output.txt';
const fksFilePath = 'C:\\Users\\techs\\.gemini\\antigravity\\brain\\3ed3be26-7c18-41a5-be31-37fdbbc595ed\\.system_generated\\steps\\16019\\output.txt';

const colsRaw = fs.readFileSync(columnsFilePath, 'utf8');
const fksRaw = fs.readFileSync(fksFilePath, 'utf8');

// Parse JSON inside <untrusted-data-*> ... </untrusted-data-*>
function extractJson(raw) {
  const parsed = JSON.parse(raw);
  const text = parsed.result;
  const match = text.match(/<untrusted-data-[^>]+>\s*(\[[\s\S]*?\])\s*<\/untrusted-data-/);
  if (!match) throw new Error('Could not find json in untrusted-data block');
  return JSON.parse(match[1]);
}

const columns = extractJson(colsRaw);
const fks = extractJson(fksRaw);

console.log(`Loaded ${columns.length} columns and ${fks.length} foreign keys.`);

// Group by table
const tableMap = {};
for (const col of columns) {
  if (!tableMap[col.table_name]) {
    tableMap[col.table_name] = { columns: [], fks: [] };
  }
  tableMap[col.table_name].columns.push(col);
}

for (const fk of fks) {
  if (tableMap[fk.table_name]) {
    tableMap[fk.table_name].fks.push(fk);
  }
}

const tables = Object.keys(tableMap).sort();
console.log(`Found ${tables.length} tables:`, tables);

fs.writeFileSync('C:\\Users\\techs\\.gemini\\antigravity\\scratch\\Alumini\\scripts\\db_catalog_summary.json', JSON.stringify(tableMap, null, 2));
console.log('Saved db_catalog_summary.json');
