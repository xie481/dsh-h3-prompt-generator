/**
 * Host half of the hello example plugin.
 *
 * It registers one model-facing tool and one local HTTP route the plugin's
 * console page uses for prompt completion. The route calls Zhipu
 * GLM-4.7-Flash (free tier) with the key from the environment, so the browser
 * never holds a credential.
 */

import { randomUUID } from 'node:crypto'
import { readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Directory this bundle is installed in; history lives beside it. */
const PLUGIN_DIR = dirname(fileURLToPath(import.meta.url))
const HISTORY_FILE = join(PLUGIN_DIR, 'history.json')
const HISTORY_LIMIT = 100

/** Services this plugin cannot work without. */
export const inject = ['tools', 'webServer']

/** Model endpoint used by the completion route; override through config. */
const DEFAULTS = {
  baseUrl: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
  model: 'glm-4.7-flash',
  timeoutMs: 60000,
}

/** Modes the console page may send. */
const MODES = ['t2va', 'i2va', 'fl2va', 'l2va', 'ref2va', 'author']

/** Shared writing rules from the official H3 prompt guides. */
const SHARED_RULES = [
  'Produce two versions of the same prompt: the EN section body is English, the ZH section body is Chinese; keep dialogue, lyrics, and on-screen text in their original language in both.',
  'Shot 1 has no timestamp. Later shots start with [Shot N] At MM:SS.mmm using strictly increasing times inside the requested duration.',
  'Describe camera motion inside the sentence: motion type + amplitude + speed, e.g. "The camera pushes in with small amplitude at slow speed toward ...".',
  'Speakers use (S1), (S2); put only the language tag and the exact words inside <d>[English] ...</d>. Use <scenetrans> for dialogue crossing a cut and <cutoff> for speech truncated by the ending.',
  'Write visible on-screen text in double quotes exactly as it should appear.',
  'overall_soundscape: 1-4 sentences of ambience, physical action sounds, and non-verbal human sounds; do not repeat dialogue.',
  'non_diegetic_music: 1-3 sentences about audience-only score (instrumentation, tempo, dynamics); use N/A only when there is truly no music.',
  'Do not invent reference assets the user did not mention.',
].join('\n')

/** Mode-specific structural instructions. */
const MODE_RULES = {
  t2va: [
    'Mode T2VA (text to audio-video): no keyframe instruction line.',
    'Output exactly three fields:',
    'integrated_multimodal_description: [Shot 1] ...',
    'overall_soundscape: ...',
    'non_diegetic_music: ...',
  ].join('\n'),
  i2va: [
    'Mode I2VA (first frame): the supplied picture is the real first frame at 0.00 seconds.',
    'Output the fixed first line, a blank line, then the three fields:',
    'For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.',
    '',
    'integrated_multimodal_description: [Shot 1] ...',
    'overall_soundscape: ...',
    'non_diegetic_music: ...',
    'Start Shot 1 by anchoring the frame (style, subject, composition), then develop forward and keep identity, clothing, props, and space consistent.',
  ].join('\n'),
  fl2va: [
    'Mode FL2VA (first and last frame): Picture 1 is 0.00 seconds, Picture 2 is the final moment.',
    'Output the alignment line with S.SS replaced by the real duration, a blank line, then the three fields:',
    'How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from [Shot N]) aligns with the S.SS-second mark of the target video.',
    '',
    'Describe the path between the frames: motion, pose change, object handling, composition, lighting. Prefer one shot.',
  ].join('\n'),
  l2va: [
    'Mode L2VA (last frame only): Picture 1 is the ending frame and belongs to the last shot.',
    'Output the alignment line with S.SS replaced by the real duration, a blank line, then the three fields:',
    'How the reference pictures align with the target video — <Picture 1> (from [Shot N]) aligns with the S.SS-second mark of the target video.',
    '',
    'Infer a plausible earlier state, then describe how the scene converges on the frame: hands, props, composition, lighting all match at the end.',
  ].join('\n'),
  ref2va: [
    'Mode Ref2VA (full reference): use six sections in this exact order, each starting on its own line:',
    'subject_definitions:',
    'summary:',
    'retention_analysis:',
    'detailed_description:',
    'overall_soundscape:',
    'non_diegetic_music:',
    'Define only the labels implied by the story (<Subject N>, <Picture N>, <Video N>, <Audio N>) and keep each label consistent across sections.',
    'summary begins with a bracketed task type such as [reference generation] or [video editing + audio reuse].',
    'retention_analysis uses fully_preserved / partially_preserved / attribute_transfer / weak_reference for visuals and fully_copy / partially_copy / reference / weak_reference for audio.',
    'detailed_description is 350-500 words and cites each label where it applies.',
  ].join('\n'),
  author: [
    'Mode author-template: follow the author-compiled MiniMax H3 template (template/h3-prompt-template.md).',
    'Default to the base three-field skeleton: integrated_multimodal_description, overall_soundscape, non_diegetic_music.',
    'If the story explicitly provides reference images, videos, or audio, use the six-section full-reference skeleton instead and label assets with <Subject N>, <Picture N>, <Video N>, <Audio N>.',
    'If the story explicitly names a first frame, or first and last frames, put the matching fixed alignment line first, then one blank line, then the fields.',
    'Keep the whole prompt under 7000 characters; for the six-section form keep detailed_description around 350-500 English words.',
    'Never write negative lists such as "no people" or "avoid ...": cfg is 1 and there is no negative branch, so phrase everything positively.',
  ].join('\n'),
}

/**
 * Build the system instruction for one mode.
 * @param mode - one of MODES.
 * @returns system prompt text.
 */
function systemPromptFor(mode) {
  return [
    'You rewrite a user story into a MiniMax H3 video-generation prompt.',
    'Return only the final prompt text: no markdown fences, no headings, no explanations.',
    'Duration must suit 4-15 seconds; keep shot timestamps within it.',
    SHARED_RULES,
    MODE_RULES[mode],
    'Output format: exactly two sections, each marker on its own line and nothing before the first one:',
    '===ZH===',
    '<the full Chinese prompt>',
    '===EN===',
    '<the full English prompt>',
    'Both sections must use the same field names, shot numbering, and timestamps; only the language of the body text differs.',
  ].join('\n\n')
}

/**
 * Share of Chinese characters among all letters, used to tell the two
 * languages apart when a model ignores or swaps the section markers.
 * @param text - candidate text.
 * @returns 0..1 ratio.
 */
function cjkRatio(text) {
  const letters = text.match(/[\p{L}]/gu)
  if (!letters || letters.length === 0) return 0
  const cjk = text.match(/[\u3400-\u9fff]/g)
  return (cjk ? cjk.length : 0) / letters.length
}

/**
 * Split a bilingual completion into its Chinese and English parts. Markers are
 * only hints: the language of each part is checked, and swapped or missing
 * sections are placed by their actual language.
 * @param text - raw model output.
 * @returns { zh, en } with either side possibly empty.
 */
function splitBilingual(text) {
  const trimmed = text.trim()
  const zhMarker = trimmed.indexOf('===ZH===')
  const enMarker = trimmed.indexOf('===EN===')
  const ZH = '===ZH==='
  const EN = '===EN==='

  let zh = ''
  let en = ''
  if (zhMarker !== -1 && enMarker !== -1 && zhMarker < enMarker) {
    zh = trimmed.slice(zhMarker + ZH.length, enMarker).trim()
    en = trimmed.slice(enMarker + EN.length).trim()
  } else if (zhMarker !== -1 && enMarker !== -1) {
    en = trimmed.slice(enMarker + EN.length, zhMarker).trim()
    zh = trimmed.slice(zhMarker + ZH.length).trim()
  } else if (zhMarker !== -1) {
    zh = trimmed.slice(zhMarker + ZH.length).trim()
  } else if (enMarker !== -1) {
    en = trimmed.slice(enMarker + EN.length).trim()
  } else {
    if (cjkRatio(trimmed) >= 0.15) return { zh: trimmed, en: '' }
    return { zh: '', en: trimmed }
  }

  // A model may write English under ===ZH=== and Chinese under ===EN===.
  if (zh !== '' && en !== '' && cjkRatio(zh) < 0.08 && cjkRatio(en) >= 0.15) {
    return { zh: en, en: zh }
  }
  return { zh, en }
}

/** Write one JSON response on a node response object. */
function sendJson(res, status, body) {
  if (res.writableEnded || res.destroyed) return
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(JSON.stringify(body))
}

/** Read and parse a bounded JSON request body. */
async function readJson(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 65536) return { tooLarge: true }
    chunks.push(chunk)
  }
  return { value: JSON.parse(Buffer.concat(chunks).toString('utf8')) }
}

/** Read the history file; a missing or malformed file reads as empty. */
async function readHistory() {
  try {
    const raw = await readFile(HISTORY_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    if (parsed && Array.isArray(parsed.entries)) return parsed.entries
  } catch {
    /* first run or unreadable file */
  }
  return []
}

/** Write the history file through a temporary sibling to avoid torn files. */
async function writeHistory(entries) {
  const temporary = HISTORY_FILE + '.tmp'
  await writeFile(temporary, JSON.stringify({ version: 1, entries }, null, 2), 'utf8')
  await rename(temporary, HISTORY_FILE)
}

/** Normalise one submitted history entry, or undefined when it is unusable. */
function historyEntry(payload) {
  const prompt = typeof payload.prompt === 'string' ? payload.prompt.trim() : ''
  if (prompt === '') return undefined
  return {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    mode: MODES.includes(payload.mode) ? payload.mode : 't2va',
    story: (typeof payload.story === 'string' ? payload.story.trim() : '').slice(0, 500),
    source: ['dsh', 'glm', 'local'].includes(payload.source) ? payload.source : 'local',
    prompt: prompt.slice(0, 20000),
    promptZh: (typeof payload.promptZh === 'string' ? payload.promptZh.trim() : '').slice(0, 20000),
  }
}

/**
 * Build the history route: GET lists entries, POST adds (action "add") or
 * removes (action "delete") one. The file sits beside this bundle.
 * @returns a WebRoute handler.
 */
function historyHandler() {
  return async function history(req, res) {
    if (req.method === 'GET') {
      sendJson(res, 200, { entries: await readHistory(), file: HISTORY_FILE })
      return
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'method-not-allowed' })
      return
    }

    let body
    try {
      body = await readJson(req)
    } catch {
      sendJson(res, 400, { error: 'invalid-json' })
      return
    }
    if (body.tooLarge) {
      sendJson(res, 413, { error: 'payload-too-large' })
      return
    }

    const payload = body.value || {}
    try {
      const entries = await readHistory()
      if (payload.action === 'add') {
        const entry = historyEntry(payload)
        if (!entry) {
          sendJson(res, 400, { error: 'invalid-entry' })
          return
        }
        const next = [entry, ...entries].slice(0, HISTORY_LIMIT)
        await writeHistory(next)
        sendJson(res, 200, { entries: next, file: HISTORY_FILE })
        return
      }
      if (payload.action === 'delete') {
        const id = typeof payload.id === 'string' ? payload.id : ''
        if (id === '') {
          sendJson(res, 400, { error: 'invalid-id' })
          return
        }
        const next = entries.filter(entry => entry && entry.id !== id)
        await writeHistory(next)
        sendJson(res, 200, { entries: next, file: HISTORY_FILE })
        return
      }
      sendJson(res, 400, { error: 'invalid-action' })
    } catch (error) {
      sendJson(res, 500, {
        error: 'history-failed',
        message: error instanceof Error ? error.message.slice(0, 200) : 'write failed',
      })
    }
  }
}

/**
 * Ask GLM to rewrite one story into the mode's official H3 structure.
 * @param mode - one of MODES.
 * @param story - user story text.
 * @param key - API key supplied by the caller or the environment.
 * @param config - plugin row config (baseUrl, model).
 * @returns { status, body } for the HTTP response.
 */
async function completePrompt(mode, story, key, config) {
  const baseUrl = (config && typeof config.baseUrl === 'string' && config.baseUrl) || DEFAULTS.baseUrl
  const model = (config && typeof config.model === 'string' && config.model) || DEFAULTS.model

  let upstream
  try {
    upstream = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + key,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPromptFor(mode) },
          { role: 'user', content: story },
        ],
          temperature: 0.4,
          max_tokens: 4096,
        stream: false,
      }),
      signal: AbortSignal.timeout(DEFAULTS.timeoutMs),
    })
  } catch {
    return { status: 502, body: { error: 'network' } }
  }

  if (!upstream.ok) {
    const raw = await upstream.text().catch(() => '')
    let upstreamCode = ''
    let upstreamMessage = ''
    try {
      const parsed = JSON.parse(raw)
      if (parsed && parsed.error) {
        upstreamCode = typeof parsed.error.code === 'string' ? parsed.error.code : String(parsed.error.code || '')
        upstreamMessage = typeof parsed.error.message === 'string' ? parsed.error.message : ''
      }
    } catch {
      upstreamMessage = raw.slice(0, 300)
    }
    console.error(
      '[dsh-h3-prompt-generator] upstream rejected the completion:',
      upstream.status,
      upstreamCode,
      upstreamMessage,
    )
    return {
      status: 502,
      body: {
        error: 'upstream',
        status: upstream.status,
        upstreamCode: upstreamCode.slice(0, 32),
        upstreamMessage: upstreamMessage.slice(0, 300),
      },
    }
  }

  const data = await upstream.json().catch(() => undefined)
  const text = data && data.choices && data.choices[0]
    && data.choices[0].message && data.choices[0].message.content
  if (typeof text !== 'string' || text.trim() === '') return { status: 502, body: { error: 'empty' } }
  const parts = splitBilingual(text)
  if (parts.zh === '' && parts.en === '') return { status: 502, body: { error: 'empty' } }
  return { status: 200, body: { prompt: parts.en || parts.zh, promptEn: parts.en, promptZh: parts.zh } }
}

/**
 * Resolve the model this machine's DeepSeek Harness should use: the current
 * default selection when its provider is live, otherwise the DeepSeek provider
 * (or the first registered provider) and its first advertised model. Both
 * services are optional so the plugin still loads on a Host without them.
 * @param ctx - plugin context.
 * @returns { llm, provider, model } or undefined when no route is usable.
 */
async function resolveDshModel(ctx) {
  const llm = ctx.get('llm')
  if (!llm || typeof llm.stream !== 'function') return undefined

  let selection
  try {
    const defaults = ctx.get('agentDefaultModel')
    selection = defaults && typeof defaults.currentSelection === 'function'
      ? defaults.currentSelection()
      : undefined
  } catch {
    selection = undefined
  }
  const selectedProvider = selection && typeof selection.provider === 'string' ? selection.provider : ''
  const selectedModel = selection && typeof selection.model === 'string' ? selection.model : ''

  let providers = []
  try {
    providers = llm.listProviders().map(entry => entry.id)
  } catch {
    providers = []
  }
  if (selectedProvider !== '' && selectedModel !== ''
    && (providers.length === 0 || providers.includes(selectedProvider))) {
    return { llm, provider: selectedProvider, model: selectedModel }
  }

  const provider = providers.find(id => /deepseek/i.test(id)) || providers[0]
  if (!provider) return undefined
  try {
    const models = await llm.listModels(provider)
    const preferred = models.find(entry => entry.id === selectedModel)
    const model = (preferred || models[0])?.id
    if (typeof model === 'string' && model !== '') return { llm, provider, model }
  } catch {
    /* provider catalog unavailable */
  }
  return undefined
}

/**
 * Ask the Host's own model (this machine's DeepSeek credential and default
 * model) to rewrite the story. No separate API key is involved.
 * @param ctx - plugin context carrying `llm` and `agentDefaultModel`.
 * @param mode - one of MODES.
 * @param story - user story text.
 * @returns { status, body } for the HTTP response.
 */
async function completeWithDsh(ctx, mode, story) {
  const route = await resolveDshModel(ctx)
  if (!route) {
    return { status: 503, body: { error: 'dsh-unavailable' } }
  }
  const { llm, provider, model } = route

  let text = ''
  let failure
  try {
    for await (const chunk of llm.stream({
      provider,
      model,
      system: systemPromptFor(mode),
      messages: [{ role: 'user', content: [{ type: 'text', text: story }] }],
      temperature: 0.4,
      maxTokens: 4096,
    })) {
      if (chunk.type === 'text-delta') {
        text += chunk.text
      } else if (chunk.type === 'block-end' && chunk.block.type === 'text' && text === '') {
        text = chunk.block.text
      } else if (chunk.type === 'finish' && chunk.reason.kind === 'error') {
        failure = chunk.reason.failure
      }
    }
  } catch (error) {
    return {
      status: 502,
      body: { error: 'dsh-error', upstreamMessage: error instanceof Error ? error.message.slice(0, 300) : 'stream failed' },
    }
  }

  if (failure) {
    return {
      status: 502,
      body: {
        error: 'dsh-error',
        status: typeof failure.status === 'number' ? failure.status : 0,
        upstreamCode: typeof failure.code === 'string' ? failure.code : '',
        upstreamMessage: typeof failure.message === 'string' ? failure.message.slice(0, 300) : '',
      },
    }
  }
  if (text.trim() === '') return { status: 502, body: { error: 'empty' } }
  const parts = splitBilingual(text)
  if (parts.zh === '' && parts.en === '') return { status: 502, body: { error: 'empty' } }
  return {
    status: 200,
    body: { prompt: parts.en || parts.zh, promptEn: parts.en, promptZh: parts.zh, via: 'dsh', provider, model },
  }
}

/**
 * Build the local HTTP handler that completes a story into an H3 prompt.
 * A raw route handler is used because a resource route only serves GET/HEAD.
 * @param config - plugin row config.
 * @returns a WebRoute handler.
 */
function completeHandler(ctx, config) {
  return async function complete(req, res) {
    if (req.method === 'GET') {
      const route = await resolveDshModel(ctx)
      sendJson(res, 200, {
        dsh: route
          ? { available: true, provider: route.provider, model: route.model }
          : { available: false },
      })
      return
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'method-not-allowed' })
      return
    }

    let body
    try {
      body = await readJson(req)
    } catch {
      sendJson(res, 400, { error: 'invalid-json' })
      return
    }
    if (body.tooLarge) {
      sendJson(res, 413, { error: 'payload-too-large' })
      return
    }

    const payload = body.value || {}
    const mode = typeof payload.mode === 'string' ? payload.mode : ''
    const story = typeof payload.story === 'string' ? payload.story.trim() : ''
    const submittedKey = typeof payload.apiKey === 'string' ? payload.apiKey.trim() : ''
    const useDshModel = payload.useDshModel === true
    if (!MODES.includes(mode)) {
      sendJson(res, 400, { error: 'invalid-mode' })
      return
    }
    if (story === '' || story.length > 8000) {
      sendJson(res, 400, { error: 'invalid-story' })
      return
    }
    if (submittedKey.length > 512) {
      sendJson(res, 400, { error: 'invalid-api-key' })
      return
    }

    if (useDshModel) {
      const dshResult = await completeWithDsh(ctx, mode, story)
      sendJson(res, dshResult.status, dshResult.body)
      return
    }

    const key = submittedKey
      || (config && typeof config.apiKey === 'string' && config.apiKey)
      || process.env.GLM_API_KEY
      || process.env.ZHIPU_API_KEY
    if (!key) {
      sendJson(res, 503, { error: 'missing-api-key' })
      return
    }

    const result = await completePrompt(mode, story, key, config)
    sendJson(res, result.status, result.body)
  }
}

/** Tool schema, execution, and presentation in one registry-ready object. */
const HELLO_TOOL = {
  name: 'hello_demo',
  host: 'independent',
  description:
    'Greet a name and return the current time. This tool exists only to demonstrate that '
    + 'the dsh-h3-prompt-generator plugin is loaded; it reads no files and changes nothing.',
  parameters: {
    type: 'object',
    additionalProperties: false,
    properties: {
      name: {
        type: 'string',
        description: 'Who to greet. Omit or leave empty to greet the world.',
      },
    },
  },
  output: {
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['message', 'at'],
      properties: {
        message: { type: 'string', description: 'The rendered greeting.' },
        at: { type: 'string', description: 'ISO-8601 timestamp of the call.' },
      },
    },
    render(_args, value) {
      return [{ type: 'text', text: value.message }]
    },
  },
  presentCall(args) {
    return { card: 'generic', title: 'Say hello', kind: 'other', rawInput: args }
  },
  async execute(args) {
    const trimmed = typeof args.name === 'string' ? args.name.trim() : ''
    const name = trimmed === '' ? 'world' : trimmed
    return {
      message: `Hello, ${name}! This sentence came from the dsh-h3-prompt-generator plugin.`,
      at: new Date().toISOString(),
    }
  },
}

/**
 * Register the tool and the completion route as resources of this plugin's
 * scope, so unloading the plugin removes both.
 * @param ctx - plugin context carrying `tools` and `webServer`.
 * @param config - optional row config: apiKey, baseUrl, model.
 */
export function apply(ctx, config) {
  ctx.effect(() => ctx.tools.register(HELLO_TOOL))
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/hello-example/complete',
    auth: 'anonymous',
    handler: completeHandler(ctx, config),
  }))
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/hello-example/history',
    auth: 'anonymous',
    handler: historyHandler(),
  }))
}
