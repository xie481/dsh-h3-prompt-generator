/**
 * Client half of the hello example plugin.
 *
 * It contributes three surfaces:
 * - a console page in the central panel (`main`, key `hello-console`) with the
 *   H3 generation-mode selector and that mode's usage guide,
 * - a pill under the message composer that opens it,
 * - an icon in the left sidebar's panel list that also opens it.
 *
 * The browser module is a lazy factory registered under the package name;
 * React comes from the host module table.
 */
window.__ModuleLoader__.load({
  id: 'dsh-h3-prompt-generator',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Locale namespace owned by this plugin. */
    const NS = 'hello-example'
    /** Central panel key the sidebar and the pill dispatch. */
    const PANEL = 'hello-console'
    /** Registered Host tool, named in the page subtitle. */
    const TOOL_NAME = 'hello_demo'
    /** Browser storage key for the pasted API key. */
    const API_STORAGE = 'dsh-hello-example.glm-api-key'
    /** Browser storage key for the "use the DSH model" choice. */
    const DSH_STORAGE = 'dsh-hello-example.use-dsh'
    /** Official H3 generation modes, in guide order. */
    const MODES = ['t2va', 'i2va', 'fl2va', 'l2va', 'ref2va', 'author']

    /**
     * Per-mode usage guide. Each mode carries one summary line and sections of
     * short bullets; the wording follows the official H3 prompt guides.
     */
    const GUIDES = {
      t2va: {
        zh: {
          summary: '纯文本生成完整的视听时间轴，没有帧对齐指令。',
          sections: [
            { title: '什么时候用', items: [
              '没有参考图，只靠文字生成 4–15 秒带声音的视频：广告、剧情、概念片、社媒短片都适用。',
              '宽高比必须显式指定，文生视频不能选 adaptive。',
            ] },
            { title: '提示词结构', items: [
              '直接用三个核心字段，顺序固定：integrated_multimodal_description → overall_soundscape → non_diegetic_music。',
              '第一行不需要任何帧对齐指令，直接从 [Shot 1] 开始。',
            ] },
            { title: '写作要点', items: [
              '[Shot 1] 先交代整体风格与初始构图（如 Cinematic、live-action、2D-animated、3D CG、claymation），再写主体、场景、动作、反应、台词和同步音效。',
              '后续镜头写 [Shot 2] At 00:03.500, the camera cuts to…，时间戳严格递增且落在时长内；第一个镜头不带时间戳。',
              '切镜要带来新信息（主体、空间、状态、视角或时间至少变一项）；只想改景别或轻微角度时用运镜，不要切镜。',
              '运镜写成自然英文：运动类型 + 幅度 + 速度，例：The camera pushes in with small amplitude at slow speed toward the letter.。',
              '说话人用 (S1)(S2)，首次出现交代年龄、性别、音色、语速等；台词只把语言标签和原文放进 <d>[English] …</d>，一字不改。',
              '画外音写 says in an off-screen voiceover，并说明该角色嘴唇保持闭合；跨剪切用 <scenetrans>，被结尾截断用 <cutoff>。',
              '画面里真实可见的文字放英文双引号并原样照抄，不要翻译。',
            ] },
            { title: '声音与常见错误', items: [
              'overall_soundscape 用 1–4 句写环境声、动作声、非语言人声，不重复台词和有源音乐。',
              'non_diegetic_music 用 1–3 句写只有观众能听到的配乐，只写乐器、速度、节奏、强弱，不写情绪词；明确全静音时才写 N/A。',
              '常见错误：把台词翻译成英文再放进 <d>；把配乐写进 soundscape；用“电影感”“很美”这类抽象词代替可见细节。',
            ] },
          ],
        },
        en: {
          summary: 'Text only, building the complete audiovisual timeline with no keyframe instruction.',
          sections: [
            { title: 'When to use', items: [
              'No reference image: generate a 4–15 second video with audio from text alone.',
              'The aspect ratio is mandatory and cannot be adaptive in text-only mode.',
            ] },
            { title: 'Prompt structure', items: [
              'Use the three core fields in this order: integrated_multimodal_description → overall_soundscape → non_diegetic_music.',
              'No instruction line; start directly with [Shot 1].',
            ] },
            { title: 'Writing rules', items: [
              'Open [Shot 1] with the overall style and initial composition, then subjects, scene, action, reactions, dialogue, and synchronized sound.',
              'Later shots use [Shot 2] At 00:03.500, the camera cuts to…, with strictly increasing times inside the duration; the first shot has no timestamp.',
              'A cut must add new information; prefer camera motion when only framing or a slight angle changes.',
              'Write camera motion as natural English: type + amplitude + speed.',
              'Speakers use (S1)(S2); dialogue goes inside <d>[English] …</d> verbatim, with the language tag and original words only.',
              'Voiceover uses "says in an off-screen voiceover" plus closed lips; <scenetrans> across a cut, <cutoff> when truncated.',
              'Visible on-screen text goes in double quotes, copied verbatim without translation.',
            ] },
            { title: 'Sound and pitfalls', items: [
              'overall_soundscape: 1–4 sentences of ambience, physical action sounds, and non-verbal human sounds; do not repeat dialogue.',
              'non_diegetic_music: 1–3 sentences of audience-only score (instrumentation, tempo, dynamics, no mood adjectives); use N/A only for explicit silence.',
              'Pitfalls: translating dialogue, putting score into the soundscape, and replacing concrete detail with abstract words.',
            ] },
          ],
        },
      },
      i2va: {
        zh: {
          summary: '首帧图生视频：首帧就是 0.00 秒的 <Picture 1>，画面从它向前发展。',
          sections: [
            { title: '什么时候用', items: [
              '已有一张图，想让它动起来；这张图必须是目标视频真正的第一帧。',
              '宽高比由图片决定，接口侧恒为 adaptive。',
            ] },
            { title: '提示词结构', items: [
              '第一行固定写：For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.',
              '空一行后接三个核心字段：integrated_multimodal_description → overall_soundscape → non_diegetic_music。',
            ] },
            { title: '写作要点', items: [
              '[Shot 1] 先锚定图中的风格、主体、构图和场景要素，再写动作启动 → 连续发展 → 结果或反应。',
              '人物身份、服装、颜色、关键物体、空间关系必须与首帧保持一致。',
              '仍然按时间轴推进；需要切镜时照常写 [Shot N] At MM:SS.mmm。',
              '镜头运动写清楚幅度与速度，避免开场大幅运动破坏首帧信息。',
            ] },
            { title: '常见错误', items: [
              '不先交代首帧就直接写动作，模型容易漂移人物和场景。',
              '后续镜头里人物的衣服、发型、道具发生变化。',
              '把首帧当尾帧使用（那是 FL2VA / L2VA 的写法）。',
            ] },
          ],
        },
        en: {
          summary: 'First-frame image-to-video: <Picture 1> is 0.00 seconds and the scene develops forward from it.',
          sections: [
            { title: 'When to use', items: [
              'You have an image that must be the real first frame of the target video.',
              'Aspect ratio follows the image; the API side is always adaptive.',
            ] },
            { title: 'Prompt structure', items: [
              'First line: For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.',
              'Then a blank line and the three core fields.',
            ] },
            { title: 'Writing rules', items: [
              'Establish style, subject, composition, and scene anchors from the image, then action onset → continuous development → result.',
              'Keep identity, clothing, colors, props, and spatial relations consistent with the first frame.',
              'Stay on the timeline; use [Shot N] At MM:SS.mmm when a cut is needed.',
              'Keep opening camera motion modest so the first frame stays readable.',
            ] },
            { title: 'Pitfalls', items: [
              'Writing action without anchoring the frame first.',
              'Changing clothing, hair, or props across later shots.',
              'Treating the image as a last frame (that is FL2VA / L2VA).',
            ] },
          ],
        },
      },
      fl2va: {
        zh: {
          summary: '首尾帧：描述从首帧到尾帧的连续路径，通常用单镜头完成。',
          sections: [
            { title: '什么时候用', items: [
              '有首帧和尾帧两张图，需要画面从 A 连续过渡到 B。',
              '模型偏好单镜头插值，多镜头只在确实需要时使用。',
            ] },
            { title: '提示词结构', items: [
              '第一行写两帧对齐：Picture 1 (from Shot 1) 对应 0.00 秒，Picture 2 (from Shot N) 对应最后的 S.SS 秒（两位小数、等于成片时长）。',
              '空一行后接三个核心字段。',
            ] },
            { title: '写作要点', items: [
              '写“路径”而不是两段静态图：主体怎么动、姿态怎么变、物体怎么被操作、构图如何演化、场景与光线如何过渡。',
              '推荐结构：首帧状态 → 可观察的中间变化 → 差异逐步收窄 → 尾帧状态。',
              '最后一帧必须由最后一个 [Shot N] 在结尾到达。',
            ] },
            { title: '常见错误', items: [
              '只描述两张图，中间没有运动路径。',
              '时间戳与成片时长不一致，尾帧落不到最后一秒。',
              '无谓多切镜，打断连续插值。',
            ] },
          ],
        },
        en: {
          summary: 'First-and-last frame: describe the continuous path between the two frames, usually as one shot.',
          sections: [
            { title: 'When to use', items: [
              'Two images anchor the opening and the ending of one continuous move.',
              'The model prefers a single shot; use more shots only when necessary.',
            ] },
            { title: 'Prompt structure', items: [
              'First line aligns both frames: Picture 1 at 0.00 seconds and Picture 2 (from Shot N) at the final S.SS mark.',
              'Then a blank line and the three core fields.',
            ] },
            { title: 'Writing rules', items: [
              'Describe the path, not two static images: motion, pose change, object manipulation, composition evolution, lighting transition.',
              'Recommended flow: first-frame state → observable intermediate changes → narrowing differences → last-frame state.',
              'The last frame must be reached by the final [Shot N] at the end of the video.',
            ] },
            { title: 'Pitfalls', items: [
              'No motion path between the two stills.',
              'Timestamps that do not match the duration.',
              'Unnecessary extra cuts that break interpolation.',
            ] },
          ],
        },
      },
      l2va: {
        zh: {
          summary: '仅尾帧：从合理的前置状态收敛到结尾的 <Picture 1>。',
          sections: [
            { title: '什么时候用', items: [
              '只有一张目标结尾图，需要视频自然落在这一帧上。',
              '适合“结果已知、过程待推演”的镜头。',
            ] },
            { title: '提示词结构', items: [
              '第一行写：<Picture 1> (from [Shot N]) aligns with the S.SS-second mark of the target video.，S.SS 等于成片时长。',
              '空一行后接三个核心字段。',
            ] },
            { title: '写作要点', items: [
              '<Picture 1> 不属于 Shot 1，而属于最后一个镜头。',
              '先推理一个合理的前置状态，再写明确动作与过渡路径，让画面在最后一个镜头逐步靠近参考图。',
              '结尾的手部位置、构图、光线、物体状态都要与图一致。',
            ] },
            { title: '常见错误', items: [
              '把尾帧当第一帧写。',
              '收敛太突然，最后半秒硬切到参考图。',
              '忽略了图中可见的手部、道具与光线细节。',
            ] },
          ],
        },
        en: {
          summary: 'Last-frame only: infer a plausible earlier state and converge on <Picture 1> at the end.',
          sections: [
            { title: 'When to use', items: [
              'Only the ending frame is known and the process must be invented.',
              'Good for shots where the outcome is fixed and the path is open.',
            ] },
            { title: 'Prompt structure', items: [
              'First line: <Picture 1> (from [Shot N]) aligns with the S.SS-second mark of the target video.',
              'Then a blank line and the three core fields.',
            ] },
            { title: 'Writing rules', items: [
              '<Picture 1> belongs to the last shot, not Shot 1.',
              'Infer a compatible earlier state, then write explicit action and transition until the final shot converges on the image.',
              'Match hand positions, composition, lighting, and object states at the end.',
            ] },
            { title: 'Pitfalls', items: [
              'Treating the image as the first frame.',
              'A sudden hard cut onto the frame in the last half second.',
              'Ignoring visible hands, props, and lighting.',
            ] },
          ],
        },
      },
      ref2va: {
        zh: {
          summary: '全参考：六段式结构，用 <Subject N> / <Picture N> / <Video N> / <Audio N> 引用素材。',
          sections: [
            { title: '什么时候用', items: [
              '有多模态素材需要复用：参考图 ≤9 张、参考视频 ≤3 段（每段 2–15 秒，总长 ≤15 秒）、参考音频 ≤3 段。',
              '适合参考生成、视频编辑、视频续写、音频复用或音频参考。',
              '与首尾帧互斥：reference_image / reference_video / reference_audio 不能和 first_frame / last_frame 混用。',
            ] },
            { title: '六段结构', items: [
              '顺序固定：subject_definitions → summary → retention_analysis → detailed_description → overall_soundscape → non_diegetic_music。',
              '全部用英文写；台词、歌词、画面可见文字保留原语言。',
              'summary 以方括号任务类型开头：keyframe completion / reference generation / video editing / video continuation / audio reuse / audio reference，多个用 + 连接。',
              'detailed_description 通常 350–500 词，逐镜写，标签首次出现处自然引用。',
            ] },
            { title: '标签与保留关系', items: [
              '<Subject N>：可复用的可见内容；<Picture N>：具体帧或分镜锚点；<Video N>：整段视频的编辑、续写或结构来源；<Audio N>：可复制或参考的音频。',
              '标签一旦定义，在所有段落里含义不变；一个素材承担多个角色时逐项写清。',
              '画面保留标记：fully_preserved / partially_preserved / attribute_transfer / weak_reference。',
              '音频保留标记：fully_copy / partially_copy / reference / weak_reference。',
            ] },
            { title: '写作要点与常见错误', items: [
              '说话人仍用 (Sx) 与 <d>[语言]…</d>；画面里被引用的人物开口要同时写 <Subject N> (Sx)。',
              '有源音乐写进 overall_soundscape，纯观众配乐写进 non_diegetic_music，并注明是复制还是参考。',
              '常见错误：定义了 <Picture N> 却在后文不分析；把 <Video N> 当内容标签用；保留标记与定义的角色冲突；台词被翻译。',
            ] },
          ],
        },
        en: {
          summary: 'Full reference: six-section rewrite using <Subject N> / <Picture N> / <Video N> / <Audio N> labels.',
          sections: [
            { title: 'When to use', items: [
              'Up to 9 reference images, 3 reference videos (2–15 s each, ≤15 s total), and 3 audio clips.',
              'Reference generation, video editing, continuation, audio reuse, or audio reference.',
              'Mutually exclusive with keyframes: reference_* roles cannot mix with first_frame / last_frame.',
            ] },
            { title: 'Six sections', items: [
              'Fixed order: subject_definitions → summary → retention_analysis → detailed_description → overall_soundscape → non_diegetic_music.',
              'Write in English; keep dialogue, lyrics, and visible scene text in their original language.',
              'summary starts with bracketed task types joined by +, e.g. [video editing + audio reuse].',
              'detailed_description is usually 350–500 words, shot by shot, citing each label where it applies.',
            ] },
            { title: 'Labels and retention', items: [
              '<Subject N> reusable visible content; <Picture N> concrete frame or storyboard anchor; <Video N> whole-video source or structure; <Audio N> copied or referenced audio.',
              'A label keeps the same meaning across all sections.',
              'Visual markers: fully_preserved / partially_preserved / attribute_transfer / weak_reference.',
              'Audio markers: fully_copy / partially_copy / reference / weak_reference.',
            ] },
            { title: 'Rules and pitfalls', items: [
              'Speakers keep (Sx) and <d>[Language] …</d>; a referenced subject who speaks is written <Subject N> (Sx).',
              'Source music goes in overall_soundscape, audience-only score in non_diegetic_music, each marked copied or referenced.',
              'Pitfalls: defining a <Picture N> that is never analyzed, using <Video N> as a content label, mismatched markers, translated dialogue.',
            ] },
          ],
        },
      },
      author: {
        zh: {
          summary: '按作者整理好的官方模板生成：默认三字段，有参考素材时自动改用六段全参考。',
          sections: [
            { title: '什么时候用', items: [
              '想直接套用作者整理好的官方模板，一次拿到可提交的中英两版提示词。',
              '默认走基础三字段；只有剧情明确给出参考图、参考视频或参考音频时，才改用 Ref2VA 六段。',
            ] },
            { title: '输出结构', items: [
              '基础三字段：integrated_multimodal_description → overall_soundscape → non_diegetic_music。',
              '剧情明确提到首帧或首尾帧时，首行加对应的固定对齐指令，空一行再写字段。',
              '素材场景用六段：subject_definitions → summary → retention_analysis → detailed_description → overall_soundscape → non_diegetic_music。',
            ] },
            { title: '规则速查', items: [
              '镜头：第一个 [Shot 1] 不写时间戳；后续 [Shot N] At 00:03.500，时间严格递增且在时长内。',
              '运镜：方式 + 幅度 + 速度写成句中动作，例如 pushes in with small amplitude at slow speed。',
              '对白：(S1)/(S2) 放在 <d> 外，<d>[English] …</d> 内只放语言标记和原文，逐字保留。',
              '画外音写 says in an off-screen voiceover 并说明嘴唇闭合；跨切用 <scenetrans>，被片尾截断用 <cutoff>。',
              '屏幕文字用英文双引号原样保留，例如 A red neon sign reading "营业中" glows above the doorway.',
            ] },
            { title: '长度与负面清单', items: [
              '整段 ≤ 7000 字符；六段的 detailed_description 生成任务约 350–500 英文词。',
              '不写负面清单（cfg=1 没有负面分支），把「不要出现 X」改写成正面描述。',
            ] },
            { title: '模板自带示例', items: [
              '面包店清晨：中景开场，镜头小幅慢推；面包师放下面包说出 <d>[English] First batch of the morning.</d>。',
              '[Shot 2] At 00:05.000 切到切片面包的热气，上一镜台词跨镜延续。',
            ] },
          ],
        },
        en: {
          summary: 'Follow the author-compiled official template: three fields by default, six sections when references are provided.',
          sections: [
            { title: 'When to use', items: [
              'When you want the author’s curated version of the official template in both languages at once.',
              'Base three fields by default; switch to the six-section reference form only when the story explicitly supplies reference images, video, or audio.',
            ] },
            { title: 'Structure', items: [
              'Base: integrated_multimodal_description → overall_soundscape → non_diegetic_music.',
              'If the story names a first frame (or first and last frames), put the matching alignment line first, one blank line, then the fields.',
              'Reference form: subject_definitions → summary → retention_analysis → detailed_description → overall_soundscape → non_diegetic_music.',
            ] },
            { title: 'Rules', items: [
              'Shots: [Shot 1] has no timestamp; later shots start with [Shot N] At MM:SS.mmm, strictly increasing inside the duration.',
              'Camera: type + amplitude + speed as an in-sentence action, e.g. pushes in with small amplitude at slow speed.',
              'Dialogue: (S1)/(S2) outside <d>, and <d>[English] …</d> holds only the language tag and the exact words.',
              'Voiceover: "says in an off-screen voiceover" plus closed lips; <scenetrans> across a cut, <cutoff> when truncated.',
              'On-screen text stays verbatim in double quotes, e.g. A red neon sign reading "营业中" glows above the doorway.',
            ] },
            { title: 'Length and negatives', items: [
              'Keep the whole prompt under 7000 characters; the six-section detailed_description runs about 350–500 English words.',
              'No negative lists (cfg is 1, no negative branch): phrase “no X” as a positive description instead.',
            ] },
            { title: 'Built-in example', items: [
              'Bakery at dawn: medium shot, slow small push in; the baker sets down a loaf and says <d>[English] First batch of the morning.</d>',
              '[Shot 2] At 00:05.000 cuts to steam over sliced bread while the line carries across the cut.',
            ] },
          ],
        },
      },
    }

    const DICT = {
      zh: {
        'pill': 'MiniMaxh3 提示词',
        'pill.hint': '打开 MiniMaxh3提示词生成',
        'nav': 'MiniMaxh3提示词生成',
        'title': 'MiniMaxh3提示词生成',
        'subtitle': '这个页面由插件自己的 Client 端渲染；Host 端注册了 ' + TOOL_NAME + ' 工具。',
        'back': '返回会话',
        'mode.title': '模式选择',
        'mode.hint': '按输入方式选择官方五种生成模式；用法说明默认折叠，需要时再展开。',
        'mode.t2va.name': 'T2VA',
        'mode.i2va.name': 'I2VA',
        'mode.fl2va.name': 'FL2VA',
        'mode.l2va.name': 'L2VA',
        'mode.ref2va.name': 'Ref2VA',
        'mode.author.name': '作者自用模板',
        'guide.toggle': '使用说明',
        'guide.expand': '展开使用说明',
        'guide.collapse': '收起使用说明',
        'story.title': '剧情',
        'story.hint': '先写主体、场景和事件，再补镜头、光线与声音；细节会随所选模式补充。',
        'story.placeholder': '例如：深夜的便利店，店员在整理货架，一只猫从自动门溜进来，在货架间穿行，最后跳上窗台看雨。',
        'story.count': '字符',
        'story.generate': '生成提示词',
        'story.copy': '复制',
        'story.copied': '已复制',
        'story.copyFailed': '复制失败',
        'story.autocomplete': '自动补全',
        'story.generating': '生成中…',
        'story.progress': '生成中',
        'history.title': '历史记录',
        'history.empty': '还没有历史记录；生成成功后会保存到插件目录的 history.json。',
        'history.delete': '删除',
        'history.confirm': '删除后将从插件目录的 history.json 中永久移除，无法找回。',
        'history.cancel': '取消',
        'history.confirmDelete': '确认删除',
        'story.zh': '中文提示词',
        'story.en': '英文提示词',
        'story.zhEmpty': '本次没有中文版。',
        'story.enEmpty': '开启自动补全后由模型生成英文版。',
        'story.api': 'API Key',
        'story.api.placeholder': '粘贴智谱 API Key（GLM-4.7-Flash 免费）',
        'story.api.hint': '未填写时「自动补全」不可用。',
        'story.api.clear': '清除',
        'story.dsh': '使用 DSH 模型',
        'story.dsh.hint': '用 DeepSeek Harness 当前默认模型补全，无需 API Key。',
        'story.dsh.using': '将使用本机 DSH 模型',
        'story.dsh.none': '本机 DSH 没有可用的默认模型：请关闭「使用 DSH 模型」并填写 API Key。',
        'story.error.dshUnavailable': 'DSH 当前没有可用模型（未登录或未选默认模型），请关闭「使用 DSH 模型」并填写 API Key。',
        'story.error.dsh': 'DSH 模型调用失败',
        'story.error.missingKey': '未配置 GLM API Key：在 DSH 进程环境变量里设置 GLM_API_KEY 后重启 DSH。',
        'story.error.network': '网络请求失败，请检查网络或 base_url 后重试。',
        'story.error.invalidKey': 'API Key 无效或已过期（智谱返回 401），请检查后重试。',
        'story.error.upstream': '智谱接口返回错误',
        'story.error.empty': '智谱返回了空内容（可能是思考过程占用了全部输出），请重试。',
        'story.error.generic': '自动补全失败，已保留本地草稿；请稍后重试或查看 Host 日志。',
        'story.resultHint': '按官方结构拼好的草稿：空白字段（环境声、配乐、参考素材）还需要补；正文建议用英文。',
      },
      en: {
        'pill': 'MiniMax H3 prompt',
        'pill.hint': 'Open the MiniMax H3 prompt generator',
        'nav': 'MiniMax H3 prompt generator',
        'title': 'MiniMax H3 prompt generator',
        'subtitle': 'This page is rendered by the plugin’s own Client half; the Host half registered the ' + TOOL_NAME + ' tool.',
        'back': 'Back to conversation',
        'mode.title': 'Generation mode',
        'mode.hint': 'Pick one of the five official H3 modes; its usage guide stays collapsed until you open it.',
        'mode.t2va.name': 'T2VA',
        'mode.i2va.name': 'I2VA',
        'mode.fl2va.name': 'FL2VA',
        'mode.l2va.name': 'L2VA',
        'mode.ref2va.name': 'Ref2VA',
        'mode.author.name': 'Author template',
        'guide.toggle': 'Usage guide',
        'guide.expand': 'Expand the usage guide',
        'guide.collapse': 'Collapse the usage guide',
        'story.title': 'Story',
        'story.hint': 'Write the subject, scene, and events first, then add shots, lighting, and sound.',
        'story.placeholder': 'For example: a late-night convenience store; the clerk restocks shelves while a cat slips through the automatic door and finally watches the rain from the windowsill.',
        'story.count': 'characters',
        'story.generate': 'Generate prompt',
        'story.copy': 'Copy',
        'story.copied': 'Copied',
        'story.copyFailed': 'Copy failed',
        'story.autocomplete': 'Auto-complete',
        'story.generating': 'Generating…',
        'story.progress': 'Generating',
        'history.title': 'History',
        'history.empty': 'No history yet; each successful generation is saved to history.json beside the plugin.',
        'history.delete': 'Delete',
        'history.confirm': 'This permanently removes the entry from history.json in the plugin folder and cannot be undone.',
        'history.cancel': 'Cancel',
        'history.confirmDelete': 'Delete permanently',
        'story.zh': 'Chinese prompt',
        'story.en': 'English prompt',
        'story.zhEmpty': 'No Chinese version this time.',
        'story.enEmpty': 'Turn on Auto-complete to have the model write the English version.',
        'story.api': 'API key',
        'story.api.placeholder': 'Paste your Zhipu API key (GLM-4.7-Flash is free)',
        'story.api.hint': 'Auto-complete stays unavailable until a key is entered.',
        'story.api.clear': 'Clear',
        'story.dsh': 'Use the DSH model',
        'story.dsh.hint': 'Complete with DeepSeek Harness’s current default model; no API key needed.',
        'story.dsh.using': 'Using this machine’s DSH model',
        'story.dsh.none': 'This DSH has no usable default model: turn off “Use the DSH model” and paste an API key.',
        'story.error.dshUnavailable': 'No DSH model is available (not signed in or no default model). Turn off “Use the DSH model” and enter an API key.',
        'story.error.dsh': 'DSH model call failed',
        'story.error.missingKey': 'No GLM API key: set GLM_API_KEY in the DSH process environment and restart DSH.',
        'story.error.network': 'Network request failed; check the connection or base_url and retry.',
        'story.error.invalidKey': 'The API key is invalid or expired (Zhipu returned 401). Check it and retry.',
        'story.error.upstream': 'Zhipu API error',
        'story.error.empty': 'Zhipu returned empty content (its thinking pass may have used the whole budget). Retry.',
        'story.error.generic': 'Auto-complete failed; the local draft is unavailable. Retry or check the Host log.',
        'story.resultHint': 'A draft assembled from the official structure: empty fields (ambience, score, reference assets) still need work, and the body should be written in English.',
      },
    }

    /** Re-render whenever the host locale switches. */
    function useLocaleRevision(locale) {
      return React.useSyncExternalStore(
        listener => locale.subscribe(listener),
        () => locale.getSnapshot(),
      )
    }

    /**
     * Assemble a prompt draft in the official H3 structure for one mode.
     * Unknown values keep the guide's own notation (`S.SS`), and sound or
     * reference fields stay empty so the user can fill them in.
     * @param mode - one of MODES.
     * @param story - text from the story input.
     * @returns the draft prompt text.
     */
    function draftPrompt(mode, story) {
      const body = story.trim()
      const description = body.startsWith('[') ? body : '[Shot 1] ' + body

      if (mode === 'ref2va') {
        return [
          'subject_definitions:',
          '',
          'summary:',
          '',
          'retention_analysis:',
          '',
          'detailed_description:',
          description,
          '',
          'overall_soundscape:',
          '',
          'non_diegetic_music:',
        ].join('\n')
      }

      const instruction = mode === 'i2va'
        ? 'For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.\n\n'
        : mode === 'fl2va'
          ? 'How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from [Shot N]) aligns with the S.SS-second mark of the target video.\n\n'
          : mode === 'l2va'
            ? 'How the reference pictures align with the target video — <Picture 1> (from [Shot N]) aligns with the S.SS-second mark of the target video.\n\n'
            : ''

      return instruction
        + 'integrated_multimodal_description: ' + description + '\n\n'
        + 'overall_soundscape: \n\n'
        + 'non_diegetic_music: '
    }

    /** Format one stored ISO timestamp for the history row. */
    function formatWhen(value) {
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return ''
      return date.toLocaleString(undefined, {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    }

    /* ------------------------------------------------------------------ */
    /* Styles: layout only; every color is a host theme token.            */
    /* ------------------------------------------------------------------ */

    const styles = {
      page: {
        height: '100%',
        overflowY: 'auto',
        boxSizing: 'border-box',
        padding: '32px 32px 48px',
        color: 'var(--dsw-alias-label-primary)',
      },
      inner: { maxWidth: '960px', margin: '0 auto' },
      header: {
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: '16px',
        flexWrap: 'wrap',
      },
      title: { margin: '0 0 6px', fontSize: '18px', fontWeight: '600', lineHeight: '1.3' },
      subtitle: {
        margin: '0',
        fontSize: '12.5px',
        lineHeight: '1.6',
        color: 'var(--dsw-alias-label-secondary)',
        maxWidth: '640px',
      },
      button: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        height: '32px',
        padding: '0 12px',
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: '8px',
        background: 'transparent',
        color: 'var(--dsw-alias-label-primary)',
        font: 'inherit',
        fontSize: '12.5px',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
      },
      section: {
        marginTop: '24px',
        padding: '18px',
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: '12px',
        background: 'var(--dsw-alias-bg-layer-1)',
      },
      sectionTitle: { margin: '0 0 4px', fontSize: '14px', fontWeight: '600', lineHeight: '1.4' },
      sectionHint: { margin: '0 0 14px', fontSize: '11.5px', lineHeight: '1.6', color: 'var(--dsw-alias-label-secondary)' },
      segmented: { display: 'flex', flexWrap: 'wrap', gap: '8px' },
      segActive: {
        height: '30px',
        padding: '0 14px',
        border: '1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent)',
        borderRadius: '8px',
        background: 'color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent)',
        color: 'var(--dsw-alias-brand-primary)',
        font: 'inherit',
        fontSize: '12.5px',
        fontWeight: '600',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
      },
      segIdle: {
        height: '30px',
        padding: '0 14px',
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: '8px',
        background: 'transparent',
        color: 'var(--dsw-alias-label-primary)',
        font: 'inherit',
        fontSize: '12.5px',
        fontWeight: '400',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
      },
      disclosure: {
        marginTop: '16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        width: '100%',
        padding: '10px 12px',
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: '8px',
        background: 'var(--dsw-alias-bg-layer-2)',
        color: 'var(--dsw-alias-label-primary)',
        font: 'inherit',
        fontSize: '12.5px',
        cursor: 'pointer',
        boxSizing: 'border-box',
      },
      disclosureLabel: { display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: '600' },
      disclosureMode: { color: 'var(--dsw-alias-label-secondary)', fontWeight: '400' },
      chevron: { flex: 'none', color: 'var(--dsw-alias-label-secondary)' },
      guide: {
        marginTop: '8px',
        padding: '14px 16px',
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: '8px',
        background: 'var(--dsw-alias-bg-layer-2)',
      },
      guideSummary: { margin: '0 0 12px', fontSize: '12.5px', lineHeight: '1.6', color: 'var(--dsw-alias-label-primary)' },
      guideSection: { marginTop: '14px' },
      guideTitle: { margin: '0 0 6px', fontSize: '12px', fontWeight: '600', lineHeight: '1.4', color: 'var(--dsw-alias-label-primary)' },
      guideList: { margin: '0', paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px' },
      guideItem: { fontSize: '12px', lineHeight: '1.65', color: 'var(--dsw-alias-label-secondary)' },
      textarea: {
        display: 'block',
        width: '100%',
        minHeight: '132px',
        padding: '10px 12px',
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: '8px',
        background: 'var(--dsw-alias-bg-layer-2)',
        color: 'var(--dsw-alias-label-primary)',
        font: 'inherit',
        fontSize: '12.5px',
        lineHeight: '1.6',
        boxSizing: 'border-box',
        resize: 'vertical',
      },
      counter: {
        marginTop: '6px',
        textAlign: 'right',
        fontSize: '11px',
        lineHeight: '1.4',
        color: 'var(--dsw-alias-label-secondary)',
      },
      storyHeader: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        flexWrap: 'wrap',
      },
      toggleIdle: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        height: '28px',
        padding: '0 12px',
        border: '1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent)',
        borderRadius: '999px',
        background: 'color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent)',
        color: 'var(--dsw-alias-brand-primary)',
        font: 'inherit',
        fontSize: '12px',
        lineHeight: '1',
        whiteSpace: 'nowrap',
        cursor: 'pointer',
      },
      toggleOn: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        height: '28px',
        padding: '0 12px',
        border: '1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, transparent)',
        borderRadius: '999px',
        background: 'color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, transparent)',
        color: 'var(--dsw-alias-brand-primary)',
        font: 'inherit',
        fontSize: '12px',
        fontWeight: '600',
        lineHeight: '1',
        whiteSpace: 'nowrap',
        cursor: 'pointer',
      },
      toggleDisabled: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        height: '28px',
        padding: '0 12px',
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: '999px',
        background: 'transparent',
        color: 'var(--dsw-alias-label-secondary)',
        font: 'inherit',
        fontSize: '12px',
        lineHeight: '1',
        whiteSpace: 'nowrap',
        cursor: 'not-allowed',
      },
      toggleDotOn: {
        width: '6px',
        height: '6px',
        borderRadius: '50%',
        border: '1px solid currentColor',
        background: 'currentColor',
        flex: 'none',
      },
      toggleDotOff: {
        width: '6px',
        height: '6px',
        borderRadius: '50%',
        border: '1px solid currentColor',
        background: 'transparent',
        flex: 'none',
      },
      actions: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '12px' },
      primary: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '32px',
        padding: '0 14px',
        border: '1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent)',
        borderRadius: '8px',
        background: 'color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent)',
        color: 'var(--dsw-alias-brand-primary)',
        font: 'inherit',
        fontSize: '12.5px',
        fontWeight: '600',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
      },
      primaryDisabled: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '32px',
        padding: '0 14px',
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: '8px',
        background: 'transparent',
        color: 'var(--dsw-alias-label-secondary)',
        font: 'inherit',
        fontSize: '12.5px',
        fontWeight: '600',
        cursor: 'not-allowed',
        whiteSpace: 'nowrap',
      },
      status: { fontSize: '11.5px', lineHeight: '1.4', color: 'var(--dsw-alias-label-secondary)' },
      progress: { display: 'inline-flex', alignItems: 'center', gap: '8px' },
      progressTrack: {
        position: 'relative',
        width: '88px',
        height: '4px',
        borderRadius: '2px',
        background: 'color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent)',
        overflow: 'hidden',
        flex: 'none',
      },
      progressBar: {
        position: 'absolute',
        top: '0',
        left: '0',
        width: '40%',
        height: '100%',
        borderRadius: '2px',
        background: 'var(--dsw-alias-brand-primary)',
        animation: 'hello-example-progress 1.2s ease-in-out infinite',
      },
      progressText: {
        fontSize: '11.5px',
        lineHeight: '1.4',
        color: 'var(--dsw-alias-label-secondary)',
        fontVariantNumeric: 'tabular-nums',
      },
      history: {
        marginTop: '16px',
        paddingTop: '12px',
        borderTop: '1px solid var(--dsw-alias-border-l1)',
      },
      historyHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '8px' },
      historyTitle: { margin: '0', fontSize: '12.5px', fontWeight: '600', lineHeight: '1.4' },
      historyCount: { fontSize: '11px', color: 'var(--dsw-alias-label-secondary)' },
      historyList: { margin: '0', padding: '0', listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '6px' },
      historyItem: { border: '1px solid var(--dsw-alias-border-l1)', borderRadius: '8px', overflow: 'hidden' },
      historyRow: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        width: '100%',
        padding: '8px 10px',
        border: 'none',
        background: 'transparent',
        color: 'var(--dsw-alias-label-primary)',
        font: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
      },
      historyMode: {
        flex: 'none',
        padding: '1px 5px',
        border: '1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 40%, transparent)',
        borderRadius: '4px',
        fontSize: '10.5px',
        fontWeight: '600',
        color: 'var(--dsw-alias-brand-primary)',
      },
      historyPreview: {
        flex: '1 1 auto',
        minWidth: '0',
        fontSize: '12px',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      },
      historyTime: { flex: 'none', fontSize: '10.5px', color: 'var(--dsw-alias-label-secondary)' },
      historyBody: { padding: '10px', borderTop: '1px solid var(--dsw-alias-border-l1)' },
      confirmBox: {
        marginTop: '10px',
        padding: '10px',
        border: '1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, transparent)',
        borderRadius: '8px',
        background: 'color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent)',
      },
      confirmText: {
        margin: '0 0 8px',
        fontSize: '11.5px',
        lineHeight: '1.6',
        color: 'var(--dsw-alias-state-error-primary)',
      },
      danger: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '32px',
        padding: '0 14px',
        border: '1px solid var(--dsw-alias-state-error-primary)',
        borderRadius: '8px',
        background: 'color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent)',
        color: 'var(--dsw-alias-state-error-primary)',
        font: 'inherit',
        fontSize: '12.5px',
        fontWeight: '600',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
      },
      error: { margin: '10px 0 0', fontSize: '11.5px', lineHeight: '1.6', color: 'var(--dsw-alias-state-error-primary)' },
      apiRow: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '10px' },
      apiLabel: { fontSize: '12px', color: 'var(--dsw-alias-label-secondary)', flex: 'none' },
      apiInput: {
        flex: '1 1 240px',
        minWidth: '160px',
        height: '32px',
        padding: '0 10px',
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: '8px',
        background: 'var(--dsw-alias-bg-layer-2)',
        color: 'var(--dsw-alias-label-primary)',
        font: 'inherit',
        fontSize: '12.5px',
        boxSizing: 'border-box',
      },
      apiHint: { fontSize: '11.5px', lineHeight: '1.4', color: 'var(--dsw-alias-label-secondary)' },
      dshStatus: { margin: '6px 0 0', fontSize: '11px', lineHeight: '1.5', color: 'var(--dsw-alias-label-secondary)' },
      apiInputDisabled: { background: 'transparent', color: 'var(--dsw-alias-label-secondary)', cursor: 'not-allowed' },
      linkButton: {
        border: 'none',
        background: 'transparent',
        padding: '0',
        font: 'inherit',
        fontSize: '12px',
        color: 'var(--dsw-alias-brand-primary)',
        cursor: 'pointer',
      },
      resultHint: { margin: '14px 0 8px', fontSize: '11.5px', lineHeight: '1.6', color: 'var(--dsw-alias-label-secondary)' },
      output: {
        margin: '0',
        padding: '12px',
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: '8px',
        background: 'var(--dsw-alias-bg-layer-2)',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: '11.5px',
        lineHeight: '1.65',
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
        maxHeight: '260px',
        overflowY: 'auto',
        color: 'var(--dsw-alias-label-primary)',
      },
      outputGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '12px',
        marginTop: '10px',
      },
      outputCard: {
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: '8px',
        background: 'var(--dsw-alias-bg-layer-2)',
        overflow: 'hidden',
      },
      outputHead: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
        padding: '8px 10px',
        borderBottom: '1px solid var(--dsw-alias-border-l1)',
      },
      outputTitle: { fontSize: '12px', fontWeight: '600', lineHeight: '1.4' },
      outputBody: {
        margin: '0',
        padding: '10px',
        maxHeight: '260px',
        overflowY: 'auto',
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: '11.5px',
        lineHeight: '1.65',
        color: 'var(--dsw-alias-label-primary)',
      },
      outputEmpty: {
        margin: '0',
        padding: '10px',
        fontSize: '11.5px',
        lineHeight: '1.6',
        color: 'var(--dsw-alias-label-secondary)',
      },
    }

    /* ------------------------------------------------------------------ */
    /* Surfaces                                                           */
    /* ------------------------------------------------------------------ */

    /** The console page rendered in the central panel. */
    function Console({ t, locale, openConversation }) {
      useLocaleRevision(locale)
      const [mode, setMode] = React.useState('t2va')
      const [guideOpen, setGuideOpen] = React.useState(false)
      const [story, setStory] = React.useState('')
      const [generated, setGenerated] = React.useState('')
      const [generatedZh, setGeneratedZh] = React.useState('')
      const [copied, setCopied] = React.useState('idle')
      const [autoComplete, setAutoComplete] = React.useState(false)
      const [loading, setLoading] = React.useState(false)
      const [error, setError] = React.useState(null)
      const [apiKey, setApiKey] = React.useState(() => {
        try {
          return window.localStorage.getItem(API_STORAGE) || ''
        } catch {
          return ''
        }
      })
      const [useDsh, setUseDsh] = React.useState(() => {
        try {
          const stored = window.localStorage.getItem(DSH_STORAGE)
          return stored === null ? true : stored === '1'
        } catch {
          return true
        }
      })
      const [dshInfo, setDshInfo] = React.useState(null)
      const [elapsed, setElapsed] = React.useState(0)
      const [history, setHistory] = React.useState([])
      const [historyOpenId, setHistoryOpenId] = React.useState(null)
      const [confirmDeleteId, setConfirmDeleteId] = React.useState(null)
      const language = locale.getLocale().active === 'en' ? 'en' : 'zh'
      const guide = GUIDES[mode][language]
      const hasStory = story.trim() !== ''
      const hasKey = apiKey.trim() !== ''
      const dshReady = dshInfo ? dshInfo.available === true : true
      const hasApi = useDsh ? dshReady : hasKey

      React.useEffect(() => {
        let alive = true
        fetch('/hello-example/complete', { method: 'GET' })
          .then(response => response.json())
          .then(data => {
            if (alive && data && data.dsh) setDshInfo(data.dsh)
          })
          .catch(() => {
            /* status is advisory; POST still reports the real failure */
          })
        return () => {
          alive = false
        }
      }, [])

      React.useEffect(() => {
        if (!loading) {
          setElapsed(0)
          return undefined
        }
        const startedAt = Date.now()
        const timer = setInterval(() => {
          setElapsed((Date.now() - startedAt) / 1000)
        }, 100)
        return () => clearInterval(timer)
      }, [loading])

      React.useEffect(() => {
        let alive = true
        fetch('/hello-example/history')
          .then(response => response.json())
          .then(data => {
            if (alive && data && Array.isArray(data.entries)) setHistory(data.entries)
          })
          .catch(() => {
            /* history is optional */
          })
        return () => {
          alive = false
        }
      }, [])

      /** Copy one stored prompt. */
      function copyPromptText(text) {
        const clipboard = navigator.clipboard
        if (!clipboard || typeof clipboard.writeText !== 'function') {
          setCopied('failed')
          return
        }
        clipboard.writeText(text).then(
          () => setCopied('done'),
          () => setCopied('failed'),
        )
      }

      /** Persist one generated prompt through the Host route. */
      function rememberHistory(promptText, source, promptZh) {
        fetch('/hello-example/history', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'add', mode, story, prompt: promptText, promptZh: promptZh || '', source }),
        })
          .then(response => response.json())
          .then(data => {
            if (data && Array.isArray(data.entries)) setHistory(data.entries)
          })
          .catch(() => {
            /* a failed save must not block the draft */
          })
      }

      /** Delete one stored prompt. */
      function deleteHistory(id) {
        fetch('/hello-example/history', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'delete', id }),
        })
          .then(response => response.json())
          .then(data => {
            if (data && Array.isArray(data.entries)) setHistory(data.entries)
            setHistoryOpenId(current => (current === id ? null : current))
            setConfirmDeleteId(null)
          })
          .catch(() => {
            /* leave the row in place on failure */
          })
      }

      /** Remember the completion backend choice. */
      function rememberDsh(next) {
        setUseDsh(next)
        try {
          window.localStorage.setItem(DSH_STORAGE, next ? '1' : '0')
        } catch {
          /* session-only */
        }
        if (!next && apiKey.trim() === '') setAutoComplete(false)
        setGenerated('')
        setGeneratedZh('')
        setCopied('idle')
        setError(null)
      }

      /** Remember the pasted key, and drop auto-complete when it is cleared. */
      function rememberApiKey(next) {
        setApiKey(next)
        try {
          if (next.trim() === '') window.localStorage.removeItem(API_STORAGE)
          else window.localStorage.setItem(API_STORAGE, next)
        } catch {
          /* storage unavailable: keep the value for this session only */
        }
        if (next.trim() === '') setAutoComplete(false)
        setGenerated('')
        setGeneratedZh('')
        setCopied('idle')
        setError(null)
      }

      /** Selecting a mode folds the guide again; the story box stays below it. */
      function selectMode(id) {
        setMode(id)
        setGuideOpen(false)
        setGenerated('')
        setGeneratedZh('')
        setCopied('idle')
        setError(null)
      }

      /**
       * Build the prompt. Auto-complete asks the Host route to rewrite the
       * story with GLM; otherwise the local structural draft is used.
       */
      async function generate() {
        setCopied('idle')
        setError(null)
        if (!autoComplete) {
          const draft = draftPrompt(mode, story)
          setGenerated('')
          setGeneratedZh(draft)
          rememberHistory(draft, 'local', '')
          return
        }
        setLoading(true)
        try {
          const response = await fetch('/hello-example/complete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode, story, useDshModel: useDsh, apiKey: useDsh ? '' : apiKey.trim() }),
          })
          const data = await response.json().catch(() => null)
          if (!response.ok || !data || typeof data.prompt !== 'string') {
            const code = data && typeof data.error === 'string' ? data.error : 'http-' + response.status
            const upstreamStatus = data && typeof data.status === 'number' ? data.status : 0
            const upstreamCode = data && typeof data.upstreamCode === 'string' ? data.upstreamCode : ''
            const upstreamMessage = data && typeof data.upstreamMessage === 'string' ? data.upstreamMessage : ''
            setGenerated('')
        setGeneratedZh('')
            setError(describeFailure(code, upstreamStatus, upstreamCode, upstreamMessage))
            return
          }
          setGenerated(data.promptEn || data.prompt || '')
          setGeneratedZh(data.promptZh || '')
          rememberHistory(data.promptEn || data.prompt || '', useDsh ? 'dsh' : 'glm', data.promptZh || '')
        } catch {
          setGenerated('')
        setGeneratedZh('')
          setError(t('story.error.network'))
        } finally {
          setLoading(false)
        }
      }

      /** Copy the draft; report success or failure beside the buttons. */
      function copyGenerated() {
        const clipboard = navigator.clipboard
        if (!clipboard || typeof clipboard.writeText !== 'function') {
          setCopied('failed')
          return
        }
        clipboard.writeText(generated).then(
          () => setCopied('done'),
          () => setCopied('failed'),
        )
      }

      /** Turn a Host failure into one readable message. */
      function describeFailure(code, status, upstreamCode, upstreamMessage) {
        if (code === 'missing-api-key') return t('story.error.missingKey')
        if (code === 'network') return t('story.error.network')
        if (code === 'invalid-api-key') return t('story.error.invalidKey')
        if (code === 'dsh-unavailable') return t('story.error.dshUnavailable')
        if (code === 'dsh-error') {
          const parts = []
          if (status) parts.push(String(status))
          if (upstreamCode) parts.push(upstreamCode)
          const suffix = parts.length > 0 ? ' (' + parts.join(' ') + ')' : ''
          return t('story.error.dsh') + suffix + (upstreamMessage ? ': ' + upstreamMessage : '')
        }
        if (code === 'empty') return t('story.error.empty')
        if (code === 'upstream') {
          if (status === 401) return t('story.error.invalidKey')
          const parts = []
          if (status) parts.push(String(status))
          if (upstreamCode) parts.push(upstreamCode)
          const suffix = parts.length > 0 ? ' (' + parts.join(' ') + ')' : ''
          return t('story.error.upstream') + suffix + (upstreamMessage ? ': ' + upstreamMessage : '')
        }
        return t('story.error.generic')
      }

      return h('div', { style: styles.page },
        h('style', null, '@keyframes hello-example-progress{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}'),
        h('div', { style: styles.inner },
          h('header', { style: styles.header },
            h('div', null,
              h('h1', { style: styles.title }, t('title')),
              h('p', { style: styles.subtitle }, t('subtitle'))),
            h('button', { type: 'button', style: styles.button, onClick: openConversation }, t('back'))),

          h('section', { style: styles.section, 'aria-labelledby': 'hello-mode-title' },
            h('h2', { id: 'hello-mode-title', style: styles.sectionTitle }, t('mode.title')),
            h('p', { style: styles.sectionHint }, t('mode.hint')),
            h('div', {
              style: styles.segmented,
              role: 'radiogroup',
              'aria-label': t('mode.title'),
            }, MODES.map(id => {
              const active = mode === id
              return h('button', {
                key: id,
                type: 'button',
                role: 'radio',
                'aria-checked': active,
                onClick: () => selectMode(id),
                style: active ? styles.segActive : styles.segIdle,
              }, t('mode.' + id + '.name'))
            })),
            h('button', {
              type: 'button',
              style: styles.disclosure,
              'aria-expanded': guideOpen,
              'aria-controls': 'hello-guide',
              'aria-label': guideOpen ? t('guide.collapse') : t('guide.expand'),
              onClick: () => setGuideOpen(value => !value),
            },
            h('span', { style: styles.disclosureLabel },
              t('guide.toggle'),
              h('span', { style: styles.disclosureMode }, t('mode.' + mode + '.name'))),
            h('svg', {
              width: 12,
              height: 12,
              viewBox: '0 0 12 12',
              fill: 'none',
              'aria-hidden': true,
              style: { ...styles.chevron, transform: guideOpen ? 'rotate(90deg)' : 'none', transition: 'transform 120ms ease' },
            }, h('path', { d: 'M4.5 2.5 8 6l-3.5 3.5', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }))),

            guideOpen
              ? h('div', { id: 'hello-guide', style: styles.guide, 'aria-live': 'polite' },
                h('p', { style: styles.guideSummary }, guide.summary),
                guide.sections.map((section, index) => h('div', { key: index, style: styles.guideSection },
                  h('h3', { style: styles.guideTitle }, section.title),
                  h('ul', { style: styles.guideList },
                    section.items.map((item, itemIndex) => h('li', { key: itemIndex, style: styles.guideItem }, item))))))
              : null),

          h('section', { style: styles.section, 'aria-labelledby': 'hello-story-title' },
            h('div', { style: styles.storyHeader },
              h('h2', { id: 'hello-story-title', style: styles.sectionTitle }, t('story.title')),
              h('button', {
                type: 'button',
                role: 'switch',
                'aria-checked': autoComplete,
                'aria-label': t('story.autocomplete'),
                disabled: !hasStory || !hasApi,
                style: !hasStory || !hasApi
                  ? styles.toggleDisabled
                  : autoComplete ? styles.toggleOn : styles.toggleIdle,
                onClick: () => {
                  setAutoComplete(value => !value)
                  setGenerated('')
        setGeneratedZh('')
                  setCopied('idle')
                  setError(null)
                },
              },
              h('span', { style: autoComplete ? styles.toggleDotOn : styles.toggleDotOff, 'aria-hidden': true }),
              t('story.autocomplete'))),
            h('p', { style: styles.sectionHint }, t('story.hint')),
            h('textarea', {
              style: styles.textarea,
              value: story,
              rows: 5,
              placeholder: t('story.placeholder'),
              'aria-label': t('story.title'),
              onChange: event => {
                setStory(event.target.value)
                setGenerated('')
        setGeneratedZh('')
                setCopied('idle')
                setError(null)
                if (event.target.value.trim() === '') setAutoComplete(false)
              },
            }),
            h('div', { style: styles.counter }, story.length + ' ' + t('story.count')),
            h('div', { style: styles.apiRow },
              h('button', {
                type: 'button',
                role: 'switch',
                'aria-checked': useDsh,
                'aria-label': t('story.dsh'),
                style: useDsh ? styles.toggleOn : styles.toggleIdle,
                onClick: () => rememberDsh(!useDsh),
              },
              h('span', { style: useDsh ? styles.toggleDotOn : styles.toggleDotOff, 'aria-hidden': true }),
              t('story.dsh')),
              h('label', { htmlFor: 'hello-api-key', style: styles.apiLabel }, t('story.api')),
              h('input', {
                id: 'hello-api-key',
                type: 'password',
                value: apiKey,
                placeholder: useDsh ? t('story.dsh.hint') : t('story.api.placeholder'),
                autoComplete: 'off',
                spellCheck: false,
                disabled: useDsh,
                style: useDsh ? { ...styles.apiInput, ...styles.apiInputDisabled } : styles.apiInput,
                onChange: event => rememberApiKey(event.target.value),
              }),
              useDsh
                ? h('span', { style: styles.apiHint }, t('story.dsh.hint'))
                : hasKey
                  ? h('button', { type: 'button', style: styles.linkButton, onClick: () => rememberApiKey('') }, t('story.api.clear'))
                  : h('span', { style: styles.apiHint }, t('story.api.hint'))),
            dshInfo
              ? h('p', { style: styles.dshStatus }, dshInfo.available
                ? t('story.dsh.using') + ' · ' + dshInfo.provider + ' / ' + dshInfo.model
                : t('story.dsh.none'))
              : null,
            h('div', { style: styles.actions },
              h('button', {
                type: 'button',
                disabled: !hasStory || loading,
                style: !hasStory || loading ? styles.primaryDisabled : styles.primary,
                onClick: generate,
              }, loading ? t('story.generating') : t('story.generate')),
              loading
                ? h('span', { style: styles.progress, 'aria-hidden': true },
                  h('span', { style: styles.progressTrack }, h('span', { style: styles.progressBar })),
                  h('span', { style: styles.progressText }, t('story.progress') + ' ' + elapsed.toFixed(1) + 's'))
                : null,
              generated
                ? h('button', { type: 'button', style: styles.button, onClick: copyGenerated }, t('story.copy'))
                : null,
              copied === 'done' ? h('span', { style: styles.status }, t('story.copied')) : null,
              copied === 'failed' ? h('span', { style: styles.status }, t('story.copyFailed')) : null),
            error
              ? h('p', { style: styles.error, role: 'alert' }, error)
              : null,
            generated || generatedZh
              ? h('div', null,
                h('p', { style: styles.resultHint }, t('story.resultHint')),
                h('div', { style: styles.outputGrid },
                  h('div', { style: styles.outputCard },
                    h('div', { style: styles.outputHead },
                      h('span', { style: styles.outputTitle }, t('story.zh')),
                      generatedZh
                        ? h('button', {
                          type: 'button',
                          style: styles.linkButton,
                          onClick: () => copyPromptText(generatedZh),
                        }, t('story.copy'))
                        : null),
                    generatedZh
                      ? h('pre', { style: styles.outputBody }, generatedZh)
                      : h('p', { style: styles.outputEmpty }, t('story.zhEmpty'))),
                  h('div', { style: styles.outputCard },
                    h('div', { style: styles.outputHead },
                      h('span', { style: styles.outputTitle }, t('story.en')),
                      generated
                        ? h('button', {
                          type: 'button',
                          style: styles.linkButton,
                          onClick: () => copyPromptText(generated),
                        }, t('story.copy'))
                        : null),
                    generated
                      ? h('pre', { style: styles.outputBody }, generated)
                      : h('p', { style: styles.outputEmpty }, t('story.enEmpty')))))
              : null,
            h('div', { style: styles.history },
              h('div', { style: styles.historyHead },
                h('h3', { style: styles.historyTitle }, t('history.title')),
                h('span', { style: styles.historyCount }, String(history.length))),
              history.length === 0
                ? h('p', { style: styles.apiHint }, t('history.empty'))
                : h('ul', { style: styles.historyList },
                  history.map(entry => h('li', { key: entry.id, style: styles.historyItem },
                    h('button', {
                      type: 'button',
                      style: styles.historyRow,
                      'aria-expanded': historyOpenId === entry.id,
                      onClick: () => {
                        setHistoryOpenId(current => (current === entry.id ? null : entry.id))
                        setConfirmDeleteId(null)
                      },
                    },
                    h('span', { style: styles.historyMode }, String(entry.mode || '').toUpperCase()),
                    h('span', { style: styles.historyPreview }, String(entry.story || entry.prompt || '').slice(0, 40)),
                    h('span', { style: styles.historyTime }, formatWhen(entry.createdAt))),
                    historyOpenId === entry.id
                      ? h('div', { style: styles.historyBody },
                        entry.promptZh
                          ? h('div', { style: styles.outputGrid },
                            h('div', { style: styles.outputCard },
                              h('div', { style: styles.outputHead },
                                h('span', { style: styles.outputTitle }, t('story.zh'))),
                              h('pre', { style: styles.outputBody }, entry.promptZh)),
                            h('div', { style: styles.outputCard },
                              h('div', { style: styles.outputHead },
                                h('span', { style: styles.outputTitle }, t('story.en'))),
                              h('pre', { style: styles.outputBody }, entry.prompt)))
                          : h('pre', { style: styles.output }, entry.prompt),
                        h('div', { style: styles.actions },
                          h('button', {
                            type: 'button',
                            style: styles.button,
                            onClick: () => copyPromptText(entry.prompt),
                          }, t('story.copy')),
                          h('button', {
                            type: 'button',
                            style: styles.linkButton,
                            onClick: () => setConfirmDeleteId(entry.id),
                          }, t('history.delete'))),
                        confirmDeleteId === entry.id
                          ? h('div', {
                            style: styles.confirmBox,
                            role: 'alertdialog',
                            'aria-label': t('history.confirm'),
                          },
                          h('p', { style: styles.confirmText }, t('history.confirm')),
                          h('div', { style: styles.actions },
                            h('button', {
                              type: 'button',
                              style: styles.button,
                              onClick: () => setConfirmDeleteId(null),
                            }, t('history.cancel')),
                            h('button', {
                              type: 'button',
                              style: styles.danger,
                              onClick: () => deleteHistory(entry.id),
                            }, t('history.confirmDelete'))))
                          : null)
                      : null)))))))
    }

    /** The pill under the message composer; opens the console. */
    function DockPill({ t, openConsole }) {
      return h('button', {
        type: 'button',
        title: t('pill.hint'),
        onClick: openConsole,
        style: {
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          height: '22px',
          padding: '0 9px',
          border: '1px solid var(--dsw-alias-border-l1)',
          borderRadius: '999px',
          background: 'transparent',
          color: 'var(--dsw-alias-label-secondary)',
          font: 'inherit',
          fontSize: '12px',
          lineHeight: '1',
          whiteSpace: 'nowrap',
          cursor: 'pointer',
        },
      },
      h('span', {
        style: { width: '6px', height: '6px', borderRadius: '50%', background: 'var(--dsw-alias-brand-primary)', flex: 'none' },
        'aria-hidden': true,
      }),
      t('pill'))
    }

    /** The sidebar panel-list icon; the matching main panel opens on click. */
    function PanelIcon({ size, active }) {
      const edge = typeof size === 'number' && size > 0 ? size : 20
      return h('svg', {
        width: edge,
        height: edge,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': true,
        style: { display: 'block', color: active ? 'var(--dsw-alias-brand-primary)' : 'currentColor' },
      },
      h('rect', { x: 1.75, y: 2.75, width: 12.5, height: 10.5, rx: 2, stroke: 'currentColor', strokeWidth: 1.4 }),
      h('path', { d: 'M1.9 6.2h12.2', stroke: 'currentColor', strokeWidth: 1.4 }),
      h('path', { d: 'M4.3 4.5h.01M6.5 4.5h.01', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }))
    }

    return {
      inject: ['slots', 'locale', 'layout'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'zh', DICT.zh))
        ctx.effect(() => ctx.locale.register(NS, 'en', DICT.en))

        const t = ctx.locale.bind(NS)
        const locale = ctx.locale
        const openConsole = () => ctx.layout.selectPanel(PANEL)
        const openConversation = () => ctx.layout.selectPanel(null)

        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL },
          props => h(Console, { ...props, t, locale, openConversation })))

        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'hello-example',
          order: 5,
        }, () => h(DockPill, { t, openConsole })))

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL,
          order: 2,
          label: () => t('nav'),
        }, props => h(PanelIcon, { size: props.size, active: props.active })))
      },
    }
  },
})
