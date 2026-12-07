# 豆包 doubao-seed-tts-3.0 语音合成 API 使用文档

基于火山引擎豆包语音合成模型 3.0（`doubao-seed-tts-3.0`）的文本转语音接口，端点为 `POST /api/v3/text-to-speech/{voice_id}/streaming`。一次性提交完整文本（或 `ssml`），服务端通过 HTTP 流式逐行返回 JSONL 事件流（`text/plain; charset=utf-8`），客户端可边接收边解码 Base64 音频分片，并支持可选字词级字幕时间戳（`alignment`）。

可用音色见 [官方音色列表](/doubao-seed-tts-3.0-voice-list)，受支持语种与方言见 [语种与方言列表](/doubao-seed-tts-3.0-language-list)。

## 接口地址

| 接口 | 请求方式 | URL |
|---|---|---|
| 语音合成 | POST | `https://www.dmxapi.cn/api/v3/text-to-speech/{voice_id}/streaming` |

:::warning
请妥善保管您的 API Key！严禁将密钥泄露给他人、硬编码到代码中或提交到公开的代码仓库。如果怀疑密钥已泄露，请立即前往 DMXAPI 官网重新生成。
:::

## 模型名称

- `doubao-seed-tts-3.0`

## 语音合成示例代码

```python
import base64
import json
import os
from datetime import datetime

import requests

# API 配置
base_url = "https://www.dmxapi.cn"
voice_id = "multi_female_tuanzi_v3_uranus_bigtts"  # 必填路径参数：3.0 官方音色 ID（单个路径段，不能含 / ? # 或空白；完整列表见官方音色列表）
url = f"{base_url}/api/v3/text-to-speech/{voice_id}/streaming"
api_key = "sk-*****************************************"  # 替换为你的 DMXAPI 密钥
output_dir = "output"  # 音频保存目录，不存在时自动创建

# 请求头：
# - Content-Type (string, 必选): 必须为 application/json
# - Authorization (string, 必选): Bearer {api_key}，填写你的 DMXAPI 密钥
headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# 请求参数：
payload = {
    # 【text】(string, 普通文本输入时必选) 要合成的纯文本
    # 与 ssml 二选一互斥，不能同时提交非空值；最长 10000 字符（Unicode 字符数）。
    # 支持在文本中直接嵌入音频情感标签（Inline Tag），例如 "[laughs]好开心"、"[sighs]唉，算了"。
    # 计费规则：仅按输入字符计费，汉字（含日文汉字）每个算 2 个计费字符，其余字符/标点/空格/换行算 1 个。
    "text": "清晨的城市还没有完全醒来，街角的早餐店已经亮起了灯。蒸笼里冒出的热气混着豆浆的香味，慢慢飘到路口。赶早班车的人裹紧外套，一边看着手机，一边等着红灯变绿。",

    # 【ssml】(string, 可选) 完整 SSML 文本，与 text 二选一互斥；
    # 如需使用 SSML：注释掉上面的 "text" 行，再取消下面这行注释；
    # 最长 10000 字符，SSML 标签本身也会按官方字符规则全量计费（汉字 2，其余 1）。
    # "ssml": '<speak>你好，<break time="400ms"/>欢迎使用 DMXAPI 语音合成。</speak>',

    # 【model_id】(string, 可选) 模型 ID，默认 "doubao-seed-tts-3.0"
    "model_id": "doubao-seed-tts-3.0",

    # 【language_code】(string, 可选) 语种与方言代码，默认 "auto"，建议显式指定
    # 例如 "zh"、"en"、"ja"、"fr"、"zh-CN-x-shanghai"（上海话）等，完整语种与方言代码见语种列表文档
    "language_code": "zh",

    # 【output_format】(object, 可选) 音频输出格式、采样率和码率
    # - format (string): 默认 "mp3"，可选 "mp3"、"pcm"、"ogg_opus"
    # - sample_rate (integer): mp3/pcm 默认 24000 Hz，可选 8000 / 16000 / 22050 / 24000 / 32000 / 44100 / 48000；
    #   ogg_opus 固定为 48000 Hz（传入 output_format 时官方建议显式填写 sample_rate）
    # - bit_rate (integer): mp3/ogg_opus 默认 64000 bps，可选 64000 或 160000；mp3 采样率 8000 Hz 时仅支持 64000；pcm 请省略此字段
    "output_format": {
        "format": "mp3",
        "sample_rate": 24000,
        "bit_rate": 64000,
    },

    # 【voice_settings】(object, 可选) 语音表达效果配置（默认 null）
    # - speed (number): 语速倍率，默认 1.0，范围 0.5–2.0
    # - volume (number): 音量倍率，默认 1.0，范围 0.5–2.0
    # - pitch (integer): 音高偏移，默认 0，范围 -12–12
    # - instructions (string[]): 表达指令数组，默认 []，例如 ["温柔自然"]
    # - dialect_boost (boolean): 是否依据 instructions[0] 中的指令增强方言表现，默认 false
    "voice_settings": {
        "speed": 1.0,
        "volume": 1.0,
        "pitch": 0,
        "instructions": ["温柔自然"],
        # "dialect_boost": False,
    },

    # 【enable_subtitle】(boolean, 可选) 默认 false；设为 true 后支持当前语种时通过 alignment 事件返回字词级时间戳，并自动保存为 *_alignment.json
    # 注意：使用 language_code="auto" 且开启 enable_subtitle=True 时，若首段识别语种不支持字幕时间戳，接口会直接拒绝请求。
    # "enable_subtitle": True,

    # 【pronunciation_dictionary】(object, 可选) 发音词典，通过 tone 数组定义发音修正或文本替换规则（默认 null）
    # 每条用 "/" 分隔原词和修正内容：发音修正如 "北京/(bei3)(jing1)"；文本替换如 "omg/oh my god"
    # "pronunciation_dictionary": {"tone": ["北京/(bei3)(jing1)", "omg/oh my god"]},

    # 【session_id】(string, 可选) 段落或多轮对话上下文 UUID，同一段对话多次串行合成可传相同 UUID；
    # 独立对话请使用不同 UUID，服务端保留的历史上下文受轮数和超时时间限制。
    # "session_id": "550e8400-e29b-41d4-a716-446655440000",

    # 【watermark】(object, 可选) 水印配置（默认不添加水印）
    # - aigc_watermark (boolean): 默认 false，开启后在合成结尾增加音频节奏标识
    # - aigc_metadata (object): 隐式水印配置，包含：
    #     enable (boolean): 默认 false，是否启用隐式水印
    #     content_producer (string): 合成服务提供者的名称或编码
    #     produce_id (string): 内容制作编号
    #     content_propagator (string): 内容传播服务提供者的名称或编码
    #     propagate_id (string): 内容传播编号
    # "watermark": {
    #     "aigc_watermark": False,
    #     "aigc_metadata": {
    #         "enable": False,
    #         "content_producer": "",
    #         "produce_id": "",
    #         "content_propagator": "",
    #         "propagate_id": "",
    #     },
    # },

    # 【text_normalization】(boolean, 可选) 文本归一化（自动处理数字、日期等），默认 true
    # "text_normalization": True,

    # 【enable_markdown_filter】(boolean, 可选) 是否解析输入文本中的 Markdown 格式（需朗读 LaTeX 文本时须设为 true），默认 false
    # "enable_markdown_filter": False,

    # 【silence_duration】(number, 可选) 在整段文本最后一句末尾追加的静音时长（ms），默认 0，范围 0–30000
    # "silence_duration": 0,
}


def main():
    # stream=True 实时逐行接收 JSONL；timeout 为 (建立连接秒数, 两次读取之间最长等待秒数)
    response = requests.post(url, headers=headers, json=payload, stream=True, timeout=(10, 300))
    print("status:", response.status_code)
    if not response.ok:
        # HTTP 非 200 时返回错误 JSON
        print(response.text)
    response.raise_for_status()

    content_type = response.headers.get("Content-Type", "").split(";")[0].strip().lower()
    if content_type not in ("text/plain", "application/x-ndjson", "application/jsonl"):
        print(response.text)
        raise RuntimeError(f"预期 JSONL 流，实际 Content-Type: {content_type or '空'}")

    # 每条 audio 事件里的 Base64 必须单独解码后再按序拼接字节，不能先拼 Base64 字符串再解码
    audio_parts = []
    alignments = []
    alignment_words = []
    final_received = False
    audio_count = 0

    for raw_line in response.iter_lines(decode_unicode=True):
        if not raw_line or not raw_line.strip():
            continue  # 跳过空行
        event = json.loads(raw_line)
        event_type = event.get("event")

        if event_type == "ready":
            print("ready, session_id:", event.get("session_id"))
        elif event_type == "audio":
            audio = event.get("audio")
            if not audio:
                raise RuntimeError("audio 事件缺少 audio 字段")
            audio_parts.append(base64.b64decode(audio))
            audio_count += 1
            print(f"收到音频分片 {audio_count}，累计 {sum(len(p) for p in audio_parts)} 字节")
        elif event_type == "alignment":
            # enable_subtitle=True 时触发，结构为 {text, words[{word, startTime, endTime}], phonemes}
            alignments.append(event)
            alignment_words.extend(event.get("words") or [])
        elif event_type == "final":
            final_received = event.get("reason") == "TTS_STREAM_FINAL_REASON_CLOSED" or bool(event.get("is_final"))
            print("final:", json.dumps(event, ensure_ascii=False))
        elif event_type == "error":
            # 业务错误事件：{"event":"error","error":{"type","code","message","param","request_id"}}
            raise RuntimeError(f"合成失败: {json.dumps(event, ensure_ascii=False)}")

    if not final_received:
        raise RuntimeError("流在收到 final 结束事件前断开，已放弃保存不完整音频")
    if not audio_parts:
        raise RuntimeError("没有收到任何音频分片")

    fmt = str(payload.get("output_format", {}).get("format", "mp3")).strip().lower()
    extension = {"mp3": "mp3", "ogg_opus": "ogg", "pcm": "pcm"}.get(fmt, "bin")
    os.makedirs(output_dir, exist_ok=True)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    output_path = os.path.join(output_dir, f"{timestamp}_1.{extension}")
    with open(output_path, "wb") as f:
        f.write(b"".join(audio_parts))
    print("saved:", output_path)
    print("bytes:", sum(len(p) for p in audio_parts), "chunks:", audio_count)
    if alignments:
        subtitle_path = os.path.join(output_dir, f"{timestamp}_alignment.json")
        with open(subtitle_path, "w", encoding="utf-8") as f:
            json.dump(alignments, f, ensure_ascii=False, indent=2)
        print("saved alignment:", subtitle_path, "words:", len(alignment_words))


if __name__ == "__main__":
    main()
```

## 返回示例

::: code-group

```text [运行输出示例]
status: 200
ready, session_id: 3065f8c5-784a-4041-9ccb-c8cf9297c223
收到音频分片 1，累计 2541 字节
收到音频分片 2，累计 5613 字节
收到音频分片 3，累计 8877 字节
# ... 中间分片省略 ...
收到音频分片 35，累计 117549 字节
收到音频分片 36，累计 120621 字节
final: {"event": "final", "reason": "TTS_STREAM_FINAL_REASON_CLOSED", "is_final": true}
saved: output\20261202_214009_1.mp3
bytes: 120621 chunks: 36
```

```json [JSONL 原始事件格式（按行返回）]
{"event":"ready","session_id":"3065f8c5-784a-4041-9ccb-c8cf9297c223"}
{"event":"audio","audio":"<base64_audio_chunk_1>"}
{"event":"audio","audio":"<base64_audio_chunk_2>"}
{"event":"final","is_final":true,"reason":"TTS_STREAM_FINAL_REASON_CLOSED"}
```

:::

## 请求参数说明

### 路径参数

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `voice_id` | string | 必填 | 官方 3.0 音色 ID（单个路径段，不能含 `/`、`\`、`?`、`#`、空白或控制字符），完整列表见 [官方音色列表](/doubao-seed-tts-3.0-voice-list)。 |

### 请求头

| 请求头 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `Content-Type` | string | 必填 | 必须为 `application/json`。 |
| `Authorization` | string | 必填 | `Bearer <DMXAPI_API_KEY>`（令牌认证）。 |

### 请求体参数

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `text` | string | 条件必填 | 要合成的纯文本，普通文本输入时必填，最长 10000 字符；与 `ssml` 二选一互斥，不能同时提交非空值。支持直接嵌入音频情感标签（如 `[laughs]`、`[sighs]`）。 |
| `ssml` | string | 条件必填 | 完整 SSML 文本，最长 10000 字符；与 `text` 二选一互斥，SSML 标签本身同样计入输入计费字符。 |
| `model_id` | string | 可选 | 模型 ID，默认 `doubao-seed-tts-3.0`。 |
| `language_code` | string | 可选 | 语种与方言代码，默认 `auto`，建议显式指定。全部 119 种受支持语种及方言代码见 [语种与方言列表](/doubao-seed-tts-3.0-language-list)。 |
| `output_format` | object | 可选 | 音频输出格式配置。包含 `format`（默认 `mp3`，可选 `mp3`、`pcm`、`ogg_opus`）、`sample_rate`（`mp3`/`pcm` 默认 `24000`，可选 `8000` / `16000` / `22050` / `24000` / `32000` / `44100` / `48000`；`ogg_opus` 固定 `48000`）、`bit_rate`（`mp3`/`ogg_opus` 默认 `64000`，可选 `64000` 或 `160000`；`mp3` 采样率 `8000` Hz 时仅支持 `64000`；`pcm` 请省略此字段）。 |
| `voice_settings` | object | 可选 | 语音表达效果配置（默认 `null`）。包含 `speed`（语速 `0.5–2.0`，默认 `1.0`）、`volume`（音量 `0.5–2.0`，默认 `1.0`）、`pitch`（音高偏移 `-12–12` 整数，默认 `0`）、`instructions`（表达指令数组，如 `["温柔自然"]`）、`dialect_boost`（默认 `false`，依据 `instructions[0]` 增强方言表现）。 |
| `enable_subtitle` | boolean | 可选 | 默认 `false`。设为 `true` 且当前语种支持字幕时间戳时，通过 `alignment` 事件返回字词级时间戳。使用 `language_code: "auto"` 时若首段识别语种不支持字幕，接口会直接拒绝请求。 |
| `pronunciation_dictionary` | object | 可选 | 发音词典（默认 `null`），通过 `tone` 字符串数组定义发音修正或文本替换规则，例如 `{"tone": ["北京/(bei3)(jing1)", "omg/oh my god"]}`。 |
| `session_id` | string | 可选 | 段落或多轮对话上下文 UUID，同一段对话多次串行合成可传相同 UUID，独立对话使用不同 UUID；服务端保留的历史上下文受轮数和超时时间限制。 |
| `watermark` | object | 可选 | 水印配置（默认不添加）。包含 `aigc_watermark`（boolean，默认 `false`，结尾增加音频节奏标识）与 `aigc_metadata`（隐式水印配置，含 `enable` 是否启用、`content_producer` 合成服务提供者名称或编码、`produce_id` 内容制作编号、`content_propagator` 传播服务提供者名称或编码、`propagate_id` 内容传播编号）。 |
| `text_normalization` | boolean | 可选 | 文本归一化（自动处理数字、日期等），默认 `true`。 |
| `enable_markdown_filter` | boolean | 可选 | 是否解析输入文本中的 Markdown 格式，默认 `false`；如需朗读 LaTeX 文本，须设为 `true`。 |
| `silence_duration` | number | 可选 | 在整段文本最后一句末尾追加的静音时长（ms），默认 `0`，范围 `0–30000`。 |

<p align="center">
  <small>© 2026 DMXAPI 豆包 doubao-seed-tts-3.0 语音合成</small>
</p>
