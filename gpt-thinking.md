# GPT-6.2 Sol 推理摘要

通过 DMXAPI 调用 `gpt-6.2-sol` 时，可以用 `reasoning.summary` 请求推理摘要。摘要概括模型解决问题的思路，接口不会返回完整的内部推理过程。

## 🔗 请求地址

```text
https://www.dmxapi.cn/v1/responses
```

## 模型与参数

- `model` 填写 `gpt-6.2-sol`。
- `reasoning.effort` 控制推理强度。示例选用 `medium`。根据 [OpenAI 的参数说明](https://developers.openai.com/api/docs/guides/deployment-checklist/#set-up-reasoningeffort)，该模型在 Responses 接口中支持 `low`、`medium`、`high`、`xhigh` 和 `max`，不支持 `none`。
- `reasoning.summary` 设为 `auto`，由模型选择摘要的详细程度。

## 请求示例

将 `sk-...` 替换成自己的 DMXAPI 密钥。请勿将真实密钥提交到仓库或写入日志。

::: code-group

```python [SDK]
from openai import OpenAI

client = OpenAI(
    api_key="sk-*****************************",
    base_url="https://www.dmxapi.cn/v1",
    max_retries=0,
)

response = client.responses.create(
    model="gpt-6.2-sol",
    input="有三台相同的机器，九项任务分别耗时 11、10、9、8、7、6、5、4、3 分钟。任务不可拆分，每台机器一次只做一项。最短多久能全部完成？请给出分配方案并简短说明为什么最优。",
    reasoning={"effort": "medium", "summary": "auto"},
)

# 推理摘要和最终回答分别位于不同的输出项中
for item in response.output:
    if item.type == "reasoning":
        for part in item.summary:
            print("【推理摘要】", part.text)
print("【最终回答】", response.output_text)
```

```python [requests]
import requests

url = "https://www.dmxapi.cn/v1/responses"
api_key = "sk-*****************************"
headers = {"Authorization": f"Bearer {api_key}"}
data = {
    "model": "gpt-6.2-sol",
    "input": "有三台相同的机器，九项任务分别耗时 11、10、9、8、7、6、5、4、3 分钟。任务不可拆分，每台机器一次只做一项。最短多久能全部完成？请给出分配方案并简短说明为什么最优。",
    "reasoning": {"effort": "medium", "summary": "auto"},
}

response = requests.post(url, headers=headers, json=data, timeout=120)
response.raise_for_status()
result = response.json()

for item in result["output"]:
    if item["type"] == "reasoning":
        for part in item.get("summary", []):
            print("【推理摘要】", part["text"])
    elif item["type"] == "message":
        for part in item["content"]:
            if part["type"] == "output_text":
                print("【最终回答】", part["text"])
```

```shell [cURL]
curl -X POST https://www.dmxapi.cn/v1/responses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer sk-***************************************" \
  -d '{
    "model": "gpt-6.2-sol",
    "input": "有三台相同的机器，九项任务分别耗时 11、10、9、8、7、6、5、4、3 分钟。任务不可拆分，每台机器一次只做一项。最短多久能全部完成？请给出分配方案并简短说明为什么最优。",
    "reasoning": {"effort": "medium", "summary": "auto"}
  }'
```

:::

## 返回示例

以下示例仅展示部分字段。按 `type` 区分 `output` 中的各项，避免依赖固定下标。

即使设置了 `summary: "auto"`，简单问题也可能只返回 `message`。如果没有 `reasoning` 项或其 `summary` 数组为空，仍可从 `message` 读取最终回答。判断是否有可展示的摘要时，直接检查 `summary` 里的文本。`usage.output_tokens_details.reasoning_tokens` 大于 0 也可能没有摘要文本。

```json
{
  "id": "resp_example_reasoning_001",
  "object": "response",
  "status": "completed",
  "model": "gpt-6.2-sol",
  "output": [
    {
      "id": "rs_example_reasoning_001",
      "type": "reasoning",
      "summary": [
        {
          "type": "summary_text",
          "text": "根据总耗时计算最短时间的下界，再验证任务能否平均分配给三台机器。"
        }
      ]
    },
    {
      "id": "msg_example_reasoning_001",
      "type": "message",
      "status": "completed",
      "role": "assistant",
      "content": [
        {
          "type": "output_text",
          "text": "最短需要 21 分钟。三台机器分别执行 11+7+3、10+6+5、9+8+4 分钟的任务。总工作量为 63 分钟，三台机器至少需要 63÷3=21 分钟，这种分配恰好达到下界。",
          "annotations": []
        }
      ]
    }
  ]
}
```

<p align="center">
  <small>© 2026 DMXAPI GPT-6.2 Sol 推理摘要</small>
</p>
