/** Incremental RFC-4180 reader: bounded fields, quoted commas/newlines and escaped quotes. */
export class CsvReader {
  private field = '';
  private row: string[] = [];
  private quoted = false;
  private afterQuote = false;
  private skipLf = false;
  push(chunk: string, final = false): string[][] {
    const rows: string[][] = [];
    const finishField = () => { this.row.push(this.field); this.field = ''; };
    const finishRow = () => { finishField(); if (this.row.some(value => value.length)) rows.push(this.row); this.row = []; };
    for (const char of chunk) {
      if (this.skipLf) { this.skipLf = false; if (char === '\n') continue; }
      if (this.quoted) {
        if (this.afterQuote) {
          if (char === '"') { this.field += '"'; this.afterQuote = false; continue; }
          this.quoted = false; this.afterQuote = false;
          if (![' ', '\t', ',', '\r', '\n'].includes(char)) throw new Error('Invalid character after CSV quote');
          if (char === ' ' || char === '\t') continue;
        } else {
          if (char === '"') this.afterQuote = true;
          else this.field += char;
          if (this.field.length > 200000) throw new Error('CSV field too large');
          continue;
        }
      }
      if (char === '"') {
        if (this.field.length) throw new Error('Unexpected CSV quote');
        this.quoted = true;
      } else if (char === ',') finishField();
      else if (char === '\n' || char === '\r') { finishRow(); this.skipLf = char === '\r'; }
      else { this.field += char; if (this.field.length > 200000) throw new Error('CSV field too large'); }
      if (this.row.length > 100) throw new Error('Too many CSV columns');
    }
    if (final) {
      if (this.quoted && !this.afterQuote) throw new Error('Unclosed CSV quote');
      if (this.field.length || this.row.length) finishRow();
    }
    return rows;
  }
}

export async function* readCsv(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const parser = new CsvReader();
  let bytes = 0;
  let first = true;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > 20000000) throw new Error('Official CSV exceeds size limit');
      let chunk = decoder.decode(part.value, { stream: true });
      if (first && chunk.length) { chunk = chunk.replace(/^\uFEFF/, ''); first = false; }
      for (const row of parser.push(chunk)) yield row;
    }
    for (const row of parser.push(decoder.decode(), true)) yield row;
  } finally { await reader.cancel(); reader.releaseLock(); }
}
