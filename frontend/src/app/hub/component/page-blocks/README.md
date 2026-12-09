# Page blocks (prototype)

Configurable landing and about pages. This branch is a working prototype kept for reference, not a proposed change.

## Idea

A page is a JSON document: an ordered list of typed blocks. The frontend renders each block with a component the application owns, so a deployment customises its pages by editing configuration instead of patching templates in a fork.

```json
{
  "schemaVersion": 1,
  "blocks": [
    { "type": "content", "config": { "markdown": "# Texera Hub" } },
    {
      "type": "stats",
      "config": {
        "template": "Access {workflows} and {datasets} provided by our community.",
        "counters": [
          { "key": "workflows", "entity": "workflow", "label": "workflows" },
          { "key": "datasets", "entity": "dataset", "label": "datasets" }
        ]
      }
    },
    { "type": "workflow-list", "config": { "title": "Top Loved Workflows", "source": "top-loved" } },
    { "type": "dataset-list", "config": { "title": "Featured Datasets", "source": "ids", "ids": [3, 7] } }
  ]
}
```

## Block types

| Type | Config | Notes |
| --- | --- | --- |
| `content` | `markdown` | Markdown text. |
| `stats` | `template`, `counters` | A sentence with `{key}` placeholders replaced by live workflow or dataset counts. |
| `workflow-list`, `dataset-list` | `title`, `source`, `ids?`, `limit?`, `description?` | `source` is `top-loved`, `top-cloned`, or `ids`. Lists go through the existing search APIs, so permission filtering is unchanged. |
| `html` | `html`, `height?`, `allowScripts?` | Markup supplied by the deployment, rendered in a sandboxed iframe without `allow-same-origin`. It cannot reach the application's DOM, cookies, or tokens, even with scripts enabled. |

A block that is unknown or fails validation renders as a placeholder instead of breaking the page. A document that cannot be parsed falls back to the built-in layout.

Images can be declared once under a top-level `assets` map and referenced from HTML as `{{asset:name}}`.

## Where the configuration lives

Two site settings hold the documents: `landing_page_blocks` and `about_page_blocks` (declared under `gui.pages` in `default.conf`, overridable with `GUI_PAGES_LANDING_PAGE_BLOCKS` and `GUI_PAGES_ABOUT_PAGE_BLOCKS`). An empty value means "use the layout shipped with the application", which reproduces the current pages.

## Editing

Admin Settings has a Pages card with an "Edit page" button for each page. It opens the page with `?edit=1`, which shows a JSON editor with live preview, save, and reset. The flag is only honoured for administrators.

## Server-side checks

Because these values are served to anonymous visitors, `PageConfigValidator` checks every write: valid JSON, an integer `schemaVersion`, a `blocks` array of at most 50 entries, known block types only, and a 64 KB size limit.

## Code map

- `frontend/src/app/hub/component/page-blocks/`: types and parser, the container, one component per block type, and the editor
- `frontend/src/app/hub/component/landing-page/`, `about/`: both pages render from configuration; the about page keeps its sign-in form as a fixed region
- `config-service/.../PageConfigValidator.scala`, `ConfigResource.scala`: write-time validation

## Known gaps

- The server-side allowlist does not include `html`, so a document containing an `html` block previews in the editor but is rejected on save.
- Images are inlined as data URIs until an asset endpoint exists, which the 64 KB limit makes tight.
- The branch is based on `main` from August 2026 and conflicts with current `main` in the landing and about components.
