// jsst — JSON Shape to TypeScript
// Infer TypeScript types AND a runtime validator from a JSON sample.
// Zero dependencies. Works in Node 18+ and modern browsers (ESM).

function typeOf(v) {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  return typeof v; // string | number | boolean | object | undefined
}

function pascal(s) {
  return s.replace(/(^|[^a-zA-Z0-9]+)([a-zA-Z0-9])/g, (_, __, c) => c.toUpperCase())
          .replace(/^[^a-zA-Z_$]+/, "") || "Root";
}

/** Merge two inferred shapes (for array elements / optional fields). */
function merge(a, b) {
  if (!a) return b;
  if (!b) return a;
  if (a.kind === "unknown") return b;
  if (b.kind === "unknown") return a;
  if (a.kind !== b.kind) {
    const kinds = new Set([...(a.kinds || [a.kind]), ...(b.kinds || [b.kind])]);
    return { kind: "union", kinds: [...kinds], shapes: [a, b].flatMap(s => s.shapes || [s]) };
  }
  if (a.kind === "object") {
    const fields = { ...a.fields };
    for (const [k, v] of Object.entries(b.fields)) {
      fields[k] = k in fields ? merge(fields[k], v) : { ...v, optional: true };
    }
    for (const k of Object.keys(fields)) if (!(k in b.fields)) fields[k] = { ...fields[k], optional: true };
    return { kind: "object", fields };
  }
  if (a.kind === "array") return { kind: "array", items: merge(a.items, b.items) };
  return a;
}

export function infer(value) {
  const t = typeOf(value);
  if (t === "array") {
    let items = null;
    for (const el of value) items = merge(items, infer(el));
    return { kind: "array", items: items || { kind: "unknown" } };
  }
  if (t === "object") {
    const fields = {};
    for (const [k, v] of Object.entries(value)) fields[k] = infer(v);
    return { kind: "object", fields };
  }
  return { kind: t };
}

function tsType(shape, name, out) {
  switch (shape.kind) {
    case "string": case "number": case "boolean": case "null": return shape.kind;
    case "unknown": return "unknown";
    case "array": return `${tsType(shape.items, name.replace(/s$/, "") || name, out)}[]`;
    case "union": return [...new Set(shape.shapes.map(s => tsType(s, name, out)))].join(" | ");
    case "object": {
      const iface = pascal(name);
      if (!out.has(iface)) {
        out.set(iface, null); // reserve to avoid recursion loops
        const lines = Object.entries(shape.fields).map(([k, v]) =>
          `  ${JSON.stringify(k).replace(/"/g, /^[A-Za-z_$][\w$]*$/.test(k) ? "" : '"')}${v.optional ? "?" : ""}: ${tsType(v, k, out)};`);
        out.set(iface, `export interface ${iface} {\n${lines.join("\n")}\n}`);
      }
      return iface;
    }
    default: return "unknown";
  }
}

/** Generate TypeScript declarations from a JSON sample value. */
export function toTypeScript(value, rootName = "Root") {
  const out = new Map();
  const root = tsType(infer(value), rootName, out);
  const decls = [...out.values()].filter(Boolean);
  if (!decls.length) return `export type ${pascal(rootName)} = ${root};\n`;
  return decls.join("\n\n") + "\n";
}

/** Build a runtime validator from a JSON sample. Returns {ok, errors[]}. */
export function validator(sample) {
  const shape = infer(sample);
  function check(v, s, path, errors) {
    if (s.kind === "union") {
      if (!s.shapes.some(sh => { const e = []; check(v, sh, path, e); return e.length === 0; }))
        errors.push(`${path}: expected ${s.kinds.join(" | ")}, got ${typeOf(v)}`);
      return;
    }
    if (s.kind === "unknown") return;
    if (typeOf(v) !== s.kind) { errors.push(`${path}: expected ${s.kind}, got ${typeOf(v)}`); return; }
    if (s.kind === "array") v.forEach((el, i) => check(el, s.items, `${path}[${i}]`, errors));
    if (s.kind === "object") {
      for (const [k, f] of Object.entries(s.fields)) {
        if (!(k in v)) { if (!f.optional) errors.push(`${path}.${k}: missing`); }
        else check(v[k], f, `${path}.${k}`, errors);
      }
    }
  }
  return (value) => { const errors = []; check(value, shape, "$", errors); return { ok: errors.length === 0, errors }; };
}

export default { infer, toTypeScript, validator };
