# OpenAI Responses API 文件分析

本页演示如何将公开的 PDF 文件 URL 传给 `gpt-6.2-sol`，让模型从股东信中识别公司名称。

## 🔗 请求地址

```text
https://www.dmxapi.cn/v1/responses
```
## 模型名称
- 本页示例：`gpt-6.2-sol`
- 其他模型：替换 `model`，并检查该模型对推理、输出长度和工具参数的支持情况。
## Python 请求示例

安装依赖 `python -m pip install -U requests`，在代码中填写 `API_KEY`。

```python
"""使用 Responses 接口分析 PDF 文件中的股东信。"""

import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

# ============================================================
# 第一步：配置 API 信息
# ============================================================
url = "https://www.dmxapi.cn/v1/responses"  # Responses 接口地址

# 设置请求头信息
headers = {
    "Authorization": f"Bearer {API_KEY}",  # 身份验证令牌
    "Content-Type": "application/json"      # 指定内容类型为 JSON
}

# ============================================================
# 第二步：构建请求数据
# ============================================================
payload = {
    "model": "gpt-6.2-sol",  # 使用的 AI 模型
    "input": [{
        "role": "user",  # 用户角色
        "content": [
            {
                "type": "input_file",  # 输入类型：文件
                "file_url": "https://www.berkshirehathaway.com/letters/2024ltr.pdf"  # PDF 文件的 URL 地址
            },
            {
                "type": "input_text",  # 输入类型：文本
                "text": "这份文件是哪家公司写给股东的信？只回复公司名称。"  # 对文件的分析指令
            }
        ]
    }]
}

response = requests.post(url, headers=headers, json=payload, timeout=120)
response.raise_for_status()
result = response.json()
if result.get("status") != "completed":
    raise RuntimeError(f"响应未完成，状态为 {result.get('status')}")
print(json.dumps(result, indent=2, ensure_ascii=False))
```

## 返回示例

实测时，模型从股东信中识别出的公司名称是“伯克希尔·哈撒韦公司”。以下节选自上方代码打印的 JSON 响应。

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
          "text": "伯克希尔·哈撒韦公司"
        }
      ]
    }
  ],
  "usage": {
    "input_tokens": 11553,
    "input_tokens_details": {
      "cache_write_tokens": 11550,
      "cached_tokens": 0
    },
    "output_tokens": 14,
    "output_tokens_details": {
      "reasoning_tokens": 0
    },
    "total_tokens": 11567,
    "cost": "¥0.145106"
  }
}
```

<p align="center">
  <small>© 2026 Responses API 文件分析</small>
</p>
