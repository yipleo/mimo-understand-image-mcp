#!/usr/bin/env node
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distEntry = resolve(rootDir, "dist/index.js");
const REGULAR_API_HOST = "https://api.xiaomimimo.com";
const TOKEN_PLAN_EXAMPLE_HOST = "https://token-plan-sgp.xiaomimimo.com/v1";

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: rootDir,
    stdio: "inherit",
    shell: false
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

async function main() {
  const rl = createInterface({ input, output });

  console.log("MiMo Understand Image MCP setup for Claude Code\n");
  console.log("请选择你的 key 类型：");
  console.log("1. 普通 API Key");
  console.log("2. Token Plan 专属 Key，通常以 tp- 开头\n");

  const keyTypeAnswer = (await rl.question("输入 1 或 2 后回车，直接回车默认选择 2: ")).trim();
  const keyType = keyTypeAnswer === "1" ? "regular" : "token-plan";

  const apiKey = (
    await rl.question(
      keyType === "token-plan"
        ? "粘贴你的 Token Plan 专属 API Key，通常以 tp- 开头，然后回车: "
        : "粘贴你的普通 Mimo API Key，然后回车: "
    )
  ).trim();

  const modelAnswer = (await rl.question("模型名默认 mimo-v2.5，直接回车确认，或输入其他模型名: ")).trim();
  const hostAnswer = await askForApiHost(rl, keyType);
  rl.close();

  if (!apiKey) {
    console.error("MIMO_API_KEY is required.");
    process.exit(1);
  }

  const model = modelAnswer || "mimo-v2.5";
  const apiHost = hostAnswer || (keyType === "regular" ? REGULAR_API_HOST : "");

  if (!apiHost) {
    console.error("Token Plan 专属 Key 必须填写 Token Plan 页面里的 OpenAI Base URL。请重新运行 npm run setup。");
    process.exit(1);
  }

  if (!existsSync(distEntry)) {
    console.log("\nBuilding MCP server...");
    run("npm", ["run", "build"]);
  }

  console.log("\nRegistering MCP server in Claude Code...");
  run("claude", [
    "mcp",
    "add",
    "-s",
    "user",
    "MiMoUnderstandImage",
    "--env",
    `MIMO_API_KEY=${apiKey}`,
    "--env",
    `MIMO_API_HOST=${apiHost}`,
    "--env",
    `MIMO_MODEL=${model}`,
    "--",
    "node",
    distEntry
  ]);

  console.log("\nSetup complete. Open Claude Code and run /mcp to confirm MiMoUnderstandImage is connected.");
}

async function askForApiHost(rl, keyType) {
  if (keyType === "regular") {
    return (
      await rl.question(
        `普通 API Key 使用默认 API host：${REGULAR_API_HOST}。直接回车确认，或输入自定义 API host: `
      )
    ).trim();
  }

  return (
    await rl.question(
      `粘贴 Token Plan 页面里的“兼容 OpenAI 接口协议”Base URL，例如 ${TOKEN_PLAN_EXAMPLE_HOST}，然后回车: `
    )
  ).trim();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
