# jsst — JSON Shape to TypeScript

Paste a JSON sample, get **TypeScript types** *and* a **runtime validator** from the same inferred shape. Zero dependencies, ~120 lines, works in Node 18+ and browsers.

Most JSON-to-TS tools only print interfaces. jsst keeps the inferred shape around, so the types you ship and the checks you run at runtime can never drift apart.

## Quick start

```bash
node src/cli.js examples/user.json User
```

```ts
export interface User {
  admin: boolean;
  id: number;
  name: string;
  profile: Profile;
  repos: Repo[];
}
// ...Profile, Links, Repo interfaces follow
```

## Library

```js
import { toTypeScript, validator } from "jsst";

const sample = { id: 1, items: [{ price: 9.9 }, { price: 2, gift: true }] };

console.log(toTypeScript(sample, "Order"));
// Order { id: number; items: Item[] }  Item { price: number; gift?: boolean }

const check = validator(sample);
check({ id: 2, items: [{ price: 1 }] });        // { ok: true, errors: [] }
check({ id: "x", items: [{}] });                // { ok: false, errors: ["$.id: expected number, got string", "$.items[0].price: missing"] }
```

## Features

- Nested objects become named interfaces (`repos` → `Repo[]`)
- Array elements are merged; fields missing in some elements become optional (`gift?: boolean`)
- Mixed arrays become unions (`[1, "a", null]` → `(number | string | null)[]` shape)
- Validator reports every mismatch with a JSON path (`$.items[0].price`)
- No dependencies, no build step, ESM

## Test

```bash
npm test
```

## License

MIT
