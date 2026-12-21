# Gemini 联网搜索

用 `gemini-4-neon` 和 Google Search 查询 Python 3.14.0 正式版的发布日期。选择固定版本后，可以直接对照 [Python 官方发布页](https://www.python.org/downloads/release/python-3140/)核实日期。

## 请求地址

```text
POST https://www.dmxapi.cn/v1beta/models/gemini-4-neon:generateContent
```

## 运行准备

安装依赖 `python -m pip install -U google-genai`。将示例中 `API_KEY` 的 `sk-...` 整段替换为自己的 [DMXAPI 密钥](/gemini-3#安装依赖并设置密钥)。

## Python 请求示例

在 `tools` 中声明 `google_search`。回答正文和检索来源保存在不同字段里，以下代码会把网页标题和链接一起打印出来。

```python
from google import genai
from google.genai import types

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

client = genai.Client(
    api_key=API_KEY,
    http_options=types.HttpOptions(
        base_url="https://www.dmxapi.cn",
        api_version="v1beta",
        timeout=120_000,
    ),
)

response = client.models.generate_content(
    model="gemini-4-neon",
    contents="请使用 Google 搜索并查阅 python.org 的 Python 3.14.0 正式版发布页，按 YYYY-MM-DD 只输出该版本的发布日期。",
    config=types.GenerateContentConfig(
        tools=[types.Tool(google_search=types.GoogleSearch())],
    ),
)
if response.usage_metadata and response.usage_metadata.total_token_count == 0:
    raise RuntimeError("Token 用量为零，请核对服务状态和返回内容")
if not response.candidates or response.candidates[0].finish_reason != "STOP":
    raise RuntimeError("未获得完整回答，请检查 prompt_feedback 和 finish_reason")
if not response.text:
    raise RuntimeError("未返回正文")
print(response.text)
metadata = response.candidates[0].grounding_metadata
chunks = (metadata.grounding_chunks or []) if metadata else []
sources = [item.web for item in chunks if item.web and item.web.uri]
if sources:
    for source in sources:
        print(source.title or "来源", source.uri)
else:
    print("本次未返回可引用的网页链接")
```

## 实测输出节选

以下保留本次回答和首条来源名称。程序还会在名称后打印该次搜索的跳转链接，链接可能随请求变化。

```text
2025-10-07
python.org
```

## 如何确认检索结果

- 在 `response.candidates[0].grounding_metadata` 中查看 `web_search_queries` 和 `grounding_chunks`。前者记录查询词，后者可包含网页的 `web.title` 和 `web.uri`。
- 本例中，Python 官方发布页的日期为 2025 年 10 月 7 日，与回答一致。实际使用时，请打开来源并核对它是否支持相关结论。
- 如果只有回答而没有可引用的网页，请将结果标为未核实。启用工具本身不能证明该次回答有网页依据。

<p align="center">
  <small>© 2026 DMXAPI Gemini 联网搜索</small>
</p>
