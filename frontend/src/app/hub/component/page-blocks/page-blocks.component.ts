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

import { Component, Input } from "@angular/core";
import { NgFor, NgIf, NgSwitch, NgSwitchCase, NgSwitchDefault } from "@angular/common";
import { EntityType } from "../../service/hub.service";
import { PageBlocksConfig } from "./page-blocks.types";
import { ContentBlockComponent } from "./blocks/content-block.component";
import { StatsBlockComponent } from "./blocks/stats-block.component";
import { HtmlBlockComponent } from "./blocks/html-block.component";
import { ResourceListBlockComponent } from "./blocks/resource-list-block.component";
import { UnsupportedBlockComponent } from "./blocks/unsupported-block.component";

@Component({
  selector: "texera-page-blocks",
  template: `
    <div
      class="block-slot"
      *ngFor="let block of config.blocks">
      <ng-container [ngSwitch]="block.type">
        <texera-content-block
          *ngSwitchCase="'content'"
          [config]="$any(block).config"></texera-content-block>
        <texera-stats-block
          *ngSwitchCase="'stats'"
          [config]="$any(block).config"></texera-stats-block>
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
      :host {
        display: flex;
        flex-direction: column;
        align-items: center;
        width: 100%;
        padding: 0 133px;
        box-sizing: border-box;
      }
      .block-slot {
        width: 100%;
        max-width: 1400px;
      }
      .block-slot > * {
        display: block;
        width: 100%;
      }
    `,
  ],
  imports: [
    NgFor,
    NgIf,
    NgSwitch,
    NgSwitchCase,
    NgSwitchDefault,
    ContentBlockComponent,
    StatsBlockComponent,
    HtmlBlockComponent,
    ResourceListBlockComponent,
    UnsupportedBlockComponent,
  ],
})
export class PageBlocksComponent {
  @Input() config: PageBlocksConfig = { schemaVersion: 1, blocks: [] };
  @Input() currentUid: number | undefined;

  protected readonly EntityType = EntityType;

}
