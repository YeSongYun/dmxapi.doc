# Gemini 图片分析（网络地址）

用 `gemini-4-neon` 识别[示例图片](https://goo.gle/instrument-img)中的乐器控制台。两段代码都先用 Requests 下载 JPEG，再将图片内容和问题一起发送给模型。

## 请求地址

```text
POST https://www.dmxapi.cn/v1beta/models/gemini-4-neon:generateContent
```

## 运行准备

安装依赖 `python -m pip install -U requests google-genai`。将示例中 `API_KEY` 的 `sk-...` 整段替换为自己的 [DMXAPI 密钥](/gemini-3#安装依赖并设置密钥)。

## Requests 调用

下载成功后先检查 `Content-Type`，再将图片编码为 Base64。密钥只发给 DMXAPI，下载图片时不携带密钥。

```python
import base64
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

image = requests.get("https://goo.gle/instrument-img", timeout=30)
image.raise_for_status()
if not image.headers.get("Content-Type", "").startswith("image/jpeg"):
    raise ValueError("示例需要 JPEG 图片")
encoded = base64.b64encode(image.content).decode("ascii")
payload = {
    "contents": [{
        "role": "user",
        "parts": [
            {"inlineData": {"mimeType": "image/jpeg", "data": encoded}},
            {"text": "图片中是哪种乐器的控制台？只用一句中文说明名称和两个可见特征。"},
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
print(answer)
```

### 实测输出

```text
图片中是管风琴的控制台，可见其中部设有四层手键盘，底部配有大型脚键盘。
```

## Google GenAI SDK 调用

将下载得到的 `image.content` 直接传给 `types.Part.from_bytes`。SDK 和 Requests 两个示例的提问相同，可以对照图片检查手键盘和脚键盘。

```python
import requests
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

image = requests.get("https://goo.gle/instrument-img", timeout=30)
image.raise_for_status()
if not image.headers.get("Content-Type", "").startswith("image/jpeg"):
    raise ValueError("示例需要 JPEG 图片")
photo = types.Part.from_bytes(data=image.content, mime_type="image/jpeg")
response = client.models.generate_content(
    model="gemini-4-neon",
    contents=[photo, "图片中是哪种乐器的控制台？只用一句中文说明名称和两个可见特征。"],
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
这是管风琴的控制台，具有四层手键盘和底部宽大的脚键盘。
```

换用自己的图片时，请使用可信的直链，并根据实际格式调整类型检查和 MIME 类型。图片已在本机时，可直接使用[本地图片分析](/gemini-image)。

<p align="center">
  <small>© 2026 DMXAPI Gemini 图片分析（网络地址）</small>
</p>
