---
outline: [2, 3]
---

# ElevenLabs v4 Turbo 语音合成 API 使用文档

ElevenLabs v4 Turbo 可以用指定音色朗读文本，适合对合成速度有要求的语音播报和对话配音。需要在一次请求中拿到音频链接时，使用[同步语音合成](#sync)。需要先拿到任务 ID、稍后再下载音频时，使用[异步语音合成](#async)。

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| [同步合成](#sync-code) | POST | `https://www.dmxapi.cn/v1/wand/tts/sync_tts` |
| [异步提交](#submit) | POST | `https://www.dmxapi.cn/v1/wand/tts/async_tts` |
| [查询异步任务](#query) | GET | `https://www.dmxapi.cn/v1/wand/tts/tasks/{task_id}` |

## 模型名称

- `eleven_v4_turbo`

## 同步语音合成 {#sync}

### 同步示例代码 {#sync-code}

以下脚本朗读“早上好。”，从 `output.data` 获取下载链接，随即将 MP3 保存到当前目录。同步结果仅在本次请求中返回。分段朗读时，可在 `previous_text` 填入上一段的文字。

```python
from datetime import datetime
from pathlib import Path

import requests


# API 配置
url = "https://www.dmxapi.cn/v1/wand/tts/sync_tts"
api_key = "sk-*****************************************"

# 请求头
headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
}

# 请求参数
payload = {
    # 【model】(字符串，必填)
    "model": "eleven_v4_turbo",

    # 【text】(字符串，必填) 要朗读的文字，最多 10000 个字符，空格、标点、换行和音频标签均计入长度。
    "text": "早上好。",

    # 【voice】(字符串，必填) 顶层音色 ID，区分大小写。本例使用 Chenxi，其他 ID 见本文“可用音色”。
    "voice": "ViTvuF8A56Fkd5Wt4aKC",

    # 【voice_settings】(对象，可选) 只对本次合成生效。以下为原厂通用设置，具体效果取决于音色。
    # "voice_settings": {
    #     # 【stability】(数字，可选) 稳定性 0 到 1，默认 0.5。数值较低时情感变化更大。
    #     "stability": 0.5,
    #     # 【speed】(数字，可选) 语速倍率为正数，默认 1.0，小于 1.0 减速，大于 1.0 加速。
    #     "speed": 1.0,
    #     # 【similarity_boost】(数字，可选) 音色相似度 0 到 1，默认 0.75。
    #     "similarity_boost": 0.75,
    #     # 【style】(数字，可选) 风格强化程度 0 到 1，默认 0，增大后可能增加延迟。
    #     "style": 0.0,
    #     # 【use_speaker_boost】(布尔值，可选) 是否增强说话人相似度，默认 True，依模型支持而定。
    #     "use_speaker_boost": True,
    #     # 【clone_strength】(数字，可选) 范围 0 到 1，仅适用于已为此模型微调的专业克隆音色，默认值未公布。
    #     # "clone_strength": 0.0,
    # },

    # 【previous_text】(字符串，可选) 前一段文本，仅同步请求可传。需要衔接上下文时填写。
    # "previous_text": "电台的朋友们，早上好。",

    # 【audio_setting】(对象，可选) 设置输出音频参数。省略时由服务端选择。
    "audio_setting": {
        # 【format】(字符串，可选) 音频编码。本例下载和校验 MP3 文件。
        "format": "mp3",
        # 【sample_rate】(整数，可选) 采样率，单位 Hz。同步 MP3 可使用 24000 或 44100。
        "sample_rate": 44100,
        # 【bitrate】(整数，可选) 码率，单位 kbps。省略时由服务端选择。
        # "bitrate": 128,
    },

    # 【output_format】(字符串，可选) 默认 url，在 output.data 返回音频链接。编码由 audio_setting.format 指定。
    "output_format": "url",
}


def main():
    if not api_key.strip() or "*" in api_key:
        raise ValueError("请先填写 DMXAPI 令牌")

    response = requests.post(url, headers=headers, json=payload, timeout=600, allow_redirects=False)
    print("status:", response.status_code)
    response.raise_for_status()
    result = response.json()
    if result.get("status") == "failed" or result.get("error"):
        error = result.get("error") or {}
        raise RuntimeError(error.get("message_zh") or error.get("message") or "语音合成失败")
    if result.get("status") != "completed":
        raise RuntimeError(f"同步合成未完成，状态为 {result.get('status')}")

    link = (result.get("output") or {}).get("data")
    content = download_mp3(link)
    if len(content) < 4 or not (content.startswith(b"ID3") or
                                (content[0] == 0xFF and content[1] & 0xE0 == 0xE0)):
        raise ValueError("音频为空或缺少 MP3 文件头")
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
    path = Path.cwd() / f"{payload['model']}_{stamp}.mp3"
    path.write_bytes(content)
    print("saved", path)


def download_mp3(link):
    # 下载签名链接时无需携带 DMXAPI 令牌。
    if not isinstance(link, str) or not link.startswith("https://"):
        raise ValueError("缺少有效的音频下载链接")
    try:
        audio = requests.get(link, timeout=120)
        print("status:", audio.status_code)
        audio.raise_for_status()
    except requests.RequestException:
        raise RuntimeError("音频下载失败，请检查网络和链接有效期") from None
    mime = audio.headers.get("Content-Type", "").lower()
    if audio.status_code != 200 or "html" in mime or "json" in mime:
        raise ValueError("下载地址未返回音频文件")
    return audio.content


if __name__ == "__main__":
    main()
```

### 同步返回示例 {#sync-response}

`status` 为 `completed` 时可以下载音频。`usage.chars` 是输入字符数，`usage.total_tokens` 是计费用量。下方链接已替换为示例地址。

```json
{
  "created_at": 1798011389,
  "id": "task_FlfSD5CuM3PnnlApSu9W3EX4yIIADNDF",
  "object": "eleven_v4_turbo",
  "output": {
    "data": "https://example.com/audio/eleven_v4_turbo-sync.mp3",
    "response_format": "mp3",
    "sample_rate": 44100
  },
  "request_id": "4d7c74c2-0652-4d5e-9d26-92fb2ac50f91",
  "status": "completed",
  "usage": {
    "chars": 4,
    "total_tokens": 120,
    "cost": "¥0.0012"
  }
}
```

## 异步语音合成 {#async}

先运行[提交脚本](#submit)，再将返回的 `id` 填入[查询脚本](#query)。已有任务 ID 时可以直接查询。

:::warning 异步任务，请妥善保存任务 ID
查询时使用异步提交响应顶层的 `id`。`request_id` 只标识单次请求。查询超时后可用原任务 ID 继续查询，重新提交会创建新任务。
:::

### 提交任务示例代码 {#submit}

指定 `audio_setting.format` 为 `mp3` 时，须填写 `audio_setting.bitrate`，单位为 kbps。采样率支持 22050、24000 和 44100 Hz。

```python
import json

import requests


# API 配置
url = "https://www.dmxapi.cn/v1/wand/tts/async_tts"
api_key = "sk-*****************************************"

# 请求头
headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
}

# 请求参数
payload = {
    # 【model】(字符串，必填)
    "model": "eleven_v4_turbo",

    # 【text】(字符串，必填) 要朗读的文字，最多 10000 个字符，空格、标点、换行和音频标签均计入长度。
    "text": "早上好。",

    # 【voice】(字符串，必填) 顶层音色 ID，区分大小写。本例使用 Chenxi，其他 ID 见本文“可用音色”。
    "voice": "ViTvuF8A56Fkd5Wt4aKC",

    # 【voice_settings】(对象，可选) 只对本次合成生效。以下为原厂通用设置，具体效果取决于音色。
    # "voice_settings": {
    #     # 【stability】(数字，可选) 稳定性 0 到 1，默认 0.5。数值较低时情感变化更大。
    #     "stability": 0.5,
    #     # 【speed】(数字，可选) 语速倍率为正数，默认 1.0，小于 1.0 减速，大于 1.0 加速。
    #     "speed": 1.0,
    #     # 【similarity_boost】(数字，可选) 音色相似度 0 到 1，默认 0.75。
    #     "similarity_boost": 0.75,
    #     # 【style】(数字，可选) 风格强化程度 0 到 1，默认 0，增大后可能增加延迟。
    #     "style": 0.0,
    #     # 【use_speaker_boost】(布尔值，可选) 是否增强说话人相似度，默认 True，依模型支持而定。
    #     "use_speaker_boost": True,
    #     # 【clone_strength】(数字，可选) 范围 0 到 1，仅适用于已为此模型微调的专业克隆音色，默认值未公布。
    #     # "clone_strength": 0.0,
    # },

    # 【audio_setting】(对象，可选) 设置输出音频参数。省略时由服务端选择。
    "audio_setting": {
        # 【format】(字符串，可选) 音频编码。本例下载和校验 MP3 文件。
        "format": "mp3",
        # 【sample_rate】(整数，可选) 异步 MP3 的采样率可选 22050、24000 或 44100 Hz。
        "sample_rate": 24000,
        # 【bitrate】(整数，条件必填) 指定 mp3 时须填写正整数，单位 kbps。
        "bitrate": 48,
    },

    # 【output_format】(字符串，可选) 可选 url（默认）和 hex。建议用 url，完成后从 output.audio_url 下载。
    "output_format": "url",
}


def main():
    if not api_key.strip() or "*" in api_key:
        raise ValueError("请先填写 DMXAPI 令牌")

    response = requests.post(url, headers=headers, json=payload, timeout=60, allow_redirects=False)
    print("status:", response.status_code)
    response.raise_for_status()
    result = response.json()
    print(json.dumps(result, ensure_ascii=False, indent=2))
    if result.get("status") == "failed" or result.get("error"):
        error = result.get("error") or {}
        raise RuntimeError(error.get("message_zh") or error.get("message") or "语音合成失败")
    if not result.get("id"):
        raise ValueError("响应中缺少任务 ID")
    print("task_id:", result["id"])


if __name__ == "__main__":
    main()
```

### 提交返回示例 {#submit-response}

`queued` 表示任务已进入队列。复制你自己收到的 `id`，保留 `task_` 前缀。

```json
{
  "created_at": 1798011390,
  "id": "task_9HE2ZPi7zqfWsBlK80Up9fyIFlYgwjMH",
  "request_id": "4fff3108-1114-4d46-8945-cd23359ba031",
  "status": "queued"
}
```

### 查询与下载示例代码 {#query}

将上一步返回的 `id` 填入 `task_id`，使用同一枚令牌运行以下脚本。脚本默认每 3 秒查询一次，最多等待 300 秒。它会在当前目录创建以任务 ID 命名的文件夹，将最终响应写入 `result.json`，成功时再保存 `audio.mp3`。

| `status` | 如何处理 |
| --- | --- |
| `queued`、`in_progress` | 任务在排队或合成中，稍后再查询。 |
| `completed` | 从 `output.audio_url` 获取下载链接，尽快保存音频。 |
| `failed` | 检查 `error.code`、`error.message_zh` 或 `error.message`。即使 HTTP 状态码为 200，任务也可能失败。 |

推荐使用默认的 `output_format="url"`。选择 `hex` 时，若 `output.data` 返回十六进制音频，脚本会直接解码。长文本请用 `url`，避免音频数据超出任务结果的大小限制。

```python
import json
import time
from pathlib import Path
from urllib.parse import quote

import requests


# API 配置
url = "https://www.dmxapi.cn/v1/wand/tts/tasks/"
api_key = "sk-*****************************************"

# 请求头
headers = {"Authorization": f"Bearer {api_key}"}

# 请求参数
# 【task_id】(字符串，必填) 粘贴提交响应顶层的 id，保留 task_ 前缀。
task_id = ""

# 以下为本地轮询设置，单位为秒。
poll_interval = 3
wait_timeout = 300


def main():
    if not api_key.strip() or "*" in api_key:
        raise ValueError("请先填写 DMXAPI 令牌")
    current_id = task_id.strip()
    if not current_id.startswith("task_") or not current_id.replace("_", "").replace("-", "").isalnum():
        raise ValueError("请填写提交响应中的完整任务 ID")

    result = wait_for_result(current_id)
    folder = Path.cwd() / current_id
    folder.mkdir(exist_ok=True)
    path = folder / "result.json"
    raw = json.dumps(result, ensure_ascii=False, indent=2)
    path.write_text(raw, encoding="utf-8")
    print(raw)
    print("saved", path)
    if result.get("status") == "failed" or result.get("error"):
        error = result.get("error") or {}
        raise RuntimeError(error.get("message_zh") or error.get("message") or "语音合成失败")

    output = result.get("output") or {}
    if output.get("audio_url"):
        content = download_mp3(output["audio_url"])
    elif output.get("data"):
        content = bytes.fromhex(output["data"])
    else:
        raise ValueError("任务已完成，但缺少音频结果")
    if len(content) < 4 or not (content.startswith(b"ID3") or
                                (content[0] == 0xFF and content[1] & 0xE0 == 0xE0)):
        raise ValueError("音频为空或缺少 MP3 文件头")
    path = folder / "audio.mp3"
    path.write_bytes(content)
    print("saved", path)


def wait_for_result(current_id):
    endpoint = url + quote(current_id, safe="")
    deadline = time.monotonic() + wait_timeout
    while time.monotonic() < deadline:
        try:
            response = requests.get(endpoint, headers=headers, timeout=30, allow_redirects=False)
        except requests.RequestException:
            time.sleep(poll_interval)
            continue
        print("status:", response.status_code)
        if response.status_code in (429, 500, 502, 503, 504):
            time.sleep(poll_interval)
            continue
        response.raise_for_status()
        result = response.json()
        if result.get("id") != current_id:
            raise ValueError("查询结果与提交的任务 ID 不一致")
        status = result.get("status")
        if status in ("completed", "failed") or result.get("error"):
            return result
        if status not in ("queued", "in_progress"):
            raise RuntimeError(f"无法识别的任务状态 {status}")
        time.sleep(poll_interval)
    raise TimeoutError(f"查询超时，请使用原任务 ID {current_id} 继续查询")


def download_mp3(link):
    # 下载签名链接时无需携带 DMXAPI 令牌。
    if not isinstance(link, str) or not link.startswith("https://"):
        raise ValueError("缺少有效的音频下载链接")
    try:
        audio = requests.get(link, timeout=120)
        print("status:", audio.status_code)
        audio.raise_for_status()
    except requests.RequestException:
        raise RuntimeError("音频下载失败，请检查网络和链接有效期") from None
    mime = audio.headers.get("Content-Type", "").lower()
    if audio.status_code != 200 or "html" in mime or "json" in mime:
        raise ValueError("下载地址未返回音频文件")
    return audio.content


if __name__ == "__main__":
    main()
```

### 查询返回示例 {#query-response}

下面是同一异步任务的完成结果。提交和查询响应的 `id` 相同，音频链接已替换为示例地址。`usage.duration` 是音频时长（秒）。查询结果可能省略 `total_tokens`。

```json
{
  "created_at": 1798011405,
  "id": "task_9HE2ZPi7zqfWsBlK80Up9fyIFlYgwjMH",
  "object": "eleven_v4_turbo",
  "output": {
    "audio_url": "https://example.com/audio/eleven_v4_turbo-async.mp3",
    "voice_id": "ViTvuF8A56Fkd5Wt4aKC"
  },
  "request_id": "1238b7d1-622e-47f9-91b0-c59571b570a1",
  "status": "completed",
  "usage": {
    "chars": 4,
    "duration": 1.08
  }
}
```

## 可用音色 {#voices}

从 [3 个中文音色](#chinese-voices)或 [19 个 Infinity 音色](#infinity-voices)中选择一个，将音色 ID 原样填入请求体顶层的 `voice` 字段，注意区分大小写。普通话可先试 Chenxi。

### 中文音色 {#chinese-voices}

| 音色名称 | `voice` 音色 ID | 音色特点 |
| --- | --- | --- |
| Chenxi | `ViTvuF8A56Fkd5Wt4aKC` | 普通话男声 · 轻松自然 |
| HuoHuo | `HNJxC2BvRZZ2i931LTVv` | 台湾华语男声 · 对话 |
| Sandra | `Xruir2j742Z6kwhn7fZ2` | 台湾华语女声 · 温暖清晰 |

### Infinity 音色 {#infinity-voices}

| 音色名称 | `voice` 音色 ID | 音色特点 |
| --- | --- | --- |
| Alicia | `BFd5oBc2DDna33pSi4Gf` | 精致的国际主播 |
| Baxter | `jSuBIjxMKhqIfb0wCK1F` | 沉静的澳大利亚口音 |
| Caleb | `AaOhDHYJ1XLZk74lXhdE` | 值得信赖的引导者 |
| Callum | `fs2OqxduwXgp9foh2xjK` | 沙哑的恶作剧者 |
| Darian | `gOupLcAkjEnguROwi4oS` | 温暖沉稳的讲述者 |
| Eddie | `l7kNoIfnJKPg7779LI2t` | 自然贴心 |
| Elara | `WQP7cQUF5aAS6Axh5yaa` | 清晰专业的旁白 |
| Eldrin | `6WwXjDDEMyNmFG95zycZ` | 清晰的英式男中音 |
| Elowen | `dvbL7qkNGZY1IqPGZAjM` | 活泼的现代旁白 |
| Finley | `fnYMz3F5gMEDGMWcH1ex` | 口齿清晰的主播 |
| Florence | `22N9cF8z0o7y23njdyaY` | 富有氛围感的讲述者 |
| Jade | `g7LVvkPWALzPxOQbF6OE` | 活泼自然 |
| Kaelen | `10NkTYmU7tSz3Kkl3Lex` | 业余战士 |
| Lawrence | `ktkP7Nsj67dw2zcplQYt` | 明快且信息丰富 |
| Maisie | `QtY3JBOUKEB5xzrRfOKc` | 亲切随和的邻居 |
| Sawyer | `8dEUmyPMdDdK91vboYih` | 午夜讲述者 |
| Talia | `OZ0L6eISlOejga3XjDFt` | 温暖柔和的引导者 |
| Warren | `7QN34D2r3hCNwbOYIeK0` | 轻松酷雅 |
| Wyatt | `FrS6cKLB1wg4WYgPa9GW` | 经验丰富的导师 |

<p align="center">
  <small>© 2026 DMXAPI ElevenLabs v4 Turbo 语音合成</small>
</p>
