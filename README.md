# MiniMaxh3提示词生成 (dsh-h3-prompt-generator)

A visual-console DeepSeek Harness plugin. The console is named
**MiniMaxh3提示词生成**, and the package id is `dsh-h3-prompt-generator`.

| Half | File | What it does |
|---|---|---|
| Host | `index.js` | Registers one model-facing tool, `hello_demo`. |
| Client | `client.js` | Sidebar panel entry, console page shell, composer pill. |
| Bundle | `cordis.patch.yml` | Inserts the plugin row into the profile. |
| Display | `locale/*.json`, `icon.svg` | Title, description, and icon in **Plugins**. |

## Where it appears

- **Left sidebar panel list**: an icon button in the same column as the plugin
  market, Plugins, Schedules, and studio panels. Its list id is `hello-console`,
  which is also the central panel key, so the sidebar button selects this page.
  The row label and the page title follow the plugin locale: 中文
  「MiniMaxh3提示词生成」, English "MiniMax H3 prompt generator".
- **Composer pill**: a small pill under the message composer opens the same page.

## The console page

The page has a **generation-mode selector** covering the five official H3 modes.
Each mode's **usage guide** (summary line plus four sections — when to use it,
prompt structure, writing rules, common mistakes) is collapsed by default: the
**使用说明 / Usage guide** disclosure expands it, and picking another mode folds
it again. Below the selector sits the **剧情 / Story** input, a textarea for the
subject, scene, and events, with a live character count. **生成提示词 / Generate
prompt** assembles a draft in the selected mode's official structure and shows it
in a copyable block:

| Mode | Draft skeleton |
|---|---|
| `T2VA` | three fields, story becomes `[Shot 1] …` |
| `I2VA` | official first-line instruction + three fields |
| `FL2VA` | two-frame alignment line + three fields |
| `L2VA` | last-frame alignment line + three fields |
| `Ref2VA` | six sections, story under `detailed_description` |

Unknown timing keeps the guide's `S.SS` notation, and sound or reference fields
stay empty for the user to fill; the hint above the draft says so.

The story section's top-right **自动补全 / Auto-complete** switch starts off. It
stays disabled until the story has text, then renders semi-transparent (lighter
when off, stronger with a filled dot when on) and can be toggled; clearing the
story turns it back off.

### Bilingual output

The completion prompt asks the model for two sections separated by the literal
markers `===ZH===` and `===EN===`; the Host splits them and returns
`{ prompt, promptEn, promptZh }`. The page then shows **中文提示词** and
**英文提示词** side by side, each with its own Copy button. A local draft fills
only the Chinese box and leaves the English box with a hint to turn on
Auto-complete. History entries keep both strings (`prompt`, `promptZh`) and
expand to the same two boxes.
The split is language-aware: if a model swaps the marker contents or reverses
their order, the Host measures the CJK ratio of each part and assigns it to the
box matching its actual language; a single unlabelled part lands in the box for
its own language instead of always falling back to English.

## Auto-complete (GLM-4.7-Flash)

Two completion sources are available; the **使用 DSH 模型 / Use the DSH model**
switch (on by default) sends the story to DeepSeek Harness's own current default
model through `ctx.llm.stream`, so no key is needed and the request uses the
account DSH is already signed in with. Turning that switch off reveals the
Zhipu path described below.

### Portability

Nothing machine-specific is hardcoded. At request time the plugin reads this
machine's `agentDefaultModel.currentSelection()`; when that provider is not
live, it lists the registered providers, prefers one whose id contains
`deepseek`, and picks the selection's model when that provider advertises it,
otherwise the provider's first model. `GET /hello-example/complete` returns the
resolved route, and the page shows it under the API row
(`将使用本机 DSH 模型 · <provider> / <model>`), so a fresh install on another
computer uses that computer's DeepSeek sign-in with no setup. If no route
resolves, the page says so and asks for the Zhipu key.

`llm` and `agentDefaultModel` are optional: they are read through `ctx.get`, so
the bundle still loads on a Host composition without them (the page then shows
“no DSH model” and the Zhipu key path keeps working). Only `tools` and
`webServer` are required.

With the DSH source on, **自动补全** only needs a story; with it off, the switch
needs the API key below. If the Host has no default model selected, the page
reports `DSH 当前没有可用模型…` and asks you to fall back to the key.

The story input has an **API Key** field below it. The key is remembered in the
browser's local storage (a 清除 / Clear button removes it) and sent with each
completion request; the page never writes it to the profile. **自动补全 stays
disabled until both the story and a usable source (DSH model or key) are present** — the switch reads
“unavailable” whenever the key field is empty, even with a story typed.

With the switch off, **生成提示词** builds the local structural draft described
above. With it on, the page posts `{ mode, story, apiKey }` to the plugin's Host route
`/hello-example/complete`, which asks Zhipu **GLM-4.7-Flash** (free tier) to
rewrite the story into the selected mode's official structure and returns the
text; the draft block shows the result and the Copy button still works.

While the request is running, a progress indicator appears to the right of the
button: an indeterminate bar plus elapsed seconds (`生成中 3.4s`). It disappears
when the draft arrives or the call fails.

## Prompt history

Every successful draft — local or model-generated — is appended below the story
card as **历史记录 / History**. The list shows the mode, a one-line story
preview, and the local time; clicking a row expands the full prompt with a Copy
and a Delete action, and the counter shows how many entries are stored.
Deleting asks first: a confirmation box warns that the entry is removed from
`history.json` permanently and cannot be recovered, then offers Cancel or the
red “Delete permanently” action.

The Host keeps them in `history.json` **in the plugin's own directory**
(`D:\Ddeepseek插件\plugins\dsh-hello-example\history.json` here), newest first,
capped at 100 entries, written through a temporary file and renamed so a crash
cannot leave a torn file. Routes:

| Request | Effect |
|---|---|
| `GET /hello-example/history` | `{ entries, file }` |
| `POST /hello-example/history` `{ action: 'add', mode, story, prompt, source }` | appends and returns the new list |
| `POST /hello-example/history` `{ action: 'delete', id }` | removes one entry and returns the list |

The route takes the key from, in this order:

1. the request's `apiKey` (the field on the page);
2. `config.apiKey` in the patch row for `dsh-h3-prompt-generator`;
3. `GLM_API_KEY`;
4. `ZHIPU_API_KEY`.

Without a key the page shows a clear error instead of a silent failure. The
route also accepts `baseUrl` and `model` overrides in the row config; defaults
are `https://open.bigmodel.cn/api/paas/v4/chat/completions` and
`glm-4.7-flash`.

Failure messages carry the upstream status, Zhipu error code, and Zhipu's own
message, e.g. `智谱接口返回错误 (429 1302): 当前并发数过高`. Each rejection is
also written to the Host log as `[dsh-h3-prompt-generator] upstream rejected…`.
Requests allow `max_tokens: 4096` because GLM-4.7 spends part of the budget on
its thinking pass.

The route is registered with `auth: 'anonymous'` so the local page can call it
without cookie plumbing; any local process can reach it, and it only forwards
to the configured key. Switch it to `'required'` in `index.js` once you confirm
your browser session carries the owner cookie.

Mode and guide state are page state only; nothing is persisted.

| Mode | What the mode means |
|---|---|
| `T2VA` | Text only; builds the complete audiovisual timeline. |
| `I2VA` | First frame is 0.00 s (`<Picture 1>`); the scene develops forward. |
| `FL2VA` | First and last frames; describe the continuous path between them. |
| `L2VA` | Last frame only; infer the earlier state and converge on the frame. |
| `Ref2VA` | Full reference: six sections with `<Subject N>` / `<Picture N>` / `<Video N>` / `<Audio N>`. |
| `作者自用模板` / Author template | The author-curated official template copied from `template/h3-prompt-template.md`. |

Guide text lives in `GUIDES` in `client.js`, one entry per mode and language, so
adding a mode or editing its explanation does not touch the layout code.

### Author template mode

The sixth mode, **作者自用模板 / Author template**, follows the compiled template
shipped in `template/h3-prompt-template.md`. Its rules: base three-field skeleton
by default, the six-section full-reference skeleton when the story explicitly
supplies reference assets, a fixed alignment first line when first/last frames
are named, the whole prompt under 7000 characters, and no negative lists
(cfg = 1 has no negative branch). The source document stays in the plugin folder
so it can be edited; the mode's rules live in `MODE_RULES.author` in `index.js`.

`返回会话 / Back to conversation` in the header returns to the Conversation
panel (`ctx.layout.selectPanel(null)`).

## Use the tool

Ask the model to call `hello_demo`, for example "call hello_demo with name DSH".
The tool replies with a greeting and an ISO timestamp.

## What to change first

- **Page content:** add sections inside `Console` in `client.js`; the surrounding
  page shell, styles, sidebar entry, and pill stay as they are.
- **A new tool:** copy the `HELLO_TOOL` object in `index.js`. `parameters` and
  `output.schema` use the supported JSON Schema subset (`type`, `properties`,
  `required`, `additionalProperties`, `items`, `enum`, `const`, `oneOf`).
  `execute` must resolve to the value `output.schema` declares.
- **The sidebar row:** `sidebar.panellist` holds the global panel icons and the
  owning sidebar draws the button. The registered `id` must equal the `main`
  slot key so the button addresses your page; `order` places it in the column.
- **Console text:** edit `DICT.zh` / `DICT.en` in `client.js`; the labels in
  `locale/zh.json` / `locale/en.json` are metadata for the **Plugins** page only.

## Properties

- No network access, no subprocesses, no stored state, no configuration rows.
- Uses host theme tokens (`--dsw-alias-*`) and the host locale service, so it
  follows the user's language and light/dark theme.
- Package name, client module id, and patch row id are all `dsh-h3-prompt-generator`;
  the main panel key and sidebar list id are both `hello-console`.
