/* A tiny highlighter for the Python in the life cycle notes. Returns [kind, text] pairs. */
const TOKEN = /(#[^\n]*)|("""[\s\S]*?"""|[rf]?"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(import|from|as|def|return|for|in|if|else|elif|with|not|and|or|is|lambda|class|assert|None|True|False)\b|\b(\d[\d_.]*(?:e-?\d+)?)\b/g;
const KINDS = [null, 'comment', 'string', 'word', 'number'];

export const highlight = (code) => {
  const out = [];
  let at = 0;
  for (const m of code.matchAll(TOKEN)) {
    if (m.index > at) out.push(['plain', code.slice(at, m.index)]);
    out.push([KINDS[[1, 2, 3, 4].find((k) => m[k] !== undefined)], m[0]]);
    at = m.index + m[0].length;
  }
  out.push(['plain', code.slice(at)]);
  return out;
};
