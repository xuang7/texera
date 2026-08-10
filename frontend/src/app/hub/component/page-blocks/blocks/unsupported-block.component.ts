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

@Component({
  selector: "texera-unsupported-block",
  template: `
    <div class="unsupported-block">
      <span>Unsupported block "{{ originalType }}": {{ reason }}</span>
    </div>
  `,
  styles: [
    `
      .unsupported-block {
        max-width: 1400px;
        width: 100%;
        margin: 12px 0;
        padding: 16px;
        border: 1px dashed #d9d9d9;
        border-radius: 8px;
        color: #999;
        font-size: 13px;
      }
    `,
  ],
})
export class UnsupportedBlockComponent {
  @Input() originalType = "?";
  @Input() reason = "";
}
