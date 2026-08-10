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

import { Component, DoCheck, Input, OnInit } from "@angular/core";
import { NgFor, NgIf } from "@angular/common";
import { Router } from "@angular/router";
import { UntilDestroy, untilDestroyed } from "@ngneat/until-destroy";
import { EntityType, HubService } from "../../../service/hub.service";
import { HUB_DATASET_RESULT, HUB_WORKFLOW_RESULT } from "../../../../app-routing.constant";
import { StatsBlockConfig, StatsCounter } from "../page-blocks.types";

interface Segment {
  text: string;
  counter?: StatsCounter;
}

@UntilDestroy()
@Component({
  selector: "texera-stats-block",
  template: `
    <p
      class="stats-block"
      [class.centered]="config.align !== 'left'"
      [class.muted]="config.emphasis === 'muted'">
      <ng-container *ngFor="let segment of segments">
        <a
          *ngIf="segment.counter; else plain"
          (click)="navigate(segment.counter!.entity)">
          {{ counts[segment.counter!.entity] }} {{ segment.counter!.label }}
        </a>
        <ng-template #plain>{{ segment.text }}</ng-template>
      </ng-container>
    </p>
  `,
  styles: [
    `
      .stats-block {
        width: 100%;
        font-size: 16px;
        margin: 4px 0 12px;
      }
      .stats-block.muted {
        max-width: 500px;
        color: grey;
        font-size: 13px;
        font-weight: 300;
        margin: 0 0 20px;
      }
      .stats-block.centered {
        text-align: center;
      }
      .stats-block a {
        color: var(--texera-page-accent, #1890ff);
        cursor: pointer;
      }
    `,
  ],
  imports: [NgFor, NgIf],
})
export class StatsBlockComponent implements OnInit, DoCheck {
  @Input() config!: StatsBlockConfig;

  segments: Segment[] = [];
  counts: Record<string, number> = { workflow: 0, dataset: 0 };

  private lastTemplate: string | null = null;
  private lastCounters: StatsCounter[] | null = null;

  constructor(
    private hubService: HubService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.hubService
      .getCount(EntityType.Workflow)
      .pipe(untilDestroyed(this))
      .subscribe(count => (this.counts["workflow"] = count));
    this.hubService
      .getCount(EntityType.Dataset)
      .pipe(untilDestroyed(this))
      .subscribe(count => (this.counts["dataset"] = count));
  }

  // The editor mutates template/counters in place, so re-parse whenever the
  // rendered signature changes rather than only on input identity change.
  ngDoCheck(): void {
    if (this.config.template === this.lastTemplate && this.config.counters === this.lastCounters) {
      return;
    }
    this.lastTemplate = this.config.template;
    this.lastCounters = this.config.counters;
    this.segments = this.parse();
  }

  private parse(): Segment[] {
    const byKey = new Map(this.config.counters.map(counter => [counter.key, counter]));
    return this.config.template
      .split(/(\{[a-zA-Z0-9_-]+\})/)
      .filter(part => part.length > 0)
      .map(part => {
        const key = part.startsWith("{") && part.endsWith("}") ? part.slice(1, -1) : null;
        const counter = key ? byKey.get(key) : undefined;
        return counter ? { text: part, counter } : { text: part };
      });
  }

  navigate(entity: "workflow" | "dataset"): void {
    this.router.navigate([entity === "dataset" ? HUB_DATASET_RESULT : HUB_WORKFLOW_RESULT]);
  }
}
