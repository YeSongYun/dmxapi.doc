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

```python
"""使用 Responses 接口识别网络图片中的编程语言标志。"""

import json
import requests

# ========================================
# API 配置信息
# ========================================
# 替换为你自己的 API 密钥
API_KEY = "sk-***************************"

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

# ========================================
# 发送 API 请求并处理响应
# ========================================
try:
    # 发送 POST 请求到 API 服务器
    response = requests.post(url, headers=headers, data=json.dumps(payload), timeout=120)

    # 检查 HTTP 响应状态码，如果出错会抛出异常
    response.raise_for_status()

    # ========================================
    # 输出成功结果
    # ========================================
    print("✅ 请求成功!")
    print("=" * 60)
    print("API 返回结果：")
    print("=" * 60)
    # 格式化输出 JSON 响应结果（保持中文显示）
    print(json.dumps(response.json(), indent=4, ensure_ascii=False))

except requests.exceptions.RequestException as e:
    # 捕获网络请求相关的所有异常（连接错误、超时、HTTP 错误等）
    print(f"❌ 请求失败: {e}")
except ValueError as e:
    # 捕获 JSON 解析错误等值相关的异常
    print(f"❌ 数据解析错误: {e}")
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
