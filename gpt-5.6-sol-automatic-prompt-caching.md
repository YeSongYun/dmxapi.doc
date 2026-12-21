# GPT 模型缓存创建和读取

服务端会自动为符合条件的输入创建提示词缓存。后续请求开头的内容相同时，服务端可以直接复用这部分计算结果，无需单独调用缓存接口。

## 缓存命中必要点

1. **本示例每轮都必须传入相同的 `prompt_cache_key`**。四轮都调用 `POST /v1/responses`，在请求体顶层将该参数设为 `"dmxapi_0001"`。
2. **保持模型和输入开头不变**。多次请求从头开始连续相同的内容称为「公共前缀」。把固定指令和手册放在 `input` 开头，保留原文和消息顺序。
3. **只在末尾追加内容**。每轮回答完成后，先追加本轮返回的全部 `output`，再追加下一个问题。

下面是四轮退货咨询的 `input`。从第二轮开始，每轮都保留上一轮的全部输入。

```text
第一轮  [顾客手册]       [如何申请退货？]
第二轮  [第一轮全部输入] [第一轮完整输出] [追问退货运费]
第三轮  [第二轮全部输入] [第二轮完整输出] [询问蓝山-003 的退货期限]
第四轮  [第三轮全部输入] [第三轮完整输出] [追问这件商品的寄回要求]
```

如果第二轮直接用运费问题替换首轮问题，公共前缀就只剩手册。即使缓存标识相同，也无法复用包含第一个问题的完整前缀。

## 🔗 请求地址

```text
https://www.dmxapi.cn/v1/responses
```

## 模型名称

四轮都使用 `gpt-6.2-sol`。

## prompt_cache_key 参数说明

`prompt_cache_key` 是你为一组相关请求指定的字符串。服务端可以按这个值分别统计不同顾客或工作区的缓存用量。

**运行本页的四轮示例，只需替换 `API_KEY`。** `prompt_cache_key` 从第一轮起就填 `"dmxapi_0001"`，无需在控制台申请，也不用等接口返回一个编号。

| 参数 | 本示例是否必填 | 示例值 | 用途 |
| --- | --- | --- | --- |
| `prompt_cache_key` | 是 | `"dmxapi_0001"` | 标识同一组请求，每轮在请求体顶层传入 |
| `prompt_cache_options.mode` | 否 | `"implicit"` | 默认由服务端自动选择缓存前缀的结束位置，示例省略此项 |

### 参数填在哪里

`prompt_cache_key` 与 `model`、`input` 位于请求体的同一层。两种调用方式发送的是同一个字段。

- **requests** 在 `requests.post()` 的 `json` 字典中写入 `"prompt_cache_key": "dmxapi_0001"`。
- **OpenAI Python SDK** 在 `client.responses.create()` 中传入 `prompt_cache_key="dmxapi_0001"`。

`API_KEY` 用于身份验证，`prompt_cache_key` 用于分组。给分组取名时，可以使用不包含个人信息的内部编号。请勿把 API 密钥、手机号或邮箱填入 `prompt_cache_key`。

### 什么时候沿用，什么时候更换

先确定哪些请求的缓存用量需要一起统计。`dmxapi_0001` 中的 `0001` 是这组请求的编号。下面的代码用 `turn` 记录轮次，`turn` 从 `1` 增加到 `4`，缓存标识始终保持不变。

| 场景 | 如何设置 `prompt_cache_key` | 对话内容如何处理 |
| --- | --- | --- |
| 同一位顾客从退货流程追问到运费 | 继续用 `dmxapi_0001` | 保留手册和前面的问答，在末尾追加新问题 |
| 同一位顾客开始新咨询，缓存用量仍一起统计 | 可以沿用 `dmxapi_0001` | 重新初始化 `history`，只带上新咨询需要的资料 |
| 另一位顾客的缓存用量需要单独统计 | 给这位顾客指定另一个固定值 | 单独维护这位顾客的 `history` |

不要用当前时间或每次请求新生成的随机数作为标识，否则同一组请求会被分开统计。更换标识也不会清空代码里的 `history`。

### 为什么第四轮还要传回历史

第三轮提到了 `蓝山-003`，第四轮只问「寄回这件商品时，对配件和包装有什么要求？」。如果只传新问题和 `dmxapi_0001`，模型无法从缓存标识里得知「这件商品」指的是哪一款。

示例用 `history` 保存手册和前三轮的完整问答，再通过 `input` 一起发给模型。这样，模型可以从第三轮找到商品编号，再从手册中查到寄回要求。

::: tip 缓存标识与输入前缀
固定标识本身不能保证命中。服务端还需要找到与当前输入开头匹配的有效缓存。例如，在手册开头插入每次都变化的时间戳，就无法匹配原来的完整前缀。即使成功复用前缀，模型仍会针对新问题生成回答。

根据 [OpenAI 提示词缓存指南](https://developers.openai.com/api/docs/guides/prompt-caching/#separate-prompts-with-cache-keys)，GPT-5.6 及后续模型由服务端自动处理缓存路由。本例固定 `prompt_cache_key`，是为了把四次请求的缓存用量归在同一组。
:::

## 调用示例

任选一种写法，将 `API_KEY` 里的 `sk-...` 替换为自己的 DMXAPI 密钥。首次运行时，按代码开头的注释在终端安装对应的库。请勿分享填入密钥后的代码。

程序会依次发送四个预设问题，分别询问退货流程、运费承担方、退货期限和寄回要求。无需粘贴手册或手动输入。示例用一份较长的手册演示如何复用输入开头。设置 `store=False` 后，程序用本地的 `history` 传递对话。`include` 让接口一并返回可供下一轮使用的加密推理项。

::: code-group

```python [requests]
# 首次运行前在终端执行 python -m pip install --upgrade requests
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

# 四轮共用同一份顾客手册。
manual = "蓝山商店顾客手册。仅根据本手册回答问题，每次只回复一句话。\n"
for i in range(1, 39):
    manual += (
        f"蓝山-{i:03d} 可在签收后 {7 + i % 5} 天内退货，"
        "寄回时应保持配件及包装完整。\n"
    )
manual += "在订单详情页选择“申请退货”。商品有质量问题时由商家承担退货运费，其他情况由买家承担。"

questions = [
    "如何申请退货？",
    "商品有质量问题时，退货运费由谁承担？",
    "蓝山-003 在签收后几天内可以退货？",
    "寄回这件商品时，对配件和包装有什么要求？",
]

history = [{"role": "developer", "content": manual}]
for turn, question in enumerate(questions, 1):
    # 保留已有消息，只在末尾追加本轮问题。
    messages = [*history, {"role": "user", "content": question}]
    response = requests.post(
        "https://www.dmxapi.cn/v1/responses",
        headers={"Authorization": f"Bearer {API_KEY}"},
        json={
            "model": "gpt-6.2-sol",
            "prompt_cache_key": "dmxapi_0001",  # 四轮使用同一个缓存标识
            "input": messages,
            "store": False,
            "include": ["reasoning.encrypted_content"],
        },
        timeout=120,
    )
    response.raise_for_status()
    result = response.json()
    answer = "".join(
        part.get("text") or ""
        for item in result.get("output") or []
        if item.get("type") == "message"
        for part in item.get("content") or []
        if part.get("type") == "output_text"
    ).strip()
    if result.get("status") != "completed" or not answer:
        raise RuntimeError(f"第 {turn} 轮未收到完整回答")

    # 终端只显示问答，下一轮要带上全部输出项。
    print(f"第 {turn} 轮提问　{question}")
    print(f"回答　{answer}")
    history = [*messages, *result["output"]]
```

```python [SDK]
# 首次运行前在终端执行 python -m pip install --upgrade openai
from openai import OpenAI

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

client = OpenAI(
    api_key=API_KEY,
    base_url="https://www.dmxapi.cn/v1",
    timeout=120,
    max_retries=0,
)

# 四轮共用同一份顾客手册。
manual = "蓝山商店顾客手册。仅根据本手册回答问题，每次只回复一句话。\n"
for i in range(1, 39):
    manual += (
        f"蓝山-{i:03d} 可在签收后 {7 + i % 5} 天内退货，"
        "寄回时应保持配件及包装完整。\n"
    )
manual += "在订单详情页选择“申请退货”。商品有质量问题时由商家承担退货运费，其他情况由买家承担。"

questions = [
    "如何申请退货？",
    "商品有质量问题时，退货运费由谁承担？",
    "蓝山-003 在签收后几天内可以退货？",
    "寄回这件商品时，对配件和包装有什么要求？",
]

history = [{"role": "developer", "content": manual}]
for turn, question in enumerate(questions, 1):
    # 保留已有消息，只在末尾追加本轮问题。
    messages = [*history, {"role": "user", "content": question}]
    response = client.responses.create(
        model="gpt-6.2-sol",
        prompt_cache_key="dmxapi_0001",  # 四轮使用同一个缓存标识
        input=messages,
        store=False,
        include=["reasoning.encrypted_content"],
    )
    answer = response.output_text.strip() if response.output else ""
    if response.status != "completed" or not answer:
        raise RuntimeError(f"第 {turn} 轮未收到完整回答")

    # 终端只显示问答，下一轮要带上全部输出项。
    print(f"第 {turn} 轮提问　{question}")
    print(f"回答　{answer}")
    history = [*messages, *response.output]
```

:::

## 返回示例

两种写法都会依次打印四轮问答。下面展示一种可能的输出，实际措辞可能略有不同。

```text
第 1 轮提问　如何申请退货？
回答　请在订单详情页选择“申请退货”。
第 2 轮提问　商品有质量问题时，退货运费由谁承担？
回答　退货运费由商家承担。
第 3 轮提问　蓝山-003 在签收后几天内可以退货？
回答　蓝山-003 可以在签收后 10 天内退货。
第 4 轮提问　寄回这件商品时，对配件和包装有什么要求？
回答　蓝山-003 的配件和包装都应保持完整。
```

第四轮只说了「这件商品」。由于 `history` 保留了第三轮的商品编号和最初的手册，模型可以结合上下文回答蓝山-003 的寄回要求。

<p align="center">
  <small>© 2026 GPT 模型缓存创建和读取</small>
</p>

<style scoped>
div.language-text pre code {
  width: 100%;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
