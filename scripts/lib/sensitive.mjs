// Detects client names and internal identifiers that must never appear in public source.
// The forbidden terms are stored as SHA-256 hashes so this file itself can live in a
// public repository without disclosing the names. Matching uses a sliding n-gram window
// over the input (Chinese names are 3-8 chars, codenames are ASCII tokens).

import { createHash } from 'node:crypto';

const sha = (s) => createHash('sha256').update(s).digest('hex');
const HASHES = new Set([
  // client names & place names (3-8 chars)
  sha('中原油田'), sha('长水机场'), sha('湖南师大'), sha('湖南第一师范'), sha('一师范'),
  sha('莆田八方码头'), sha('焦煤集团'), sha('焦煤供电'), sha('威胜'), sha('旺远'),
  sha('泉涌'), sha('德扬能源'), sha('德扬'), sha('郴州电量'), sha('郧西供水'),
  sha('一力物流园'), sha('南非NECOS'), sha('西藏藏医药大学'), sha('武汉'), sha('光谷'),
  sha('东湖高新区'),
  // internal codenames
  sha('WonHES'), sha('MDM'), sha('hndshf'), sha('jmgd'), sha('ptbfmt'), sha('wonfar'),
  sha('jdbc'), sha('GitLab'),
]);

const IP_PATTERN = /\b(?:\d{1,3}\.){3}\d{1,3}\b/;

function hashGrams(text) {
  const grams = new Set();
  const compact = text.replace(/\s+/g, '');
  // n-gram windows of 2-8 chars (2-char Chinese names included), plus ASCII tokens
  for (let n = 2; n <= 8; n++) {
    for (let i = 0; i + n <= compact.length; i++) grams.add(sha(compact.slice(i, i + n)));
  }
  for (const token of text.split(/[\s/\\:.,;'"()[\]{}<>]+/)) {
    if (token.length >= 3) grams.add(sha(token));
  }
  return grams;
}

export function findSensitiveTerms(text) {
  const hits = new Set();
  const grams = hashGrams(text);
  for (const h of grams) {
    if (HASHES.has(h)) {
      // Map back to a safe label, never the plaintext term.
      hits.add('FORBIDDEN_TERM');
    }
  }
  if (IP_PATTERN.test(text)) hits.add('IP_ADDRESS');
  return [...hits];
}
