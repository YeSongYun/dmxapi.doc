# Gemini PDF 分析

用 `gemini-4-neon` 读取 W3C 的两页 PDF，提取第一页目录里的两个一级标题。可以打开原文，对照标题的拼写、顺序和层级。

## 请求地址

```text
POST https://www.dmxapi.cn/v1beta/models/gemini-4-neon:generateContent
```

## 运行准备

安装依赖 `python -m pip install -U requests`。将示例中 `API_KEY` 的 `sk-...` 整段替换为自己的 [DMXAPI 密钥](/gemini-3#安装依赖并设置密钥)。

下载 W3C 的 [bookmarks.pdf](https://www.w3.org/WAI/WCAG21/working-examples/pdf-bookmarks/bookmarks.pdf)，将它保存在运行 Python 命令的当前目录。如果下载页提示 403，可以从 [W3C 的 GitHub 仓库](https://raw.githubusercontent.com/w3c/wcag/main/working-examples/pdf-bookmarks/bookmarks.pdf) 下载同一份文件。

## Python 请求示例

把文件字节编码成 Base64，放入 `inlineData.data`，并将 `mimeType` 设为 `application/pdf`。同一条用户消息的另一个 Part 用来指定页码和提取规则。

```python
import base64
import json
from pathlib import Path
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

raw = Path("bookmarks.pdf").read_bytes()
encoded = base64.b64encode(raw).decode("ascii")
payload = {
    "contents": [{
        "role": "user",
        "parts": [
            {"inlineData": {"mimeType": "application/pdf", "data": encoded}},
            {"text": "提取第一页目录里的两个一级标题，保留英文原文，每行只写一个标题。"},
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

下方是代码打印的响应字段。两个标题位于同一个 `text` 字符串中，换行符将它们分开。

```json
{
  "candidates": [
    {
      "content": {
        "parts": [
          {
            "text": "Header One\nAnother Header One"
          }
        ]
      },
      "finishReason": "STOP"
    }
  ],
  "modelVersion": "gemini-4-neon-ais",
  "usageMetadata": {
    "promptTokenCount": 1724,
    "candidatesTokenCount": 7,
    "totalTokenCount": 2017,
    "promptTokensDetails": [
      {
        "modality": "TEXT",
        "tokenCount": 684
      },
      {
        "modality": "IMAGE",
        "tokenCount": 1040
      }
    ],
    "candidatesTokensDetails": [
      {
        "modality": "TEXT",
        "tokenCount": 7
      }
    ],
    "thoughtsTokenCount": 286,
    "cost": "¥0.047836"
  }
}
```

换用自己的 PDF 时，修改 `Path` 和提取指令。扫描件中的小字或模糊表格可能影响识别，重要字段应对照原页核实。文件会随请求完整上传，请先确认有权发送其中的内容。

<p align="center">
  <small>© 2026 DMXAPI Gemini PDF 分析</small>
</p>
