# OpenAI Responses API 函数调用

本页演示通过 DMXAPI 兼容代理让 `gpt-6.2-sol` 生成函数调用。模型只返回函数名和参数，真实天气查询仍需由你的程序执行。

## 🔗 请求地址

```text
https://www.dmxapi.cn/v1/responses
```
## 模型名称
- 本页示例：`gpt-6.2-sol`
- 其他模型：替换 `model`，并检查该模型对推理、输出长度和工具参数的支持情况。
## Python 请求示例

```python
"""
==============================================
DMX API Function Call 测试脚本
==============================================
功能说明：
    本脚本演示如何使用 DMX API 的 Function Call 功能
    通过定义工具函数，让 AI 模型能够调用外部函数获取实时数据

示例场景：
    查询天气信息 - AI 会自动调用 get_current_weather 函数

作者：DMX API 团队
==============================================
"""

import requests
import json

# ==================== 配置区域 ====================

# API 接口地址
url = "https://www.dmxapi.cn/v1/responses"

# 请求头配置
headers = {
    "Content-Type": "application/json",
    "Authorization": "Bearer sk-*********************************"  # ⚠️ 请替换为你的实际 API Key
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

# ==================== 发送 API 请求 ====================

print("📤 正在发送请求到 DMX API...")
print(f"🎯 模型: {data['model']}")
print(f"💬 问题: {data['input']}")

response = requests.post(
    url=url,
    headers=headers,
    data=json.dumps(data),
    timeout=120,
)

# ==================== 处理响应结果 ====================

if response.status_code == 200:
    # 请求成功
    result = response.json()
    print("✅ 响应成功:")
    print("=" * 50)
    print(json.dumps(result, indent=2, ensure_ascii=False))
    print("=" * 50)
else:
    # 请求失败
    print(f"❌ 请求失败 (状态码: {response.status_code})")
    print("错误信息:")
    print(response.text)
```

## 返回示例

本次实测中，模型请求调用 `get_current_weather` 查询北京的天气。以下节选自上方代码打印的响应。`arguments` 是 JSON 字符串，程序可以用 `json.loads()` 解析出地点和温度单位。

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
  <small>© 2026 DMXAPI OpenAI Responses API 函数调用</small>
</p>
