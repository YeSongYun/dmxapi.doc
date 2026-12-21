# OpenAI Responses API 网络图片分析

本页演示如何将公开的图片 URL 传给 `gpt-6.2-sol`，让模型识别图片中的标志。

## 🔗 请求地址

```text
https://www.dmxapi.cn/v1/responses
```

:::warning API 密钥安全
示例中的 `sk-...` 是占位符，请替换为自己的 API 密钥。不要在公开代码或日志中泄露真实密钥。
:::

## 模型名称
- 本页示例：`gpt-6.2-sol`
- 其他模型：替换 `model`，并检查该模型对推理、输出长度和工具参数的支持情况。
## Python 请求示例

安装依赖 `python -m pip install -U requests`，在代码中填写 `API_KEY`。

```python
"""使用 Responses 接口识别网络图片中的编程语言标志。"""

import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

# ========================================
# API 配置信息
# ========================================

# Responses 接口地址
url = "https://www.dmxapi.cn/v1/responses"

# ========================================
# 构建请求头
# ========================================
headers = {
    "Content-Type": "application/json",           # 指定请求内容类型为 JSON
    "Authorization": f"Bearer {API_KEY}"          # 携带 API 密钥进行身份验证
}

# ========================================
# 构建请求体
# ========================================
payload = {
    "model": "gpt-6.2-sol",                 # 指定使用的 AI 模型
    "input": [                                    # 输入消息数组
        {
            "role": "user",                       # 消息角色：用户
            "content": [                          # 多模态内容数组
                {
                    "type": "input_text",         # 内容类型：文本
                    "text": "图片中是哪一种编程语言的标志？只回复语言名称。"  # 用户的文本提示
                },
                {
                    "type": "input_image",        # 内容类型：图片
                    "image_url": "https://www.python.org/static/community_logos/python-logo-master-v3-TM.png"  # 图片 URL 地址
                },
            ],
        }
    ],
}

response = requests.post(url, headers=headers, json=payload, timeout=120)
response.raise_for_status()
result = response.json()
if result.get("status") != "completed":
    raise RuntimeError(f"响应未完成，状态为 {result.get('status')}")
print(json.dumps(result, indent=2, ensure_ascii=False))
```

## 返回示例

模型将图片中的标志识别为 `Python`。以下节选自上方代码打印的实测响应。

```json
{
  "status": "completed",
  "model": "gpt-6.2-sol",
  "output": [
    {
      "type": "message",
      "content": [
        {
          "type": "output_text",
          "text": "Python"
        }
      ]
    }
  ],
  "usage": {
    "input_tokens": 182,
    "input_tokens_details": {
      "cache_write_tokens": 0,
      "cached_tokens": 0
    },
    "output_tokens": 5,
    "output_tokens_details": {
      "reasoning_tokens": 0
    },
    "total_tokens": 187,
    "cost": "¥0.00207"
  }
}
```

<p align="center">
  <small>© 2026 Responses API 网络图片分析</small>
</p>
