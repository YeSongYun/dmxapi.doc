# GPT 模型缓存创建和读取

**提示词缓存由服务端全自动创建和读取。** 在默认的 `implicit` 模式下，你无需单独调用缓存接口。多轮请求从开头起连续相同的内容称为“公共前缀”。命中缓存后，模型可以复用这段前缀的计算结果，缩短处理重复输入的时间。

## 如何提高缓存命中率

1. **每轮都使用 Responses 接口**。要使用账号保持功能，必须调用 `POST /v1/responses`，并在请求体顶层传入 `prompt_cache_key`。
2. **要复用的前缀必须完全相同**。把固定指令和参考资料放在开头，保持工具定义和历史消息的内容及顺序不变。每轮只在末尾追加新内容。
3. **固定 `prompt_cache_key` 有助于账号保持**。为同一段对话设置一个缓存标识，在后续请求中复用。这样可以提高缓存命中率，但不保证每次都能命中。

例如，第一轮发送产品手册并询问退货流程。第二轮追问运费时，`input` 中的第一条消息应原样保留。

```text
第一轮  [手册全文 + 如何申请退货？]
第二轮  [手册全文 + 如何申请退货？] [第一轮完整输出] [运费由谁承担？]
```

如果在手册前插入当前时间，或把第一轮的问题替换成新问题，即使 `prompt_cache_key` 相同，也无法复用第一轮缓存的完整前缀。

## 🔗 请求地址

```text
https://www.dmxapi.cn/v1/responses
```

## 模型名称

示例使用 `gpt-6.2-sol`。同一段对话中请保持模型不变。

## prompt_cache_key 参数说明

| 参数 | 本方案是否必填 | 示例值 | 用途 |
| --- | --- | --- | --- |
| `prompt_cache_key` | 是 | `"chat-auto-v1"` | 自定义字符串，同一段对话共用一个值 |
| `prompt_cache_options.mode` | 否 | `"implicit"` | 默认自动选择缓存前缀的结束位置，可省略 |

`prompt_cache_key` 不能代替 API 密钥，也不会保存聊天记录。下方代码用 `history` 保存并回传完整对话。

## 如何判断是否命中缓存

查看 Responses 返回的 `usage.input_tokens_details` 中的两个字段。

| 字段 | 如何解读 |
| --- | --- |
| `cached_tokens` | 本轮从缓存读取的输入 token 数。**大于 0 表示命中**，为 0 表示本轮没有读取缓存。 |
| `cache_write_tokens` | 本轮写入缓存的 token 数。大于 0 表示有新内容写入，后续请求才有机会复用。 |

首次发送一段新内容时，可能只写入缓存，`cached_tokens` 仍为 0。若接口未返回某个字段，示例会显示“未返回”。

根据 [OpenAI 提示词缓存说明](https://developers.openai.com/api/docs/guides/prompt-caching/)，`gpt-6.2-sol` 的可缓存前缀至少需要 **1,024 个可见输入 token**。只发送“你好”这样的短消息无法验证缓存命中。可以在第一轮提供足够长的手册，等回答结束后再追问。缓存写入可能产生费用，实际费用以账单为准。

在 `gpt-6.2-sol` 中，服务端会把顶层 `instructions` 放在 `input` 之后，这部分指令不会写入提示词缓存。需要反复复用的固定指令，请放在 `input` 开头的 `developer` 消息中。

## 调用示例

:::warning API 密钥安全
请将示例中的 `sk-...` 替换为自己的 API 密钥。不要将真实密钥提交到公开仓库或分享给他人。
:::

按所选写法安装 `requests` 或 `openai`。下方命令会同时安装这两个库。

```bash
python -m pip install --upgrade requests openai
```

两种写法都使用 `chat-auto-v1` 作为缓存标识，每轮显示模型回答和缓存读写量。示例每次读取一行输入，粘贴长文本时请先合并为一行。

::: details 生成下方实测使用的首轮输入
为分别复现实测输入，运行 `requests` 示例时使用“蓝山”，运行 SDK 示例时先将手册中的“蓝山”全部换成“青湖”。重复发送相同手册可能直接命中之前的缓存。

单独运行这段 Python 代码，将输出的整行文字粘贴到对话程序中。等第一轮回答结束后，输入“商品有质量问题时，退货运费由谁承担？”并查看第二轮的缓存读取量。这段代码只在本地生成示例手册，不会调用接口。

```python
manual = "蓝山商店顾客手册。仅根据本手册回答问题，每次仅回复一句话，不超过25字。"
for i in range(1, 39):
    manual += (
        f"条款{i}：商品编号 蓝山-{i:03d} 可在签收后 {7 + i % 5} 天内退货，"
        "寄回时应保持配件及包装完整。"
    )
manual += "通用条款：如需申请退货，请在订单详情页选择“申请退货”。"
manual += "商品有质量问题时，由商家承担退货运费。其他情况下退货运费由买家承担。"
print(manual + "问题：如何申请退货？")
```
:::

::: code-group

```python [requests]
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

# Responses 接口地址
url = "https://www.dmxapi.cn/v1/responses"


headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {API_KEY}",
}


# ==================== 请求参数 ====================
def ask_model(history):
    payload = {
        # 使用的模型名称
        "model": "gpt-6.2-sol",

        # 本次问题和之前的完整对话
        "input": history,

        # 不保存服务端响应对象；这不会关闭提示词缓存
        # 本示例由 history 保存并传递聊天记录
        "store": False,

        # 请求返回可供后续对话复用的加密推理项
        # 后面随完整输出一起保留即可，无需自行解读
        "include": ["reasoning.encrypted_content"],

        # 同一段对话的每一轮都使用相同的缓存标识
        "prompt_cache_key": "chat-auto-v1",

        # implicit：自动在最新符合条件的消息末尾设置缓存断点
        "prompt_cache_options": {
            "mode": "implicit"
        },
    }

    response = requests.post(url, headers=headers, json=payload, timeout=120)

    # 非 2xx 状态码直接抛出异常，便于看到错误信息
    response.raise_for_status()
    return response.json()


def extract_text(result):
    """从返回的 output 列表中拼出模型的文本回答"""
    chunks = []
    for item in result.get("output") or []:
        if item.get("type") != "message":
            continue
        for part in item.get("content") or []:
            if part.get("type") == "output_text":
                chunks.append(part.get("text") or "")
    return "".join(chunks)


# 初始化本地对话历史
history = []

print("自动缓存示例：输入问题后按回车。")
print("输入“清空”重新开始；输入“退出”结束。")

while True:
    question = input("\n你：").strip()

    if question == "退出":
        break

    if question == "清空":
        history = []
        print("已清空当前对话。")
        continue

    if not question:
        continue

    # 先构造本轮输入，只有成功取得完整回答才更新历史。
    pending = [*history, {"role": "user", "content": question}]
    result = ask_model(pending)
    if result.get("status") != "completed" or not extract_text(result).strip():
        print("本轮没有完整回答，已保留原历史。状态为", result.get("status"))
        continue
    history = [*pending, *result["output"]]
    print("\n助手：", extract_text(result))
    details = (result.get("usage") or {}).get("input_tokens_details") or {}
    print("缓存读取（token）", details.get("cached_tokens", "未返回"))
    print("缓存写入（token）", details.get("cache_write_tokens", "未返回"))
```

```python [SDK]
from openai import OpenAI

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

client = OpenAI(
    api_key=API_KEY,

    # API 基础地址
    base_url="https://www.dmxapi.cn/v1",

    timeout=120,
    # 请求失败时不自动重试
    max_retries=0,
)


# ==================== 请求参数 ====================
def ask_model(history):
    return client.responses.create(
        # 使用的模型名称
        model="gpt-6.2-sol",

        # 本次问题和之前的完整对话
        input=history,

        # 不保存服务端响应对象；这不会关闭提示词缓存
        # 本示例由 history 保存并传递聊天记录
        store=False,

        # 请求返回可供后续对话复用的加密推理项
        # 后面随完整输出一起保留即可，无需自行解读
        include=["reasoning.encrypted_content"],

        # 同一段对话的每一轮都使用相同的缓存标识
        prompt_cache_key="chat-auto-v1",

        # 通过 extra_body 把额外参数传给服务端
        extra_body={
            "prompt_cache_options": {
                # implicit：自动在最新符合条件的消息末尾设置缓存断点
                "mode": "implicit"
            }
        },
    )


# 初始化本地对话历史
history = []

print("自动缓存示例：输入问题后按回车。")
print("输入“清空”重新开始；输入“退出”结束。")

while True:
    question = input("\n你：").strip()

    if question == "退出":
        break

    if question == "清空":
        history = []
        print("已清空当前对话。")
        continue

    if not question:
        continue

    # 先构造本轮输入，只有成功取得完整回答才更新历史。
    pending = [*history, {"role": "user", "content": question}]
    response = ask_model(pending)
    if response.status != "completed" or not response.output_text.strip():
        print("本轮没有完整回答，已保留原历史。状态为", response.status)
        continue
    history = [*pending, *response.output]
    print("\n助手：", response.output_text)
    usage = response.usage.model_dump(exclude_none=True) if response.usage else {}
    details = usage.get("input_tokens_details") or {}
    print("缓存读取（token）", details.get("cached_tokens", "未返回"))
    print("缓存写入（token）", details.get("cache_write_tokens", "未返回"))
```

:::

## 返回示例

两次实测都先问“如何申请退货？”，再追问退货运费。`requests` 使用上方生成的手册，SDK 测试时把手册中的“蓝山”全部换成了“青湖”。每次对话的第二轮都原样保留了各自的首轮输入。以下终端输出从第一轮回答开始。

::: code-group

```text [requests]
助手： 请在订单详情页选择“申请退货”。
缓存读取（token） 0
缓存写入（token） 1337

你：商品有质量问题时，退货运费由谁承担？

助手： 退货运费由商家承担。
缓存读取（token） 1337
缓存写入（token） 35
```

```text [SDK]
助手： 在订单详情页选择“申请退货”。
缓存读取（token） 0
缓存写入（token） 1337

你：商品有质量问题时，退货运费由谁承担？

助手： 退货运费由商家承担。
缓存读取（token） 1337
缓存写入（token） 34
```

:::

两次实测的首轮 `cache_write_tokens` 都是 1,337，第二轮 `cached_tokens` 也都是 1,337，说明首轮写入的前缀已全部复用。第二轮还写入了新内容，`requests` 写入 35 个 token，SDK 写入 34 个 token。实际读写量会随输入和回答变化。

## 注意事项

- 输入 `清空` 只会清除本地聊天记录，不会主动删除服务端缓存。输入 `退出` 结束程序。
- 示例会保留完整历史，不会自动压缩内容。长时间对话时请留意模型的上下文长度限制。

<p align="center">
  <small>© 2026 GPT 模型缓存创建和读取</small>
</p>
