import next from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...next,
  ...nextTs,
  { ignores: [".next/**", ".source/**", "node_modules/**", "extension/**", ".agents/**", ".claude/**", ".worktrees/**", "next-env.d.ts", "drizzle/**"] },
];

export default config;
