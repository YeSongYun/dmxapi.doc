# 豆包 doubao-seed-tts-3.0 音频情感标签（Inline Tag）列表

在调用 `doubao-seed-tts-3.0` 语音合成时，可直接在请求体的 `text` 文本中嵌入 `[tag]` 形式的音频情感标签（Inline Tag），用来控制后续语音的情绪、语速、音高、音量或插入笑声、叹气等副语言声效，标签本身不会被朗读。

:::tip
下表共收录官方全部 **82 个**音频情感标签（情绪和基础属性控制类 **54 个** + 副语言声效类 **28 个**）。本接口支持全部 82 个标签，中英文标签均可生效（须使用英文半角方括号 `[]`）；Seed-TTS 3.0 已不再使用 2.0 时期的 `[#...]` 指令格式。
:::

## 使用示例

```json
{
  "text": "[happy] 这家路边摊的麻辣烫绝了呀... [coughs] 我的妈呀... [hurried] 快点快点... [sighs] 总算活过来了...",
  "model_id": "doubao-seed-tts-3.0",
  "language_code": "zh"
}
```

```json
{
  "text": "[in pain] Come on, push through it! ... [groans] Don't drop it now ... [panting] Holy cow, I actually did it. [happy] I cannot believe I finally hit that personal record!",
  "model_id": "doubao-seed-tts-3.0",
  "language_code": "en"
}
```

## 情绪和基础属性控制类（54 个）

用于调节标签之后文本的情绪、语气、音高、语速、音量和发声状态。控制标签会持续作用于后续文本，直到遇到下一个控制标签或长文本在服务端切轮为止；建议在情绪转折处显式切换控制标签（例如 `[sad] ... [happy] ...`）。

| 序号 | 英文标签 | 中文标签 |
|---|---|---|
| 1 | `[happy]` | `[开心]` |
| 2 | `[excited]` | `[兴奋]` |
| 3 | `[bored]` | `[无聊]` |
| 4 | `[sad]` | `[伤心]` |
| 5 | `[distressed]` | `[心理痛苦]` |
| 6 | `[angry]` | `[生气]` |
| 7 | `[nervous]` | `[紧张]` |
| 8 | `[fearful]` | `[恐惧]` |
| 9 | `[panicked]` | `[恐慌]` |
| 10 | `[surprised]` | `[惊讶]` |
| 11 | `[disgusted]` | `[厌恶]` |
| 12 | `[curious]` | `[好奇]` |
| 13 | `[puzzled]` | `[疑惑]` |
| 14 | `[confident]` | `[自信]` |
| 15 | `[commanding]` | `[命令]` |
| 16 | `[pleading]` | `[恳求]` |
| 17 | `[reassuring]` | `[安抚]` |
| 18 | `[sarcastic]` | `[讽刺]` |
| 19 | `[laughing]` | `[边笑边说]` |
| 20 | `[crying]` | `[边哭边说]` |
| 21 | `[disappointed]` | `[失望]` |
| 22 | `[hopeless]` | `[无望]` |
| 23 | `[desperate]` | `[急切无助]` |
| 24 | `[frustrated]` | `[挫败]` |
| 25 | `[worried]` | `[担心]` |
| 26 | `[embarrassed]` | `[尴尬]` |
| 27 | `[guilty]` | `[愧疚]` |
| 28 | `[very low pitch]` | `[音高很低]` |
| 29 | `[low pitch]` | `[音高低]` |
| 30 | `[high pitch]` | `[音高高]` |
| 31 | `[very high pitch]` | `[音高很高]` |
| 32 | `[very slow]` | `[语速很慢]` |
| 33 | `[slow]` | `[慢速]` |
| 34 | `[fast]` | `[快速]` |
| 35 | `[very fast]` | `[语速很快]` |
| 36 | `[very quiet]` | `[极低音量]` |
| 37 | `[quiet]` | `[低音量]` |
| 38 | `[loud]` | `[高音量]` |
| 39 | `[very loud]` | `[极高音量]` |
| 40 | `[whispering]` | `[耳语]` |
| 41 | `[soft]` | `[轻柔发声]` |
| 42 | `[shouting]` | `[大喊]` |
| 43 | `[muttering]` | `[咕哝]` |
| 44 | `[weak]` | `[无力]` |
| 45 | `[tired]` | `[疲惫]` |
| 46 | `[in pain]` | `[疼痛中说话]` |
| 47 | `[panting]` | `[边喘气边说]` |
| 48 | `[trembling]` | `[声音颤抖]` |
| 49 | `[stammering]` | `[结巴]` |
| 50 | `[sympathetic]` | `[同情]` |
| 51 | `[serious]` | `[严肃]` |
| 52 | `[hurried]` | `[急促]` |
| 53 | `[indifferent]` | `[冷漠]` |
| 54 | `[thoughtful]` | `[若有所思]` |

## 副语言声效类（28 个）

用于在标签所在位置插入非语音人声效果，不会改变前后文本的原有情绪风格。请勿与正文中的拟声词重复书写（例如避免写 `[laughs] 哈哈哈`）。

| 序号 | 英文标签 | 中文标签 |
|---|---|---|
| 1 | `[laughs]` | `[笑声]` |
| 2 | `[chuckles]` | `[轻笑]` |
| 3 | `[giggles]` | `[咯咯笑]` |
| 4 | `[whimpers]` | `[呜咽]` |
| 5 | `[cries]` | `[哭声]` |
| 6 | `[sobs]` | `[抽泣]` |
| 7 | `[wails]` | `[嚎哭]` |
| 8 | `[screams]` | `[尖叫]` |
| 9 | `[scoffs]` | `[轻蔑哼声]` |
| 10 | `[inhales]` | `[吸气]` |
| 11 | `[inhales deeply]` | `[深吸气]` |
| 12 | `[gasps]` | `[倒吸气]` |
| 13 | `[exhales]` | `[呼气]` |
| 14 | `[exhales sharply]` | `[急促呼气]` |
| 15 | `[sighs]` | `[叹气]` |
| 16 | `[pants]` | `[喘息]` |
| 17 | `[wheezing]` | `[喘鸣]` |
| 18 | `[clears throat]` | `[清嗓]` |
| 19 | `[coughs]` | `[咳嗽]` |
| 20 | `[grunts]` | `[闷哼]` |
| 21 | `[groans]` | `[呻吟]` |
| 22 | `[sniffs]` | `[抽鼻子]` |
| 23 | `[sneezes]` | `[打喷嚏]` |
| 24 | `[smacks lips]` | `[咂嘴]` |
| 25 | `[clicks tongue]` | `[啧舌]` |
| 26 | `[yawns]` | `[打哈欠]` |
| 27 | `[laughing hysterically]` | `[失控狂笑]` |
| 28 | `[swallows]` | `[吞咽]` |

## 使用规则与注意事项

- **方括号格式**：仅支持英文半角方括号 `[]`，不支持中文方括号 `【】`。
- **与 `ssml` 互斥**：音频情感标签仅在 `text` 模式下生效，`ssml` 模式下不支持 Inline Tag。
- **标签校验与长度上限**：`[]` 内字符长度不超过 100 时，服务端会按官方标签集合校验，未命中的自定义写法（如 `[*sad*]`、`[开心到飞起]`）会被直接过滤且不朗读；超过 100 字符时会当成普通正文朗读。
- **不可与 Markdown 嵌套**：`enable_markdown_filter` 开启时，不支持 `# [happy] 标题`、`*[happy] 加粗*` 等标题/强调嵌套，也不支持多层嵌套括号（`[[[...]]]`）或 Markdown 链接 `[text](url)`。
- **计费说明**：嵌入 `text` 中的标签字符同样计入输入计费字符（汉字计 2，英文字符与方括号计 1，同等效果下英文标签更省字符数）。

<p align="center">
  <small>© 2026 DMXAPI 豆包 doubao-seed-tts-3.0 音频情感标签</small>
</p>
