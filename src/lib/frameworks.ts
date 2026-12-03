import { parse as parseToml } from "smol-toml";
import { parse as parseYaml } from "yaml";

export const frameworkCatalog = [
  { id: "react", name: "React", color: "#149eca", packages: ["react", "react-dom"], ecosystem: "npm" },
  { id: "nextdotjs", name: "Next.js", color: "#8b949e", packages: ["next"], ecosystem: "npm" },
  { id: "vuejs", name: "Vue", color: "#42b883", packages: ["vue"], ecosystem: "npm" },
  { id: "nuxt", name: "Nuxt", color: "#00b98e", packages: ["nuxt"], ecosystem: "npm" },
  { id: "angular", name: "Angular", color: "#dd0031", packages: ["@angular/core"], ecosystem: "npm" },
  { id: "svelte", name: "Svelte", color: "#ff3e00", packages: ["svelte"], ecosystem: "npm" },
  { id: "tailwindcss", name: "Tailwind CSS", color: "#06b6d4", packages: ["tailwindcss"], ecosystem: "npm" },
  { id: "express", name: "Express", color: "#8b949e", packages: ["express"], ecosystem: "npm" },
  { id: "nestjs", name: "NestJS", color: "#e0234e", packages: ["@nestjs/core"], ecosystem: "npm" },
  { id: "astro", name: "Astro", color: "#bc52ee", packages: ["astro"], ecosystem: "npm" },
  { id: "jquery", name: "jQuery", color: "#3688c8", packages: ["jquery"], ecosystem: "npm" },
  { id: "bootstrap", name: "Bootstrap", color: "#9859ed", packages: ["bootstrap"], ecosystem: "npm" },
  { id: "vite", name: "Vite", color: "#a36aff", packages: ["vite"], ecosystem: "npm" },
  { id: "vitest", name: "Vitest", color: "#729b1b", packages: ["vitest"], ecosystem: "npm" },
  { id: "jest", name: "Jest", color: "#c4516c", packages: ["jest"], ecosystem: "npm" },
  { id: "django", name: "Django", color: "#29956d", packages: ["django"], ecosystem: "python" },
  { id: "flask", name: "Flask", color: "#8b949e", packages: ["flask"], ecosystem: "python" },
  { id: "fastapi", name: "FastAPI", color: "#009688", packages: ["fastapi"], ecosystem: "python" },
  { id: "pytorch", name: "PyTorch", color: "#ee4c2c", packages: ["torch"], ecosystem: "python" },
  { id: "tensorflow", name: "TensorFlow", color: "#ff8f00", packages: ["tensorflow", "tensorflow-cpu"], ecosystem: "python" },
  { id: "pandas", name: "pandas", color: "#916bdf", packages: ["pandas"], ecosystem: "python" },
  { id: "numpy", name: "NumPy", color: "#4dabcf", packages: ["numpy"], ecosystem: "python" },
  { id: "laravel", name: "Laravel", color: "#ff2d20", packages: ["laravel/framework"], ecosystem: "composer" },
  { id: "symfony", name: "Symfony", color: "#8b949e", packages: ["symfony/framework-bundle"], ecosystem: "composer" },
] as const;

export type Framework = { id: string; name: string; color: string; repositories: number };
export type DependencyFile = { path: string; text: string };
export const dependencyPaths = [
  "package.json", "package-lock.json", "npm-shrinkwrap.json", "yarn.lock", "pnpm-lock.yaml",
  "requirements.txt", "pyproject.toml", "poetry.lock", "uv.lock", "Pipfile", "Pipfile.lock",
  "composer.json", "composer.lock",
] as const;

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function jsonPackages(path: string, text: string): Set<string> {
  const data = record(JSON.parse(text));
  const names = new Set<string>();
  const addKeys = (value: unknown) => Object.keys(record(value)).forEach((key) => names.add(key));
  if (path === "package.json") {
    for (const key of ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"]) addKeys(data[key]);
  } else if (path === "package-lock.json" || path === "npm-shrinkwrap.json") {
    for (const key of Object.keys(record(data.packages))) {
      const name = key.split("node_modules/").pop();
      if (name && key.includes("node_modules/")) names.add(name);
    }
    const walk = (deps: unknown) => {
      for (const [name, value] of Object.entries(record(deps))) {
        names.add(name);
        walk(record(value).dependencies);
      }
    };
    walk(data.dependencies);
  } else if (path === "Pipfile.lock") {
    addKeys(data.default); addKeys(data.develop);
  } else if (path === "composer.json") {
    addKeys(data.require); addKeys(data["require-dev"]);
  } else if (path === "composer.lock") {
    for (const key of ["packages", "packages-dev"])
      if (Array.isArray(data[key])) for (const pkg of data[key]) {
        if (typeof record(pkg).name === "string") names.add(record(pkg).name as string);
      }
  }
  return names;
}

function otherPackages(path: string, text: string): Set<string> {
  const names = new Set<string>();
  const addKeys = (value: unknown) => Object.keys(record(value)).forEach((key) => names.add(key));
  const addRequirements = (value: unknown) => {
    if (Array.isArray(value)) for (const item of value) if (typeof item === "string") {
      const name = item.trim().match(/^([a-z\d][a-z\d._-]*)(?:\[.*?\])?\s*(?:[=<>!~;@]|$)/i)?.[1];
      if (name) names.add(name);
    }
  };
  if (path === "requirements.txt") addRequirements(text.split(/\r?\n/).map((line) => line.split("#")[0].trim()));
  else if (path === "yarn.lock") {
    // Classic and Berry selectors, including multiple selectors on a line.
    for (const line of text.split(/\r?\n/)) {
      if (/^\S.*:\s*$/.test(line)) {
        for (const selector of line.split(/,\s*/)) {
          const name = selector.match(/^["']?((?:@[^/\s]+\/)?[^@\s"']+)@/)?.[1];
          if (name) names.add(name);
        }
      }
    }
  } else if (path === "pnpm-lock.yaml") {
    const data = record(parseYaml(text, { maxAliasCount: 100 }));
    for (const key of ["dependencies", "devDependencies", "optionalDependencies"]) addKeys(data[key]);
    for (const importer of Object.values(record(data.importers)))
      for (const key of ["dependencies", "devDependencies", "optionalDependencies"]) addKeys(record(importer)[key]);
    for (const section of [data.packages, data.snapshots]) for (const key of Object.keys(record(section))) {
      const name = key.replace(/^\//, "").match(/^((?:@[^/]+\/)?[^/@(]+)(?:[@/]|$)/)?.[1];
      if (name) names.add(name);
    }
  } else {
    const data = record(parseToml(text));
    if (path === "poetry.lock" || path === "uv.lock") {
      if (Array.isArray(data.package)) for (const pkg of data.package)
        if (typeof record(pkg).name === "string") names.add(record(pkg).name as string);
    } else if (path === "Pipfile") {
      addKeys(data.packages); addKeys(data["dev-packages"]);
    } else if (path === "pyproject.toml") {
      const project = record(data.project);
      addRequirements(project.dependencies);
      for (const deps of Object.values(record(project["optional-dependencies"]))) addRequirements(deps);
      for (const deps of Object.values(record(data["dependency-groups"]))) addRequirements(deps);
      const poetry = record(record(data.tool).poetry);
      addKeys(poetry.dependencies); addKeys(poetry["dev-dependencies"]);
      for (const group of Object.values(record(poetry.group))) addKeys(record(group).dependencies);
    }
  }
  return names;
}

// Match package declarations, never arbitrary prose, URLs, or substring names.
export function detectFrameworks(files: DependencyFile[]): Set<string> {
  const found = new Set<string>();
  for (const { path, text } of files) {
    const ecosystem = path.startsWith("composer") ? "composer"
      : ["requirements.txt", "pyproject.toml", "poetry.lock", "uv.lock", "Pipfile", "Pipfile.lock"].includes(path) ? "python" : "npm";
    if (!(dependencyPaths as readonly string[]).includes(path)) continue;
    let names: Set<string>;
    try {
      names = path.endsWith(".json") || path === "Pipfile.lock" || path === "composer.lock"
        ? jsonPackages(path, text) : otherPackages(path, text);
    } catch { continue; } // Invalid files do not invent dependencies.
    for (const framework of frameworkCatalog) {
      if (framework.ecosystem !== ecosystem) continue;
      for (const pkg of framework.packages) {
        if ([...names].some((name) => ecosystem === "python" ? name.toLowerCase().replace(/[-_.]+/g, "-") === pkg : name === pkg)) found.add(framework.id);
      }
    }
  }
  return found;
}

export function rankFrameworks(repositories: Set<string>[]): Framework[] {
  return frameworkCatalog.map((f) => ({ id: f.id, name: f.name, color: f.color,
    repositories: repositories.filter((repo) => repo.has(f.id)).length,
  })).filter((f) => f.repositories > 0)
    .sort((a, b) => b.repositories - a.repositories || a.name.localeCompare(b.name, "en"))
    .slice(0, 5);
}
