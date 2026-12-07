/**
 * Contract and house-rule checks for every NSE Socials template in public/socials/templates
 * (see docs/socials.md). A new template file is covered automatically; it must also be listed
 * in templates/index.json, which the editor reads. How a template looks is checked by eye.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { cssViolations, DASHES } from "./houseRules";

const ROOT = path.join(process.cwd(), "public", "socials");
const DIR = path.join(ROOT, "templates");
const FILES = fs.readdirSync(DIR).filter((f) => f.endsWith(".js")).sort();

/* eslint-disable @typescript-eslint/no-explicit-any -- templates are plain JavaScript modules */
type Field = any;
const importJs = async (...parts: string[]): Promise<any> => import(/* @vite-ignore */ pathToFileURL(path.join(ROOT, ...parts)).href);

const TYPES = new Set(["image", "richtext", "text", "textarea", "number", "select", "toggle", "list"]);
const GROUPS = new Set(["Match", "Club", "Player", "League", "Reel"]);
const SIZES = ["1080x1440", "1080x1920"];
const TEXT_TYPES = new Set(["richtext", "text", "textarea"]);

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => strings(v, out));
  return out;
}

function checkFields(fields: Field[], where: string) {
  expect(Array.isArray(fields) && fields.length > 0, `${where}: fields must be a non-empty array`).toBe(true);
  const keys = new Set<string>();
  for (const f of fields) {
    const at = `${where}.${f.key}`;
    expect(f.key ?? "", `${at}: key must be a simple identifier`).toMatch(/^[a-zA-Z][a-zA-Z0-9]*$/);
    expect(keys.has(f.key), `${at}: duplicate key`).toBe(false);
    keys.add(f.key);
    expect(TYPES.has(f.type), `${at}: unknown type ${f.type}`).toBe(true);
    expect(typeof f.label === "string" && f.label.length > 0, `${at}: needs a label`).toBe(true);
    if (f.type === "select") {
      expect(Array.isArray(f.options) && f.options.length > 0, `${at}: select needs options`).toBe(true);
      if (f.default !== undefined) expect(f.options.some((o: any) => o.value === f.default), `${at}: default not in options`).toBe(true);
    }
    if (f.type === "number" && f.default !== undefined) {
      expect(typeof f.default, `${at}: default must be a number`).toBe("number");
      if (f.min !== undefined) expect(f.default, `${at}: default below min`).toBeGreaterThanOrEqual(f.min);
      if (f.max !== undefined) expect(f.default, `${at}: default above max`).toBeLessThanOrEqual(f.max);
    }
    if (f.type === "toggle" && f.default !== undefined) expect(typeof f.default, `${at}: toggle default must be boolean`).toBe("boolean");
    if (TEXT_TYPES.has(f.type) && f.default !== undefined) expect(typeof f.default, `${at}: default must be a string`).toBe("string");
    if (f.type === "list") {
      checkFields(f.item, `${at}[]`);
      if (f.default !== undefined) {
        expect(Array.isArray(f.default), `${at}: list default must be an array`).toBe(true);
        if (f.max !== undefined) expect(f.default.length, `${at}: default longer than max`).toBeLessThanOrEqual(f.max);
        if (f.min !== undefined) expect(f.default.length, `${at}: default shorter than min`).toBeGreaterThanOrEqual(f.min);
      }
    }
  }
}

function imageUrls(fields: Field[], data: any, out: string[] = []): string[] {
  for (const f of fields) {
    const v = data?.[f.key];
    if (f.type === "image" && v) out.push(typeof v === "string" ? v : v.url);
    if (f.type === "list" && Array.isArray(v)) v.forEach((item) => imageUrls(f.item, item, out));
  }
  return out;
}

function withProbe(fields: Field[], data: any, probe: string): any {
  const out = { ...data };
  for (const f of fields) {
    if (TEXT_TYPES.has(f.type)) out[f.key] = probe;
    if (f.type === "list") out[f.key] = (data[f.key] ?? []).map((item: any) => withProbe(f.item, item, probe));
  }
  return out;
}

describe("NSE Socials templates", () => {
  it("are all listed in templates/index.json, which the editor reads", () => {
    const listed = JSON.parse(fs.readFileSync(path.join(DIR, "index.json"), "utf8")) as string[];
    expect([...listed].sort()).toEqual(FILES.map((f) => f.slice(0, -3)));
    expect(FILES.length).toBeGreaterThan(0);
  });

  it("let a photo added in the browser (a blob: URL) into the post", async () => {
    const { img, safeUrl } = await importJs("core", "image.js");
    expect(safeUrl("blob:https://example.com/0f8a")).toBe("blob:https://example.com/0f8a");
    expect(safeUrl("javascript:alert(1)")).toBe("");
    expect(img({ url: "blob:https://example.com/0f8a" })).toContain("background-image");
  });

  it("keep the shared stylesheet inside the house rules", () => {
    const css = fs.readFileSync(path.join(ROOT, "styles", "base.css"), "utf8");
    expect(cssViolations(css, { allowHalftone: true })).toEqual([]);
    expect(css).not.toMatch(/url\(['"]?\/(assets|fixtures)\//); // every URL is under /socials
  });

  for (const file of FILES) {
    const id = file.slice(0, -3);
    const scope = `.t-${id.split("-")[0]}`;

    describe(id, () => {
      it("loads and matches its file name and the template contract", async () => {
        expect(id).toMatch(/^f\d{2}-[a-z0-9]+(-[a-z0-9]+)*$/);
        const tpl = (await importJs("templates", file)).default;
        expect(tpl.id).toBe(id);
        expect(typeof tpl.name === "string" && tpl.name.length > 0).toBe(true);
        expect(GROUPS.has(tpl.group)).toBe(true);
        expect(SIZES).toContain(`${tpl.size?.[0]}x${tpl.size?.[1]}`);
        expect(typeof tpl.render).toBe("function");
        expect(typeof tpl.css).toBe("string");
        expect(tpl.fromBracket, "the bracket fill was removed with the data hook").toBeUndefined();
        checkFields(tpl.fields, id);
        const known = new Set(tpl.fields.map((f: Field) => f.key));
        for (const key of Object.keys(tpl.sample)) expect(known.has(key), `sample key ${key} is not a field`).toBe(true);
      });

      it("has sample images on disk, under /socials/fixtures or /socials/assets", async () => {
        const tpl = (await importJs("templates", file)).default;
        for (const url of imageUrls(tpl.fields, tpl.sample)) {
          expect(url).toMatch(/^\/socials\/(fixtures|assets)\//);
          expect(fs.existsSync(path.join(process.cwd(), "public", url)), `${url} is missing`).toBe(true);
        }
      });

      it("renders the sample (also with other options and empty data) and escapes user text", async () => {
        const { buildCtx, normalizeData, renderPost } = await importJs("core", "render.js");
        const tpl = (await importJs("templates", file)).default;
        const html = tpl.render(normalizeData(tpl, tpl.sample), buildCtx({}, tpl));
        expect(typeof html === "string" && html.trim().length > 0).toBe(true);
        for (const options of [{}, { accent: "amber", headlineFont: "chakra" }, { accent: "white" }]) {
          expect(renderPost(tpl, tpl.sample, options).length).toBeGreaterThan(html.length);
        }
        expect(renderPost(tpl, {}).length).toBeGreaterThan(0);
        const probe = "<img src=x onerror=alert(1)>";
        expect(renderPost(tpl, withProbe(tpl.fields, normalizeData(tpl, tpl.sample), probe))).not.toContain(probe);
      });

      it(`scopes every css selector under ${scope} and follows the house rules`, async () => {
        const tpl = (await importJs("templates", file)).default;
        const css = tpl.css.replace(/\/\*[\s\S]*?\*\//g, "");
        expect(css).not.toMatch(/@keyframes|@import|@font-face/);
        for (const m of css.matchAll(/([^{}]+)\{/g)) {
          const prelude = m[1].trim();
          if (prelude.startsWith("@")) continue;
          for (const sel of prelude.split(",").map((s: string) => s.trim())) {
            expect(sel.startsWith(scope) && !/^[0-9a-z_]/i.test(sel.slice(scope.length)), `selector "${sel}" is not scoped under ${scope}`).toBe(true);
          }
        }
        expect(cssViolations(tpl.css)).toEqual([]);
      });

      it("imports only shared core modules, and has no em or en dashes in its copy", async () => {
        const src = fs.readFileSync(path.join(DIR, file), "utf8");
        for (const m of src.matchAll(/^\s*import\s[^'"]*['"]([^'"]+)['"]/gm)) {
          expect(m[1], `${m[1]}: templates may only import ../core/*.js`).toMatch(/^\.\.\/core\/[a-z-]+\.js$/);
          expect(fs.existsSync(path.join(DIR, m[1])), `${m[1]} is missing`).toBe(true);
        }
        const tpl = (await importJs("templates", file)).default;
        for (const s of strings({ name: tpl.name, fields: tpl.fields, sample: tpl.sample })) {
          expect(DASHES.test(s), `"${s}" contains an em or en dash`).toBe(false);
        }
      });
    });
  }
});
