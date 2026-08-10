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

import { Component, DoCheck, ElementRef, Input, OnChanges } from "@angular/core";
import { NgClass, NgFor, NgIf, NgSwitch, NgSwitchCase, NgSwitchDefault } from "@angular/common";
import { EntityType } from "../../service/hub.service";
import { HtmlBlockConfig, PageBlock, PageBlocksConfig, PageTheme, THEME_TOKEN_CSS_VARS } from "./page-blocks.types";
import { ContentBlockComponent } from "./blocks/content-block.component";
import { StatsBlockComponent } from "./blocks/stats-block.component";
import { EmbedBlockComponent } from "./blocks/embed-block.component";
import { HtmlBlockComponent } from "./blocks/html-block.component";
import { ResourceListBlockComponent } from "./blocks/resource-list-block.component";
import { UnsupportedBlockComponent } from "./blocks/unsupported-block.component";

@Component({
  selector: "texera-page-blocks",
  template: `
    <!-- Whole-page HTML supplied by the deployment takes over the page; blocks
         are the fallback for deployments without a design of their own. -->
    <texera-html-block
      *ngIf="config.mode === 'html'"
      class="page-html"
      [fullPage]="true"
      [config]="pageHtmlConfig"
      [assets]="config.assets"></texera-html-block>

    <div
      class="block-slot"
      *ngFor="let block of config.mode === 'html' ? [] : config.blocks; let i = index"
      [ngClass]="slotClasses(block)">
      <ng-container [ngSwitch]="block.type">
        <texera-content-block
          *ngSwitchCase="'content'"
          [config]="$any(block).config"></texera-content-block>
        <texera-stats-block
          *ngSwitchCase="'stats'"
          [config]="$any(block).config"></texera-stats-block>
        <texera-embed-block
          *ngSwitchCase="'embed'"
          [config]="$any(block).config"></texera-embed-block>
        <texera-html-block
          *ngSwitchCase="'html'"
          [config]="$any(block).config"
          [assets]="config.assets"></texera-html-block>
        <texera-resource-list-block
          *ngSwitchCase="'workflow-list'"
          [config]="$any(block).config"
          [entityType]="EntityType.Workflow"
          [currentUid]="currentUid"></texera-resource-list-block>
        <texera-resource-list-block
          *ngSwitchCase="'dataset-list'"
          [config]="$any(block).config"
          [entityType]="EntityType.Dataset"
          [currentUid]="currentUid"></texera-resource-list-block>
        <texera-unsupported-block
          *ngSwitchDefault
          [originalType]="$any(block).originalType"
          [reason]="$any(block).reason"></texera-unsupported-block>
      </ng-container>
    </div>
  `,
  styles: [
    `
      /* Page gutters and content width live here, driven by theme tokens, so a
         deployment can change them without touching component code. */
      :host {
        display: flex;
        flex-direction: column;
        align-items: center;
        width: 100%;
        padding: 0 var(--page-h-padding, 133px);
        box-sizing: border-box;
        background: var(--texera-page-bg, transparent);
      }
      /* The supplied page owns the whole area, gutters included. */
      :host:has(.page-html) {
        padding: 0;
        height: 100%;
      }
      .page-html {
        width: 100%;
        height: 100%;
      }
      /* One stop repeated gives a flat colour; two stops give the gradient
         institutional palettes usually specify. */
      .surface-subtle {
        background: linear-gradient(
          135deg,
          var(--texera-page-surface, #f5f7fa),
          var(--texera-page-surface-alt, var(--texera-page-surface, #f5f7fa))
        );
        border-radius: 10px;
        padding: 28px 32px;
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
        box-sizing: border-box;
      }
      .block-slot {
        width: 100%;
        max-width: var(--texera-page-max-width, 1400px);
      }
      .block-slot > * {
        display: block;
        width: 100%;
      }
      .w-narrow {
        max-width: 760px;
      }
      .w-wide {
        max-width: calc(var(--texera-page-max-width, 1400px) + 2 * var(--page-h-padding, 0px) / 2);
      }
      /* Cancels the container's horizontal padding so a block can span the
         full content width, edge to edge. */
      /* Stretch rather than widen: inside a centred flex column a wider item
         gets re-centred, which shifts it off the content edges. */
      .w-full {
        max-width: none;
        width: auto;
        align-self: stretch;
        margin-left: calc(-1 * var(--page-h-padding, 0px));
        margin-right: calc(-1 * var(--page-h-padding, 0px));
      }
      .st-none {
        margin-top: 0;
      }
      .st-sm {
        margin-top: 8px;
      }
      .st-md {
        margin-top: 32px;
      }
      .st-lg {
        margin-top: 72px;
      }
      .sb-none {
        margin-bottom: 0;
      }
      .sb-sm {
        margin-bottom: 8px;
      }
      .sb-md {
        margin-bottom: 32px;
      }
      .sb-lg {
        margin-bottom: 72px;
      }
    `,
  ],
  imports: [
    NgClass,
    NgFor,
    NgIf,
    NgSwitch,
    NgSwitchCase,
    NgSwitchDefault,
    ContentBlockComponent,
    StatsBlockComponent,
    EmbedBlockComponent,
    HtmlBlockComponent,
    ResourceListBlockComponent,
    UnsupportedBlockComponent,
  ],
})
export class PageBlocksComponent implements OnChanges, DoCheck {
  @Input() config: PageBlocksConfig = { schemaVersion: 1, blocks: [] };
  @Input() currentUid: number | undefined;

  protected readonly EntityType = EntityType;

  private appliedTheme: PageTheme | undefined | null = null;

  get pageHtmlConfig(): HtmlBlockConfig {
    return { html: this.config.html ?? "", allowScripts: this.config.allowScripts === true };
  }

  isFullWidth(block: PageBlock): boolean {
    return block.layout?.width === "full";
  }

  slotClasses(block: PageBlock): Record<string, boolean> {
    const layout = block.layout ?? {};
    const width = layout.width ?? "content";
    return {
      [`w-${width}`]: true,
      [`st-${layout.spaceTop ?? "none"}`]: true,
      [`sb-${layout.spaceBottom ?? "none"}`]: true,
      [`surface-${layout.surface ?? "none"}`]: true,
    };
  }

  constructor(private el: ElementRef<HTMLElement>) {}

  ngOnChanges(): void {
    this.applyTheme();
  }

  // The editor mutates theme values in place, so an input-identity check is not
  // enough to notice a changed color.
  ngDoCheck(): void {
    this.applyTheme();
  }

  private applyTheme(): void {
    if (this.config.theme === this.appliedTheme) {
      return;
    }
    this.appliedTheme = this.config.theme;
    const theme = this.config.theme ?? {};
    const style = this.el.nativeElement.style;
    for (const [key, cssVar] of Object.entries(THEME_TOKEN_CSS_VARS)) {
      const value = theme[key as keyof PageTheme];
      if (value) {
        style.setProperty(cssVar, value);
      } else {
        style.removeProperty(cssVar);
      }
    }
  }
}
