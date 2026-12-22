// Turns a pasted list of people into rows for the "Add a list" box.
// One person per line: Name, email, group, company. Accepts commas or a spreadsheet paste (tabs).
const EMAIL = /[^\s<>"',;@]+@[^\s<>"',;@]+\.[^\s<>"',;@]+/;

// Splits one line into cells. A tab anywhere means a spreadsheet paste, so commas inside cells are kept.
// "Double quotes" keep commas inside a cell on comma-separated lines.
function cells(line) {
  if (line.includes("\t")) return line.split("\t").map((x) => x.trim().replace(/^"(.*)"$/, "$1").replace(/""/g, '"').trim());
  const out = [""];
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"' && quoted && line[i + 1] === '"') { out[out.length - 1] += '"'; i++; }
    else if (c === '"' && (quoted || !out[out.length - 1].trim())) quoted = !quoted;
    else if (c === "," && !quoted) out.push("");
    else out[out.length - 1] += c;
  }
  return out.map((x) => x.trim());
}

// Returns { rows: [{ name, email, grp, company }], noName: [line numbers], badEmail: [line numbers] }.
export function parseList(text, defaultGroup) {
  const rows = [], noName = [], badEmail = [];
  let first = true;
  String(text).split(/\r?\n/).forEach((line, n) => {
    if (!line.trim()) return;
    const c = cells(line);
    const isHeader = first && /^(full )?name$/i.test(c[0]) && !line.includes("@");
    first = false;
    if (isHeader) return;
    const at = c.findIndex((x) => x.includes("@"));
    let email = null;
    if (at >= 0) {
      const m = c[at].match(EMAIL);
      if (!m) return badEmail.push(n + 1);
      email = m[0].toLowerCase();
      const left = c[at].replace(m[0], "").replace(/[<>"]/g, "").trim();
      if (at === 0 && left) c[0] = left; // "Jane Smith <jane@example.com>"
      else c.splice(at, 1);
    } else if (c.length > 2 && !c[1]) c.splice(1, 1); // empty email column
    if (!c[0]) return noName.push(n + 1);
    rows.push({ name: c[0].slice(0, 120), email, grp: (c[1] || defaultGroup || "Other").slice(0, 60), company: c[2]?.slice(0, 120) || null });
  });
  return { rows, noName, badEmail };
}
