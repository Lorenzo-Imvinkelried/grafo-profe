/**
 * Resaltador de sintaxis liviano sin dependencias externas.
 * Soporta json, java, sql, http, yaml y texto plano con escape HTML estricto.
 */

import { escapeHtml } from './dom.js';

const JAVA_KEYWORDS = new Set([
  'public', 'private', 'protected', 'class', 'interface', 'record', 'extends',
  'implements', 'return', 'new', 'if', 'else', 'throw', 'throws', 'void',
  'boolean', 'int', 'long', 'var', 'final', 'static', 'null', 'true', 'false',
]);

const SQL_KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'INSERT', 'INTO', 'VALUES', 'CREATE',
  'TABLE', 'INDEX', 'ON', 'PRIMARY', 'KEY', 'NOT', 'NULL', 'GENERATED', 'BY',
  'DEFAULT', 'AS', 'IDENTITY', 'COUNT', 'DATE', 'BIGINT', 'VARCHAR', 'DECIMAL',
  'RETURNING', 'ORDER', 'JOIN', 'UPDATE', 'DELETE', 'SET',
]);

function span(cls, text) {
  return `<span class="tok-${cls}">${escapeHtml(text)}</span>`;
}

function highlightJson(code) {
  const tokenRe = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?/g;
  let out = '';
  let last = 0;
  for (const m of code.matchAll(tokenRe)) {
    out += escapeHtml(code.slice(last, m.index));
    if (m[1]) {
      out += m[2] ? `${span('key', m[1])}${escapeHtml(m[2])}` : span('str', m[1]);
    } else if (m[3]) {
      out += span('kw', m[3]);
    } else {
      out += span('num', m[0]);
    }
    last = m.index + m[0].length;
  }
  return out + escapeHtml(code.slice(last));
}

function highlightJava(code) {
  const tokenRe = /(\/\/[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(@[A-Za-z_]\w*)|\b([A-Za-z_]\w*)\b|\b(\d+(?:\.\d+)?[LlFf]?)\b/g;
  let out = '';
  let last = 0;
  for (const m of code.matchAll(tokenRe)) {
    out += escapeHtml(code.slice(last, m.index));
    if (m[1]) out += span('cmt', m[1]);
    else if (m[2]) out += span('str', m[2]);
    else if (m[3]) out += span('ann', m[3]);
    else if (m[4]) {
      if (JAVA_KEYWORDS.has(m[4])) out += span('kw', m[4]);
      else if (/^[A-Z]/.test(m[4])) out += span('type', m[4]);
      else out += escapeHtml(m[4]);
    } else if (m[5]) out += span('num', m[5]);
    last = m.index + m[0].length;
  }
  return out + escapeHtml(code.slice(last));
}

function highlightSql(code) {
  const tokenRe = /(--[^\n]*)|('(?:''|[^'])*')|\b([A-Za-z_]\w*)\b|\b(\d+(?:\.\d+)?)\b/g;
  let out = '';
  let last = 0;
  for (const m of code.matchAll(tokenRe)) {
    out += escapeHtml(code.slice(last, m.index));
    if (m[1]) out += span('cmt', m[1]);
    else if (m[2]) out += span('str', m[2]);
    else if (m[3]) {
      out += SQL_KEYWORDS.has(m[3].toUpperCase()) ? span('kw', m[3]) : escapeHtml(m[3]);
    } else if (m[4]) out += span('num', m[4]);
    last = m.index + m[0].length;
  }
  return out + escapeHtml(code.slice(last));
}

function highlightYaml(code) {
  return code
    .split('\n')
    .map((line) => {
      if (/^\s*#/.test(line)) return span('cmt', line);
      const m = line.match(/^(\s*)([\w.-]+)(:)(.*)$/);
      if (!m) return escapeHtml(line);
      const val = m[4];
      let styledVal = escapeHtml(val);
      if (/^\s*(true|false|null)\s*$/.test(val)) styledVal = span('kw', val);
      else if (/^\s*-?\d+(\.\d+)?\s*$/.test(val)) styledVal = span('num', val);
      else if (val.trim().length > 0) styledVal = span('str', val);
      return `${escapeHtml(m[1])}${span('key', m[2])}${escapeHtml(m[3])}${styledVal}`;
    })
    .join('\n');
}

function highlightProperties(code) {
  return code
    .split('\n')
    .map((line) => {
      if (/^\s*[#!]/.test(line)) return span('cmt', line);
      const eq = line.indexOf('=');
      if (eq < 0) return escapeHtml(line);
      const key = line.slice(0, eq);
      const val = line.slice(eq + 1);
      let styledVal = span('str', val);
      if (/^\s*(true|false)\s*$/i.test(val)) styledVal = span('kw', val);
      else if (/^\s*\d+\s*$/.test(val)) styledVal = span('num', val);
      return `${span('key', key)}=${styledVal}`;
    })
    .join('\n');
}

function highlightHttp(code) {
  let splitIdx = code.indexOf('\n\n');
  let sepLen = 2;
  if (splitIdx < 0) {
    const jsonStart = code.search(/\n\s*[\[{]/);
    if (jsonStart >= 0) {
      splitIdx = jsonStart;
      sepLen = 1;
    }
  }
  const head = splitIdx >= 0 ? code.slice(0, splitIdx) : code;
  const body = splitIdx >= 0 ? code.slice(splitIdx + sepLen) : null;

  const styledHead = head
    .split('\n')
    .map((line, i) => {
      if (i === 0) {
        const parts = line.split(' ');
        if (parts.length >= 2) {
          return `${span('kw', parts[0])} ${span('type', parts[1])} ${span('cmt', parts.slice(2).join(' '))}`;
        }
      }
      const colon = line.indexOf(':');
      if (colon > 0) {
        return `${span('key', line.slice(0, colon))}:${span('str', line.slice(colon + 1))}`;
      }
      return escapeHtml(line);
    })
    .join('\n');

  if (body === null) return styledHead;
  const trimmed = body.trim();
  const styledBody = trimmed.startsWith('{') || trimmed.startsWith('[')
    ? highlightJson(body)
    : escapeHtml(body);
  return `${styledHead}${'\n'.repeat(sepLen)}${styledBody}`;
}

export function highlightCode(code, language = 'text') {
  const lang = String(language || 'text').toLowerCase().trim();
  const text = String(code ?? '');
  if (lang === 'json') {
    if (/^(HTTP\/|GET |POST |PUT |DELETE |PATCH )/.test(text.trimStart())) {
      return highlightHttp(text);
    }
    return highlightJson(text);
  }
  if (lang === 'java' || lang === 'groovy' || lang === 'kotlin' || lang === 'typescript' || lang === 'javascript') {
    return highlightJava(text);
  }
  if (lang === 'sql') return highlightSql(text);
  if (lang === 'yaml' || lang === 'yml') return highlightYaml(text);
  if (lang === 'properties' || lang === 'ini') return highlightProperties(text);
  if (lang === 'http') return highlightHttp(text);
  return escapeHtml(text);
}
