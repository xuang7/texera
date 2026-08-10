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

/**
 * Typography for rendered Markdown, shared by every block that renders it.
 * ngx-markdown injects its HTML at runtime, so the markup never carries a
 * component scoping attribute and ::ng-deep is required to reach it.
 */
export const MARKDOWN_BLOCK_STYLES = `
  :host ::ng-deep markdown {
    display: block;
    font-size: 16px;
    line-height: 1.8;
    color: rgba(0, 0, 0, 0.75);
  }
  :host ::ng-deep markdown h1 {
    font-size: 40px;
    font-weight: bold;
    line-height: 1.2;
    margin: 0;
    color: var(--texera-page-heading-color, inherit);
  }
  :host ::ng-deep markdown h2 {
    font-size: 26px;
    font-weight: 600;
    margin: 20px 0 10px;
    color: var(--texera-page-heading-color, inherit);
  }
  :host ::ng-deep markdown h3 {
    font-size: 18px;
    font-weight: 600;
    margin: 16px 0 8px;
  }
  :host ::ng-deep markdown p {
    margin: 0 0 12px;
  }
  :host ::ng-deep markdown ul,
  :host ::ng-deep markdown ol {
    margin: 0 0 12px;
    padding-left: 24px;
  }
  :host ::ng-deep markdown li {
    margin-bottom: 6px;
  }
  :host ::ng-deep markdown a {
    color: var(--texera-page-accent, #1890ff);
  }
  :host ::ng-deep markdown blockquote {
    margin: 0 0 12px;
    padding: 8px 16px;
    border-left: 3px solid var(--texera-page-accent, #d9d9d9);
    background: rgba(0, 0, 0, 0.02);
    color: rgba(0, 0, 0, 0.65);
  }
  :host ::ng-deep markdown code {
    background: rgba(0, 0, 0, 0.05);
    padding: 1px 5px;
    border-radius: 3px;
    font-size: 90%;
  }
`;
