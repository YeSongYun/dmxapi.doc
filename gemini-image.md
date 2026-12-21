# Gemini 图片分析（本地文件）

让 `gemini-4-neon` 描述同一幅风景照片中的地形和水体。下面两段代码可以独立运行，分别演示用 Requests 流式接收正文、用 Google GenAI SDK 一次读取回答。

## 请求地址

```text
POST https://www.dmxapi.cn/v1beta/models/gemini-4-neon:streamGenerateContent?alt=sse
```

## 运行准备

安装依赖 `python -m pip install -U requests google-genai`。将示例中 `API_KEY` 的 `sk-...` 整段替换为自己的 [DMXAPI 密钥](/gemini-3#安装依赖并设置密钥)。

下载 [1.jpg](https://www.gstatic.com/webp/gallery/1.jpg)，将它保存在运行 Python 命令的当前目录。

## Requests 流式调用

上面的流式地址使用 `alt=sse`。本地 JPEG 图片需要先转为 Base64 字符串，再写入 `inlineData.data`。每个事件只打印正文部分。

```python
import base64
import json
from pathlib import Path
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

raw = Path("1.jpg").read_bytes()
encoded = base64.b64encode(raw).decode("ascii")
payload = {
    "contents": [{
        "role": "user",
        "parts": [
            {"inlineData": {"mimeType": "image/jpeg", "data": encoded}},
            {"text": "用一句中文描述图片中的地形和水体。"},
        ],
    }],
}


def events(response):
    lines = []
    for line in response.iter_lines():
        if line.startswith(b"data:"):
            lines.append(line[5:].removeprefix(b" "))
        elif not line and lines:
            yield b"\n".join(lines).strip()
            lines.clear()


with requests.post(
    "https://www.dmxapi.cn/v1beta/models/gemini-4-neon:streamGenerateContent?alt=sse",
    headers={"x-goog-api-key": API_KEY},
    json=payload,
    stream=True,
    timeout=(10, 120),
) as response:
    response.raise_for_status()
    finish = None
    total = None
    has_text = False
    for event in events(response):
        if event == b"[DONE]":
            break
        if not event:
            continue
        chunk = json.loads(event)
        total = chunk.get("usageMetadata", {}).get("totalTokenCount", total)
        if "error" in chunk:
            raise RuntimeError(chunk["error"])
        for candidate in chunk.get("candidates", []):
            for part in candidate.get("content", {}).get("parts", []):
                if part.get("text") and not part.get("thought"):
                    print(part["text"], end="", flush=True)
                    has_text = True
            if candidate.get("finishReason"):
                finish = candidate["finishReason"]
    print()
    if total == 0:
        raise RuntimeError("Token 用量为零，请核对服务状态和返回内容")
    if finish != "STOP" or not has_text:
        raise RuntimeError(f"未收到完整正文，结束原因为 {finish}")
```

### 实测输出

下面是各段正文按接收顺序拼接后的结果。

```text
高耸陡峭的群山构成深邃的峡谷，一条狭长蜿蜒的蔚蓝峡湾静静地穿行于谷底之间。
```

## Google GenAI SDK 非流式调用

```text
POST https://www.dmxapi.cn/v1beta/models/gemini-4-neon:generateContent
```

将文件的原始字节传给 `types.Part.from_bytes`，由 SDK 编码。使用其他格式的图片时，请同步修改文件名和 `mime_type`，例如 PNG 使用 `image/png`。

```python
from pathlib import Path
from google import genai
from google.genai import types

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

client = genai.Client(
    api_key=API_KEY,
    http_options=types.HttpOptions(
        base_url="https://www.dmxapi.cn",
        api_version="v1beta",
        timeout=120_000,
    ),
)

photo = types.Part.from_bytes(data=Path("1.jpg").read_bytes(), mime_type="image/jpeg")
response = client.models.generate_content(
    model="gemini-4-neon",
    contents=[photo, "用一句中文描述图片中的地形和水体。"],
)
if response.usage_metadata and response.usage_metadata.total_token_count == 0:
    raise RuntimeError("Token 用量为零，请核对服务状态和返回内容")
if not response.candidates or response.candidates[0].finish_reason != "STOP":
    raise RuntimeError("未获得完整回答，请检查 prompt_feedback 和 finish_reason")
if not response.text:
    raise RuntimeError("未返回正文")
print(response.text)
```

### 实测输出

```text
一条狭长蜿蜒的深蓝色峡湾，穿行于两侧高耸陡峭、绿意盎然的险峻高山峡谷之间。
```

两次请求都应识别出山谷和狭长的水体，描述用词可能不同。图片来自公开网址时，见[网络图片分析](/gemini-image1)。

<p align="center">
  <small>© 2026 DMXAPI Gemini 图片分析（本地文件）</small>
</p>
