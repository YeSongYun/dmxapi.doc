# Gemini 3.8 Flash-Lite TTS 语音合成 API 使用文档

Gemini 3.8 Flash-Lite TTS 是 Google 推出的轻量级文本转语音模型，针对低延迟和高吞吐量进行了优化。模型提供 30 种预设音色，适合语音助手、通知播报和批量配音。

## 接口地址

| 用途 | 方法 | URL | 鉴权 |
| --- | --- | --- | --- |
| 同步合成 | POST | `https://www.dmxapi.cn/v1beta/models/gemini-3.8-flash-lite-tts:generateContent` | `x-goog-api-key` |

## 模型名称

- `gemini-3.8-flash-lite-tts`

## Python 示例代码

```python
from datetime import datetime
from pathlib import Path

import requests


# API 配置
url = "https://www.dmxapi.cn/v1beta/models/gemini-3.8-flash-lite-tts:generateContent"
api_key = "sk-*****************************************"

# 请求头
headers = {"x-goog-api-key": api_key, "Content-Type": "application/json"}

# 请求参数
part = {
    # 【text】(string，必填) 要朗读的正文，最多 2000 个 UTF-8 字节。
    "text": "下一站，中央公园。请提前准备下车。",
    # 【speechMetadata】(object，可选) 删除此项可使用默认风格。
    "speechMetadata": {
        # 【style】(string，可选) 描述语速、口音或情绪。
        "style": "用自然清晰的普通话播报，语速适中。",
    },
}

speaker = {
    # 【voice】(string，必填) 预设音色，以下 30 种任选一种，仅填写英文名称。
    # Achernar（柔和）、Vindemiatrix（温柔）、Sulafat（温暖）、Achird（亲切）
    # Autonoe（明亮）、Zephyr（明亮）、Erinome（清晰）、Iapetus（清晰）
    # Algieba（圆润）、Despina（圆润）、Aoede（轻快）、Enceladus（气声）
    # Callirrhoe（随和）、Umbriel（随和）、Zubenelgenubi（随意）、Leda（年轻）
    # Laomedeia（欢快）、Puck（欢快）、Sadachbia（活泼）、Fenrir（热情）
    # Alnilam（坚定）、Kore（坚定）、Orus（坚定）、Schedar（平稳）
    # Charon（解说感）、Rasalgethi（解说感）、Sadaltager（知性）
    # Gacrux（成熟）、Algenib（沙哑）、Pulcherrima（直接）
    "voice": "Achernar",
}

payload = {
    # 【contents】(array，必填) 一条用户消息。
    # 【role】(string，可选) 固定为 user。
    # 【parts】(array，必填) 放入上方文本片段。
    "contents": [{"role": "user", "parts": [part]}],
    # 【generationConfig】(object，必填) 设置音色和音频输出。
    "generationConfig": {
        # 【responseModalities】(array，可选) 仅支持 AUDIO。
        "responseModalities": ["AUDIO"],
        # 【speechConfig】(object，必填) 语音设置。
        # 【voiceConfig】(object，必填) 使用上方的音色。
        "speechConfig": {"voiceConfig": speaker},
        # 【responseFormat】(object，可选) 设置输出方式。
        "responseFormat": {
            # 【audio】(object，必填) 本例保存为 WAV。
            # 【mimeType】(string，可选) 默认 AUDIO_WAV。
            # 【sampleRate】(integer，可选) 实际输出 24000 Hz。
            # 【delivery】(string，可选) 使用 URI 获取下载链接。
            "audio": {"mimeType": "AUDIO_WAV", "sampleRate": 24000, "delivery": "URI"}
        },
    },
}


def main():
    # 1. 提交合成请求
    response = requests.post(url, headers=headers, json=payload, timeout=(15, 600))
    print("status:", response.status_code)
    response.raise_for_status()
    result = response.json()
    output = result["candidates"][0]["content"]["parts"][0]

    # 2. 下载并保存 WAV 文件
    uri = output["fileData"]["fileUri"]
    try:
        audio = requests.get(uri, timeout=(15, 120))  # 下载时不带令牌
        print("status:", audio.status_code)
        audio.raise_for_status()
    except requests.RequestException:
        raise RuntimeError("下载失败，请检查音频链接是否过期") from None
    data = audio.content
    mime = audio.headers.get("Content-Type", "").lower()
    if audio.status_code != 200 or mime.startswith("text/") or "json" in mime or "xml" in mime:
        raise ValueError("下载结果不是音频")
    if len(data) <= 44 or data[:4] != b"RIFF" or data[8:12] != b"WAVE":
        raise ValueError("未收到完整的 WAV 音频")
    path = Path(__file__).with_name(f"speech_{datetime.now():%Y%m%d_%H%M%S_%f}.wav")
    path.write_bytes(data)
    print("saved", path)
    print("tokens:", result["usageMetadata"]["totalTokenCount"])


if __name__ == "__main__":
    main()
```

## 返回示例

脚本从 `fileData.fileUri` 下载音频。示例链接已替换。

```json
{
  "modelVersion": "gemini-3.8-flash-lite-tts",
  "candidates": [
    {
      "index": 0,
      "content": {
        "role": "model",
        "parts": [
          {
            "fileData": {
              "mimeType": "audio/wav",
              "fileUri": "https://example.com/audio/announcement.wav"
            }
          }
        ]
      },
      "finishReason": "STOP"
    }
  ],
  "usageMetadata": {
    "totalTokenCount": 1045,
    "cost": "¥0.01045"
  }
}
```

<p align="center">
  <small>© 2026 DMXAPI Gemini 3.8 Flash-Lite TTS 语音合成</small>
</p>
