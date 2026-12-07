// Runs before each build and says which settings are present.
// Prints names and set/MISSING only, never values.
const NEEDED = ["BASIC_AUTH_PASSWORD", "ANTHROPIC_API_KEY", "DATABASE_URL"];

console.log(`[settings] environment: ${process.env.VERCEL_ENV ?? "local"}`);
for (const name of NEEDED) {
  console.log(`[settings] ${name}: ${process.env[name] ? "set" : "MISSING"}`);
}

// A database added with a custom prefix shows up under another name.
const databases = Object.keys(process.env).filter((name) => /DATABASE_URL$|POSTGRES_URL$/.test(name));
console.log(`[settings] database variables found: ${databases.join(", ") || "none"}`);
