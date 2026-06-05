import { describe, expect, test, vi } from "vitest";
import { callMimoImageUnderstanding } from "../src/mimo-client.js";

describe("callMimoImageUnderstanding", () => {
  test("sends image and prompt to the Mimo OpenAI-compatible endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: "The image shows a dashboard."
            }
          }
        ],
        usage: {
          total_tokens: 42
        }
      })
    });

    const result = await callMimoImageUnderstanding(
      {
        apiKey: "test-key",
        apiHost: "https://api.xiaomimimo.com",
        model: "mimo-v2.5"
      },
      {
        prompt: "Describe this UI",
        imageUrls: ["data:image/png;base64,abc"],
        maxTokens: 512
      },
      fetchMock
    );

    expect(result.text).toBe("The image shows a dashboard.");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.xiaomimimo.com/v1/chat/completions",
      expect.objectContaining({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-key": "test-key"
        }
      })
    );

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).toMatchObject({
      model: "mimo-v2.5",
      max_completion_tokens: 512
    });
    expect(body.messages[1].content).toEqual([
      {
        type: "image_url",
        image_url: {
          url: "data:image/png;base64,abc"
        }
      },
      {
        type: "text",
        text: "Describe this UI"
      }
    ]);
  });

  test("includes Mimo API errors in the thrown message", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: async () => '{"error":{"message":"invalid api key"}}'
    });

    await expect(
      callMimoImageUnderstanding(
        {
          apiKey: "bad-key",
          apiHost: "https://api.xiaomimimo.com",
          model: "mimo-v2.5"
        },
        {
          prompt: "Describe",
          imageUrls: ["https://example.com/a.png"]
        },
        fetchMock
      )
    ).rejects.toThrow("Mimo API request failed with status 401");
  });

  test("accepts a token plan OpenAI-compatible base URL that already ends with /v1", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: "OK"
            }
          }
        ]
      })
    });

    await callMimoImageUnderstanding(
      {
        apiKey: "token-plan-key",
        apiHost: "https://token-plan-sgp.xiaomimimo.com/v1",
        model: "mimo-v2.5"
      },
      {
        prompt: "Describe",
        imageUrls: ["https://example.com/a.png"]
      },
      fetchMock
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "https://token-plan-sgp.xiaomimimo.com/v1/chat/completions",
      expect.any(Object)
    );
  });
});
