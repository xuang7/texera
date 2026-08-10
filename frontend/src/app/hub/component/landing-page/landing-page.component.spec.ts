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

import { ComponentFixture, TestBed } from "@angular/core/testing";
import { RouterTestingModule } from "@angular/router/testing";
import { of, throwError } from "rxjs";
import { vi } from "vitest";

import { DEFAULT_LANDING_PAGE_CONFIG, LandingPageComponent } from "./landing-page.component";
import { UserService } from "../../../common/service/user/user.service";
import { StubUserService } from "../../../common/service/user/stub-user.service";
import { AdminSettingsService } from "../../../dashboard/service/admin/settings/admin-settings.service";

describe("LandingPageComponent", () => {
  let fixture: ComponentFixture<LandingPageComponent>;
  let component: LandingPageComponent;
  let settings: { getPublicSetting: ReturnType<typeof vi.fn>; updateSetting: ReturnType<typeof vi.fn> };

  const configure = async () => {
    await TestBed.configureTestingModule({
      imports: [LandingPageComponent, RouterTestingModule],
      providers: [
        { provide: UserService, useClass: StubUserService },
        { provide: AdminSettingsService, useValue: settings },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(LandingPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  beforeEach(() => {
    settings = {
      getPublicSetting: vi.fn().mockReturnValue(of(null)),
      updateSetting: vi.fn().mockReturnValue(of(void 0)),
    };
  });

  it("renders the shipped layout when no configuration is stored", async () => {
    await configure();
    expect(component.config).toEqual(DEFAULT_LANDING_PAGE_CONFIG);
  });

  it("renders a stored configuration", async () => {
    const stored = { schemaVersion: 1, blocks: [{ type: "content", config: { markdown: "# Project A" } }] };
    settings.getPublicSetting.mockReturnValue(of(JSON.stringify(stored)));
    await configure();
    expect(component.config.blocks).toHaveLength(1);
    expect(component.config.blocks[0].type).toBe("content");
  });

  it("falls back to the shipped layout when the stored value cannot be parsed", async () => {
    settings.getPublicSetting.mockReturnValue(of("not json"));
    await configure();
    expect(component.config).toEqual(DEFAULT_LANDING_PAGE_CONFIG);
  });

  it("falls back to the shipped layout when the settings request fails", async () => {
    settings.getPublicSetting.mockReturnValue(throwError(() => new Error("offline")));
    await configure();
    expect(component.config).toEqual(DEFAULT_LANDING_PAGE_CONFIG);
  });

  it("keeps an unknown block as a placeholder rather than dropping the page", async () => {
    const stored = { schemaVersion: 1, blocks: [{ type: "no-such-block", config: {} }] };
    settings.getPublicSetting.mockReturnValue(of(JSON.stringify(stored)));
    await configure();
    expect(component.config.blocks[0].type).toBe("unsupported");
  });

  it("hides the editor from visitors who are not administrators", async () => {
    await configure();
    expect(component.canEdit).toBe(false);
  });

  it("stores the current configuration when saving", async () => {
    await configure();
    component.onSaveRequested();
    expect(settings.updateSetting).toHaveBeenCalledWith("landing_page_blocks", JSON.stringify(component.config));
  });
});
