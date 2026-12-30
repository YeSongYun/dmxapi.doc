# qwen-image-3.5 文生图 API 使用文档

Qwen Image 3.5 可以根据文字描述生成写实照片、插画和海报。你可以指定画面主体、构图、光线和画风，也可以生成带透明背景的贴纸或商品图。

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| OpenAI Images 文生图 | POST | `https://www.dmxapi.cn/v1/images/generations` |
| DashScope 同步文生图 | POST | `https://www.dmxapi.cn/api/v1/services/aigc/multimodal-generation/generation` |

::: warning
将 `api_key` 换成自己的 DMXAPI 密钥。请勿分享填入密钥后的代码。
:::

## 模型名称

- `qwen-image-3.5`

## 文生图 示例代码

运行 `python -m pip install requests` 安装依赖，选择下面一种接口即可。OpenAI Images 示例生成一枚透明背景的胸针，DashScope 同步示例生成一张茶室静物照。

::: code-group

```python [OpenAI Images]
import requests


# API 配置
url = "https://www.dmxapi.cn/v1/images/generations"
api_key = "sk-*****************************************"

# 请求头
headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# 请求参数
payload = {
    # 【model】(字符串，必填) 模型名称，固定为 qwen-image-3.5。
    "model": "qwen-image-3.5",
    # 【prompt】(字符串，必填) 中英文提示词，不能为空，建议不超过 4500 个 token。
    "prompt": "一枚橘子造型的手工珐琅胸针，两片墨绿色叶子，金色镶边，正面视角，完整居中，四周留白，透明背景，无文字。",
    # 【n】(整数，可选) 生成张数，取值 1 到 6，默认 1。返回 b64_json 时只能填 1。
    "n": 1,
    # 【size】(字符串，可选) 输出宽高以像素为单位，用小写 x 连接，例如 1024x1024。省略或填 auto 时自动选择。
    # 总像素为 512×512 到 2048×2048，长短边之比不超过 8。总像素不超过 225 万按 1K 计费，超过按 2K 计费。
    "size": "1024x1024",
    # 【response_format】(字符串，可选) 默认 url，链接有效期 24 小时。b64_json 返回纯 Base64 字符串。
    "response_format": "url",
    # 【seed】(整数，可选) 随机种子，范围 0 到 2147483647，省略时随机生成。
    # "seed": 12345,
    # 【prompt_extend】(布尔值，可选) 是否智能改写提示词，默认 True。设为 False 时以下两个改写参数不生效。
    "prompt_extend": False,
    # 【prompt_extend_mode】(字符串，可选) agent 使用智能体增强（默认），direct 直接增强提示词。
    # "prompt_extend_mode": "agent",
    # 【enable_thinking】(布尔值，可选) 改写时是否开启思考，默认 True，开启后可能增加耗时。
    # "enable_thinking": True,
    # 【force_rgba】(布尔值，可选) 默认 False。True 强制输出带透明通道的 RGBA 图片。
    "force_rgba": True,
    # 【watermark】(布尔值，可选) 是否添加可见水印，默认 False。
    # "watermark": False,
}


def main():
    response = requests.post(url, headers=headers, json=payload, timeout=1000)
    print("status:", response.status_code)
    print(response.text)
    response.raise_for_status()


if __name__ == "__main__":
    main()
```

```python [DashScope 同步]
import requests


# API 配置
url = "https://www.dmxapi.cn/api/v1/services/aigc/multimodal-generation/generation"
api_key = "sk-*****************************************"

# 请求头
headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# 请求参数
payload = {
    # 【model】(字符串，必填) 模型名称，固定为 qwen-image-3.5。
    "model": "qwen-image-3.5",
    # 【input】(对象，必填) 本次请求的输入。
    "input": {
        # 【messages】(数组，必填) 只能有一条用户消息。
        "messages": [
            {
                # 【role】(字符串，必填) 固定为 user。
                "role": "user",
                # 【content】(数组，必填) 文生图只传一个 text 对象。
                "content": [
                    # 【text】(字符串，必填) 中英文提示词，不能为空，建议不超过 4500 个 token。
                    {"text": "清晨的江南茶室，青瓷茶壶和两只小茶杯放在木桌上，窗外是薄雾中的竹林。柔和的侧光照亮热茶的蒸汽，正方形构图，写实静物摄影。"},
                ],
            }
        ],
    },
    # 【parameters】(对象，可选) 设置输出规格和提示词改写方式。
    "parameters": {
        # 【n】(整数，可选) 生成张数，取值 1 到 6，默认 1。返回 b64_json 时只能填 1。
        "n": 1,
        # 【size】(字符串，可选) 输出宽高以像素为单位，用 * 连接，例如 1024*1024。自动选尺寸时省略此字段。
        # 总像素为 512×512 到 2048×2048，长短边之比不超过 8。总像素不超过 225 万按 1K 计费，超过按 2K 计费。
        "size": "1536*1536",
        # 【response_format】(字符串，可选) 默认 url，链接有效期 24 小时。b64_json 返回带 data:image/...;base64, 前缀的图片。
        "response_format": "url",
        # 【seed】(整数，可选) 随机种子，范围 0 到 2147483647，省略时随机生成。
        # "seed": 12345,
        # 【prompt_extend】(布尔值，可选) 是否智能改写提示词，默认 True。设为 False 时以下两个改写参数不生效。
        # "prompt_extend": True,
        # 【prompt_extend_mode】(字符串，可选) agent 使用智能体增强（默认），direct 直接增强提示词。
        # "prompt_extend_mode": "agent",
        # 【enable_thinking】(布尔值，可选) 改写时是否开启思考，默认 True，开启后可能增加耗时。
        # "enable_thinking": True,
        # 【force_rgba】(布尔值，可选) 默认 False。True 强制输出带透明通道的 RGBA 图片。
        # "force_rgba": False,
        # 【watermark】(布尔值，可选) 是否添加可见水印，默认 False。
        # "watermark": False,
    },
}


def main():
    response = requests.post(url, headers=headers, json=payload, timeout=1000)
    print("status:", response.status_code)
    print(response.text)
    response.raise_for_status()


if __name__ == "__main__":
    main()
```

:::

## 返回示例

以下是 `response_format="url"` 时的完整响应示例。实际图片链接有效期为 **24 小时**。示例中的图片链接和请求 ID 已替换。

::: code-group

```json [OpenAI Images]
{
  "created": 1798629394,
  "data": [
    {
      "url": "https://example.com/brooch.png?Signature=EXAMPLE_SIGNATURE"
    }
  ],
  "usage": {
    "input_image_count": 0,
    "input_image_type": "qima_input_1k",
    "output_height": 1024,
    "output_image_count": 1,
    "output_image_type": "qima_output_1k",
    "output_width": 1024
  }
}
```

```json [DashScope 同步]
{
  "output": {
    "choices": [
      {
        "finish_reason": "stop",
        "message": {
          "content": [
            {
              "image": "https://example.com/teapot.png?Signature=EXAMPLE_SIGNATURE",
              "type": "image"
            }
          ],
          "role": "assistant"
        }
      }
    ],
    "rewrite_status": "success"
  },
  "request_id": "00000000-0000-4000-8000-000000000003",
  "usage": {
    "input_image_count": 0,
    "input_image_type": "qima_input_2k",
    "output_height": 1536,
    "output_image_count": 1,
    "output_image_type": "qima_output_2k",
    "output_width": 1536,
    "cost": "¥0.16"
  }
}
```

:::

要继续编辑生成的图片，请把完整链接填入[图生图示例](/qwen-image-3.5-image-to-image)的 `image_url`。使用[多轮编辑](/qwen-image-3.5-image-to-image#多轮编辑)时，请使用 RGB 图片，生成原图时关闭 `force_rgba`。

<p align="center">
  <small>© 2026 DMXAPI qwen-image-3.5 文生图</small>
</p>
