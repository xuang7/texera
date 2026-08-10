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

import { Component, DoCheck, Input } from "@angular/core";
import { NgIf } from "@angular/common";
import { DomSanitizer, SafeResourceUrl } from "@angular/platform-browser";
import { EmbedBlockConfig, toEmbedUrl } from "../page-blocks.types";

@Component({
  selector: "texera-embed-block",
  template: `
    <div class="embed-block">
      <h2
        *ngIf="config.title"
        class="embed-title">
        {{ config.title }}
      </h2>
      <div
        class="embed-frame"
        [class.ratio-4-3]="config.aspect === '4:3'">
        <iframe
          *ngIf="embedUrl"
          [src]="embedUrl"
          [title]="config.title || 'Embedded video'"
          referrerpolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
          allowfullscreen>
        </iframe>
      </div>
    </div>
  `,
  styles: [
    `
      .embed-block {
        width: 100%;
      }
      .embed-title {
        font-size: 24px;
        font-weight: 600;
        margin: 0 0 12px;
        color: var(--texera-page-heading-color, inherit);
      }
      .embed-frame {
        position: relative;
        width: 100%;
        aspect-ratio: 16 / 9;
        background: #000;
        border-radius: 8px;
        overflow: hidden;
      }
      .embed-frame.ratio-4-3 {
        aspect-ratio: 4 / 3;
      }
      .embed-frame > iframe {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border: 0;
      }
    `,
  ],
  imports: [NgIf],
})
export class EmbedBlockComponent implements DoCheck {
  @Input() config!: EmbedBlockConfig;

  embedUrl: SafeResourceUrl | null = null;

  private lastUrl = "";

  constructor(private sanitizer: DomSanitizer) {}

  ngDoCheck(): void {
    if (this.config.url === this.lastUrl) {
      return;
    }
    this.lastUrl = this.config.url;
    // toEmbedUrl only ever returns a player URL on an allowlisted host, which is
    // what makes bypassing the sanitizer here safe.
    const playerUrl = toEmbedUrl(this.config.url);
    this.embedUrl = playerUrl ? this.sanitizer.bypassSecurityTrustResourceUrl(playerUrl) : null;
  }
}
