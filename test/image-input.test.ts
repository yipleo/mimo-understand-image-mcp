import { mkdtemp, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, test } from "vitest";
import { normalizeImageInput } from "../src/image-input.js";

describe("normalizeImageInput", () => {
  test("keeps http image URLs unchanged", async () => {
    await expect(normalizeImageInput("https://example.com/image.png")).resolves.toBe(
      "https://example.com/image.png"
    );
  });

  test("converts a local PNG path to a data URL", async () => {
    const dir = await mkdtemp(join(tmpdir(), "mimo-mcp-test-"));
    const imagePath = join(dir, "sample.png");
    await writeFile(imagePath, Buffer.from([0x89, 0x50, 0x4e, 0x47]));

    await expect(normalizeImageInput(imagePath)).resolves.toBe("data:image/png;base64,iVBORw==");
  });

  test("rejects unsupported local file types", async () => {
    const dir = await mkdtemp(join(tmpdir(), "mimo-mcp-test-unsupported-"));
    const imagePath = join(dir, "sample.txt");
    await writeFile(imagePath, "not an image");

    await expect(normalizeImageInput(imagePath)).rejects.toThrow("Unsupported image format");
  });
});
