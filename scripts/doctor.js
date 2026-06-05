#!/usr/bin/env node
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const REGULAR_API_HOST = "https://api.xiaomimimo.com";
const TOKEN_PLAN_EXAMPLE_HOST = "https://token-plan-sgp.xiaomimimo.com/v1";

async function askForConfig() {
  const rl = createInterface({ input, output });

  console.log("MiMo API key doctor\n");
  console.log("请选择你要测试的 key 类型：");
  console.log("1. 普通 API Key");
  console.log("2. Token Plan 专属 Key，通常以 tp- 开头\n");

  const keyTypeAnswer = process.env.MIMO_API_HOST
    ? ""
    : (await rl.question("输入 1 或 2 后回车，直接回车默认选择 2: ")).trim();
  const keyType = keyTypeAnswer === "1" ? "regular" : "token-plan";

  const apiKey =
    process.env.MIMO_API_KEY ||
    (
      await rl.question(
        keyType === "token-plan"
          ? "粘贴你的 Token Plan 专属 API Key，通常以 tp- 开头，然后回车: "
          : "粘贴你的普通 Mimo API Key，然后回车: "
      )
    ).trim();

  const model = process.env.MIMO_MODEL || "mimo-v2.5";
  const apiHost = process.env.MIMO_API_HOST || (await askForApiHost(rl, keyType));
  rl.close();

  return {
    apiKey,
    apiHost,
    model
  };
}

async function main() {
  const { apiKey, apiHost, model } = await askForConfig();

  if (!apiKey) {
    console.error("MIMO_API_KEY is required.");
    process.exit(1);
  }

  if (!apiHost) {
    console.error("Token Plan 专属 Key 必须填写 Token Plan 页面里的 OpenAI Base URL。");
    process.exit(1);
  }

  const response = await fetch(chatCompletionsUrl(apiHost), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": apiKey
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "user",
          content: "Say OK."
        }
      ],
      max_completion_tokens: 16
    })
  });

  const body = await response.text();

  if (!response.ok) {
    console.error(`Mimo API check failed with status ${response.status}.`);
    console.error(body);
    process.exit(1);
  }

  console.log("Mimo API key works.");
}

async function askForApiHost(rl, keyType) {
  if (keyType === "regular") {
    return (
      await rl.question(
        `普通 API Key 使用默认 API host：${REGULAR_API_HOST}。直接回车确认，或输入自定义 API host: `
      )
    ).trim() || REGULAR_API_HOST;
  }

  return (
    await rl.question(
      `粘贴 Token Plan 页面里的“兼容 OpenAI 接口协议”Base URL，例如 ${TOKEN_PLAN_EXAMPLE_HOST}，然后回车: `
    )
  ).trim();
}

function chatCompletionsUrl(apiHost) {
  const base = apiHost.replace(/\/+$/, "");
  return base.endsWith("/v1") ? `${base}/chat/completions` : `${base}/v1/chat/completions`;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
