#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { loadMimoConfig } from "./config.js";
import { normalizeImageInput } from "./image-input.js";
import { callMimoImageUnderstanding } from "./mimo-client.js";

const server = new McpServer({
  name: "mimo-understand-image",
  version: "0.1.0"
});

server.registerTool(
  "understand_image",
  {
    title: "Understand Image",
    description:
      "Analyze one or more images with Xiaomi MiMo v2.5. Use this whenever Claude Code needs to inspect screenshots, diagrams, UI mocks, photos, or local image files. Supports HTTP/HTTPS URLs, file paths, file:// URLs, and data:image base64 URLs.",
    inputSchema: {
      prompt: z.string().min(1).describe("Question or analysis request for the image."),
      image_url: z
        .string()
        .optional()
        .describe("Single image source. Supports HTTP/HTTPS URL, local file path, file:// URL, or data:image URL."),
      image_urls: z
        .array(z.string().min(1))
        .optional()
        .describe("Optional multiple image sources. When provided, images are analyzed together."),
      max_tokens: z
        .number()
        .int()
        .positive()
        .max(8192)
        .optional()
        .describe("Maximum output tokens for MiMo. Defaults to 1024."),
      system: z.string().optional().describe("Optional system instruction sent to MiMo.")
    }
  },
  async ({ prompt, image_url, image_urls, max_tokens, system }) => {
    const rawImages = image_urls?.length ? image_urls : image_url ? [image_url] : [];

    if (rawImages.length === 0) {
      throw new Error("understand_image requires image_url or image_urls.");
    }

    const normalizedImages = await Promise.all(rawImages.map((source) => normalizeImageInput(source)));
    const result = await callMimoImageUnderstanding(loadMimoConfig(), {
      prompt,
      imageUrls: normalizedImages,
      maxTokens: max_tokens,
      system
    });

    const usageSuffix = result.usage ? `\n\nUsage: ${JSON.stringify(result.usage)}` : "";

    return {
      content: [
        {
          type: "text",
          text: `${result.text}${usageSuffix}`
        }
      ]
    };
  }
);

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
