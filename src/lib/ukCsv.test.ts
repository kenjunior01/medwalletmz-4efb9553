import { describe, expect, it } from 'vitest';
import { CsvReader, readCsv } from '../../supabase/functions/uk-official-import/csv';
describe('bounded official CSV reader', () => {
 it('preserves quoted commas, escaped quotes and newlines across chunks', () => {
  const p = new CsvReader();
  expect(p.push('"A1","St. ""Mar')).toEqual([]);
  expect(p.push('y"" Clinic","Line 1\nLine 2"\r')).toEqual([['A1','St. "Mary" Clinic','Line 1\nLine 2']]);
  expect(p.push('\n"A2","Other",\r\n', true)).toEqual([['A2','Other','']]);
 });
 it('refuses malformed quoting and excessive fields', () => {
  expect(() => new CsvReader().push('"unclosed', true)).toThrow('Unclosed');
  expect(() => new CsvReader().push('"closed"invalid', true)).toThrow('Invalid');
  expect(() => new CsvReader().push('x'.repeat(200001))).toThrow('too large');
 });
 it('streams UTF-8 and removes a byte order mark without loading the whole file', async () => {
  const encoded = new TextEncoder().encode('\uFEFF"A","Clínica"\r\n"B","Hospital"');
  const body = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(encoded.slice(0,13)); c.enqueue(encoded.slice(13)); c.close(); } });
  const rows = [];
  for await (const row of readCsv(body)) rows.push(row);
  expect(rows).toEqual([['A','Clínica'],['B','Hospital']]);
 });
});
