import OpenAI from "openai";
import type { FastifyInstance } from "fastify";
import {
  ANALYSIS_LIMITS,
  panelAnalysisRequestSchema,
  panelAnalysisResultSchema,
} from "../../shared.js";
import type { AnalysisStatus, PanelAnalysisRequest, PanelAnalysisResult } from "../../shared.js";
import { readServerConfig } from "../../config/env.js";
import { AIReviewError, reviewPanelPhotos } from "./openai-reviewer.js";

export interface AnalysisOptions {
  reviewPhotos?: (input: PanelAnalysisRequest) => Promise<PanelAnalysisResult>;
  getAnalysisStatus?: () => AnalysisStatus;
}

const localHosts = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
const localAddresses = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const allowedOrigins = new Set([
  "http://127.0.0.1:5173",
  "http://localhost:5173",
  "http://127.0.0.1:3001",
  "http://localhost:3001",
]);

function validImage(dataUrl: string) {
  const separator = dataUrl.indexOf(",");
  const encoded = dataUrl.slice(separator + 1);
  const image = Buffer.from(encoded, "base64");
  if (
    !image.length ||
    image.length > ANALYSIS_LIMITS.maxImageBytes ||
    image.toString("base64") !== encoded
  )
    return false;
  if (dataUrl.startsWith("data:image/png;"))
    return image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (dataUrl.startsWith("data:image/jpeg;"))
    return image[0] === 255 && image[1] === 216 && image[2] === 255;
  return image.toString("ascii", 0, 4) === "RIFF" && image.toString("ascii", 8, 12) === "WEBP";
}

function publicError(error: unknown) {
  const quotaMessages: Record<string, string> = {
    credit_balance_exhausted:
      "Your OpenAI API credit balance is exhausted. Add API credits in the OpenAI billing settings, then try again.",
    organization_spend_limit_exceeded:
      "Your OpenAI organization reached its enforced spending limit. Review the organization's API limits.",
    project_spend_limit_exceeded:
      "Your OpenAI project reached its enforced spending limit. Review the project's API limits.",
    api_key_spend_limit_exceeded:
      "This OpenAI API key reached its monthly spending limit. Review the key's limit in OpenAI settings.",
    organization_usage_limit_exceeded:
      "Your OpenAI organization reached its approved API usage limit. Review the organization's usage limits.",
    insufficient_quota:
      "OpenAI API credits or quota are unavailable. Check API billing and project limits.",
  };
  if (error instanceof AIReviewError)
    return { status: error.statusCode, code: error.code, message: error.message };
  if (error instanceof OpenAI.AuthenticationError)
    return {
      status: 502,
      code: "OPENAI_AUTH",
      message: "OpenAI rejected the API key. Update the server's .env file and try again.",
    };
  if (error instanceof OpenAI.PermissionDeniedError || error instanceof OpenAI.NotFoundError)
    return {
      status: 502,
      code: "OPENAI_MODEL_ACCESS",
      message:
        "This API project cannot access the configured model. Check OPENAI_MODEL and your project permissions.",
    };
  if (error instanceof OpenAI.RateLimitError)
    return {
      status: 429,
      code: "OPENAI_LIMIT",
      message:
        quotaMessages[error.code ?? ""] ??
        (error.type === "insufficient_quota"
          ? quotaMessages.insufficient_quota!
          : "OpenAI's rate limit was reached. Wait before retrying and check your project's model rate limits."),
    };
  if (error instanceof OpenAI.APIConnectionTimeoutError)
    return {
      status: 504,
      code: "OPENAI_TIMEOUT",
      message: "OpenAI took too long to respond. Please try again.",
    };
  if (error instanceof OpenAI.APIConnectionError)
    return {
      status: 502,
      code: "OPENAI_CONNECTION",
      message: "The server could not connect to OpenAI. Check the connection and try again.",
    };
  if (error instanceof OpenAI.BadRequestError)
    return {
      status: 502,
      code: "OPENAI_REQUEST",
      message:
        "OpenAI could not process this photo review. Check model compatibility or try different JPEG, PNG or WebP photos.",
    };
  return {
    status: 502,
    code: "AI_REVIEW_FAILED",
    message: "The AI photo review could not be completed. Please try again.",
  };
}

export async function analysisRoutes(app: FastifyInstance, options: AnalysisOptions) {
  const review = options.reviewPhotos ?? reviewPanelPhotos;
  const getStatus =
    options.getAnalysisStatus ??
    (() => {
      const config = readServerConfig();
      return {
        configured: Boolean(config.OPENAI_API_KEY),
        model: config.OPENAI_MODEL,
        mode: "local-test" as const,
      };
    });
  let inFlight = false;

  // Local testing only until application authentication is implemented.
  app.addHook("onRequest", async (request, reply) => {
    const origin = request.headers.origin;
    if (
      !localAddresses.has(request.ip) ||
      !localHosts.has(request.hostname) ||
      request.headers["sec-fetch-site"] === "cross-site" ||
      (origin && !allowedOrigins.has(origin))
    ) {
      return reply
        .code(403)
        .send({ code: "LOCAL_ONLY", message: "AI testing is available only from this computer." });
    }
  });

  app.get("/status", async () => getStatus());
  app.post(
    "/",
    { prefixTrailingSlash: "both", bodyLimit: ANALYSIS_LIMITS.maxRequestBytes },
    async (request, reply) => {
      const parsed = panelAnalysisRequestSchema.safeParse(request.body);
      if (!parsed.success || !parsed.data.imageDataUrls.every(validImage)) {
        return reply.code(400).send({
          code: "INVALID_ANALYSIS",
          message:
            "Provide vehicle details and 3–8 different JPEG, PNG or WebP photographs, up to 2 MB each after resizing.",
        });
      }
      if (!getStatus().configured)
        return reply.code(503).send({
          code: "AI_NOT_CONFIGURED",
          message: "Add an OpenAI API key to the server's .env file.",
        });
      if (inFlight)
        return reply.code(429).send({
          code: "AI_BUSY",
          message: "A photo review is already running. Wait for it to finish.",
        });
      inFlight = true;
      try {
        return panelAnalysisResultSchema.parse(await review(parsed.data));
      } catch (error) {
        const failure = publicError(error);
        // Never log the upstream error object: it can contain request data or credentials.
        app.log.warn({ code: failure.code, status: failure.status }, "AI photo review failed");
        return reply.code(failure.status).send({ code: failure.code, message: failure.message });
      } finally {
        inFlight = false;
      }
    },
  );
}
