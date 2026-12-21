# OpenAI Responses API 本地图片分析

本页演示如何把本地图片编码为 Base64 Data URL，再让 `gpt-6.2-sol` 识别图片中的按钮文字。

## 🔗 请求地址

```text
https://www.dmxapi.cn/v1/responses
```
## 模型名称
- 本页示例：`gpt-6.2-sol`
- 其他模型：替换 `model`，并检查该模型对推理、输出长度和工具参数的支持情况。

## 准备示例图片

将下图另存为 `cc_01.png`，放在运行 Python 命令的目录中。在文档仓库根目录运行时，也可以直接使用已有的 `img/cc_01.png`。运行前确认选中的文件是要发送的示例图片。

![红色箭头指向右上角的蓝色按钮](./img/cc_01.png)

## Python 请求示例

安装依赖 `python -m pip install -U requests`，在代码中填写 `API_KEY`。示例按 PNG 格式编码，换用 JPEG 图片时请同步修改文件路径和 MIME 类型。

```python
import base64
import json
from pathlib import Path
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

# 下载示例图片后从当前目录读取。在文档仓库根目录运行时也能直接使用原图。
path = Path("cc_01.png")
if not path.is_file():
    path = Path("img/cc_01.png")
if not path.is_file():
    raise FileNotFoundError("请将示例图片保存到运行目录，文件名为 cc_01.png")

encoded = base64.b64encode(path.read_bytes()).decode("ascii")
payload = {
    "model": "gpt-6.2-sol",
    "input": [{
        "role": "user",
        "content": [
            {"type": "input_text", "text": "红色箭头指向哪个蓝色按钮？只回复按钮文字。"},
            {"type": "input_image", "image_url": f"data:image/png;base64,{encoded}"},
        ],
    }],
}
response = requests.post(
    "https://www.dmxapi.cn/v1/responses",
    headers={"Authorization": f"Bearer {API_KEY}"},
    json=payload,
    timeout=120,
)
response.raise_for_status()
result = response.json()
if result.get("status") != "completed":
    raise RuntimeError(f"图片分析未完成，状态为 {result.get('status')}")
print(json.dumps(result, indent=2, ensure_ascii=False))

# 跳过推理项，按响应顺序拼接所有正文片段。
answer = "".join(
    part["text"]
    for item in result["output"] if item["type"] == "message"
    for part in item["content"] if part["type"] == "output_text"
)
if not answer.strip():
    raise RuntimeError("响应中没有图片识别结果")
print("图片识别结果", answer)
```

## 返回示例

使用 `img/cc_01.png` 实测时，程序从响应中提取出的按钮文字是“添加供应商”。以下节选自程序打印的 JSON 响应。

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
          "text": "添加供应商"
        }
      ]
    }
  ],
  "usage": {
    "input_tokens": 1674,
    "input_tokens_details": {
      "cache_write_tokens": 1671,
      "cached_tokens": 0
    },
    "output_tokens": 7,
    "output_tokens_details": {
      "reasoning_tokens": 0
    },
    "total_tokens": 1681,
    "cost": "¥0.021268"
  }
}
```

<p align="center">
  <small>© 2026 Responses API 本地图片分析</small>
</p>
