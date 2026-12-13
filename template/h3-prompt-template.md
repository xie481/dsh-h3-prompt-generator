# MiniMax H3 官方提示词模板（整理自官方文档）

官方要求：**提示词正文用英文写**，对白/歌词与画面可见文字保留原语言（对白放 `<d>` 内，屏幕文字放英文双引号）。

## 一、基础模式骨架（T2VA / I2VA / FL2VA / L2VA）

```text
integrated_multimodal_description: [Shot 1] <风格 + 初始构图 + 主体/场景/关键道具 + 动作反应 + 运镜>。 [Shot 2] At 00:03.500, the camera cuts to <新信息>...

overall_soundscape: <1–4 句：环境声 + 动作声 + 非语言人声；完全静音才写 N/A>

non_diegetic_music: <1–3 句：只有观众能听到的配乐（配器/速度/节奏/力度变化）；没有则写 N/A>
```

## 二、按模式补的首行指令（必须第一行，后接一个空行）

| 模式 | 首行 |
| :- | :- |
| T2VA 文生视频 | 无首行，直接写三个字段 |
| I2VA 首帧 | `For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.` |
| FL2VA 首尾帧 | `How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from Shot N) aligns with the S.SS-second mark of the target video.` |
| L2VA 尾帧 | `How the reference pictures align with the target video — <Picture 1> (from [Shot N]) aligns with the S.SS-second mark of the target video.` |

`N` = 实际最后一个镜头序号；`S.SS` = 视频有效时长，两位小数。

## 三、全参考模式骨架（Ref2VA，六段固定顺序）

```text
subject_definitions:
<Subject 1> is <可复用的可见内容：人/物/场景/风格/动作> ...
<Picture 1> is <作为首帧/关键帧/尾帧/构图锚点的图> ...
<Video 1> is <被编辑/续写的源视频，或提供剪辑节奏结构> ...
<Audio 1> is <音色/BGM/音效参考，绑定说话人时写 (Sx)> ...

summary:
[reference generation + audio reuse] <一段话概括目标视频与参考关系>

retention_analysis:
<Subject 1> (appears in [Shot 1], [Shot 3]): fully_preserved - <保留了哪些特征>
<Audio 1>: reference - <只参考音色，不复制原信号>

detailed_description:
<1–2 句英文定风格>
[Shot 1] <按播放顺序分镜描述，参考标签在首次出现的镜头内自然插入>。
[Shot 2] At 00:09.000, the shot cuts to ...

overall_soundscape:
<环境声与物理声在整个视频中的总结>

non_diegetic_music:
<仅观众可听的配乐；没有写 N/A>
```

可见内容标记：`fully_preserved` / `partially_preserved` / `attribute_transfer` / `weak_reference`
音频标记：`fully_copy` / `partially_copy` / `reference` / `weak_reference`
任务类型前缀：`keyframe completion`、`reference generation`、`video editing`、`video continuation`、`audio reuse`、`audio reference`（多选用 ` + ` 连接）

## 四、规则速查

- **镜头**：`[Shot 1]` 从 0.00s 起且不写时间戳；后续镜头写单点切点 `[Shot 2] At 00:03.500, the camera cuts to...`，时间严格递增且在时长内。
- **运镜**：运动方式 + 幅度 + 速度，写成句中动作，不堆标签。方式：`Zoom In/Out`、`Push In/Pull Out`、`Pan Left/Right`、`Truck Left/Right`、`Tilt Up/Down`、`Pedestal Up/Down`、`Arc Shot`、`Tracking Shot`、`Static Shot`、`Shake Slightly/Strongly`、`POV`、`Roll Clockwise/Counterclockwise`；幅度仅 `with small amplitude` / `with large amplitude`；速度仅 `at slow speed` / `at fast speed`；中等幅度、常速则省略。
- **对白**：说话人给 `(S1)`、`(S2)`，合唱/齐说 `(S1,S2)`，同一人跨镜头沿用同一 ID；识别信息（年龄/性别/画内画外/音高/音色/语速/口音）写在 `<d>` 外；`<d>[English] ...</d>` 内只放语言标记与原文，逐字保留、不翻译。
- **画外音**：`says in an off-screen voiceover`，并说明嘴唇闭合；跨切用 `<scenetrans>`；被片尾截断用 `<cutoff>`。
- **屏幕文字**：`A red neon sign reading "营业中" glows above the doorway.` 逐字保留。
- **长度**：官方 API 单个 `text` ≤ 7000 字符；Ref2VA 的 `detailed_description` 生成任务一般 350–500 英文词。
- **不要写负面清单**（基础模式 cfg=1 无负面分支），改为正面描述。

## 五、官方 T2VA 示例（可直接套改）

```text
integrated_multimodal_description: [Shot 1] Live-action, cinematic, a medium-wide shot frames a baker opening the shutters of a small street bakery before sunrise. The camera pushes in with small amplitude at slow speed as the middle-aged baker with a calm, slightly raspy voice (S1) places a fresh loaf on the wooden counter and says: <d>[English] First batch of the morning.</d> [Shot 2] At 00:05.000, the camera cuts to a close-up of steam rising from the sliced bread while the baker's final words carry over from the previous shot.

overall_soundscape: Wooden shutters scrape open over a quiet street as trays clink softly inside the bakery. The doorbell rings once, followed by light footsteps and the crisp sound of bread being sliced.

non_diegetic_music: A soft acoustic-guitar pattern at a moderate tempo, joined by sparse upright-bass notes and a gentle fade at the end.
```

