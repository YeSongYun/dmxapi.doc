# OpenAI Responses API 函数调用

本页演示如何让 `gpt-6.2-sol` 生成天气查询的函数调用。模型返回函数名和参数，实际查询由你的程序执行。

## 🔗 请求地址

```text
https://www.dmxapi.cn/v1/responses
```
## 模型名称
- 本页示例：`gpt-6.2-sol`
- 其他模型：替换 `model`，并检查该模型对推理、输出长度和工具参数的支持情况。
## Python 请求示例

安装依赖 `python -m pip install -U requests`，在代码中填写 `API_KEY`。

`tool_choice` 设为 `auto` 时，模型可以直接回答。如果需要强制调用示例中唯一的天气函数，可把 `auto` 改为 `required`。本例只打印模型给出的调用信息，不会实际查询天气。

```python
"""向模型提供天气查询工具的定义，打印模型返回的函数名和参数。"""

import requests
import json

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

# ==================== 配置区域 ====================

# API 接口地址
url = "https://www.dmxapi.cn/v1/responses"

# 请求头配置
headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {API_KEY}"
}

# ==================== 工具函数定义 ====================

# 定义可供 AI 调用的工具列表
tools = [
    {
        "type": "function",                              # 工具类型：函数
        "name": "get_current_weather",                   # 函数名称
        "description": "获取指定位置的当前天气",          # 函数描述，帮助 AI 理解何时调用
        "parameters": {                                  # 函数参数定义
            "type": "object",
            "properties": {
                "location": {                            # 参数1：地理位置
                    "type": "string",
                    "description": "城市和州，例如 San Francisco, CA"
                },
                "unit": {                                # 参数2：温度单位
                    "type": "string",
                    "enum": ["celsius", "fahrenheit"]    # 可选值：摄氏度或华氏度
                }
            },
            "required": ["location", "unit"]             # 必填参数列表
        }
    }
]

# ==================== 请求数据准备 ====================

data = {
    "model": "gpt-6.2-sol",                               # 使用的 AI 模型
    "input": "今天北京的天气热吗？",                      # 用户输入的问题
    "tools": tools,                                      # 传入工具定义
    "tool_choice": "auto"                                # 工具选择模式：auto（自动）/ required（必须）/ none（不使用）
}

response = requests.post(url, headers=headers, json=data, timeout=120)
response.raise_for_status()
result = response.json()
if result.get("status") != "completed":
    raise RuntimeError(f"响应未完成，状态为 {result.get('status')}")
print(json.dumps(result, indent=2, ensure_ascii=False))

calls = [item for item in result["output"] if item["type"] == "function_call"]
if not calls:
    print("模型本次没有请求调用函数")
for call in calls:
    print("函数名", call["name"])
    print("调用参数", json.loads(call["arguments"]))
```

## 返回示例

本次实测中，模型请求调用 `get_current_weather` 查询北京的天气。以下节选自上方代码打印的响应。`arguments` 是 JSON 字符串，程序可以用 `json.loads()` 解析出地点和温度单位。实际执行前请校验函数名和参数。后续对话要保留本轮完整的 `output`，再追加 `function_call_output`，用原调用的 `call_id` 关联工具结果。下方节选省略了该动态 ID。

```json
{
  "status": "completed",
  "model": "gpt-6.2-sol",
  "output": [
    {
      "type": "function_call",
      "name": "get_current_weather",
      "arguments": "{\"location\":\"北京, 中国\",\"unit\":\"celsius\"}"
    }
  ],
  "usage": {
    "input_tokens": 73,
    "input_tokens_details": {
      "cache_write_tokens": 0,
      "cached_tokens": 0
    },
    "output_tokens": 26,
    "output_tokens_details": {
      "reasoning_tokens": 0
    },
    "total_tokens": 99,
    "cost": "¥0.00203"
  }
}
```

<p align="center">
  <small>© 2026 Responses API 函数调用</small>
</p>
