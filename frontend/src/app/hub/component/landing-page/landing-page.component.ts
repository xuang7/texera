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

import { Component, OnInit } from "@angular/core";
import { NgIf } from "@angular/common";
import { of } from "rxjs";
import { HttpErrorResponse } from "@angular/common/http";
import { catchError } from "rxjs/operators";
import { UntilDestroy, untilDestroyed } from "@ngneat/until-destroy";
import { NzButtonModule } from "ng-zorro-antd/button";
import { NzDrawerModule } from "ng-zorro-antd/drawer";
import { ActivatedRoute } from "@angular/router";
import { UserService } from "../../../common/service/user/user.service";
import { AdminSettingsService } from "../../../dashboard/service/admin/settings/admin-settings.service";
import { PageBlocksComponent } from "../page-blocks/page-blocks.component";
import { PageBlocksEditorComponent } from "../page-blocks/page-blocks-editor.component";
import { PageBlocksConfig, parsePageBlocksConfig } from "../page-blocks/page-blocks.types";

export const LANDING_PAGE_BLOCKS_SETTING_KEY = "landing_page_blocks";

export const DEFAULT_LANDING_PAGE_CONFIG: PageBlocksConfig = {
  schemaVersion: 1,
  blocks: [
    { type: "content", config: { markdown: "# Texera Hub" }, layout: { spaceTop: "sm" } },
    {
      type: "stats",
      config: {
        template:
          "Join our community to explore public workflows, collaborate with others, and enhance your data analytics capabilities. Access {workflows} and {datasets} provided by Texera and our community.",
        counters: [
          { key: "workflows", entity: "workflow", label: "workflows" },
          { key: "datasets", entity: "dataset", label: "datasets" },
        ],
        align: "left",
        emphasis: "muted",
      },
    },
    { type: "workflow-list", config: { title: "Top Loved Workflows", source: "top-loved" } },
    { type: "workflow-list", config: { title: "Top Cloned Workflows", source: "top-cloned" } },
    { type: "dataset-list", config: { title: "Top Loved Datasets", source: "top-loved" } },
  ],
};

function cloneConfig(config: PageBlocksConfig): PageBlocksConfig {
  return JSON.parse(JSON.stringify(config)) as PageBlocksConfig;
}

@UntilDestroy()
@Component({
  selector: "texera-landing-page",
  templateUrl: "./landing-page.component.html",
  styleUrls: ["./landing-page.component.scss"],
  imports: [NgIf, NzButtonModule, NzDrawerModule, PageBlocksComponent, PageBlocksEditorComponent],
})
export class LandingPageComponent implements OnInit {
  public currentUid = this.userService.getCurrentUser()?.uid;
  public config: PageBlocksConfig = cloneConfig(DEFAULT_LANDING_PAGE_CONFIG);
  // Editing is entered from Admin Settings, which routes here with ?edit=1.
  // The flag is only honoured for administrators.
  public canEdit = false;
  public editorVisible = false;
  public saving = false;
  public saveMessage = "";

  constructor(
    private userService: UserService,
    private adminSettingsService: AdminSettingsService,
    private route: ActivatedRoute
  ) {
    this.userService
      .userChanged()
      .pipe(untilDestroyed(this))
      .subscribe(() => {
        this.currentUid = this.userService.getCurrentUser()?.uid;
      });
  }

  ngOnInit(): void {
    this.route.queryParamMap.pipe(untilDestroyed(this)).subscribe(params => {
      this.canEdit = params.get("edit") === "1" && this.userService.isAdmin();
      this.editorVisible = this.canEdit;
    });

    this.adminSettingsService
      .getPublicSetting(LANDING_PAGE_BLOCKS_SETTING_KEY)
      .pipe(
        catchError(() => of(null)),
        untilDestroyed(this)
      )
      .subscribe(value => {
        if (!value) {
          return;
        }
        const parsed = parsePageBlocksConfig(value);
        if (parsed) {
          this.config = parsed;
        }
      });
  }

  onConfigReplaced(config: PageBlocksConfig): void {
    this.config = config;
  }

  onResetRequested(): void {
    this.config = cloneConfig(DEFAULT_LANDING_PAGE_CONFIG);
  }

  onSaveRequested(): void {
    this.saving = true;
    this.saveMessage = "";
    this.adminSettingsService
      .updateSetting(LANDING_PAGE_BLOCKS_SETTING_KEY, JSON.stringify(this.config))
      .pipe(untilDestroyed(this))
      .subscribe({
        next: () => {
          this.saving = false;
          this.saveMessage = "Saved. Every visitor now sees this page.";
        },
        error: (err: unknown) => {
          this.saving = false;
          this.saveMessage = `Could not save: ${err instanceof HttpErrorResponse ? err.status + " " + err.statusText : String(err)}`;
        },
      });
  }
}
