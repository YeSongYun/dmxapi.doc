# GPT-6.2 Sol 推理摘要

调用 `gpt-6.2-sol` 时，可以用 `reasoning.summary` 请求推理摘要。摘要概括模型解决问题的思路，接口不会返回完整的内部推理过程。

## 🔗 请求地址

```text
https://www.dmxapi.cn/v1/responses
```

## 模型与参数

- `model` 填写 `gpt-6.2-sol`。
- `reasoning.effort` 控制推理强度。示例选用 `medium`。根据 [OpenAI 的参数说明](https://developers.openai.com/api/docs/guides/deployment-checklist/#set-up-reasoningeffort)，该模型在 Responses 接口中支持 `low`、`medium`、`high`、`xhigh` 和 `max`，不支持 `none`。
- `reasoning.summary` 设为 `auto`，由模型选择摘要的详细程度。

## 请求示例

安装依赖 `python -m pip install -U openai requests`。Python 示例只需填写 `API_KEY`。请勿将真实密钥提交到仓库或写入日志。

cURL 示例适用于 Bash，包括 Windows 上的 Git Bash。把 `Authorization` 请求头里的 `sk-...` 替换为完整密钥，保留 `Bearer` 和后面的空格。请复制整段命令，末行的 `JSON` 要顶格单独成行。`--data-binary @-` 从标准输入读取 UTF-8 请求体，避免中文参数在传递给 cURL 时被转码。

::: code-group

```python [SDK]
from openai import OpenAI

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

client = OpenAI(
    api_key=API_KEY,
    base_url="https://www.dmxapi.cn/v1",
    timeout=120,
    max_retries=0,
)

response = client.responses.create(
    model="gpt-6.2-sol",
    input="有三台相同的机器，九项任务分别耗时 11、10、9、8、7、6、5、4、3 分钟。任务不可拆分，每台机器一次只做一项。最短多久能全部完成？请给出分配方案并简短说明为什么最优。",
    reasoning={"effort": "medium", "summary": "auto"},
)

# 推理摘要和最终回答分别位于不同的输出项中
if response.status != "completed" or not response.output_text.strip():
    raise RuntimeError(f"未收到完整回答，状态为 {response.status}")
for item in response.output:
    if item.type == "reasoning":
        for part in getattr(item, "summary", None) or []:
            print("【推理摘要】", part.text)
print("【最终回答】", response.output_text)
```

```python [requests]
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

url = "https://www.dmxapi.cn/v1/responses"
headers = {"Authorization": f"Bearer {API_KEY}"}
data = {
    "model": "gpt-6.2-sol",
    "input": "有三台相同的机器，九项任务分别耗时 11、10、9、8、7、6、5、4、3 分钟。任务不可拆分，每台机器一次只做一项。最短多久能全部完成？请给出分配方案并简短说明为什么最优。",
    "reasoning": {"effort": "medium", "summary": "auto"},
}

response = requests.post(url, headers=headers, json=data, timeout=120)
response.raise_for_status()
result = response.json()

if result.get("status") != "completed":
    raise RuntimeError(f"响应未完成，状态为 {result.get('status')}")
answer = []
for item in result["output"]:
    if item["type"] == "reasoning":
        for part in item.get("summary") or []:
            print("【推理摘要】", part["text"])
    elif item["type"] == "message":
        for part in item["content"]:
            if part["type"] == "output_text":
                answer.append(part["text"])
if not "".join(answer).strip():
    raise RuntimeError("未返回最终回答")
print("【最终回答】", "".join(answer))
```

```shell [cURL]
curl -X POST https://www.dmxapi.cn/v1/responses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer sk-..." \
  --data-binary @- <<'JSON'
{
  "model": "gpt-6.2-sol",
  "input": "有三台相同的机器，九项任务分别耗时 11、10、9、8、7、6、5、4、3 分钟。任务不可拆分，每台机器一次只做一项。最短多久能全部完成？请给出分配方案并简短说明为什么最优。",
  "reasoning": {"effort": "medium", "summary": "auto"}
}
JSON
```

:::

## 返回示例

三次实测都得出 **21 分钟**。SDK 和 `requests` 各返回了一段推理摘要，cURL 这次没有返回摘要文本。测试记录只保留了摘要条数，下面展示两段 Python 代码打印的最终回答和 cURL 返回的部分 JSON 字段。

| 调用方式 | 摘要条数 | `reasoning_tokens` | `total_tokens` | `usage.cost` |
| --- | ---: | ---: | ---: | ---: |
| SDK | 1 | 37 | 256 | ¥0.0098 |
| requests | 1 | 34 | 242 | ¥0.0091 |
| cURL | 0 | 35 | 241 | ¥0.00905 |

::: code-group

```text [SDK]
【最终回答】 最短需要 **21 分钟**。分配方案如下：

| 机器 | 任务耗时（分钟） | 合计 |
|---|---|---:|
| 1 | 11、7、3 | 21 |
| 2 | 10、6、5 | 21 |
| 3 | 9、8、4 | 21 |

九项任务总耗时为 63 分钟，分给三台机器后，至少有一台需要工作 \(63÷3=21\) 分钟或更久。上述方案恰好让三台机器都在 21 分钟完成，因此最优。
```

```text [requests]
【最终回答】 最短需要 **21 分钟**。分配方案如下：

| 机器 | 任务耗时（分钟） | 合计 |
|---|---|---:|
| 1 | 11、7、3 | 21 |
| 2 | 10、6、5 | 21 |
| 3 | 9、8、4 | 21 |

九项任务总耗时为 63 分钟，三台机器并行工作，至少需要 \(63 \div 3 = 21\) 分钟。上述方案恰好达到这个下界，因此最优。
```

```json [cURL]
{
  "status": "completed",
  "model": "gpt-6.2-sol",
  "output": [
    {
      "type": "reasoning"
    },
    {
      "type": "message",
      "content": [
        {
          "type": "output_text",
          "text": "最短需要 **21 分钟**。分配方案如下：\n\n| 机器 | 任务耗时（分钟） | 合计 |\n|---|---|---:|\n| 1 | 11、7、3 | 21 |\n| 2 | 10、6、5 | 21 |\n| 3 | 9、8、4 | 21 |\n\n九项任务共需 63 分钟的机器工时，三台机器并行也至少需要 \\(63÷3=21\\) 分钟。上述方案恰好达到这个下限，因此最优。"
        }
      ]
    }
  ],
  "usage": {
    "input_tokens": 75,
    "input_tokens_details": {
      "cache_write_tokens": 0,
      "cached_tokens": 0
    },
    "output_tokens": 166,
    "output_tokens_details": {
      "reasoning_tokens": 35
    },
    "total_tokens": 241,
    "cost": "¥0.00905"
  }
}
```

:::

本次 cURL 响应的 `usage.output_tokens_details.reasoning_tokens` 为 35，仍没有可展示的摘要。请按 `type` 遍历 `output`，检查 `reasoning` 项的 `summary` 中是否有文本。即使没有 `reasoning` 项或 `summary` 为空，也可以从 `message` 项中读取最终回答。

<p align="center">
  <small>© 2026 GPT-6.2 Sol 推理摘要</small>
</p>
