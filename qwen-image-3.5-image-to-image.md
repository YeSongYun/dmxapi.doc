# qwen-image-3.5 图生图 API 使用文档

Qwen Image 3.5 可以按文字要求编辑已有图片，例如替换画面中的物体、去除背景，或把照片改成水彩画。通过[多轮编辑](#多轮编辑)，你可以在上一轮的结果上继续调整细节。

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| OpenAI Images | POST | `https://www.dmxapi.cn/v1/images/edits` |
| DashScope 同步 | POST | `https://www.dmxapi.cn/api/v1/services/aigc/multimodal-generation/generation` |

已有 OpenAI 文生图代码时，给 `/v1/images/generations` 的请求加上 `image` 字段即可编辑图片。

::: warning
将 `api_key` 换成自己的 DMXAPI 密钥。请勿分享填入密钥后的代码。
:::

## 模型名称

- `qwen-image-3.5`

## 图生图 示例代码

运行 `python -m pip install requests` 安装依赖。两份代码都用同一张海边照片演示如何改成水彩画，选一份运行即可。

`image_url` 可以填公网图片链接或完整的 Base64 Data URI。使用本地图片时，按代码里「方式二」的注释操作即可。

::: code-group

```python [OpenAI Images]
import requests


# API 配置
url = "https://www.dmxapi.cn/v1/images/edits"
api_key = "sk-*****************************************"

# 方式一　直接填写公网可访问的 HTTP 或 HTTPS 图片链接。
image_url = "https://dashscope.oss-cn-beijing.aliyuncs.com/images/dog_and_girl.jpeg"

# 方式二　本地图片转 Base64 Data URI。JPG 用 image/jpeg，PNG 用 image/png。
# 取消下面 4 行注释，按实际情况替换文件路径和图片类型。
# import base64
# from pathlib import Path
# image_bytes = Path(r"fruits.jpg").read_bytes()
# image_url = "data:image/jpeg;base64," + base64.b64encode(image_bytes).decode("ascii")

# 请求头
headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# 请求参数
payload = {
    # 【model】(字符串，必填) 模型名称，固定为 qwen-image-3.5。
    "model": "qwen-image-3.5",
    # 【prompt】(字符串，必填) 在这里写要改什么、保留什么。支持中英文，建议不超过 4500 个 token。
    "prompt": "把参考图中海边的人和金毛犬改画成透明水彩插画，保留原有姿势和构图，用暖橙色描绘落日的光线，呈现细腻的冷压纸纹理。",
    # 【image】(字符串或字符串数组，必填) 支持公网 HTTP(S) URL 或 Base64 Data URI。
    # Base64 必须带图片类型前缀，如 data:image/png;base64,...。不接受裸 Base64、本地路径或文件 ID。
    # 单图填字符串，多图填数组，最多 10 张，可混用两种格式，如 "image": [image_url, "https://example.com/2.jpg"]。
    # 每张不超过 10 MB，支持 JPG、JPEG、PNG、BMP、TIFF、WEBP、GIF。
    # 宽高各 1 到 8000 像素，建议 384 到 2048 像素，长短边之比不超过 10。
    "image": image_url,
    # 【n】(整数，可选) 生成张数，取值 1 到 6，默认 1。返回 b64_json 时只能填 1。
    "n": 1,
    # 【size】(字符串，可选) 输出宽高以像素为单位，用小写 x 连接，例如 1024x1024。省略或填 auto 时自动选择。
    # 总像素为 512×512 到 2048×2048，长短边之比不超过 8。总像素不超过 225 万按 1K 计费，超过按 2K 计费。
    "size": "auto",
    # 【response_format】(字符串，可选) 默认 url，链接有效期 24 小时。b64_json 返回纯 Base64 字符串。
    "response_format": "url",
    # 【seed】(整数，可选) 随机种子，范围 0 到 2147483647，省略时随机生成。
    # "seed": 12345,
    # 【prompt_extend】(布尔值，可选) 是否智能改写提示词，默认 True。设为 False 时以下两个改写参数不生效。
    # "prompt_extend": True,
    # 【prompt_extend_mode】(字符串，可选) agent 使用智能体增强（默认），direct 直接增强提示词。
    # "prompt_extend_mode": "agent",
    # 【enable_thinking】(布尔值，可选) 改写时是否开启思考，默认 True，开启后可能增加耗时。
    # "enable_thinking": True,
    # 【consistent_edit】(布尔值，可选) 默认 False。开启后尽量保留未改动区域，须传 RGB 参考图，不能同时开启 force_rgba。
    # "consistent_edit": True,
    # 【force_rgba】(布尔值，可选) 默认 False。True 强制输出带透明通道的 RGBA 图片。
    # "force_rgba": False,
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

# 方式一　直接填写公网可访问的 HTTP 或 HTTPS 图片链接。
image_url = "https://dashscope.oss-cn-beijing.aliyuncs.com/images/dog_and_girl.jpeg"

# 方式二　本地图片转 Base64 Data URI。JPG 用 image/jpeg，PNG 用 image/png。
# 取消下面 4 行注释，按实际情况替换文件路径和图片类型。
# import base64
# from pathlib import Path
# image_bytes = Path(r"fruits.jpg").read_bytes()
# image_url = "data:image/jpeg;base64," + base64.b64encode(image_bytes).decode("ascii")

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
                # 【content】(数组，必填) 每张图片单独占一项，另有且仅有一项 text。
                "content": [
                    # 【image】(字符串，必填) 每项放一张参考图，支持公网 HTTP(S) URL 或 Base64 Data URI。
                    # Base64 必须带图片类型前缀，如 data:image/png;base64,...。不接受裸 Base64、本地路径或文件 ID。
                    # 多图在 content 里逐张添加 {"image": "..."}，共 1 到 10 张，可混用两种格式。
                    # 每张不超过 10 MB，支持 JPG、JPEG、PNG、BMP、TIFF、WEBP、GIF。
                    # 宽高各 1 到 8000 像素，建议 384 到 2048 像素，长短边之比不超过 10。
                    {"image": image_url},
                    # 【text】(字符串，必填) 在这里写要改什么、保留什么。支持中英文，建议不超过 4500 个 token。
                    {"text": "把参考图中海边的人和金毛犬改画成透明水彩插画，保留原有姿势和构图，用暖橙色描绘落日的光线，呈现细腻的冷压纸纹理。"},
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
        # "size": "1536*1024",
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
        # 【consistent_edit】(布尔值，可选) 默认 False。开启后尽量保留未改动区域，须传 RGB 参考图，不能同时开启 force_rgba。
        # "consistent_edit": True,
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

多轮编辑时，每轮都会返回一份独立的 JSON，`usage` 只统计本轮用量。

::: code-group

```json [OpenAI Images]
{
  "created": 1798629448,
  "data": [
    {
      "url": "https://example.com/watercolor.png?Signature=EXAMPLE_SIGNATURE"
    }
  ],
  "usage": {
    "input_image_count": 1,
    "input_image_type": "qima_input_2k",
    "output_height": 1620,
    "output_image_count": 1,
    "output_image_type": "qima_output_2k",
    "output_width": 2432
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
              "image": "https://example.com/edited-photo.png?Signature=EXAMPLE_SIGNATURE",
              "type": "image"
            }
          ],
          "role": "assistant"
        }
      }
    ],
    "rewrite_status": "success"
  },
  "request_id": "00000000-0000-4000-8000-000000000004",
  "usage": {
    "input_image_count": 1,
    "input_image_type": "qima_input_1k",
    "output_height": 1024,
    "output_image_count": 1,
    "output_image_type": "qima_output_1k",
    "output_width": 1024,
    "cost": "¥0.13"
  }
}
```

:::

## 多轮编辑

**把上一轮返回的完整图片链接，作为下一轮的参考图。** 链接里 `?` 后面的签名参数也要保留。每轮只传当前图片和新的修改要求，`consistent_edit=True` 会让模型尽量保留其他区域。

下面的代码可以独立运行。第一轮给狗系上红色三角巾，第二轮在海面上加一艘白色帆船。要继续改，在 `prompts` 末尾再加一句指令即可。

**每条指令都会发起一次请求，单独计费。** 这个示例共发起两次请求，第二轮传回的图片也计为一张输入图。

::: code-group

```python [OpenAI Images]
import requests


# API 配置
url = "https://www.dmxapi.cn/v1/images/edits"
api_key = "sk-*****************************************"

# 方式一　直接填写公网可访问的 HTTP 或 HTTPS 图片链接。
image_url = "https://dashscope.oss-cn-beijing.aliyuncs.com/images/dog_and_girl.jpeg"

# 方式二　本地图片转 Base64 Data URI。JPG 用 image/jpeg，PNG 用 image/png。
# 取消下面 4 行注释，按实际情况替换文件路径和图片类型。
# import base64
# from pathlib import Path
# image_bytes = Path(r"fruits.jpg").read_bytes()
# image_url = "data:image/jpeg;base64," + base64.b64encode(image_bytes).decode("ascii")

# 请求头
headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# 请求参数
# 每条指令会提交一次请求，按顺序修改同一张图。
prompts = [
    "给狗系上一条红色三角巾，保留人物、狗的姿势和海滩背景。",
    "在远处海面上加一艘白色帆船，保留狗的红色三角巾，其他地方不变。",
]


def edit(current_url, prompt):
    payload = {
        # 【model】(字符串，必填) 固定为 qwen-image-3.5。
        "model": "qwen-image-3.5",
        # 【image】(字符串或字符串数组，必填) 支持公网 HTTP(S) URL 或 Base64 Data URI。
        # Base64 必须带图片类型前缀，如 data:image/png;base64,...。不接受裸 Base64、本地路径或文件 ID。
        # 单图填字符串，多图填数组，最多 10 张，可混用两种格式，如 "image": [current_url, "https://example.com/2.jpg"]。
        # 每张不超过 10 MB。本例首轮用一张 RGB 图片，后续自动传入上一轮返回的完整图片链接。
        "image": current_url,
        # 【prompt】(字符串，必填) 本轮修改要求，建议不超过 4500 个 token。
        "prompt": prompt,
        # 【consistent_edit】(布尔值，可选) 默认 False。开启后尽量保留其他区域，与 force_rgba 互斥。
        "consistent_edit": True,
        # 【response_format】(字符串，可选) 默认 url。下一轮需要图片链接，请保留此设置。
        "response_format": "url",
    }
    response = requests.post(url, headers=headers, json=payload, timeout=1000)
    print("status:", response.status_code)
    print(response.text)
    response.raise_for_status()
    result = response.json()
    return result["data"][0]["url"]


def main():
    current_url = image_url
    for prompt in prompts:
        # 把本轮返回的图片链接交给下一轮。
        current_url = edit(current_url, prompt)


if __name__ == "__main__":
    main()
```

```python [DashScope 同步]
import requests


# API 配置
url = "https://www.dmxapi.cn/api/v1/services/aigc/multimodal-generation/generation"
api_key = "sk-*****************************************"

# 方式一　直接填写公网可访问的 HTTP 或 HTTPS 图片链接。
image_url = "https://dashscope.oss-cn-beijing.aliyuncs.com/images/dog_and_girl.jpeg"

# 方式二　本地图片转 Base64 Data URI。JPG 用 image/jpeg，PNG 用 image/png。
# 取消下面 4 行注释，按实际情况替换文件路径和图片类型。
# import base64
# from pathlib import Path
# image_bytes = Path(r"fruits.jpg").read_bytes()
# image_url = "data:image/jpeg;base64," + base64.b64encode(image_bytes).decode("ascii")

# 请求头
headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# 请求参数
# 每条指令会提交一次请求，按顺序修改同一张图。
prompts = [
    "给狗系上一条红色三角巾，保留人物、狗的姿势和海滩背景。",
    "在远处海面上加一艘白色帆船，保留狗的红色三角巾，其他地方不变。",
]


def edit(current_url, prompt):
    payload = {
        # 【model】(字符串，必填) 固定为 qwen-image-3.5。
        "model": "qwen-image-3.5",
        # 【input】(对象，必填) 每轮只传当前图片和本轮指令。
        "input": {
            # 【messages】(数组，必填) 只传一条 user 消息。
            "messages": [{
                # 【role】(字符串，必填) 固定为 user。
                "role": "user",
                # 【content】(数组，必填) 图片和文字各占一项。
                "content": [
                    # 【image】(字符串，必填) 每项放一张参考图，支持公网 HTTP(S) URL 或 Base64 Data URI。
                    # Base64 必须带图片类型前缀，如 data:image/png;base64,...。不接受裸 Base64、本地路径或文件 ID。
                    # 多图在 content 里逐张添加 {"image": "..."}，共 1 到 10 张，可混用两种格式。
                    # 每张不超过 10 MB。本例首轮用一张 RGB 图片，后续自动传入上一轮返回的完整图片链接。
                    {"image": current_url},
                    # 【text】(字符串，必填) 本轮修改要求，建议不超过 4500 个 token。
                    {"text": prompt},
                ],
            }],
        },
        # 【parameters】(对象，可选) 设置持续编辑和返回方式。
        "parameters": {
            # 【consistent_edit】(布尔值，可选) 默认 False。开启后尽量保留其他区域，与 force_rgba 互斥。
            "consistent_edit": True,
            # 【response_format】(字符串，可选) 默认 url。下一轮需要图片链接，请保留此设置。
            "response_format": "url",
        },
    }
    response = requests.post(url, headers=headers, json=payload, timeout=1000)
    print("status:", response.status_code)
    print(response.text)
    response.raise_for_status()
    result = response.json()
    content = result["output"]["choices"][0]["message"]["content"]
    return next(item["image"] for item in content if "image" in item)


def main():
    current_url = image_url
    for prompt in prompts:
        # 把本轮返回的图片链接交给下一轮。
        current_url = edit(current_url, prompt)


if __name__ == "__main__":
    main()
```

:::

如果你已经有上一轮的结果，把它的链接填入 `image_url`，`prompts` 里只写接下来要做的修改。请使用一张 RGB 图片，关闭 `force_rgba`，避免在提示词中要求透明背景。

<p align="center">
  <small>© 2026 DMXAPI qwen-image-3.5 图生图</small>
</p>
