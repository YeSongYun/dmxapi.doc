# DeepSeek 图文搜索与抓取 API 使用文档

DeepSeek **Search** 支持[网页搜索](#web-search)和[以文搜图](#text-to-image)，也可以用[图片链接](#image-url)或[本地图片](#image-base64)查找相似图片。**Fetch** 根据网页地址[提取标题和正文](#fetch)。两个接口均使用 POST 请求，同步返回 JSON，无需指定模型。

## 🌐 网页与图片搜索请求地址

```text
https://www.dmxapi.cn/v1/tools/search
```

## 🌐 网页抓取请求地址

```text
https://www.dmxapi.cn/v1/tools/fetch
```

:::warning
运行前，请将示例中以 `sk-` 开头的占位符完整替换为你的 DMXAPI 密钥。请妥善保管密钥，切勿泄露或提交到公开仓库。
:::

## 💻 网页搜索示例代码 {#web-search}

在 `query` 中填写搜索词。`type` 默认为 `text`，此时不能传入 `image`。需要网页正文时，将 `need_content` 设为 `true`。

::: code-group

```python [requests]
import json

import requests

# API 配置
url = "https://www.dmxapi.cn/v1/tools/search"
api_key = "sk-*****************************************"

# 请求头
headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
}

# 请求参数
payload = {
    # 【type】(string，可选) 默认值为 text（网页搜索），此时不能传入 image。
    # 以文搜图用 text_to_image，以图搜图用 image_to_image。
    "type": "text",

    # 【query】(string，必填) 搜索词，1～10000 个 Unicode 字符，不能全为空白，支持下方搜索语法。
    "query": "DMXAPI 介绍",

    # 【count】(integer，可选) 返回条数，范围 1～50，默认 10。
    "count": 5,

    # 【need_content】(boolean，可选) 是否返回正文，默认 False。关闭或无正文时 content 为 ""。
    "need_content": True,

    # 【ori_question】(string，可选) 用户原始问题，1～10000 个字符。None（JSON null）等同于省略。
    "ori_question": "DMXAPI 是什么？",

    # 【localization】(string，可选) 指定 IP 地址以优先返回本地结果，默认为空字符串。
    "localization": "",
}


def main():
    response = requests.post(url, headers=headers, json=payload, timeout=60)
    print("status:", response.status_code)
    response.raise_for_status()
    print(json.dumps(response.json(), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
```

```bash [cURL]
curl --max-time 60 https://www.dmxapi.cn/v1/tools/search \
  -H "Authorization: Bearer sk-*****************************************" \
  -H "Content-Type: application/json" \
  --data-binary @- <<'JSON'
{
  "type": "text",
  "query": "DMXAPI 介绍",
  "count": 5,
  "need_content": true,
  "ori_question": "DMXAPI 是什么？",
  "localization": ""
}
JSON
```

:::

### 返回示例

`results` 中的 `snippet` 是短摘要，`summary` 是长摘要。`content` 为字符串，未开启 `need_content` 或正文缺失时为 `""`。发布时间 `date` 使用东八区时间（`+08:00`），未知时为 `null`。以下搜索示例各节选一条实测结果，长文本已截短。

```json
{
  "type": "text",
  "results": [
    {
      "title": "DMXAPI - 一个key用所有大模型",
      "site_name": "dmxapi.cn",
      "site_icon": "https://cdn.deepseek.com/site-icons/dmxapi.cn",
      "authority": 2,
      "rerank_score": 2.3051114082336426,
      "date": "2026-08-26T00:00:00+08:00",
      "url": "https://doc.dmxapi.cn/about.html",
      "summary": "# DMXAPI - 一个key用所有大模型\n## 平台简介\nDMXAPI 是专为AI时代打造的人工智能大模型API聚合平台，致力于为AI开发程序员提供先进、便捷、高效的大模型接入服务……",
      "snippet": "# DMXAPI - 一个key用所有大模型\n## 平台简介\nDMXAPI 是专为AI时代打造的人工智能大模型API聚合平台……",
      "content": "Skip to content\n\n# DMXAPI - 一个key用所有大模型\n\n## 平台简介\n\nDMXAPI 是专为AI时代打造的人工智能大模型API聚合平台……"
    }
  ]
}
```

### 网页搜索语法

`type` 为 `text` 时，可在同一个 `query` 中组合以下条件。

| 搜索条件 | `query` 示例 |
| --- | --- |
| 限定站点，多个站点用 `OR` 连接 | `DeepSeek site:github.com OR site:huggingface.co` |
| 排除站点 | `DeepSeek -site:example.com` |
| 排除关键词 | `DeepSeek -广告` |
| 排除短语 | `DeepSeek -"release notes"` |
| 精确匹配短语 | `DeepSeek "精确短语"` |
| 限定语言，多种语言用逗号分隔 | `DeepSeek lang:zh,en` |
| 在指定日期之后发布，也可只写年份 | `DeepSeek after:2025-01-01` |
| 在指定日期之前发布，也可只写年份 | `DeepSeek before:2026-06-01` |

## 💻 以文搜图示例代码 {#text-to-image}

将 `type` 设为 `text_to_image`，在 `query` 中描述想找的图片，请勿传入 `image`。

::: code-group

```python [requests]
import json

import requests

# API 配置
url = "https://www.dmxapi.cn/v1/tools/search"
api_key = "sk-*****************************************"

# 请求头
headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
}

# 请求参数
payload = {
    # 【type】(string，必填) 以文搜图时设为 text_to_image，不可传入 image。
    "type": "text_to_image",

    # 【query】(string，必填) 描述想找的图片，1～10000 个 Unicode 字符，不能全为空白。
    "query": "DeepSeek V4 发布海报",

    # 【count】(integer，可选) 返回条数，范围 1～50，默认 10。
    "count": 5,

    # 【need_content】(boolean，可选) 是否返回图文正文，默认 False。
    # 设为 False 时，content 为空数组，仍可从 image 读取匹配图片。
    "need_content": True,

    # 【ori_question】(string，可选) 用户原始问题，1～10000 个字符。None（JSON null）等同于省略。
    # "ori_question": "我想找一张 DeepSeek 的宣传图。",
    # 【localization】(string，可选) 指定 IP 地址以优先返回本地结果，默认为空字符串。
    # "localization": "1.1.1.1",
}


def main():
    response = requests.post(url, headers=headers, json=payload, timeout=60)
    print("status:", response.status_code)
    response.raise_for_status()
    print(json.dumps(response.json(), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
```

```bash [cURL]
curl --max-time 60 https://www.dmxapi.cn/v1/tools/search \
  -H "Authorization: Bearer sk-*****************************************" \
  -H "Content-Type: application/json" \
  --data-binary @- <<'JSON'
{
  "type": "text_to_image",
  "query": "DeepSeek V4 发布海报",
  "count": 5,
  "need_content": true
}
JSON
```

:::

### 返回示例

从 `results[].image` 读取匹配的图片。本例将 `need_content` 设为 `true`，`content` 按网页中的顺序列出文字和图片。下方三组示例中的图片临时链接均已替换为 `example.com` 占位地址。

```json
{
  "type": "text_to_image",
  "results": [
    {
      "image": {
        "originurl": "https://www.appinn.com/wp-content/uploads/2026/04/Copy-of-appinn-homework-2026-04-24T115755.404-390x250.jpg",
        "image_alt": "最强开源模型 DeepSeek V4 发布，1M上下文，运行成本大降 2",
        "url": "https://example.com/image/<token>",
        "thumbnail_url": "https://example.com/image/<thumbnail-token>"
      },
      "title": "标签： 大模型",
      "site_name": "小众软件",
      "site_icon": "https://cdn.deepseek.com/site-icons/appinn.com",
      "authority": 3,
      "rerank_score": 3.0,
      "date": "2026-10-23T00:00:00+08:00",
      "url": "https://www.appinn.com/tag/%e5%a4%a7%e6%a8%a1%e5%9e%8b/",
      "summary": "标签： 大模型\n最强开源模型 DeepSeek V4 发布，1M上下文，运行成本大降 2……",
      "snippet": "标签： 大模型\n最强开源模型 DeepSeek V4 发布……",
      "content": [
        {
          "type": "image",
          "img_url": "https://www.appinn.com/wp-content/uploads/2026/04/Copy-of-appinn-homework-2026-04-24T115755.404-390x250.jpg",
          "img_alt": "最强开源模型 DeepSeek V4 发布，1M上下文，运行成本大降 2"
        },
        {
          "type": "text",
          "text": "\n\n## 最强开源模型 DeepSeek V4 发布，1M上下文，运行成本大降……"
        }
      ]
    }
  ]
}
```

## 💻 以图搜图示例（URL） {#image-url}

将 `type` 设为 `image_to_image`，在 `image.url` 中填写可公开访问的[图片地址](#image-limits)。本例用 `image.region` 选取图片中央区域，用 `query` 补充检索条件。要搜索整张图，删除 `region` 即可。

::: code-group

```python [requests]
import json

import requests

# API 配置
url = "https://www.dmxapi.cn/v1/tools/search"
api_key = "sk-*****************************************"

# 请求头
headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
}

# 请求参数
payload = {
    # 【type】(string，必填) 以图搜图时设为 image_to_image。
    "type": "image_to_image",

    # 【image】(object，必填) 查询图片，url 和 base64 必须且只能传一个。
    "image": {
        # 【url】(string，本例必填) 可公开访问的 HTTP/HTTPS 图片地址，最长 8192 个字符。
        # 必须包含主机名，不可携带用户名或密码。图片不超过 32 MiB。
        "url": "https://api-docs.deepseek.com/img/chatbot_response_blocks_cn.webp",

        # 【region】(object，可选) 仅搜索指定区域，省略时使用整张图片。各坐标范围为 0～1。
        "region": {
            # 【x_min】(number，可选) 左边界，默认 0。
            "x_min": 0.15,
            # 【y_min】(number，可选) 上边界，默认 0。
            "y_min": 0.10,
            # 【x_max】(number，可选) 右边界，默认 1，必须大于 x_min。
            "x_max": 0.85,
            # 【y_max】(number，可选) 下边界，默认 1，必须大于 y_min。
            "y_max": 0.90,
        },
    },

    # 【query】(string，可选) 辅助检索文本，提供时为 1～10000 个 Unicode 字符，不能全为空白。
    "query": "同风格海报",

    # 【count】(integer，可选) 返回条数，范围 1～50，默认 10。
    "count": 5,

    # 【need_content】(boolean，可选) 是否返回图文正文，默认 False。
    # 设为 False 时，content 为空数组，仍可从 image 读取匹配图片。
    "need_content": False,

    # 【ori_question】(string，可选) 用户原始问题，1～10000 个字符。None（JSON null）等同于省略。
    # "ori_question": "我想找一张 DeepSeek 的宣传图。",
    # 【localization】(string，可选) 指定 IP 地址以优先返回本地结果，默认为空字符串。
    # "localization": "1.1.1.1",
}


def main():
    response = requests.post(url, headers=headers, json=payload, timeout=60)
    print("status:", response.status_code)
    response.raise_for_status()
    print(json.dumps(response.json(), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
```

```bash [cURL]
curl --max-time 60 https://www.dmxapi.cn/v1/tools/search \
  -H "Authorization: Bearer sk-*****************************************" \
  -H "Content-Type: application/json" \
  --data-binary @- <<'JSON'
{
  "type": "image_to_image",
  "image": {
    "url": "https://api-docs.deepseek.com/img/chatbot_response_blocks_cn.webp",
    "region": {
      "x_min": 0.15,
      "y_min": 0.1,
      "x_max": 0.85,
      "y_max": 0.9
    }
  },
  "query": "同风格海报",
  "count": 5,
  "need_content": false
}
JSON
```

:::

### 返回示例

本例将 `need_content` 设为 `false`，因此 `content` 为 `[]`。匹配的图片仍在 `results[].image` 中。`image_alt` 为空字符串，表示图片没有替代文本。

```json
{
  "type": "image_to_image",
  "results": [
    {
      "image": {
        "originurl": "https://denghy.cn/media/x-originals/deepseek-chat-history/HXI7NWPaEAAtXaG.jpg",
        "image_alt": "",
        "url": "https://example.com/image/<token>",
        "thumbnail_url": "https://example.com/image/<thumbnail-token>"
      },
      "title": "如何复刻一个 DeepSeek App",
      "site_name": "程序员的个人修养 / 工程现场",
      "site_icon": "https://cdn.deepseek.com/site-icons/denghy.cn",
      "authority": 1,
      "rerank_score": 1.5985226226863898,
      "date": "2026-11-15T00:00:00+08:00",
      "url": "https://denghy.cn/articles/deepseek-chat-history",
      "summary": "如何复刻一个 DeepSeek App\n如何复刻一个 DeepSeek App · X 原文封面……",
      "snippet": "如何复刻一个 DeepSeek App\n官方用一张网页端截图，把各块对应的位置标了出来……",
      "content": []
    }
  ]
}
```

## 💻 以图搜图示例（Base64） {#image-base64}

将 `./example.jpg` 改为本地图片路径。`image.base64` 只接受标准 Base64 字符串，不能带 `data:image/jpeg;base64,` 之类的前缀，也不能与 `image.url` 同时传入。本例省略了可选的 `query`。

::: code-group

```python [requests]
import base64
import json
from pathlib import Path

import requests

# API 配置
url = "https://www.dmxapi.cn/v1/tools/search"
api_key = "sk-*****************************************"
image_path = Path("./example.jpg")  # 改为你的本地图片路径

# 请求头
headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
}

# 请求参数
payload = {
    # 【type】(string，必填) 以图搜图时设为 image_to_image。
    "type": "image_to_image",

    # 【image】(object，必填) 查询图片，base64 和 url 必须且只能传一个。
    "image": {
        # 【base64】(string，本例必填) 标准 Base64 字符串，不带 data: 前缀，解码后不超过 32 MiB。
        "base64": base64.b64encode(image_path.read_bytes()).decode("ascii"),

        # 【region】(object，可选) 默认搜索整张图片。相对坐标取值为 0～1。
        # 左上角默认 (0, 0)，右下角默认 (1, 1)。要求 x_max > x_min，y_max > y_min。
        # "region": {"x_min": 0.15, "y_min": 0.10, "x_max": 0.85, "y_max": 0.90},
    },

    # 【query】(string，可选) 辅助检索文本，提供时为 1～10000 个 Unicode 字符，不能全为空白。
    # "query": "同风格海报",

    # 【count】(integer，可选) 返回条数，范围 1～50，默认 10。
    "count": 5,

    # 【need_content】(boolean，可选) 是否返回图文正文，默认 False。
    # 设为 False 时，content 为空数组，仍可从 image 读取匹配图片。
    "need_content": False,

    # 【ori_question】(string，可选) 用户原始问题，1～10000 个字符。None（JSON null）等同于省略。
    # "ori_question": "我想找一张 DeepSeek 的宣传图。",
    # 【localization】(string，可选) 指定 IP 地址以优先返回本地结果，默认为空字符串。
    # "localization": "1.1.1.1",
}


def main():
    response = requests.post(url, headers=headers, json=payload, timeout=60)
    print("status:", response.status_code)
    response.raise_for_status()
    print(json.dumps(response.json(), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
```

```bash [cURL]
image_path="./example.jpg"

if [ -s "$image_path" ] && image_base64=$(base64 < "$image_path"); then
  printf '{"type":"image_to_image","image":{"base64":"%s"},"count":5,"need_content":false}' "$image_base64" \
    | tr -d '\r\n' \
    | curl --max-time 60 https://www.dmxapi.cn/v1/tools/search \
        -H "Authorization: Bearer sk-*****************************************" \
        -H "Content-Type: application/json" \
        --data-binary @-
else
  echo "请检查图片路径、文件大小和读取权限" >&2
fi
```

:::

### 返回示例

本例用整张图片搜索，省略了 `query` 和 `region`。返回字段与[图片 URL 示例](#image-url)相同。没有匹配结果时，`results` 为 `[]`。

```json
{
  "type": "image_to_image",
  "results": [
    {
      "image": {
        "originurl": "https://img2024.cnblogs.com/blog/1438846/202611/1438846-20261115202848115-1972831577.webp",
        "image_alt": "deepseek-app-api-official2.webp",
        "url": "https://example.com/image/<token>",
        "thumbnail_url": "https://example.com/image/<thumbnail-token>"
      },
      "title": "DeepSeek 开放全家桶应用 API：四个开关，把自家 App 的搜索、文件、语音和风控搬走",
      "site_name": "博客园",
      "site_icon": "https://cdn.deepseek.com/site-icons/cnblogs.com",
      "authority": 2,
      "rerank_score": 1.7561723390986972,
      "date": "2026-11-17T00:00:00+08:00",
      "url": "https://www.cnblogs.com/behavioursblogs/articles/23673375",
      "summary": "DeepSeek 开放全家桶应用 API：四个开关，把自家 App 的搜索、文件、语音和风控搬走……",
      "snippet": "DeepSeek 开放全家桶应用 API：四个开关……",
      "content": []
    }
  ]
}
```

## 💻 网页抓取示例代码 {#fetch}

将网页地址填入 `url`，也可以直接使用搜索结果中的 `results[].url`。Fetch 每次抓取一个网页，无需传入 `type`、`query` 或 `need_content`。

::: code-group

```python [requests]
import json

import requests

# API 配置
url = "https://www.dmxapi.cn/v1/tools/fetch"
api_key = "sk-*****************************************"

# 请求头
headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
}

# 请求参数
payload = {
    # 【url】(string，必填) 单个网页的 HTTP/HTTPS 地址，长度为 1～8192 个字符。
    # 必须包含主机名，不可携带用户名或密码。
    "url": "https://doc.dmxapi.cn/doubao-seedance-2-5-260628-text-to-video.html",
}


def main():
    response = requests.post(url, headers=headers, json=payload, timeout=60)
    print("status:", response.status_code)
    response.raise_for_status()
    print(json.dumps(response.json(), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
```

```bash [cURL]
curl --max-time 60 https://www.dmxapi.cn/v1/tools/fetch \
  -H "Authorization: Bearer sk-*****************************************" \
  -H "Content-Type: application/json" \
  --data-binary @- <<'JSON'
{
  "url": "https://doc.dmxapi.cn/doubao-seedance-2-5-260628-text-to-video.html"
}
JSON
```

:::

### 返回示例

[Fetch](https://api-docs.deepseek.com/zh-cn/guides/fetch/) 返回网页标题 `title` 和 Markdown 格式的正文 `content`。标题缺失时，`title` 为空字符串。能否抓取取决于目标站点的可用性和访问策略。以下为实测响应节选。

```json
{
  "title": "doubao-seedance-2-5-260628 文生视频 API 使用文档",
  "content": "Skip to content\n\n# doubao-seedance-2-5-260628 文生视频 API 使用文档\n\n基于 Doubao Seedance 2.5 的文生视频接口，通过/v1/responses 端点以异步任务方式调用：仅输入一段文本提示词即可直出带同步音效的视频……"
}
```

## 图片输入限制 {#image-limits}

`image` 仅用于以图搜图。每次提供一张查询图片，`image.url` 和 `image.base64` 二选一。

| 限制项 | 要求 |
| --- | --- |
| 图片格式 | JPEG、PNG、GIF（取首帧）、WebP |
| 图片大小 | URL 对应的图片或 Base64 解码后的图片不得超过 32 MiB |
| 图片尺寸 | 宽度和高度各为 10～8192 像素 |
| 图片地址 | 最长 8192 个字符，使用含主机名的 HTTP/HTTPS 地址，不可带用户名或密码 |
| 请求体大小 | 不超过 48 MiB，包含 Base64 编码后的数据和其他字段 |

`image.region` 使用 0～1 的相对坐标。左上角 `(x_min, y_min)` 默认为 `(0, 0)`，右下角 `(x_max, y_max)` 默认为 `(1, 1)`。右边界必须大于左边界，下边界必须大于上边界。

<p align="center">
  <small>© 2026 DMXAPI DeepSeek 图文搜索与抓取</small>
</p>
