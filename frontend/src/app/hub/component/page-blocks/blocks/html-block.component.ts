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
import { DomSanitizer, SafeHtml } from "@angular/platform-browser";
import { HtmlBlockConfig, resolveAssetRefs } from "../page-blocks.types";

/**
 * Escape hatch for page authors who need markup the block vocabulary does not
 * cover. The markup is never inserted into the application's own document: it
 * is handed to a sandboxed iframe with no allow-same-origin, so it renders in
 * an opaque origin and cannot read the page's DOM, cookies, or access token.
 * Scripts stay off unless the author opts in, and even then the isolation holds.
 */
@Component({
  selector: "texera-html-block",
  template: `
    <!-- Angular only accepts a static sandbox attribute (NG0910), so the two
         isolation levels are separate elements rather than one binding. -->
    <iframe
      *ngIf="!config.allowScripts"
      class="html-frame"
      [class.full-page]="fullPage"
      sandbox="allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
      [srcdoc]="safeHtml"
      [style.height.px]="fullPage ? null : config.height || 400"
      referrerpolicy="no-referrer"
      title="Custom page content">
    </iframe>
    <iframe
      *ngIf="config.allowScripts"
      class="html-frame"
      [class.full-page]="fullPage"
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
      [srcdoc]="safeHtml"
      [style.height.px]="fullPage ? null : config.height || 400"
      referrerpolicy="no-referrer"
      title="Custom page content">
    </iframe>
  `,
  styles: [
    `
      .html-frame {
        display: block;
        width: 100%;
        border: 0;
      }
      /* Cross-origin content cannot report its height, so a full page gets a
         generous minimum and the frame scrolls internally beyond it. */
      .html-frame.full-page {
        height: 100%;
        min-height: 760px;
      }
      :host {
        display: block;
        height: 100%;
      }
    `,
  ],
  imports: [NgIf],
})
export class HtmlBlockComponent implements DoCheck {
  @Input() config!: HtmlBlockConfig;
  // Whole-page mode: the deployment supplied the entire page, so the frame
  // fills the available area instead of using a configured height.
  @Input() fullPage = false;
  /** Named images the markup can reference as {{asset:name}}. */
  @Input() assets: Record<string, string> | undefined;

  safeHtml: SafeHtml = "";

  private lastRawHtml: string | null = null;
  private lastAssets: Record<string, string> | undefined | null = null;

  constructor(private sanitizer: DomSanitizer) {}

  // Change detection runs on every event and timer, so compare the inputs
  // themselves before doing any work: resolving asset references rewrites the
  // whole document, which is expensive once images are inlined.
  ngDoCheck(): void {
    if (this.config.html === this.lastRawHtml && this.assets === this.lastAssets) {
      return;
    }
    this.lastRawHtml = this.config.html;
    this.lastAssets = this.assets;
    const source = resolveAssetRefs(this.config.html, this.assets);
    // Safe to bypass here only because the sandbox attribute, not the
    // sanitizer, is what contains this content.
    this.safeHtml = this.sanitizer.bypassSecurityTrustHtml(HtmlBlockComponent.withBaseHref(source));
  }

  /**
   * A sandboxed srcdoc document has an opaque origin and cannot inherit the
   * parent's base URL, so relative asset paths like assets/logo.png would not
   * resolve. Injecting a base tag lets authors keep writing relative paths.
   */
  private static withBaseHref(html: string): string {
    if (/<base\s/i.test(html)) {
      return html;
    }
    const baseTag = `<base href="${window.location.origin}/">`;
    if (/<head[^>]*>/i.test(html)) {
      return html.replace(/<head[^>]*>/i, match => `${match}${baseTag}`);
    }
    return baseTag + html;
  }
}
