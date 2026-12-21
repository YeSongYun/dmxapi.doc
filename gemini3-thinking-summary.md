# Gemini 4 Neon 思考摘要

用 `gemini-4-neon` 比较 9.11 和 9.8，分别读取模型提供的思考摘要和最终回答。先按[开发者指南](/gemini-3#安装依赖并设置密钥)安装依赖，再将所选示例中 `API_KEY` 的 `sk-...` 整段替换为自己的 DMXAPI 密钥。

## 区分摘要、正文和签名

| 返回内容 | 判断方法 | 处理方式 |
| --- | --- | --- |
| 思考摘要 | Part 的 `thought` 为真且含 `text` | 单独累积到 `summary` |
| 最终回答 | Part 有文本且 `thought` 为假或缺省 | 按顺序拼接为 `answer` |
| 思考签名 | SDK 的 `thought_signature` 或 REST 的 `thoughtSignature` | 保留在原始消息中，供后续请求回传，避免作为正文展示 |

摘要只包含模型提供的概要。即使开启了摘要，某次回答也可能没有可显示的摘要文本。下面的程序将两类文本分别保存，打印摘要字符数和最终答案，方便检查分流结果。

## 请求思考摘要

本页用 `medium` 作为思考等级。`include_thoughts` 控制是否请求返回摘要，不能用它来关闭模型思考。

| 含义 | Python SDK | REST |
| --- | --- | --- |
| 配置对象 | `config.thinking_config` | `generationConfig.thinkingConfig` |
| 思考等级 | `thinking_level` | `thinkingLevel` |
| 请求摘要 | `include_thoughts=True` | `includeThoughts` 设为 `true` |
| 思考 Token 数 | `usage_metadata.thoughts_token_count` | `usageMetadata.thoughtsTokenCount` |

## 非流式调用

```text
POST https://www.dmxapi.cn/v1beta/models/gemini-4-neon:generateContent
```

### Python SDK

遍历 `candidate.content.parts` 读取 `thought` 标记。只读取 `response.text` 会错过单独返回的摘要。

```python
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

response = client.models.generate_content(
    model="gemini-4-neon",
    contents="比较 9.11 和 9.8 的大小，用一句话说明理由。",
    config=types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(
            thinking_level="medium",
            include_thoughts=True,
        ),
    ),
)
if response.usage_metadata and response.usage_metadata.total_token_count == 0:
    raise RuntimeError("Token 用量为零，请核对服务状态和返回内容")
if not response.candidates or response.candidates[0].finish_reason != "STOP":
    raise RuntimeError("未获得完整回答，请检查 prompt_feedback 和 finish_reason")
candidate = response.candidates[0]
parts = (candidate.content.parts or []) if candidate.content else []
summary = "".join(p.text or "" for p in parts if p.thought)
answer = "".join(p.text or "" for p in parts if not p.thought)
if not answer.strip():
    raise RuntimeError("本次没有返回最终答案")
print("摘要字符数", len(summary))
print("最终答案", answer)
if response.usage_metadata:
    print("思考 Token 数", response.usage_metadata.thoughts_token_count)
```

#### 实测输出

```text
摘要字符数 267
最终答案 9.8 比 9.11 大，因为它们的整数部分相同，而 9.8 的十分位数字 8 大于 9.11 的十分位数字 1。
思考 Token 数 357
```

### REST / Requests

REST 请求中把 `thinkingConfig` 放在 `generationConfig` 内。若 Part 只有签名，代码会跳过它，不会把签名拼进答案。

```python
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

payload = {
    "contents": [{
        "role": "user",
        "parts": [{"text": "比较 9.11 和 9.8 的大小，用一句话说明理由。"}],
    }],
    "generationConfig": {
        "thinkingConfig": {"thinkingLevel": "medium", "includeThoughts": True},
    },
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
summary = "".join(p.get("text", "") for p in parts if p.get("thought"))
answer = "".join(p.get("text", "") for p in parts if not p.get("thought"))
if not answer.strip():
    raise RuntimeError("本次没有返回最终答案")
print("摘要字符数", len(summary))
print("最终答案", answer)
print("思考 Token 数", data.get("usageMetadata", {}).get("thoughtsTokenCount"))
```

#### 实测输出

```text
摘要字符数 239
最终答案 9.8 大于 9.11，因为在整数部分相同的情况下，9.8 的十分位是 8，大于 9.11 的十分位 1。
思考 Token 数 402
```

## 流式调用

```text
POST https://www.dmxapi.cn/v1beta/models/gemini-4-neon:streamGenerateContent?alt=sse
```

`generate_content_stream` 会逐块返回数据。每个片段都要根据 `thought` 分类，并保存有值的 `finish_reason`。部分片段可能只包含用量，程序会继续读取到流结束。

```python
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

stream = client.models.generate_content_stream(
    model="gemini-4-neon",
    contents="比较 9.11 和 9.8 的大小，用一句话说明理由。",
    config=types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(
            thinking_level="medium",
            include_thoughts=True,
        ),
    ),
)
summary, answer = "", ""
finish = None
total = None
for chunk in stream:
    if chunk.usage_metadata and chunk.usage_metadata.total_token_count is not None:
        total = chunk.usage_metadata.total_token_count
    for candidate in chunk.candidates or []:
        if candidate.finish_reason:
            finish = candidate.finish_reason
        parts = (candidate.content.parts or []) if candidate.content else []
        for part in parts:
            if part.thought:
                summary += part.text or ""
            else:
                answer += part.text or ""

if total == 0:
    raise RuntimeError("Token 用量为零，请核对服务状态和返回内容")
if finish != "STOP":
    raise RuntimeError(f"回答未正常结束，原因是 {finish}")
if not answer.strip():
    raise RuntimeError("本次没有返回最终答案")
print("摘要字符数", len(summary))
print("最终答案", answer)
```

### 实测输出

```text
摘要字符数 307
最终答案 9.8 大于 9.11，因为两者的整数部分相同，而 9.8 的十分位数字 8 大于 9.11 的十分位数字 1。
```

## 如何解释结果

- **摘要字符数**来自 `len(summary)`。本次测试中也出现过摘要字符数为 `0`，但最终回答完整且正确的情况。此时可以直接展示答案。
- **思考 Token 数**来自接口的用量字段，和摘要字符数采用不同的计量方式。非流式示例在用量对象中找不到思考 Token 数时会打印 `None`。
- **答案正确性**可以独立核对。把 9.8 写成 9.80，比较十分位可知 9.80 大于 9.11。
- **多轮对话**需要保留完整的历史消息，不能用拼接后的摘要或正文替代原始消息。参见[多轮对话](/duolunduihua)。

<p align="center">
  <small>© 2026 DMXAPI Gemini 4 Neon 思考摘要</small>
</p>
