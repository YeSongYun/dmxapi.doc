# Gemini 文本对话（非流式输出）

调用 `gemini-4-neon` 时，`generateContent` 会在生成结束后一次返回完整响应。下面让模型只用中文回答一个城市名，方便第一次接入时核对结果。

## 请求地址

```text
POST https://www.dmxapi.cn/v1beta/models/gemini-4-neon:generateContent
```

## 运行准备

安装依赖 `python -m pip install -U requests`。将示例中 `API_KEY` 的 `sk-...` 整段替换为自己的 [DMXAPI 密钥](/gemini-3#安装依赖并设置密钥)。

## Python 请求示例

把密钥放在 `x-goog-api-key` 请求头里。`contents` 保存对话消息，`role` 表示发送者，`parts` 是消息里的内容列表。

```python
import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

payload = {
    "contents": [{
        "role": "user",
        "parts": [{"text": "法国的首都是哪里？只返回中文城市名。"}],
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

代码从响应中选取第一个候选回答的正文、结束原因、模型版本和用量。签名等字段留在原始响应里。

```json
{
  "candidates": [
    {
      "content": {
        "parts": [
          {
            "text": "巴黎"
          }
        ]
      },
      "finishReason": "STOP"
    }
  ],
  "modelVersion": "gemini-4-neon-ais",
  "usageMetadata": {
    "promptTokenCount": 45,
    "candidatesTokenCount": 2,
    "totalTokenCount": 145,
    "promptTokensDetails": [
      {
        "modality": "TEXT",
        "tokenCount": 45
      }
    ],
    "candidatesTokensDetails": [
      {
        "modality": "TEXT",
        "tokenCount": 2
      }
    ],
    "thoughtsTokenCount": 98,
    "cost": "¥0.008176"
  }
}
```

## 如何核对响应

- 在 `candidates[0].content.parts` 中按顺序拼接正文，跳过标记为 `thought` 的摘要。这个问题的答案应为“巴黎”。
- `finishReason` 为 `STOP` 表示生成已结束。还应检查答案是否符合问题，尤其是 `totalTokenCount` 为零或正文出现服务提示时。
- 请求地址使用 `gemini-4-neon`。实测 `modelVersion` 可能返回 `gemini-4-neon` 或 `gemini-4-neon-ais`，无需据此改写请求地址。
- `usageMetadata` 记录本次用量。`cost` 如有返回，表示该次请求的人民币费用。每次的用量和费用都可能不同。

需要逐段显示文本时，见[流式输出](/gemini-chat-stream)。需要模型记住上一轮内容时，见[多轮对话](/duolunduihua)。

<p align="center">
  <small>© 2026 DMXAPI Gemini 文本对话（非流式输出）</small>
</p>
