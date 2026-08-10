/**
 * Licensed to the Apache Software Foundation (ASF) under one
 * or more contributor license agreements.  See the NOTICE file
 * distributed with this work for additional information
 * regarding copyright ownership.  The ASF licenses this file
 * to you under the Apache License, Version 2.0 (the
 * "License"); you may not use this file except in compliance
 * with the License.  You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */

export interface StatsCounter {
  key: string;
  entity: "workflow" | "dataset";
  label: string;
}

export interface StatsBlockConfig {
  template: string;
  counters: StatsCounter[];
}

export interface ContentBlockConfig {
  markdown: string;
}

export type ResourceListSource = "top-loved" | "top-cloned" | "ids";

export interface ResourceListBlockConfig {
  title: string;
  source: ResourceListSource;
  limit?: number;
  ids?: number[];
  description?: string;
}

export interface HtmlBlockConfig {
  html: string;
  height?: number;
  // Off by default: HTML and CSS only. Even when on, the frame has no
  // allow-same-origin, so scripts run in an opaque origin and cannot reach the
  // application's DOM, cookies, or stored tokens.
  allowScripts?: boolean;
}

export type PageBlockBody =
  | { type: "content"; config: ContentBlockConfig }
  | { type: "stats"; config: StatsBlockConfig }
  | { type: "html"; config: HtmlBlockConfig }
  | { type: "workflow-list"; config: ResourceListBlockConfig }
  | { type: "dataset-list"; config: ResourceListBlockConfig }
  | { type: "unsupported"; originalType: string; reason: string };

export type PageBlock = PageBlockBody;

/**
 * A page is authored one of two ways:
 *
 *   mode "html"   the deployment supplies its own complete page document. It
 *                 renders in a sandboxed frame, so it can look like anything
 *                 while staying unable to reach the application's session.
 *   mode "blocks" the page is composed from application-owned blocks. This is
 *                 the path for deployments without a design of their own, and
 *                 the only path that can show live datasets and workflows.
 */
export interface PageBlocksConfig {
  schemaVersion: number;
  /**
   * Named images referenced from HTML as {{asset:name}}. Values are data URIs
   * today; once an asset endpoint exists they become plain URLs and the HTML
   * that references them does not change.
   */
  assets?: Record<string, string>;
  blocks: PageBlock[];
}

const ASSET_NAME_PATTERN = /^[a-zA-Z0-9_-]{1,40}$/;
const ASSET_VALUE_PATTERN = /^(data:image\/(png|jpeg|gif|webp|svg\+xml);base64,[A-Za-z0-9+/=]+|https:\/\/[^\s"']+|\/[^\s"']*)$/;

export function validateAssets(raw: unknown): Record<string, string> | undefined {
  if (typeof raw !== "object" || raw === null) {
    return undefined;
  }
  const assets: Record<string, string> = {};
  for (const [name, value] of Object.entries(raw as Record<string, unknown>)) {
    if (ASSET_NAME_PATTERN.test(name) && typeof value === "string" && ASSET_VALUE_PATTERN.test(value)) {
      assets[name] = value;
    }
  }
  return Object.keys(assets).length > 0 ? assets : undefined;
}

/** Replaces {{asset:name}} references with the configured value. */
export function resolveAssetRefs(html: string, assets: Record<string, string> | undefined): string {
  if (!assets) {
    return html;
  }
  return html.replace(/\{\{asset:([a-zA-Z0-9_-]{1,40})\}\}/g, (whole, name: string) => assets[name] ?? whole);
}

const RESOURCE_LIST_SOURCES: ReadonlySet<string> = new Set(["top-loved", "top-cloned", "ids"]);

function validateBlock(raw: unknown): PageBlock {
  if (typeof raw !== "object" || raw === null || typeof (raw as { type?: unknown }).type !== "string") {
    return { type: "unsupported", originalType: "?", reason: "block is not an object with a string 'type'" };
  }
  const type = (raw as { type: string }).type;
  const config = (raw as { config?: unknown }).config;
  const asUnsupported = (reason: string): PageBlock => ({ type: "unsupported", originalType: type, reason });

  if (typeof config !== "object" || config === null) {
    return asUnsupported("missing 'config' object");
  }
  const c = config as Record<string, unknown>;

  switch (type) {
    case "content":
      if (typeof c["markdown"] !== "string") {
        return asUnsupported("content requires a string 'markdown'");
      }
      return { type, config: c as unknown as ContentBlockConfig };
    case "workflow-list":
    case "dataset-list":
      if (typeof c["title"] !== "string" || !RESOURCE_LIST_SOURCES.has(c["source"] as string)) {
        return asUnsupported(`${type} requires a string 'title' and a 'source' of ${[...RESOURCE_LIST_SOURCES].join(" | ")}`);
      }
      if (c["source"] === "ids" && !Array.isArray(c["ids"])) {
        return asUnsupported(`${type} with source 'ids' requires an 'ids' array`);
      }
      return { type, config: c as unknown as ResourceListBlockConfig };
    case "html":
      if (typeof c["html"] !== "string") {
        return asUnsupported("html requires a string 'html'");
      }
      return { type, config: c as unknown as HtmlBlockConfig };
    case "stats": {
      const counters = c["counters"];
      const validCounters =
        Array.isArray(counters) &&
        counters.every(counter => {
          const co = counter as StatsCounter;
          return (
            typeof co?.key === "string" &&
            typeof co?.label === "string" &&
            (co?.entity === "workflow" || co?.entity === "dataset")
          );
        });
      if (typeof c["template"] !== "string" || !validCounters) {
        return asUnsupported("stats requires a string 'template' and 'counters' of {key, entity, label}");
      }
      return { type, config: c as unknown as StatsBlockConfig };
    }
    default:
      return asUnsupported(`unknown block type '${type}'`);
  }
}

export function parsePageBlocksConfig(json: string): PageBlocksConfig | null {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof raw !== "object" || raw === null || typeof (raw as { schemaVersion?: unknown }).schemaVersion !== "number") {
    return null;
  }
  const source = raw as {
    schemaVersion: number;
    assets?: unknown;
    blocks?: unknown;
  };
  if (!Array.isArray(source.blocks)) {
    return null;
  }
  return {
    schemaVersion: source.schemaVersion,
    assets: validateAssets(source.assets),
    blocks: source.blocks.map(validateBlock),
  };
}
