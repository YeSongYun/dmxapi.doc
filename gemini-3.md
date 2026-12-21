# Gemini 4 Neon 开发者指南

本专题用 `gemini-4-neon` 演示 DMXAPI 的 Gemini 原生请求格式。首次接入时，可以先运行下方的英文翻译示例，再按任务选择结构化输出、多模态输入、多轮对话或联网搜索。

## 先确认模型与接口

| 调用方式 | 配置 |
| --- | --- |
| 请求模型 ID | `gemini-4-neon` |
| 非流式生成 | `POST https://www.dmxapi.cn/v1beta/models/gemini-4-neon:generateContent` |
| 流式生成 | `POST https://www.dmxapi.cn/v1beta/models/gemini-4-neon:streamGenerateContent?alt=sse` |
| Google GenAI SDK | `base_url="https://www.dmxapi.cn"`，`api_version="v1beta"` |

REST 请求用 `x-goog-api-key` 传递 DMXAPI 令牌。SDK 的 `base_url` 只填站点根地址，版本和模型路径由 SDK 拼接。实测请求的 `modelVersion` 有 `gemini-4-neon` 和 `gemini-4-neon-ais` 两种返回值，发起请求时均使用 `gemini-4-neon`。

## 建立第一个连接

### 安装依赖并设置密钥

下方示例使用 Python、[Google GenAI SDK](https://github.com/googleapis/python-genai)、Requests 和 Pydantic。实测使用 `google-genai` 2.19.0、`requests` 2.34.2 和 `pydantic` 2.13.4。

```bash
python -m pip install -U google-genai requests pydantic
```

在 [DMXAPI 控制台](https://www.dmxapi.cn) 获取模型调用令牌。按终端类型选择下面一条命令，用自己的令牌替换占位文字。环境变量对当前终端及其启动的进程生效，运行示例时请使用同一个终端。

::: code-group

```powershell [Windows PowerShell]
$env:DMXAPI_API_KEY = "填写你的 DMXAPI 令牌"
```

```bash [macOS / Linux]
export DMXAPI_API_KEY="填写你的 DMXAPI 令牌"
```

:::

各段 Python 代码均可单独保存为脚本运行。请勿将真实令牌写入脚本、网址、截图或版本库。下面两种方式发送相同的翻译任务，任选一种即可。

::: tip 核对实际回答
示例中的实测输出只展示程序打印的内容。SDK 还可能向终端写入日志。看到 HTTP 200 和 `STOP` 后，请继续核对回答是否符合任务。若用量为零且正文是服务状态提示，本次调用未取得有效答案，重复请求可能产生费用。
:::

### Python SDK

SDK 使用 `client.models.generate_content` 发送请求。正常结束后，`response.text` 提供回答正文。

```python
import os
from google import genai
from google.genai import types

client = genai.Client(
    api_key=os.environ["DMXAPI_API_KEY"],
    http_options=types.HttpOptions(
        base_url="https://www.dmxapi.cn",
        api_version="v1beta",
        timeout=120_000,
    ),
)

response = client.models.generate_content(
    model="gemini-4-neon",
    contents="请把“早上好”翻译成英语，只输出译文。",
    config=types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(thinking_level="low"),
    ),
)
if not response.candidates or response.candidates[0].finish_reason != "STOP":
    raise RuntimeError("未获得完整回答，请检查 prompt_feedback 和 finish_reason")
if response.usage_metadata and response.usage_metadata.total_token_count == 0:
    raise RuntimeError("Token 用量为零，请核对服务状态和返回内容")
if not response.text:
    raise RuntimeError("没有返回译文")
print(response.text)
```

#### 实测输出

```text
Good morning
```

### REST / Requests

直接调用 HTTP 接口时，`contents` 是消息数组。按顺序读取 `candidates[0].content.parts`，就能将文本与摘要等其他内容分开。

```python
import os
import requests

payload = {
    "contents": [{
        "role": "user",
        "parts": [{"text": "请把“早上好”翻译成英语，只输出译文。"}],
    }],
    "generationConfig": {"thinkingConfig": {"thinkingLevel": "low"}},
}
response = requests.post(
    "https://www.dmxapi.cn/v1beta/models/gemini-4-neon:generateContent",
    headers={"x-goog-api-key": os.environ["DMXAPI_API_KEY"]},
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

#### 实测输出

```text
Good morning
```

查看[完整的非流式示例](/gemini-chat)了解返回字段。若需要收到一段就显示一段，见[流式输出](/gemini-chat-stream)。

## 按任务选择输出方式

### 调整思考等级

上面两段翻译示例用 `low`，小数比较示例用 `medium` 并请求思考摘要。SDK 使用 `thinking_config.thinking_level`，REST 使用 `generationConfig.thinkingConfig.thinkingLevel`。如果只需要回答正文，可以省略思考配置。需要区分摘要、正文和签名时，见[思考摘要](/gemini3-thinking-summary)。

### 用 Pydantic 提取发票字段

把 `Invoice` 传给 `response_schema`，再用 `model_validate_json` 将正文解析为带类型的对象。验证通过后，就能用 `invoice.number`、`invoice.amount` 和 `invoice.currency` 读取各字段。

```python
import os
from pydantic import BaseModel
from google import genai
from google.genai import types

client = genai.Client(
    api_key=os.environ["DMXAPI_API_KEY"],
    http_options=types.HttpOptions(
        base_url="https://www.dmxapi.cn",
        api_version="v1beta",
        timeout=120_000,
    ),
)


class Invoice(BaseModel):
    number: str
    amount: float
    currency: str


response = client.models.generate_content(
    model="gemini-4-neon",
    contents="提取发票信息。编号 INV-2048，金额 128.50 元，币种用三字母代码。",
    config=types.GenerateContentConfig(
        response_mime_type="application/json",
        response_schema=Invoice,
    ),
)
if response.usage_metadata and response.usage_metadata.total_token_count == 0:
    raise RuntimeError("Token 用量为零，请核对服务状态和返回内容")
if not response.candidates or response.candidates[0].finish_reason != "STOP":
    raise RuntimeError("未获得完整回答，请检查 prompt_feedback 和 finish_reason")
if not response.text:
    raise RuntimeError("未返回发票信息")
invoice = Invoice.model_validate_json(response.text)
print(invoice.model_dump_json(indent=2))
```

#### 实测输出

`amount` 是数值，所以输入中的 `128.50` 在输出中显示为 `128.5`。需要保留两位小数时，可以在展示金额时单独格式化。

```json
{
  "number": "INV-2048",
  "amount": 128.5,
  "currency": "CNY"
}
```

若使用 REST，见[结构化 JSON 输出](/gemini-json)中的 `responseMimeType` 和 `responseSchema`。

## 处理图片、文档和其他媒体

以下示例下载一张管风琴控制台的照片，设置 `MEDIA_RESOLUTION_HIGH`，识别画面底部的部件。SDK 的 `from_bytes` 接收原始字节，REST 的 `inlineData.data` 接收 Base64 字符串。

```python
import os
import requests
from google import genai
from google.genai import types

client = genai.Client(
    api_key=os.environ["DMXAPI_API_KEY"],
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
    contents=[photo, "控制台底部有一排什么部件？用中文简短回答。"],
    config=types.GenerateContentConfig(media_resolution="MEDIA_RESOLUTION_HIGH"),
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
脚踏板（脚键盘）。
```

| 输入 | 示例 MIME 类型 | 相关文档 |
| --- | --- | --- |
| JPEG 图片 | `image/jpeg` | [本地图片](/gemini-image) · [网络图片](/gemini-image1) |
| PDF 文档 | `application/pdf` | [从目录提取标题](/gemini-pdf) |
| WAV 录音 | `audio/wav` | [音频转写](/gemini-stt) |
| MP4 视频 | `video/mp4` | [上传本地文件](/gemini-video) · [提交网络地址](/gemini-video1) |

## 管理对话与工具

### 用 SDK 维护多轮历史

第一轮记录订单号和数量，第二轮只提供退货数量，检查模型能否根据上一轮的信息计算余量。

```python
import os
from google import genai
from google.genai import types

client = genai.Client(
    api_key=os.environ["DMXAPI_API_KEY"],
    http_options=types.HttpOptions(
        base_url="https://www.dmxapi.cn",
        api_version="v1beta",
        timeout=120_000,
    ),
)

chat = client.chats.create(model="gemini-4-neon")
for question in ["订单 A102 有 5 本书。只回复“已记录”。", "从这个订单退掉 2 本后，还剩几本？只输出订单号和剩余本数。"]:
    response = chat.send_message(question)
    if response.usage_metadata and response.usage_metadata.total_token_count == 0:
        raise RuntimeError("Token 用量为零，请核对服务状态和返回内容")
    if not response.candidates or response.candidates[0].finish_reason != "STOP":
        raise RuntimeError("未获得完整回答，请检查 prompt_feedback 和 finish_reason")
    if not response.text:
        raise RuntimeError("未返回正文")
    print(response.text)
print("历史消息数", len(chat.get_history()))
```

#### 实测输出

```text
已记录
A102：3本
历史消息数 4
```

使用 REST 自行维护历史时，保留模型返回的完整 `content`，包括签名和工具调用信息。参见[多轮对话](/duolunduihua)。

### 接入 Google Search

使用 `google_search` 查询 Python 3.14.0 正式版发布日期。除了检查日期，还要核对检索来源。下面只打印首条来源，完整的链接提取方式见[联网搜索](/gemini-internet)。

```python
import os
from google import genai
from google.genai import types

client = genai.Client(
    api_key=os.environ["DMXAPI_API_KEY"],
    http_options=types.HttpOptions(
        base_url="https://www.dmxapi.cn",
        api_version="v1beta",
        timeout=120_000,
    ),
)

response = client.models.generate_content(
    model="gemini-4-neon",
    contents="请使用 Google 搜索并查阅 python.org 的 Python 3.14.0 正式版发布页，按 YYYY-MM-DD 只输出该版本的发布日期。",
    config=types.GenerateContentConfig(
        tools=[types.Tool(google_search=types.GoogleSearch())],
    ),
)
if response.usage_metadata and response.usage_metadata.total_token_count == 0:
    raise RuntimeError("Token 用量为零，请核对服务状态和返回内容")
if not response.candidates or response.candidates[0].finish_reason != "STOP":
    raise RuntimeError("未获得完整回答，请检查 prompt_feedback 和 finish_reason")
if not response.text:
    raise RuntimeError("未返回正文")
print(response.text)
metadata = response.candidates[0].grounding_metadata
chunks = (metadata.grounding_chunks or []) if metadata else []
for chunk in chunks:
    if chunk.web and chunk.web.uri:
        print("首条来源", chunk.web.title or chunk.web.uri)
        break
else:
    print("本次未返回网页来源")
```

#### 实测输出

```text
2025-10-07
首条来源 python.org
```

### 自定义函数调用的完整循环

使用自定义函数时，应用负责执行函数并把结果回传。对需要连续调用工具的任务，每轮按以下步骤处理。

1. 将可用函数的声明和用户请求一起发给模型。
2. 收到 `functionCall` 时，把该轮模型的完整 `content` 追加到历史中，保留原有 Part 顺序和签名。
3. 校验函数名、参数和调用权限，执行允许的操作。为每个调用构造对应的 `functionResponse`，保留函数名和模型提供的调用标识。
4. 将该轮的结果一起追加到历史中，再请求模型，直到收到最终回答。

更多字段说明见 [Google 函数调用文档](https://ai.google.dev/gemini-api/docs/function-calling)。

## 从旧模型迁移

- 同时检查 REST 路径中的模型名和 SDK 的 `model` 参数。先用一条简单消息验证连接，再逐项加入工具、思考配置和媒体文件。
- 旧模型的默认思考等级、Token 上限和采样参数可能不同。迁移时只保留当前任务需要的配置。
- 如果 JSON 解析报错，先检查正文是否为服务提示，再核对 `responseSchema`、`promptFeedback` 和结束原因。多轮请求还需逐轮确认回答及历史记录是否完整。

<p align="center">
  <small>© 2026 DMXAPI Gemini 4 Neon 开发者指南</small>
</p>
