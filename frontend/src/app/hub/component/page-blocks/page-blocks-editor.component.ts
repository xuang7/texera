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

import { Component, EventEmitter, Input, OnInit, Output } from "@angular/core";
import { NgFor, NgIf, NgSwitch, NgSwitchCase, NgSwitchDefault, NgTemplateOutlet } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { NzButtonModule } from "ng-zorro-antd/button";
import {
  BlockLayout,
  PageBlock,
  PageBlocksConfig,
  PageTheme,
  parsePageBlocksConfig,
} from "./page-blocks.types";

const BLOCK_TEMPLATES: Record<string, () => PageBlock> = {
  content: () => ({ type: "content", config: { markdown: "Write **markdown** here." } }),
  embed: () => ({
    type: "embed",
    config: { url: "https://www.youtube.com/watch?v=LcS5IgnAeUs", title: "Video", aspect: "16:9" },
  }),
  stats: () => ({
    type: "stats",
    config: {
      template: "Access {workflows} and {datasets} provided by Texera and our community.",
      counters: [
        { key: "workflows", entity: "workflow", label: "workflows" },
        { key: "datasets", entity: "dataset", label: "datasets" },
      ],
      align: "left",
    },
  }),
};

const BLOCK_LABELS: Record<string, string> = {
  content: "Content (Markdown)",
  "workflow-list": "Workflow list",
  "dataset-list": "Dataset list",
  stats: "Stats sentence",
  embed: "Video embed",
  html: "Custom HTML (sandboxed)",
  unsupported: "Unsupported",
};

@Component({
  selector: "texera-page-blocks-editor",
  template: `
    <div class="editor">
      <div class="block-card assets-card">
        <div class="block-card-header">
          <span class="block-type">Images</span>
          <span class="size-readout">config {{ configSizeKb }} KB</span>
        </div>
        <div class="asset-upload">
          <input
            type="file"
            accept="image/*"
            multiple
            (change)="onAssetFiles($event)" />
        </div>
        <p
          class="upload-error"
          *ngIf="assetError">
          {{ assetError }}
        </p>
        <p class="hint">
          Uploaded images are downscaled and stored under a name. Reference one from HTML as
          <code>{{ "{{asset:name}}" }}</code>
          .
        </p>
        <div
          class="asset-row"
          *ngFor="let entry of assetEntries; trackBy: trackAsset">
          <img
            class="asset-thumb"
            [src]="entry.value" />
          <input
            class="asset-name"
            [ngModel]="entry.key"
            [ngModelOptions]="{ standalone: true, updateOn: 'blur' }"
            (ngModelChange)="renameAsset(entry.key, $event)" />
          <span class="asset-size">{{ sizeKb(entry.value) }} KB</span>
          <button
            nz-button
            nzSize="small"
            (click)="copyAssetRef(entry.key)">
            {{ copiedAsset === entry.key ? "copied" : "copy ref" }}
          </button>
          <button
            nz-button
            nzSize="small"
            nzDanger
            (click)="removeAsset(entry.key)">
            &#10005;
          </button>
        </div>
      </div>

      <div class="block-card">
        <div class="block-card-header">
          <span class="block-type">Page source</span>
        </div>
        <label>How this page is built</label>
        <select
          [ngModel]="config.mode || 'blocks'"
          (ngModelChange)="setMode($event)">
          <option value="blocks">Compose from blocks</option>
          <option value="html">Whole page from my own HTML</option>
        </select>
        <ng-container *ngIf="config.mode === 'html'">
          <label>Upload an .html file</label>
          <input
            type="file"
            accept=".html,.htm,text/html"
            (change)="onPageHtmlFile($event)" />
          <label>HTML</label>
          <textarea
            rows="10"
            spellcheck="false"
            [(ngModel)]="config.html"></textarea>
          <label class="checkbox-row">
            <input
              type="checkbox"
              [(ngModel)]="config.allowScripts" />
            Allow scripts inside the frame
          </label>
          <p class="hint">
            The page renders in a sandboxed frame. Blocks below are ignored while this mode is on.
          </p>
        </ng-container>
      </div>

      <div class="block-card theme-card">
        <div class="block-card-header">
          <span class="block-type">Theme</span>
          <button
            nz-button
            nzSize="small"
            (click)="clearTheme()">
            Clear
          </button>
        </div>
        <div
          class="theme-row"
          *ngFor="let token of themeTokens">
          <label>{{ token.label }}</label>
          <input
            *ngIf="!token.isLength"
            type="color"
            [ngModel]="theme[token.key] || token.fallback"
            (ngModelChange)="setThemeToken(token.key, $event)" />
          <input
            [ngModel]="theme[token.key] || ''"
            (ngModelChange)="setThemeToken(token.key, $event)"
            [placeholder]="token.isLength ? token.fallback : 'inherit default'" />
        </div>
      </div>

      <div
        class="block-card"
        *ngFor="let block of config.blocks; let i = index; let first = first; let last = last">
        <div class="block-card-header">
          <span class="block-type">{{ label(block.type) }}</span>
          <span class="block-actions">
            <button
              nz-button
              nzSize="small"
              [disabled]="first"
              (click)="move(i, -1)">
              &#8593;
            </button>
            <button
              nz-button
              nzSize="small"
              [disabled]="last"
              (click)="move(i, 1)">
              &#8595;
            </button>
            <button
              nz-button
              nzSize="small"
              nzDanger
              (click)="remove(i)">
              &#10005;
            </button>
          </span>
        </div>

        <ng-container [ngSwitch]="block.type">

          <ng-container *ngSwitchCase="'content'">
            <label>Markdown</label>
            <textarea
              rows="6"
              [(ngModel)]="$any(block).config.markdown"></textarea>
          </ng-container>

          <ng-container *ngSwitchCase="'workflow-list'">
            <ng-container *ngTemplateOutlet="listFields; context: { block: block, index: i }"></ng-container>
          </ng-container>
          <ng-container *ngSwitchCase="'dataset-list'">
            <ng-container *ngTemplateOutlet="listFields; context: { block: block, index: i }"></ng-container>
          </ng-container>

          <ng-container *ngSwitchCase="'html'">
            <label>Upload an .html file</label>
            <input
              type="file"
              accept=".html,.htm,text/html"
              (change)="onBlockHtmlFile($event, i)" />
            <label>HTML</label>
            <textarea
              rows="8"
              spellcheck="false"
              [(ngModel)]="$any(block).config.html"></textarea>
            <label>Frame height (px)</label>
            <input
              type="number"
              min="80"
              [(ngModel)]="$any(block).config.height" />
            <label class="checkbox-row">
              <input
                type="checkbox"
                [(ngModel)]="$any(block).config.allowScripts" />
              Allow scripts inside the frame
            </label>
            <p class="hint">
              Rendered in a sandboxed frame with no access to the application, so it cannot read your session.
            </p>
          </ng-container>

          <ng-container *ngSwitchCase="'embed'">
            <label>Video URL (YouTube or Vimeo only)</label>
            <input [(ngModel)]="$any(block).config.url" />
            <label>Title (optional)</label>
            <input [(ngModel)]="$any(block).config.title" />
            <label>Aspect ratio</label>
            <select [(ngModel)]="$any(block).config.aspect">
              <option value="16:9">16:9</option>
              <option value="4:3">4:3</option>
            </select>
          </ng-container>

          <ng-container *ngSwitchCase="'stats'">
            <label>Sentence (use the tokens below)</label>
            <textarea
              rows="2"
              [(ngModel)]="$any(block).config.template"></textarea>
            <label>Alignment</label>
            <select [(ngModel)]="$any(block).config.align">
              <option value="left">Left</option>
              <option value="center">Centered</option>
            </select>
            <label>Counters</label>
            <div
              class="counter-row"
              *ngFor="let counter of $any(block).config.counters; let j = index">
              <span class="token">{{ "{" + counter.key + "}" }}</span>
              <select [(ngModel)]="counter.entity">
                <option value="workflow">Workflows</option>
                <option value="dataset">Datasets</option>
              </select>
              <input
                placeholder="Wording after the number"
                [(ngModel)]="counter.label" />
              <button
                nz-button
                nzSize="small"
                nzDanger
                (click)="removeCounter(i, j)">
                &#10005;
              </button>
            </div>
            <button
              nz-button
              nzSize="small"
              nzType="dashed"
              (click)="addCounter(i)">
              + Add counter
            </button>
          </ng-container>

          <div
            class="unsupported-note"
            *ngSwitchDefault>
            {{ $any(block).reason }}
          </div>
        </ng-container>

        <div class="layout-row">
          <span class="layout-label">Layout</span>
          <select
            title="Width"
            [ngModel]="block.layout?.width || 'content'"
            (ngModelChange)="setLayout(i, 'width', $event)">
            <option value="narrow">Narrow</option>
            <option value="content">Content</option>
            <option value="wide">Wide</option>
            <option value="full">Full width</option>
          </select>
          <select
            title="Space above"
            [ngModel]="block.layout?.spaceTop || 'none'"
            (ngModelChange)="setLayout(i, 'spaceTop', $event)">
            <option value="none">Space ↑ none</option>
            <option value="sm">Space ↑ S</option>
            <option value="md">Space ↑ M</option>
            <option value="lg">Space ↑ L</option>
          </select>
          <select
            title="Space below"
            [ngModel]="block.layout?.spaceBottom || 'none'"
            (ngModelChange)="setLayout(i, 'spaceBottom', $event)">
            <option value="none">Space ↓ none</option>
            <option value="sm">Space ↓ S</option>
            <option value="md">Space ↓ M</option>
            <option value="lg">Space ↓ L</option>
          </select>
        </div>
      </div>

      <ng-template
        #listFields
        let-block="block"
        let-index="index">
        <label>Section title</label>
        <input [(ngModel)]="$any(block).config.title" />
        <label>Description (optional)</label>
        <input
          [ngModel]="$any(block).config.description"
          (ngModelChange)="setListField(index, 'description', $event)" />
        <label>Source</label>
        <select
          [ngModel]="$any(block).config.source"
          (ngModelChange)="setListField(index, 'source', $event)">
          <option value="top-loved">Top loved</option>
          <option value="top-cloned">Top cloned</option>
          <option value="ids">Specific IDs (curated)</option>
        </select>
        <ng-container *ngIf="$any(block).config.source === 'ids'">
          <label>IDs (comma separated)</label>
          <input
            [ngModel]="($any(block).config.ids || []).join(', ')"
            (ngModelChange)="setIds(index, $event)" />
        </ng-container>
        <label>Limit (optional)</label>
        <input
          type="number"
          min="1"
          [ngModel]="$any(block).config.limit"
          (ngModelChange)="setListField(index, 'limit', $event)" />
      </ng-template>

      <div class="add-row">
        <select [(ngModel)]="newBlockType">
          <option
            *ngFor="let t of addableTypes"
            [value]="t">
            {{ label(t) }}
          </option>
        </select>
        <button
          nz-button
          nzType="dashed"
          (click)="add()">
          + Add block
        </button>
      </div>

      <div class="footer-row">
        <button
          nz-button
          nzType="primary"
          [disabled]="saving"
          (click)="saveRequested.emit()">
          {{ saving ? "Saving..." : "Save" }}
        </button>
        <button
          nz-button
          (click)="toggleRaw()">
          {{ rawVisible ? "Hide JSON" : "Edit as JSON" }}
        </button>
        <button
          nz-button
          nzDanger
          (click)="resetRequested.emit()">
          Reset to default
        </button>
      </div>

      <p
        *ngIf="saveMessage"
        class="hint">
        {{ saveMessage }}
      </p>

      <div *ngIf="rawVisible">
        <textarea
          class="raw-json"
          rows="14"
          spellcheck="false"
          [(ngModel)]="rawText"></textarea>
        <p
          class="raw-error"
          *ngIf="rawError">
          {{ rawError }}
        </p>
        <button
          nz-button
          nzType="primary"
          (click)="applyRaw()">
          Apply JSON
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      .editor {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .block-card {
        border: 1px solid #e8e8e8;
        border-radius: 8px;
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        background: #fafafa;
      }
      .block-card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 4px;
      }
      .block-type {
        font-weight: 600;
      }
      .block-actions {
        display: flex;
        gap: 4px;
      }
      label {
        font-size: 12px;
        color: #888;
        margin-top: 4px;
      }
      input:not([type="checkbox"]),
      textarea,
      select {
        width: 100%;
        border: 1px solid #d9d9d9;
        border-radius: 4px;
        padding: 4px 8px;
        font-size: 13px;
      }
      .checkbox-row {
        display: flex;
        align-items: center;
        gap: 6px;
        color: rgba(0, 0, 0, 0.85);
        font-size: 13px;
      }
      .checkbox-row input {
        width: auto;
      }
      .unsupported-note {
        color: #999;
        font-size: 12px;
      }
      .hint {
        font-size: 11px;
        color: #888;
        margin: 6px 0 0;
      }
      .link-item-row,
      .counter-row {
        display: flex;
        gap: 4px;
        align-items: center;
      }
      .layout-row {
        display: flex;
        gap: 4px;
        align-items: center;
        margin-top: 10px;
        padding-top: 8px;
        border-top: 1px dashed #e0e0e0;
      }
      .layout-row > .layout-label {
        font-size: 12px;
        color: #888;
        flex: 0 0 46px;
      }
      .layout-row > select {
        font-size: 12px;
        flex: 1;
        min-width: 0;
      }
      .counter-row > .token {
        font-family: monospace;
        font-size: 12px;
        color: #666;
        flex: 0 0 90px;
      }
      .theme-card,
      .assets-card {
        background: #f5f7fa;
      }
      .upload-error {
        color: #ff4d4f;
        font-size: 12px;
        margin: 6px 0 0;
      }
      .size-readout {
        font-size: 11px;
        color: #888;
      }
      .asset-row {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-top: 6px;
      }
      .asset-thumb {
        width: 34px;
        height: 34px;
        object-fit: cover;
        border-radius: 4px;
        border: 1px solid #ddd;
        background: #fff;
      }
      .asset-name {
        flex: 1;
        min-width: 0;
        font-family: monospace;
        font-size: 12px;
      }
      .asset-size {
        font-size: 11px;
        color: #888;
        flex: 0 0 52px;
        text-align: right;
      }
      .footer-col-edit {
        border: 1px solid #eee;
        border-radius: 6px;
        padding: 8px;
        margin-top: 8px;
        background: white;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .col-head {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .col-label {
        font-size: 12px;
        font-weight: 600;
        color: #666;
        margin-right: auto;
      }
      .theme-row {
        display: flex;
        gap: 8px;
        align-items: center;
      }
      .theme-row > label {
        flex: 0 0 130px;
        margin: 0;
      }
      .theme-row > input[type="color"] {
        width: 36px;
        padding: 0;
        height: 26px;
        flex: none;
      }
      .add-row,
      .footer-row {
        display: flex;
        gap: 8px;
        align-items: center;
      }
      .add-row select {
        flex: 1;
      }
      .raw-json {
        width: 100%;
        font-family: monospace;
        font-size: 12px;
        margin-bottom: 8px;
      }
      .raw-error {
        color: #ff4d4f;
      }
    `,
  ],
  imports: [NgFor, NgIf, NgSwitch, NgSwitchCase, NgSwitchDefault, NgTemplateOutlet, FormsModule, NzButtonModule],
})
export class PageBlocksEditorComponent implements OnInit {
  @Input() config!: PageBlocksConfig;
  @Output() configReplaced = new EventEmitter<PageBlocksConfig>();
  @Output() resetRequested = new EventEmitter<void>();
  @Output() saveRequested = new EventEmitter<void>();

  @Input() saving = false;
  @Input() saveMessage = "";

  addableTypes = Object.keys(BLOCK_TEMPLATES);
  newBlockType = "content";
  rawVisible = false;
  rawText = "";
  rawError = "";

  label(type: string): string {
    return BLOCK_LABELS[type] ?? type;
  }

  move(i: number, delta: number): void {
    const target = i + delta;
    const blocks = this.config.blocks;
    [blocks[i], blocks[target]] = [blocks[target], blocks[i]];
  }

  remove(i: number): void {
    this.config.blocks.splice(i, 1);
  }

  add(): void {
    this.config.blocks.push(BLOCK_TEMPLATES[this.newBlockType]());
  }

  setListField(i: number, field: string, value: unknown): void {
    const block = this.config.blocks[i] as unknown as { type: string; config: Record<string, unknown> };
    this.config.blocks[i] = {
      type: block.type,
      config: { ...block.config, [field]: value },
    } as unknown as PageBlock;
  }

  ngOnInit(): void {
    this.refreshAssets();
    this.refreshConfigSize();
  }

  applyRaw(): void {
    const parsed = parsePageBlocksConfig(this.rawText);
    if (!parsed) {
      this.rawError = "Invalid config: expected JSON with a numeric schemaVersion and a blocks array.";
      return;
    }
    this.rawError = "";
    this.configReplaced.emit(parsed);
    this.refreshAssets();
    this.refreshConfigSize();
  }

  copiedAsset = "";
  assetError = "";

  // Uploads are downscaled before storage: the whole page config travels in one
  // settings row that every anonymous visitor downloads.
  private static readonly MAX_ASSET_EDGE = 1400;
  private static readonly JPEG_QUALITY = 0.72;

  assetEntries: { key: string; value: string }[] = [];

  trackAsset(_: number, entry: { key: string }): string {
    return entry.key;
  }

  private refreshAssets(): void {
    this.assetEntries = Object.entries(this.config.assets ?? {}).map(([key, value]) => ({ key, value }));
  }

  // Serialising the whole config is far too expensive for a template binding
  // that change detection re-evaluates on every event, so it is recomputed only
  // when something actually changes the config's size.
  configSizeKb = 0;

  setMode(mode: string): void {
    this.config.mode = mode === "html" ? "html" : "blocks";
    if (this.config.mode === "html" && !this.config.html) {
      this.config.html = "<!doctype html>\n<html>\n  <head>\n    <meta charset=\"utf-8\" />\n    <style>\n      body { margin: 0; font-family: system-ui, sans-serif; }\n    </style>\n  </head>\n  <body>\n    <h1>Your page</h1>\n  </body>\n</html>\n";
    }
    this.refreshConfigSize();
  }

  onPageHtmlFile(event: Event): void {
    PageBlocksEditorComponent.readText(event, text => {
      this.config.html = text;
      this.config.mode = "html";
      this.refreshConfigSize();
    });
  }

  onBlockHtmlFile(event: Event, i: number): void {
    PageBlocksEditorComponent.readText(event, text => {
      const block = this.config.blocks[i];
      if (block.type === "html") {
        block.config.html = text;
      }
      this.refreshConfigSize();
    });
  }

  private static readText(event: Event, apply: (text: string) => void): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      apply(reader.result as string);
      input.value = "";
    };
    reader.readAsText(file);
  }

  private refreshConfigSize(): void {
    this.configSizeKb = Math.round(JSON.stringify(this.config).length / 1024);
  }

  sizeKb(value: string): number {
    return Math.max(1, Math.round((value.length * 0.75) / 1024));
  }

  async onAssetFiles(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    // Clear straight away: without this a second pick of the same file, or a
    // failure part way through, leaves the input unable to fire change again.
    input.value = "";
    this.assetError = "";
    for (const file of files) {
      try {
        const dataUri = await PageBlocksEditorComponent.downscale(file);
        const name = PageBlocksEditorComponent.toAssetName(file.name, this.config.assets ?? {});
        this.config.assets = { ...(this.config.assets ?? {}), [name]: dataUri };
      } catch (error) {
        this.assetError = `Could not read ${file.name}: ${String(error)}`;
      }
    }
    this.refreshAssets();
    this.refreshConfigSize();
  }

  renameAsset(oldName: string, newName: string): void {
    const clean = newName.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
    if (!clean || clean === oldName || this.config.assets?.[clean]) {
      return;
    }
    const assets = { ...(this.config.assets ?? {}) };
    if (assets[oldName] === undefined) {
      return;
    }
    assets[clean] = assets[oldName];
    delete assets[oldName];
    this.config.assets = assets;
    this.refreshAssets();
  }

  removeAsset(name: string): void {
    const assets = { ...(this.config.assets ?? {}) };
    delete assets[name];
    this.config.assets = Object.keys(assets).length > 0 ? assets : undefined;
    this.refreshAssets();
    this.refreshConfigSize();
  }

  copyAssetRef(name: string): void {
    const ref = `{{asset:${name}}}`;
    navigator.clipboard?.writeText(ref);
    this.copiedAsset = name;
    setTimeout(() => (this.copiedAsset = ""), 1200);
  }

  private static toAssetName(fileName: string, existing: Record<string, string>): string {
    const base = fileName.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 30) || "image";
    let name = base;
    let i = 2;
    while (existing[name]) {
      name = `${base}-${i++}`;
    }
    return name;
  }

  private static hasTransparency(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement): boolean {
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    // Sampling every 40th pixel is enough to spot a transparent background.
    for (let i = 3; i < data.length; i += 4 * 40) {
      if (data[i] < 250) {
        return true;
      }
    }
    return false;
  }

  private static downscale(file: File): Promise<string> {
    return new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => {
        const original = reader.result as string;
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, PageBlocksEditorComponent.MAX_ASSET_EDGE / Math.max(img.width, img.height));
          if (scale === 1 && original.length < 120_000) {
            resolve(original);
            return;
          }
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(original);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          // Photographs stored as PNG are several times larger than the same
          // image as JPEG, so keep PNG only when the pixels actually use the
          // alpha channel (logos, icons) rather than trusting the file type.
          resolve(
            PageBlocksEditorComponent.hasTransparency(ctx, canvas)
              ? canvas.toDataURL("image/png")
              : canvas.toDataURL("image/jpeg", PageBlocksEditorComponent.JPEG_QUALITY)
          );
        };
        img.onerror = () => resolve(original);
        img.src = original;
      };
      reader.readAsDataURL(file);
    });
  }

  readonly themeTokens: { key: keyof PageTheme; label: string; fallback: string; isLength?: boolean }[] = [
    { key: "accentColor", label: "Accent", fallback: "#1a5fb4" },
    { key: "headingColor", label: "Heading", fallback: "#000000" },
    { key: "pagePadding", label: "Page side padding", fallback: "133px", isLength: true },
    { key: "contentMaxWidth", label: "Content max width", fallback: "1400px", isLength: true },
  ];

  get theme(): PageTheme {
    return this.config.theme ?? {};
  }

  setThemeToken(key: keyof PageTheme, value: string): void {
    const theme = { ...this.theme };
    if (value.trim()) {
      theme[key] = value.trim();
    } else {
      delete theme[key];
    }
    this.config.theme = theme;
  }

  clearTheme(): void {
    this.config.theme = undefined;
  }

  setIds(i: number, raw: string): void {
    const ids = String(raw)
      .split(",")
      .map(s => Number(s.trim()))
      .filter(n => Number.isFinite(n) && n > 0);
    this.setListField(i, "ids", ids);
  }

  setLayout(i: number, field: keyof BlockLayout, value: string): void {
    const block = this.config.blocks[i];
    block.layout = { ...(block.layout ?? {}), [field]: value };
  }

  addCounter(i: number): void {
    const block = this.config.blocks[i];
    if (block.type === "stats") {
      const key = `count${block.config.counters.length + 1}`;
      block.config.counters.push({ key, entity: "dataset", label: "datasets" });
      block.config.template = `${block.config.template} {${key}}`;
    }
  }

  removeCounter(i: number, j: number): void {
    const block = this.config.blocks[i];
    if (block.type === "stats") {
      block.config.counters.splice(j, 1);
    }
  }

  toggleRaw(): void {
    this.rawVisible = !this.rawVisible;
    if (this.rawVisible) {
      this.rawText = JSON.stringify(this.config, null, 2);
      this.rawError = "";
    }
  }
}
