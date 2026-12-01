// Minimal SNBT reader for FTB Quests files (objects, lists, quoted strings, numbers, booleans).
export class SnbtReader {
  constructor(text, filename) {
    this.text = text;
    this.filename = filename;
    this.index = 0;
  }

  fail(message) {
    const line = this.text.slice(0, this.index).split('\n').length;
    throw new Error(`${this.filename}:${line} ${message}`);
  }

  skipSpace() {
    while (this.index < this.text.length) {
      const current = this.text[this.index];
      if (/\s/.test(current) || current === ',') {
        this.index++;
      } else if (this.text.startsWith('//', this.index)) {
        const nextLine = this.text.indexOf('\n', this.index);
        this.index = nextLine < 0 ? this.text.length : nextLine + 1;
      } else {
        break;
      }
    }
  }

  quoted() {
    const quote = this.text[this.index++];
    let result = '';
    while (this.index < this.text.length) {
      const current = this.text[this.index++];
      if (current === quote) return result;
      if (current !== '\\') {
        result += current;
        continue;
      }
      const escaped = this.text[this.index++];
      if (escaped === 'u') {
        const hex = this.text.slice(this.index, this.index + 4);
        if (!/^[0-9a-f]{4}$/i.test(hex)) this.fail('Invalid Unicode escape');
        result += String.fromCharCode(Number.parseInt(hex, 16));
        this.index += 4;
      } else if (escaped === 'n' || escaped === 'r' || escaped === 't') {
        result += {n: '\n', r: '\r', t: '\t'}[escaped];
      } else {
        if (escaped !== quote && escaped !== '\\' && escaped !== '/') this.fail('Invalid quoted escape');
        result += escaped;
      }
    }
    this.fail('Unterminated string');
  }

  token(isKey = false) {
    const pattern = isKey ? /^[^\s,=:{}\[\]]+/ : /^[^\s,={}\[\]]+/;
    const match = this.text.slice(this.index).match(pattern);
    if (!match) this.fail('Expected a value');
    this.index += match[0].length;
    return match[0];
  }

  compound() {
    this.index++;
    const result = Object.create(null);
    for (;;) {
      this.skipSpace();
      const current = this.text[this.index];
      if (current === '}') {
        this.index++;
        return result;
      }
      const key = current === '"' || current === "'" ? this.quoted() : this.token(true);
      this.skipSpace();
      if (this.text[this.index++] !== ':') this.fail(`Expected a colon after ${key}`);
      // FTB's reader keeps the last value if a hand-edited key occurs twice.
      result[key] = this.value();
    }
  }

  list() {
    this.index++;
    this.skipSpace();
    const kind = this.text.slice(this.index, this.index + 2);
    if (kind === 'B;' || kind === 'I;' || kind === 'L;') this.index += 2;
    const result = [];
    for (;;) {
      this.skipSpace();
      if (this.text[this.index] === ']') {
        this.index++;
        return result;
      }
      result.push(this.value());
    }
  }

  value() {
    this.skipSpace();
    const current = this.text[this.index];
    if (current === '{') return this.compound();
    if (current === '[') return this.list();
    if (current === '"' || current === "'") return this.quoted();
    const token = this.token();
    if (token === 'true' || token === 'false') return token === 'true';
    const numeric = token.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)[bslfd]?$/i);
    if (numeric) {
      const val = Number(numeric[1]);
      if (!Number.isFinite(val) || (Number.isInteger(val) && !Number.isSafeInteger(val))) return token;
      return val;
    }
    return token;
  }

  read() {
    const result = this.value();
    this.skipSpace();
    if (this.index !== this.text.length) this.fail('Unexpected trailing content');
    return result;
  }
}
