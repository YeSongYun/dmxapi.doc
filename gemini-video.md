# Gemini 视频分析（本地文件）

用 `gemini-4-neon` 识别短视频中人物的上衣颜色和面部动作。示例读取本地 MP4 文件并随请求上传。

## 请求地址

```text
POST https://www.dmxapi.cn/v1beta/models/gemini-4-neon:generateContent
```

## 运行准备

安装依赖 `python -m pip install -U requests`。将示例中 `API_KEY` 的 `sk-...` 整段替换为自己的 [DMXAPI 密钥](/gemini-3#安装依赖并设置密钥)。

下载 [1.mp4](https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20241115/cqqkru/1.mp4)，将它保存在运行 Python 命令的当前目录。

## Python 请求示例

`inlineData.data` 接收 Base64 字符串，`inlineData.mimeType` 对应视频的实际格式。读取本地文件时，路径只在本机使用。

```python
import base64
import json
from pathlib import Path
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

raw = Path("1.mp4").read_bytes()
encoded = base64.b64encode(raw).decode("ascii")
payload = {
    "contents": [{
        "role": "user",
        "parts": [
            {"inlineData": {"mimeType": "video/mp4", "data": encoded}},
            {"text": "请用一句中文描述视频中人物的上衣颜色和面部动作。"},
        ],
    }],
}
response = requests.post(
    "https://www.dmxapi.cn/v1beta/models/gemini-4-neon:generateContent",
    headers={"x-goog-api-key": API_KEY},
    json=payload,
    timeout=(10, 120),
)
response.raise_for_status()
data = response.json()
if data.get("usageMetadata", {}).get("totalTokenCount") == 0:
    raise RuntimeError("Token 用量为零，请核对服务状态和返回内容")
if not data.get("candidates"):
    raise RuntimeError(f"没有候选回答，反馈为 {data.get('promptFeedback')}")
candidate = data["candidates"][0]
if candidate.get("finishReason") != "STOP":
    raise RuntimeError(f"回答未正常结束，原因是 {candidate.get('finishReason')}")
parts = candidate.get("content", {}).get("parts", [])
answer = "".join(part.get("text", "") for part in parts if not part.get("thought"))
if not answer.strip():
    raise RuntimeError("没有返回正文")
# 只打印本例关心的字段，保留原始响应供后续对话使用。
print(json.dumps({
    "candidates": [{
        "content": {"parts": [{"text": p["text"]} for p in parts if p.get("text") and not p.get("thought")]},
        "finishReason": candidate["finishReason"],
    }],
    "modelVersion": data.get("modelVersion"),
    "usageMetadata": data.get("usageMetadata"),
}, ensure_ascii=False, indent=2))
```

## 实测输出

代码打印了回答正文、结束原因、返回的模型版本和用量。可在 `usageMetadata.promptTokensDetails` 中查看视频输入对应的 `VIDEO` 条目。

```json
{
  "candidates": [
    {
      "content": {
        "parts": [
          {
            "text": "视频中的女孩身穿粉色针织开衫和白色内搭，面带灿烂的笑容，一边眨眼一边随着音乐节奏张嘴唱歌。"
          }
        ]
      },
      "finishReason": "STOP"
    }
  ],
  "modelVersion": "gemini-4-neon-ais",
  "usageMetadata": {
    "promptTokenCount": 1489,
    "candidatesTokenCount": 33,
    "totalTokenCount": 1777,
    "promptTokensDetails": [
      {
        "modality": "TEXT",
        "tokenCount": 105
      },
      {
        "modality": "VIDEO",
        "tokenCount": 1384
      }
    ],
    "candidatesTokensDetails": [
      {
        "modality": "TEXT",
        "tokenCount": 33
      }
    ],
    "thoughtsTokenCount": 255,
    "cost": "¥0.043936"
  }
}
```

本例会同时在内存里保留视频和编码后的字符串，适合先用短片测试。若已有可公开读取的视频地址，可以试用[网络视频分析](/gemini-video1)。

<p align="center">
  <small>© 2026 DMXAPI Gemini 视频分析（本地文件）</small>
</p>
