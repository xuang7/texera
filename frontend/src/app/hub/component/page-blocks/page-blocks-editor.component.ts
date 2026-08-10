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
import { NgIf } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { NzButtonModule } from "ng-zorro-antd/button";
import { PageBlocksConfig, parsePageBlocksConfig } from "./page-blocks.types";

/**
 * Editing surface for a page configuration. The document is small and mostly
 * text, so administrators edit it directly; a form-based editor can come later
 * without changing what is stored.
 */
@Component({
  selector: "texera-page-blocks-editor",
  template: `
    <textarea
      class="config-editor"
      spellcheck="false"
      [(ngModel)]="text"></textarea>
    <p
      *ngIf="message"
      class="message">
      {{ message }}
    </p>
    <div class="actions">
      <button
        nz-button
        nzType="primary"
        [disabled]="saving"
        (click)="apply()">
        {{ saving ? "Saving..." : "Apply and save" }}
      </button>
      <button
        nz-button
        (click)="preview()">
        Preview only
      </button>
      <button
        nz-button
        nzDanger
        (click)="resetRequested.emit()">
        Reset to default
      </button>
    </div>
  `,
  styles: [
    `
      .config-editor {
        width: 100%;
        height: 60vh;
        font-family: monospace;
        font-size: 12px;
        border: 1px solid #d9d9d9;
        border-radius: 4px;
        padding: 8px;
      }
      .actions {
        display: flex;
        gap: 8px;
        margin-top: 12px;
      }
      .message {
        margin: 8px 0 0;
        font-size: 12px;
        color: #666;
      }
    `,
  ],
  imports: [NgIf, FormsModule, NzButtonModule],
})
export class PageBlocksEditorComponent implements OnInit {
  @Input() config!: PageBlocksConfig;
  @Input() saving = false;
  @Input() saveMessage = "";

  @Output() configReplaced = new EventEmitter<PageBlocksConfig>();
  @Output() resetRequested = new EventEmitter<void>();
  @Output() saveRequested = new EventEmitter<void>();

  text = "";
  parseError = "";

  get message(): string {
    return this.parseError || this.saveMessage;
  }

  ngOnInit(): void {
    this.text = JSON.stringify(this.config, null, 2);
  }

  /** Renders the edited document without storing it. */
  preview(): boolean {
    const parsed = parsePageBlocksConfig(this.text);
    if (!parsed) {
      this.parseError = "Invalid configuration: expected JSON with a numeric schemaVersion and a blocks array.";
      return false;
    }
    this.parseError = "";
    this.configReplaced.emit(parsed);
    return true;
  }

  apply(): void {
    if (this.preview()) {
      this.saveRequested.emit();
    }
  }
}
