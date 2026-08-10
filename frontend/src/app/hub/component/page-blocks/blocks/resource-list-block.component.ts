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

import { Component, Input, OnInit } from "@angular/core";
import { NgIf } from "@angular/common";
import { of } from "rxjs";
import { catchError, switchMap } from "rxjs/operators";
import { UntilDestroy, untilDestroyed } from "@ngneat/until-destroy";
import { ActionType, EntityType, HubService } from "../../../service/hub.service";
import { SearchService } from "../../../../dashboard/service/user/search.service";
import { DashboardEntry } from "../../../../dashboard/type/dashboard-entry";
import { SearchFilterParameters } from "../../../../dashboard/type/search-filter-parameters";
import { SortMethod } from "../../../../dashboard/type/sort-method";
import { SearchResult } from "../../../../dashboard/type/search-result";
import { BrowseSectionComponent } from "../../browse-section/browse-section.component";
import { ResourceListBlockConfig } from "../page-blocks.types";

@UntilDestroy()
@Component({
  selector: "texera-resource-list-block",
  template: `
    <ng-container *ngIf="entities.length > 0">
      <h2 class="list-title">{{ config.title }}</h2>
      <p
        *ngIf="config.description"
        class="list-description">
        {{ config.description }}
      </p>
    </ng-container>
    <texera-browse-section
      [entities]="entities"
      sectionTitle=""
      [currentUid]="currentUid">
    </texera-browse-section>
  `,
  styles: [
    `
      .list-title {
        font-size: 24px;
        font-weight: 600;
        margin: 8px 0 4px;
        color: var(--texera-page-heading-color, inherit);
      }
      .list-description {
        color: grey;
        font-size: 13px;
        margin: 0 0 4px;
        max-width: 900px;
      }
    `,
  ],
  imports: [NgIf, BrowseSectionComponent],
})
export class ResourceListBlockComponent implements OnInit {
  @Input() config!: ResourceListBlockConfig;
  @Input() entityType!: EntityType;
  @Input() currentUid: number | undefined;

  entities: DashboardEntry[] = [];

  constructor(
    private hubService: HubService,
    private searchService: SearchService
  ) {}

  ngOnInit(): void {
    if (this.config.source === "ids") {
      this.loadByIds(this.config.ids ?? []);
      return;
    }
    const action = this.config.source === "top-cloned" ? ActionType.Clone : ActionType.Like;
    this.hubService
      .getTops(this.entityType, [action], this.currentUid, this.config.limit)
      .pipe(
        switchMap(topsMap =>
          this.searchService.extendSearchResultsWithHubActivityInfo(topsMap[action] || [], true, ["access"])
        ),
        catchError(() => of([] as DashboardEntry[])),
        untilDestroyed(this)
      )
      .subscribe(entries => (this.entities = entries));
  }

  private loadByIds(ids: number[]): void {
    if (ids.length === 0) {
      return;
    }
    const params: SearchFilterParameters = {
      createDateStart: null,
      createDateEnd: null,
      modifiedDateStart: null,
      modifiedDateEnd: null,
      owners: [],
      ids: ids.map(String),
      operators: [],
      projectIds: [],
    };
    this.searchService
      .search(
        [],
        params,
        0,
        ids.length,
        this.entityType === EntityType.Dataset ? "dataset" : "workflow",
        SortMethod.NameAsc,
        this.currentUid !== undefined,
        true
      )
      .pipe(
        catchError(() => of({ results: [], more: false } as SearchResult)),
        switchMap(result =>
          this.searchService.extendSearchResultsWithHubActivityInfo(result.results, true, ["access"])
        ),
        catchError(() => of([] as DashboardEntry[])),
        untilDestroyed(this)
      )
      .subscribe(entries => (this.entities = entries));
  }
}
