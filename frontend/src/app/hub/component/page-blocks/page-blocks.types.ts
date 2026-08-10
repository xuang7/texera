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
  align?: "left" | "center";
  /** "muted" is the small grey lead paragraph used by the default page. */
  emphasis?: "muted" | "normal";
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

export interface EmbedBlockConfig {
  url: string;
  title?: string;
  aspect?: "16:9" | "4:3";
}

// Only these hosts can be embedded. A page author supplies a normal watch URL
// and the renderer builds the player URL itself, so no arbitrary iframe src (or
// iframe markup) is ever stored or rendered.
const EMBED_PROVIDERS: { host: RegExp; toEmbedUrl: (url: URL) => string | null }[] = [
  {
    host: /^(www\.)?youtube\.com$/,
    toEmbedUrl: url => {
      const id = url.searchParams.get("v");
      return id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    },
  },
  {
    host: /^youtu\.be$/,
    toEmbedUrl: url => {
      const id = url.pathname.slice(1);
      return /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    },
  },
  {
    host: /^(www\.)?vimeo\.com$/,
    toEmbedUrl: url => {
      const id = url.pathname.slice(1);
      return /^\d{6,12}$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
    },
  },
];

export function toEmbedUrl(rawUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") {
    return null;
  }
  const provider = EMBED_PROVIDERS.find(candidate => candidate.host.test(url.hostname));
  return provider ? provider.toEmbedUrl(url) : null;
}

export type BlockWidth = "narrow" | "content" | "wide" | "full";
export type BlockSpace = "none" | "sm" | "md" | "lg";

export type BlockSurface = "none" | "subtle";

export interface BlockLayout {
  width?: BlockWidth;
  spaceTop?: BlockSpace;
  spaceBottom?: BlockSpace;
  surface?: BlockSurface;
}

export type PageBlockBody =
  | { type: "content"; config: ContentBlockConfig }
  | { type: "stats"; config: StatsBlockConfig }
  | { type: "embed"; config: EmbedBlockConfig }
  | { type: "html"; config: HtmlBlockConfig }
  | { type: "workflow-list"; config: ResourceListBlockConfig }
  | { type: "dataset-list"; config: ResourceListBlockConfig }
  | { type: "unsupported"; originalType: string; reason: string };

export type PageBlock = PageBlockBody & { layout?: BlockLayout };

export interface PageTheme {
  accentColor?: string;
  headingColor?: string;
  surfaceColor?: string;
  contentMaxWidth?: string;
  pagePadding?: string;
}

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
export type PageMode = "html" | "blocks";

export interface PageBlocksConfig {
  schemaVersion: number;
  mode?: PageMode;
  html?: string;
  allowScripts?: boolean;
  theme?: PageTheme;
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

export const THEME_TOKEN_CSS_VARS: Record<keyof PageTheme, string> = {
  accentColor: "--texera-page-accent",
  headingColor: "--texera-page-heading-color",
  surfaceColor: "--texera-page-surface",
  contentMaxWidth: "--texera-page-max-width",
  pagePadding: "--page-h-padding",
};

const LENGTH_TOKENS: ReadonlySet<keyof PageTheme> = new Set(["contentMaxWidth", "pagePadding"]);

const RESOURCE_LIST_SOURCES: ReadonlySet<string> = new Set(["top-loved", "top-cloned", "ids"]);

const BLOCK_WIDTHS: ReadonlySet<string> = new Set(["narrow", "content", "wide", "full"]);
const BLOCK_SPACES: ReadonlySet<string> = new Set(["none", "sm", "md", "lg"]);

function validateLayout(raw: unknown): BlockLayout | undefined {
  if (typeof raw !== "object" || raw === null) {
    return undefined;
  }
  const source = raw as Record<string, unknown>;
  const layout: BlockLayout = {};
  if (BLOCK_WIDTHS.has(source["width"] as string)) {
    layout.width = source["width"] as BlockWidth;
  }
  if (BLOCK_SPACES.has(source["spaceTop"] as string)) {
    layout.spaceTop = source["spaceTop"] as BlockSpace;
  }
  if (BLOCK_SPACES.has(source["spaceBottom"] as string)) {
    layout.spaceBottom = source["spaceBottom"] as BlockSpace;
  }
  if (source["surface"] === "none" || source["surface"] === "subtle") {
    layout.surface = source["surface"];
  }
  return Object.keys(layout).length > 0 ? layout : undefined;
}

function validateBlock(raw: unknown): PageBlock {
  const withLayout = (block: PageBlockBody): PageBlock => {
    const layout = validateLayout((raw as { layout?: unknown })?.layout);
    return layout ? { ...block, layout } : block;
  };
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
      return withLayout({ type, config: c as unknown as ContentBlockConfig });
    case "workflow-list":
    case "dataset-list":
      if (typeof c["title"] !== "string" || !RESOURCE_LIST_SOURCES.has(c["source"] as string)) {
        return asUnsupported(`${type} requires a string 'title' and a 'source' of ${[...RESOURCE_LIST_SOURCES].join(" | ")}`);
      }
      if (c["source"] === "ids" && !Array.isArray(c["ids"])) {
        return asUnsupported(`${type} with source 'ids' requires an 'ids' array`);
      }
      return withLayout({ type, config: c as unknown as ResourceListBlockConfig });
    case "embed":
      if (typeof c["url"] !== "string" || !toEmbedUrl(c["url"])) {
        return asUnsupported("embed requires an https YouTube or Vimeo video URL");
      }
      return withLayout({ type, config: c as unknown as EmbedBlockConfig });
    case "html":
      if (typeof c["html"] !== "string") {
        return asUnsupported("html requires a string 'html'");
      }
      return withLayout({ type, config: c as unknown as HtmlBlockConfig });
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
      return withLayout({ type, config: c as unknown as StatsBlockConfig });
    }
    default:
      return asUnsupported(`unknown block type '${type}'`);
  }
}

// Only CSS colors are accepted, so a theme value can never inject arbitrary
// CSS: anything the browser cannot parse as a color is dropped.
const CSS_COLOR_PATTERN = /^(#[0-9a-fA-F]{3,8}|rgb\(\s*[\d\s,.%]+\)|rgba\(\s*[\d\s,.%]+\)|[a-zA-Z]{3,20})$/;
const CSS_LENGTH_PATTERN = /^\d{1,5}(\.\d{1,3})?(px|rem|em|%|vw)$/;

function validateTheme(raw: unknown): PageTheme | undefined {
  if (typeof raw !== "object" || raw === null) {
    return undefined;
  }
  const theme: PageTheme = {};
  for (const key of Object.keys(THEME_TOKEN_CSS_VARS) as (keyof PageTheme)[]) {
    const value = (raw as Record<string, unknown>)[key];
    if (typeof value !== "string") {
      continue;
    }
    const pattern = LENGTH_TOKENS.has(key) ? CSS_LENGTH_PATTERN : CSS_COLOR_PATTERN;
    if (pattern.test(value.trim())) {
      theme[key] = value.trim();
    }
  }
  return Object.keys(theme).length > 0 ? theme : undefined;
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
    mode?: unknown;
    html?: unknown;
    allowScripts?: unknown;
    theme?: unknown;
    assets?: unknown;
    blocks?: unknown;
  };
  const mode: PageMode = source.mode === "html" ? "html" : "blocks";
  if (mode === "html") {
    if (typeof source.html !== "string" || source.html.trim().length === 0) {
      return null;
    }
    return {
      schemaVersion: source.schemaVersion,
      mode,
      html: source.html,
      allowScripts: source.allowScripts === true,
      assets: validateAssets(source.assets),
      blocks: [],
    };
  }
  if (!Array.isArray(source.blocks)) {
    return null;
  }
  return {
    schemaVersion: source.schemaVersion,
    mode,
    theme: validateTheme(source.theme),
    assets: validateAssets(source.assets),
    blocks: source.blocks.map(validateBlock),
  };
}
