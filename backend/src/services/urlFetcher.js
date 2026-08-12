import * as cheerio from "cheerio";
import fetch from "node-fetch";
import { config } from "../config.js";
import { logger } from "../utils/logger.js";
import { UpstreamError, ValidationError } from "../utils/errors.js";

const BLOCKED_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1"]);

function assertSafeUrl(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new ValidationError("source must be a valid absolute URL");
  }
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new ValidationError("Only http/https URLs are supported");
  }
  // Minimal SSRF guardrail. Not exhaustive (see README "production changes"
  // for what a real deployment needs: DNS-rebinding checks, private IP
  // ranges, redirect re-validation, etc.).
  if (BLOCKED_HOSTS.has(url.hostname)) {
    throw new ValidationError("This host cannot be fetched");
  }
  return url;
}

/**
 * Fetch a URL server-side and extract readable text content.
 * Strips script/style/nav/footer noise and collapses whitespace so the
 * chunker gets prose, not markup.
 */
export async function fetchUrlContent(rawUrl) {
  const url = assertSafeUrl(rawUrl);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.fetchTimeoutMs);

  let response;
  try {
    response = await fetch(url.toString(), {
      signal: controller.signal,
      redirect: "follow",
      headers: { "User-Agent": "KnowledgeInboxBot/1.0 (+ai-knowledge-inbox)" },
    });
  } catch (err) {
    throw new UpstreamError(`Failed to fetch URL: ${err.message}`);
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new UpstreamError(`URL returned HTTP ${response.status}`, { status: response.status });
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html") && !contentType.includes("text/plain")) {
    throw new ValidationError(`Unsupported content-type for ingestion: ${contentType || "unknown"}`);
  }

  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > config.maxUrlBytes) {
    throw new ValidationError(`Page exceeds the ${config.maxUrlBytes} byte ingestion limit`);
  }
  const html = Buffer.from(buffer).toString("utf-8");

  const $ = cheerio.load(html);
  $("script, style, nav, footer, noscript, svg, iframe").remove();

  const title = $("title").first().text().trim() || url.hostname;
  const text = $("body").text().replace(/[ \t]+/g, " ").replace(/\n{2,}/g, "\n\n").trim();

  if (!text) {
    throw new ValidationError("No readable text content found at that URL");
  }

  logger.info({ url: url.toString(), chars: text.length }, "Fetched URL content");
  return { title, text };
}
