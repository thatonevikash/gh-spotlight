import assert from "node:assert/strict";
import { test } from "node:test";
import { detectFrameworks, rankFrameworks } from "../src/lib/frameworks";

test("maps exact dependency names and counts each technology once per repository", () => {
  const first = detectFrameworks([
    { path: "package.json", text: JSON.stringify({ name: "vue", description: "django", dependencies: { react: "19", "react-dom": "19", "next-plugin": "1" }, devDependencies: { vite: "7" } }) },
    { path: "package-lock.json", text: JSON.stringify({ packages: { "node_modules/react": {}, "node_modules/react/node_modules/next": {} } }) },
    { path: "package.json", text: "{broken" },
  ]);
  assert.deepEqual([...first].sort(), ["nextdotjs", "react", "vite"]);
  const ranked = rankFrameworks([first, new Set(["react"])]);
  assert.equal(ranked[0].name, "React");
  assert.equal(ranked[0].repositories, 2);
  assert.equal(ranked[1].repositories, 1);
  assert.deepEqual(detectFrameworks([{ path: "package.json", text: '{"description":"react vue next"}' }]), new Set());
  assert.equal(rankFrameworks([]).length, 0);
  assert.equal(rankFrameworks([new Set(["react", "vuejs", "angular", "svelte", "nextdotjs", "vite"])]).length, 5);
});

test("reads npm legacy, Yarn classic/Berry and pnpm lockfile versions", () => {
  const fixtures = [
    { path: "npm-shrinkwrap.json", text: '{"dependencies":{"express":{"dependencies":{"react":{}}}}}', expected: ["express", "react"] },
    { path: "yarn.lock", text: 'react@^19, react@^18:\n  version "19.0.0"\n"@angular/core@npm:^20":\n  version: 20\n', expected: ["angular", "react"] },
    { path: "pnpm-lock.yaml", text: 'lockfileVersion: "9.0"\nimporters:\n  apps/web:\n    dependencies:\n      vue:\n        specifier: ^3\npackages:\n  "@angular/core@20.0.0": {}\n  react@19.0.0: {}\n', expected: ["angular", "react", "vuejs"] },
    { path: "pnpm-lock.yaml", text: 'packages:\n  /react/18.0.0: {}\n  /@angular/core/20.0.0: {}\n', expected: ["angular", "react"] },
  ];
  for (const { expected, ...file } of fixtures) assert.deepEqual([...detectFrameworks([file])].sort(), expected, file.path);
});

test("reads Python TOML, requirements and Composer without matching project metadata", () => {
  const fixtures = [
    { path: "requirements.txt", text: '# django\nDjango>=5\nfastapi[standard]==0.1\nnumpy-helper==1\n', expected: ["django", "fastapi"] },
    { path: "pyproject.toml", text: '[project]\nname = "flask"\ndependencies = ["Django>=5", "numpy"]\n[project.optional-dependencies]\ntest = ["torch>=2"]\n[tool.poetry.group.dev.dependencies]\npandas = "*"\n', expected: ["django", "numpy", "pandas", "pytorch"] },
    { path: "poetry.lock", text: '[[package]]\nname = "django"\nversion = "5"\n', expected: ["django"] },
    { path: "uv.lock", text: '[[package]]\nname = "flask"\nversion = "3"\n', expected: ["flask"] },
    { path: "Pipfile", text: '[packages]\nflask = "*"\n', expected: ["flask"] },
    { path: "Pipfile.lock", text: '{"default":{"django":{}},"develop":{"numpy":{}}}', expected: ["django", "numpy"] },
    { path: "composer.json", text: '{"require":{"laravel/framework":"^12"}}', expected: ["laravel"] },
    { path: "composer.lock", text: '{"packages":[{"name":"symfony/framework-bundle"}]}', expected: ["symfony"] },
  ];
  for (const { expected, ...file } of fixtures) assert.deepEqual([...detectFrameworks([file])].sort(), expected, file.path);
});
