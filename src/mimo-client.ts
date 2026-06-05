export type FetchLike = typeof fetch;

export interface MimoConfig {
  apiKey: string;
  apiHost: string;
  model: string;
}

export interface ImageUnderstandingRequest {
  prompt: string;
  imageUrls: string[];
  maxTokens?: number;
  system?: string;
}

export interface ImageUnderstandingResult {
  text: string;
  usage?: unknown;
  model?: string;
}

interface MimoChatCompletion {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  model?: string;
  usage?: unknown;
}

const DEFAULT_SYSTEM_PROMPT =
  "You are MiMo, an AI assistant developed by Xiaomi. Analyze images carefully and answer the user's question directly.";

export async function callMimoImageUnderstanding(
  config: MimoConfig,
  request: ImageUnderstandingRequest,
  fetchImpl: FetchLike = fetch
): Promise<ImageUnderstandingResult> {
  const url = chatCompletionsUrl(config.apiHost);
  const response = await fetchImpl(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": config.apiKey
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        {
          role: "system",
          content: request.system ?? DEFAULT_SYSTEM_PROMPT
        },
        {
          role: "user",
          content: [
            ...request.imageUrls.map((imageUrl) => ({
              type: "image_url",
              image_url: {
                url: imageUrl
              }
            })),
            {
              type: "text",
              text: request.prompt
            }
          ]
        }
      ],
      max_completion_tokens: request.maxTokens ?? 1024
    })
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Mimo API request failed with status ${response.status}: ${errorBody}`);
  }

  const payload = (await response.json()) as MimoChatCompletion;
  const text = payload.choices?.[0]?.message?.content;

  if (!text) {
    throw new Error("Mimo API response did not include assistant text.");
  }

  return {
    text,
    model: payload.model,
    usage: payload.usage
  };
}

function chatCompletionsUrl(apiHost: string): string {
  const base = apiHost.replace(/\/+$/, "");
  return base.endsWith("/v1") ? `${base}/chat/completions` : `${base}/v1/chat/completions`;
}
