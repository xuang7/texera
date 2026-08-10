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
import { UntilDestroy, untilDestroyed } from "@ngneat/until-destroy";
import { UserService } from "src/app/common/service/user/user.service";
import { BehaviorSubject, of } from "rxjs";
import { catchError } from "rxjs/operators";
import { GuiConfigService } from "../../../common/service/gui-config.service";
import { NgIf, AsyncPipe } from "@angular/common";
import { ActivatedRoute } from "@angular/router";
import { LocalLoginComponent } from "./local-login/local-login.component";
import { AdminSettingsService } from "../../../dashboard/service/admin/settings/admin-settings.service";
import { PageBlocksComponent } from "../page-blocks/page-blocks.component";
import { PageBlocksConfig, parsePageBlocksConfig } from "../page-blocks/page-blocks.types";

export const ABOUT_PAGE_BLOCKS_SETTING_KEY = "about_page_blocks";

export const DEFAULT_ABOUT_PAGE_CONFIG: PageBlocksConfig = {
  schemaVersion: 1,
  blocks: [
    {
      type: "content",
      config: {
        markdown: [
          "# About Texera",
          "",
          "Apache Texera (Incubating) is an open-source platform for human-AI collaborative data science using visual workflows. It enables analysts to construct, execute, and refine data analysis tasks through an intuitive GUI, assisted by AI agents that understand natural-language instructions.",
          "",
          "## The platform has the following key features:",
          "",
          "- Natural-language data science through AI agents",
          "- Intuitive GUI-based workflows for data science",
          "- Real-time collaboration for workflow editing and execution",
          "- Parallel backend engine for scalable big-data processing",
          "- Language-agnostic workflow runtime, native support for Python and Java",
          "- Separation of compute and storage for flexible cloud deployment",
          "- Runtime debugging and interactive workflow execution",
          "",
          "![workflow gui screenshot](assets/workflow_gui.png)",
          "",
          "## Learn More",
          "",
          "The [source code](https://github.com/apache/texera) of the platform is available on GitHub.",
        ].join("\n"),
      },
    },
  ],
};

@UntilDestroy()
@Component({
  selector: "texera-about",
  templateUrl: "./about.component.html",
  styleUrls: ["./about.component.scss"],
  imports: [NgIf, LocalLoginComponent, AsyncPipe, PageBlocksComponent],
})
export class AboutComponent implements OnInit {
  isLogin$ = new BehaviorSubject<boolean>(false); // control the visibility of the local login component
  config$: PageBlocksConfig = DEFAULT_ABOUT_PAGE_CONFIG;
  canEdit = false;

  constructor(
    private userService: UserService,
    protected config: GuiConfigService,
    private adminSettingsService: AdminSettingsService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.route.queryParamMap.pipe(untilDestroyed(this)).subscribe(params => {
      this.canEdit = params.get("edit") === "1" && this.userService.isAdmin();
    });
    this.isLogin$.next(this.userService.isLogin());
    // Subscribe to user changes
    this.userService
      .userChanged()
      .pipe(untilDestroyed(this))
      .subscribe(user => {
        this.isLogin$.next(user !== undefined);
      });

    this.adminSettingsService
      .getPublicSetting(ABOUT_PAGE_BLOCKS_SETTING_KEY)
      .pipe(
        catchError(() => of(null)),
        untilDestroyed(this)
      )
      .subscribe(value => {
        const parsed = value ? parsePageBlocksConfig(value) : null;
        if (parsed) {
          this.config$ = parsed;
        }
      });
  }
}
