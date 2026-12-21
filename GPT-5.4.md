# GPT-5.4 使用指南

本页演示如何调用 `gpt-5.4` 处理文本、截图、多轮对话和工具调用。Computer Use、上下文压缩和工具搜索需要对应渠道支持，使用前请核对[模型说明](https://developers.openai.com/api/docs/models/gpt-5.4)。

## 🔗 请求地址

### Responses API

```text
https://www.dmxapi.cn/v1/responses
```

### Chat Completions API

```text
https://www.dmxapi.cn/v1/chat/completions
```

<!-- ## 模型列表

| 模型名称 | 说明 |
|---|---|
| `gpt-5.4` | 标准版，均衡性能与速度 |
| `gpt-5.4-pro` | 增强推理版，投入更多计算资源进行深度思考 |
| `gpt-5.4-mini` | 轻量版，低延迟场景 | -->

## 快速入门

任选一段代码，将 `API_KEY` 中的 `sk-...` 整段替换为自己的 DMXAPI 密钥，保留引号。

::: code-group
```python [SDK]
# 首次运行前在终端执行 python -m pip install --upgrade openai
import json
from openai import OpenAI

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

client = OpenAI(
    api_key=API_KEY,
    base_url="https://www.dmxapi.cn/v1",
    timeout=120,
    max_retries=0,
)

response = client.responses.create(
    model="gpt-5.4",
    input="请用三句话解释量子纠缠。",
)

# 将响应转换为 JSON 格式并格式化输出
if response.status != "completed":
    raise RuntimeError(f"响应未完成，状态为 {response.status}")
response_dict = response.model_dump()
print(json.dumps(response_dict, indent=2, ensure_ascii=False))
```
```python [responses]
# 首次运行前在终端执行 python -m pip install --upgrade requests
"""
功能描述：DMXAPI GPT-5.4 接口快速入门
说明：演示如何调用 DMXAPI 的 responses 端点进行 AI 对话
"""

import requests
import json

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

# API 端点地址
url = "https://www.dmxapi.cn/v1/responses"

# 请求头配置：包含认证信息和内容类型
headers = {
    "Authorization": f"Bearer {API_KEY}",  # API 密钥
    "Content-Type": "application/json"
}

# 请求体
data = {
    "model": "gpt-5.4",
    "input": "请用三句话解释量子纠缠。"
}

# 发送 POST 请求
response = requests.post(url, headers=headers, json=data, timeout=120)
response.raise_for_status()
result = response.json()
if result.get("status") != "completed":
    raise RuntimeError(f"响应未完成，状态为 {result.get('status')}")

# 格式化输出响应结果（支持中文显示）
print(json.dumps(result, indent=2, ensure_ascii=False))
```
```python [chat completions]
# 首次运行前在终端执行 python -m pip install --upgrade requests
"""
功能描述：DMXAPI GPT-5.4 Chat Completions 接口快速入门
"""

import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

API_URL = "https://www.dmxapi.cn/v1/chat/completions"

headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json"
}

payload = {
    "model": "gpt-5.4",
    "messages": [
        {
            "role": "user",
            "content": "请用三句话解释量子纠缠。"
        }
    ]
}

if __name__ == "__main__":
    response = requests.post(url=API_URL, headers=headers, json=payload, timeout=120)
    response.raise_for_status()
    result = response.json()
    if not result.get("choices"):
        raise RuntimeError("没有返回候选消息")
    print(json.dumps(result, indent=4, ensure_ascii=False))
```
:::

## 核心新特性

### 百万 Token 上下文窗口

GPT-5.4 支持百万级 token 的上下文窗口，适用于以下场景。
- 超长文档分析（整本书、完整代码库）
- 长对话历史保留
- 大规模数据摘要与问答

长文档与短文使用相同的请求格式。请按实际渠道的上下文上限预留输出和推理空间。下面用一段简短的季度报告验证格式。

```python
# 首次运行前在终端执行 python -m pip install --upgrade requests
import requests
import json

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

url = "https://www.dmxapi.cn/v1/responses"

headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json"
}

# 先用短文验证请求格式，后续可替换为长文。
long_document = "本季度订单增长 12%，退货率从 6% 降至 4%。下季度计划缩短发货时间。"

data = {
    "model": "gpt-5.4",
    "input": f"请总结以下文档的核心观点：\n\n{long_document}",
}

response = requests.post(url, headers=headers, json=data, timeout=120)
response.raise_for_status()
result = response.json()
if result.get("status") != "completed":
    raise RuntimeError(f"响应未完成，状态为 {result.get('status')}")
print(json.dumps(result, indent=2, ensure_ascii=False))
```

### 内置 Computer Use

模型接收截图后，可以返回一组结构化操作。应用负责检查和执行这些操作，将新截图发回给模型。详见 [Computer Use 接入指南](https://developers.openai.com/api/docs/guides/tools-computer-use)。

#### 工作原理

```
用户任务
  ↓
截图发给 GPT-5.4
  ↓
模型返回操作指令（click / type / scroll ...）
  ↓
本地执行指令（Playwright / Selenium / xdotool ...）
  ↓
重新截图 → 发回模型
  ↓
重复，直到任务完成
```

#### 三种集成方式

| 方式 | 适用场景 | 说明 |
|---|---|---|
| **内置循环**（推荐） | 快速原型、通用自动化 | 模型直接返回 UI 操作，由你的代码执行并循环 |
| **自定义工具/Harness** | 已有 Playwright/Selenium/VNC 框架 | 复用现有自动化框架，无需重构 |
| **代码执行 Harness** | 复杂混合任务 | 模型编写脚本，混合视觉交互与 DOM 编程访问 |

#### 支持的操作类型

| 操作类型 | 说明 |
|---|---|
| `click` | 单击指定坐标 |
| `double_click` | 双击指定坐标 |
| `scroll` | 在指定位置滚动（支持方向和距离） |
| `drag` | 从起点拖拽到终点 |
| `move` | 移动鼠标到指定位置（不点击） |
| `type` | 键盘输入文本 |
| `keypress` | 按下指定按键（如 Enter、Tab） |
| `wait` | 等待界面更新，等待时间由应用决定 |
| `screenshot` | 请求新截图 |

#### 代码示例

##### 基础单轮示例

将下图另存为 `cc_01.png`，放在运行 Python 的目录中。也可以在文档仓库根目录使用 `img/cc_01.png`。示例只请求并打印第一步操作，不会在你的电脑上点击按钮。

![红色箭头指向添加供应商按钮](./img/cc_01.png)

```python
# 首次运行前在终端执行 python -m pip install --upgrade requests
import requests
import json
import base64
from pathlib import Path

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

url = "https://www.dmxapi.cn/v1/responses"

headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json"
}

path = Path("cc_01.png")
if not path.is_file():
    path = Path("img/cc_01.png")
if not path.is_file():
    raise FileNotFoundError("请将示例图片保存到运行目录，文件名为 cc_01.png")
image_b64 = base64.b64encode(path.read_bytes()).decode("ascii")

data = {
    "model": "gpt-5.4",
    "input": [
        {
            "type": "message",
            "role": "user",
            "content": [
                {
                    "type": "input_image",
                    "image_url": f"data:image/png;base64,{image_b64}",
                    "detail": "original"   # 保持原始分辨率，提升点击精度
                },
                {
                    "type": "input_text",
                    "text": "请点击红色箭头指向的「添加供应商」按钮。"
                }
            ]
        }
    ],
    "tools": [
        {
            "type": "computer"
        }
    ]
}

response = requests.post(url, headers=headers, json=data, timeout=120)
response.raise_for_status()
result = response.json()
if result.get("status") != "completed":
    raise RuntimeError(f"响应未完成，状态为 {result.get('status')}")
print(json.dumps(result, indent=2, ensure_ascii=False))
```

##### 完整自动化循环（Playwright）

示例创建一个离线测试页面，向模型发送截图，让它点击按钮并读取订单状态。每次运行最多发出 5 次模型请求。

这里仅允许演示页所需的鼠标、等待和截图操作。遇到安全检查、键盘输入或其他未支持的动作就会停止。不要将演示循环连接到登录了真实账号的浏览器。

```python
# 首次运行前在终端执行 python -m pip install --upgrade requests
# 再执行 python -m pip install --upgrade playwright
# 最后执行 python -m playwright install chromium
import base64
import requests
from playwright.sync_api import sync_playwright

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

url = "https://www.dmxapi.cn/v1/responses"
headers = {"Authorization": f"Bearer {API_KEY}"}

tools = [{"type": "computer"}]


def respond(history, tools):
    response = requests.post(
        url,
        headers=headers,
        json={
            "model": "gpt-5.4",
            "input": history,
            "tools": tools,
            "store": False,
            "include": ["reasoning.encrypted_content"],
        },
        timeout=120,
    )
    response.raise_for_status()
    result = response.json()
    if result.get("status") != "completed" or not result.get("output"):
        raise RuntimeError(f"未收到完整响应，状态为 {result.get('status')}")
    return result["output"]


def answer(output):
    text = "".join(
        part["text"]
        for item in output if item["type"] == "message"
        for part in item.get("content") or [] if part["type"] == "output_text"
    )
    if not text.strip():
        raise RuntimeError("没有收到回答正文")
    return text


def screenshot(page):
    data = base64.b64encode(page.screenshot()).decode("ascii")
    return f"data:image/png;base64,{data}"


def execute_action(page, action):
    kind = action["type"]
    if kind == "click":
        button = action.get("button", "left")
        if button not in ("left", "right", "wheel"):
            raise ValueError("示例禁止浏览器前进和后退操作")
        page.mouse.click(action["x"], action["y"], button="middle" if button == "wheel" else button)
    elif kind == "double_click":
        page.mouse.dblclick(action["x"], action["y"])
    elif kind == "move":
        page.mouse.move(action["x"], action["y"])
    elif kind == "scroll":
        page.mouse.move(action["x"], action["y"])
        page.mouse.wheel(action["scroll_x"], action["scroll_y"])
    elif kind == "drag":
        first, *rest = action["path"]
        page.mouse.move(first["x"], first["y"])
        page.mouse.down()
        try:
            for point in rest:
                page.mouse.move(point["x"], point["y"])
        finally:
            page.mouse.up()
    elif kind == "wait":
        page.wait_for_timeout(1000)
    elif kind == "screenshot":
        return  # 本批操作结束后统一截图
    else:
        raise ValueError(f"本地演示页不需要此操作，已停止执行 {kind}")


def run(page):
    page.set_content("""
        <button style="margin:80px;padding:30px;font-size:28px"
                onclick="this.textContent='Order A102: shipped'">Show order</button>
    """)
    history = [{"role": "user", "content": [
        {"type": "input_text", "text": "点击 Show order，读取并回复按钮上显示的订单号和状态。"},
        {"type": "input_image", "image_url": screenshot(page), "detail": "original"},
    ]}]
    for _ in range(5):
        output = respond(history, tools)
        history.extend(output)
        calls = [item for item in output if item["type"] == "computer_call"]
        if not calls:
            if page.locator("button").inner_text() != "Order A102: shipped":
                raise RuntimeError("按钮未触发，无法确认订单状态")
            print(answer(output))
            return
        for call in calls:
            if call.get("pending_safety_checks") or not call.get("call_id"):
                raise RuntimeError("操作需要人工确认或缺少调用 ID，已停止")
            for action in call["actions"]:
                execute_action(page, action)
            history.append({
                "type": "computer_call_output",
                "call_id": call["call_id"],
                "output": {"type": "computer_screenshot", "image_url": screenshot(page)},
            })
    raise RuntimeError("已达到 5 轮上限，尚未完成任务")


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    try:
        page = browser.new_page(viewport={"width": 800, "height": 600}, offline=True)
        run(page)
    finally:
        browser.close()
```

使用 `{"type": "computer"}` 时，由应用创建页面并设置视口大小。响应中每个 `computer_call` 都有自己的 `call_id`，要先按顺序执行该项的 `actions`，再用相同的 `call_id` 回传 `computer_call_output`。

### 原生上下文压缩（Compaction）

在支持[服务端上下文压缩](https://developers.openai.com/api/docs/guides/compaction)的渠道上，用 `context_management` 设置压缩阈值。下面设置为 100,000 token，短输入只演示参数写法，通常不会触发压缩。

```python
# 首次运行前在终端执行 python -m pip install --upgrade requests
import requests
import json

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

url = "https://www.dmxapi.cn/v1/responses"

headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json"
}

data = {
    "model": "gpt-5.4",
    "input": "本周每天销量为 12、18、10、16、24、23、30 件，请计算总销量和日均销量。",
    "context_management": [{"type": "compaction", "compact_threshold": 100000}]
}

response = requests.post(url, headers=headers, json=data, timeout=120)
response.raise_for_status()
result = response.json()
if result.get("status") != "completed":
    raise RuntimeError(f"响应未完成，状态为 {result.get('status')}")
print(json.dumps(result, indent=2, ensure_ascii=False))
```

长对话中，如果 `output` 出现 `compaction` 项，手动维护历史时要原样保留。`truncation: "auto"` 是另一项配置，超出限制时可能丢弃较早的输入。

### 增强的代码生成能力

在输入里提供需要测试的函数和边界条件。下面让模型为一个简单的 Python 函数编写 pytest 测试。

```python
# 首次运行前在终端执行 python -m pip install --upgrade requests
import requests
import json

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

url = "https://www.dmxapi.cn/v1/responses"

headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json"
}

data = {
    "model": "gpt-5.4",
    "input": "请为这个 Python 函数写 pytest 测试，包括零值和负数。\ndef double(x):\n    return 2 * x",
    "reasoning": {
        "effort": "medium"   # 代码任务推荐 medium 或 high
    },
    "text": {
        "verbosity": "high"  # 代码任务推荐 high 以获得完整注释
    }
}

response = requests.post(url, headers=headers, json=data, timeout=120)
response.raise_for_status()
result = response.json()
if result.get("status") != "completed":
    raise RuntimeError(f"响应未完成，状态为 {result.get('status')}")
print(json.dumps(result, indent=2, ensure_ascii=False))
```

## 推理强度控制

`gpt-5.4` 的推理强度有 `none`（默认）、`low`、`medium`、`high` 和 `xhigh` 五档。提高强度通常会增加响应时间。Responses 使用 `reasoning.effort`，Chat Completions 使用 `reasoning_effort`。

::: code-group
```python [SDK]
# 首次运行前在终端执行 python -m pip install --upgrade openai
import json
from openai import OpenAI

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

client = OpenAI(
    api_key=API_KEY,
    base_url="https://www.dmxapi.cn/v1",
    timeout=120,
    max_retries=0,
)

response = client.responses.create(
    model="gpt-5.4",
    input="一家店每月固定成本 3 万元，每单贡献毛利 20 元，预计日销 60 单。按每月 30 天计算，能否盈利？",
    reasoning={
        "effort": "high"  # none | low | medium | high | xhigh
    }
)

if response.status != "completed":
    raise RuntimeError(f"响应未完成，状态为 {response.status}")
response_dict = response.model_dump()
print(json.dumps(response_dict, indent=2, ensure_ascii=False))
```
```python [responses]
# 首次运行前在终端执行 python -m pip install --upgrade requests
import requests
import json

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

url = "https://www.dmxapi.cn/v1/responses"

headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json"
}

data = {
    "model": "gpt-5.4",
    "input": "一家店每月固定成本 3 万元，每单贡献毛利 20 元，预计日销 60 单。按每月 30 天计算，能否盈利？",
    "reasoning": {
        "effort": "high"   # none | low | medium | high | xhigh
    }
}

response = requests.post(url, headers=headers, json=data, timeout=120)
response.raise_for_status()
result = response.json()
if result.get("status") != "completed":
    raise RuntimeError(f"响应未完成，状态为 {result.get('status')}")
print(json.dumps(result, indent=2, ensure_ascii=False))
```
```python [chat completions]
# 首次运行前在终端执行 python -m pip install --upgrade requests
import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

API_URL = "https://www.dmxapi.cn/v1/chat/completions"

headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json"
}

payload = {
    "model": "gpt-5.4",
    "messages": [
        {
            "role": "user",
            "content": "一家店每月固定成本 3 万元，每单贡献毛利 20 元，预计日销 60 单。按每月 30 天计算，能否盈利？"
        }
    ],
    "reasoning_effort": "high"   # none | low | medium | high | xhigh
}

if __name__ == "__main__":
    response = requests.post(url=API_URL, headers=headers, json=payload, timeout=120)
    response.raise_for_status()
    result = response.json()
    if not result.get("choices"):
        raise RuntimeError("没有返回候选消息")
    print(json.dumps(result, indent=4, ensure_ascii=False))
```
:::

推理强度说明：

| 推理等级 | 适用场景 | 延迟 |
|---|---|---|
| `none` | 简单问答、实时对话（默认） | 最低 |
| `low` | 一般性分析任务 | 低 |
| `medium` | 复杂推理、代码生成 | 中 |
| `high` | 数学证明、深度分析、复杂规划 | 高 |
| `xhigh` | 需要多步验证的高难度任务 | 通常更高 |

## 输出详细程度

Responses 使用 `text.verbosity`，Chat Completions 使用顶层 `verbosity`。它们控制输出的详尽程度，默认值为 `medium`。

::: code-group
```python [SDK]
# 首次运行前在终端执行 python -m pip install --upgrade openai
import json
from openai import OpenAI

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

client = OpenAI(
    api_key=API_KEY,
    base_url="https://www.dmxapi.cn/v1",
    timeout=120,
    max_retries=0,
)

response = client.responses.create(
    model="gpt-5.4",
    input="用 Python 实现一个二叉搜索树。",
    text={
        "verbosity": "high"  # low | medium | high
    }
)

if response.status != "completed":
    raise RuntimeError(f"响应未完成，状态为 {response.status}")
response_dict = response.model_dump()
print(json.dumps(response_dict, indent=2, ensure_ascii=False))
```
```python [responses]
# 首次运行前在终端执行 python -m pip install --upgrade requests
import requests
import json

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

url = "https://www.dmxapi.cn/v1/responses"

headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json"
}

data = {
    "model": "gpt-5.4",
    "input": "用 Python 实现一个二叉搜索树。",
    "text": {
        "verbosity": "high"  # low | medium | high
    }
}

response = requests.post(url, headers=headers, json=data, timeout=120)
response.raise_for_status()
result = response.json()
if result.get("status") != "completed":
    raise RuntimeError(f"响应未完成，状态为 {result.get('status')}")
print(json.dumps(result, indent=2, ensure_ascii=False))
```
```python [chat completions]
# 首次运行前在终端执行 python -m pip install --upgrade requests
import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

API_URL = "https://www.dmxapi.cn/v1/chat/completions"

headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json"
}

payload = {
    "model": "gpt-5.4",
    "messages": [
        {
            "role": "user",
            "content": "用 Python 实现一个二叉搜索树。"
        }
    ],
    "verbosity": "high"   # low | medium | high
}

if __name__ == "__main__":
    response = requests.post(url=API_URL, headers=headers, json=payload, timeout=120)
    response.raise_for_status()
    result = response.json()
    if not result.get("choices"):
        raise RuntimeError("没有返回候选消息")
    print(json.dumps(result, indent=4, ensure_ascii=False))
```
:::

| 详细级别 | 代码场景效果 |
|---|---|
| `low` | 代码简洁，注释极少 |
| `medium` | 适度注释，结构清晰（默认） |
| `high` | 完整注释，详细解释，适合教学场景 |

## Phase 参数

模型返回的 `assistant` 消息可能带有 `phase` 字段。`commentary` 表示中间说明，`final_answer` 表示最终回答。手动维护历史时，保留原始消息及其 `phase`，避免把中间说明当作最终回答。

> **注意**：如果使用 `previous_response_id` 传递历史，`phase` 由 API 自动保留，无需手动处理。只有手动构建对话历史时，才需要把上一轮 assistant 消息的 `phase` 值原样带回。

### 场景一：流式输出推理摘要和正文

使用 `reasoning.summary` 请求可选的推理摘要。`response.reasoning_summary_text.delta` 传回摘要，`response.output_text.delta` 传回正文。如果没有摘要，程序直接显示正文。

```python
# 首次运行前在终端执行 python -m pip install --upgrade requests
import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

url = "https://www.dmxapi.cn/v1/responses"
headers = {"Authorization": f"Bearer {API_KEY}"}
payload = {
    "model": "gpt-5.4",
    "input": "请说明为什么耳机线容易缠在一起。",
    "stream": True,
    "reasoning": {"effort": "medium", "summary": "auto"},
}


def events(response):
    name = ""
    lines = []
    for line in response.iter_lines():
        if line.startswith(b"event:"):
            name = line[6:].decode("utf-8").strip()
        elif line.startswith(b"data:"):
            lines.append(line[5:].lstrip(b" "))
        elif not line:
            data = b"\n".join(lines).strip()
            if data == b"[DONE]":
                return
            if data:
                event = json.loads(data)
                yield event.get("type") or name, event
            name = ""
            lines.clear()


completed = False
has_text = False
section = None
with requests.post(url, headers=headers, json=payload, stream=True, timeout=120) as response:
    response.raise_for_status()
    for kind, event in events(response):
        if kind in ("response.reasoning_summary_text.delta", "response.output_text.delta") and event.get("delta"):
            label = "回答正文" if kind == "response.output_text.delta" else "推理摘要"
            if label != section:
                print(f"\n【{label}】")
                section = label
            print(event["delta"], end="", flush=True)
            if label == "回答正文":
                has_text = True
        elif kind in ("response.failed", "response.incomplete", "error"):
            raise RuntimeError(f"响应未完成，收到事件 {kind}")
        elif kind == "response.completed":
            completed = event["response"]["status"] == "completed"
            break
print()
if not completed or not has_text:
    raise RuntimeError("未收到完整回答，请检查连接和响应状态")
```

### 场景二：多轮对话，手动构建历史

示例使用 `store=False`，请求返回加密推理内容，并将第一轮完整的 `output` 按原顺序传回。第一轮未正常结束时不会发送第二轮。

```python
# 首次运行前在终端执行 python -m pip install --upgrade requests
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

url = "https://www.dmxapi.cn/v1/responses"
headers = {"Authorization": f"Bearer {API_KEY}"}


def respond(history, tools):
    response = requests.post(
        url,
        headers=headers,
        json={
            "model": "gpt-5.4",
            "input": history,
            "tools": tools,
            "store": False,
            "include": ["reasoning.encrypted_content"],
        },
        timeout=120,
    )
    response.raise_for_status()
    result = response.json()
    if result.get("status") != "completed" or not result.get("output"):
        raise RuntimeError(f"未收到完整响应，状态为 {result.get('status')}")
    return result["output"]


def answer(output):
    text = "".join(
        part["text"]
        for item in output if item["type"] == "message"
        for part in item.get("content") or [] if part["type"] == "output_text"
    )
    if not text.strip():
        raise RuntimeError("没有收到回答正文")
    return text


history = [{"role": "user", "content": "请介绍 Transformer 的注意力机制。"}]
first = respond(history, [])
print("第一轮回答", answer(first))
# 原样回传所有输出项，包括可能出现的 phase 和加密推理项。
history.extend(first)
history.append({"role": "user", "content": "请用一个生活中的比喻重新解释。"})
second = respond(history, [])
print("第二轮回答", answer(second))
```

### phase 使用场景说明

| 场景 | phase 的位置 | 作用 |
|---|---|---|
| 单轮输出 | 响应的 output 字段中（只读） | 标记该条 assistant 消息是前言还是最终答案 |
| 多轮对话（手动构建历史） | 输入的 assistant 消息中 | 告诉模型历史中哪些是前言，避免早停 |
| 多轮对话（用 `previous_response_id`） | 无需处理 | API 自动保留 |
| 推理摘要的流式输出 | 不通过 `phase` 传递 | 通过 `response.reasoning_summary_text.delta` 独立事件返回 |

## 自定义工具

自定义工具接收模型生成的纯文本。这里用受限的计算器演示两种输入格式，每次调用都检查工具名、参数和 `call_id`。程序按原调用 ID 返回每个计算结果，最多请求 4 轮。

```python
# 首次运行前在终端执行 python -m pip install --upgrade requests
from decimal import Decimal, ROUND_HALF_UP
import math
import re
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

url = "https://www.dmxapi.cn/v1/responses"
headers = {"Authorization": f"Bearer {API_KEY}"}

# 自定义工具的输入是纯文本。仅支持约定的两种格式。
tools = [{
    "type": "custom",
    "name": "calculator",
    "description": "订单实付金额用 order 单价 数量 折扣系数，例如 order 99.8 37 0.85。圆面积用 circle 半径，例如 circle 7.5。只传一行。",
}]


def respond(history, tools):
    response = requests.post(
        url,
        headers=headers,
        json={
            "model": "gpt-5.4",
            "input": history,
            "tools": tools,
            "store": False,
            "include": ["reasoning.encrypted_content"],
        },
        timeout=120,
    )
    response.raise_for_status()
    result = response.json()
    if result.get("status") != "completed" or not result.get("output"):
        raise RuntimeError(f"未收到完整响应，状态为 {result.get('status')}")
    return result["output"]


def answer(output):
    text = "".join(
        part["text"]
        for item in output if item["type"] == "message"
        for part in item.get("content") or [] if part["type"] == "output_text"
    )
    if not text.strip():
        raise RuntimeError("没有收到回答正文")
    return text


def calculator(raw):
    fields = raw.strip().split()
    if not fields or not all(re.fullmatch(r"[0-9]{1,6}(?:\.[0-9]{1,4})?", v) for v in fields[1:]):
        raise ValueError("工具参数格式错误")
    if fields[0] == "circle" and len(fields) == 2:
        return f"{math.pi * float(fields[1]) ** 2:.4f}"
    if fields[0] == "order" and len(fields) == 4:
        price, count, discount = fields[1:]
        if count.isdigit() and int(count) > 0 and 0 <= Decimal(discount) <= 1:
            amount = Decimal(price) * int(count) * Decimal(discount)
            return str(amount.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))
    raise ValueError("不支持的计算类型或参数")


def run(question):
    history = [{"role": "user", "content": question}]
    for _ in range(4):
        output = respond(history, tools)
        history.extend(output)
        calls = [item for item in output if item["type"] == "custom_tool_call"]
        if not calls:
            print(answer(output))
            return
        for call in calls:
            if call.get("name") != "calculator" or not call.get("call_id"):
                raise ValueError("工具名错误或缺少调用 ID")
            value = calculator(call["input"])
            print("计算结果", value)
            history.append({
                "type": "custom_tool_call_output",
                "call_id": call["call_id"],
                "output": value,
            })
    raise RuntimeError("已达到 4 轮上限，尚未得到最终回答")


run("请用计算工具算出订单实付金额和圆形水池面积。单价 99.8 元，买 37 件，打 8.5 折。水池半径 7.5 米。")
```

## 工具搜索（Tool Search）

[工具搜索](https://developers.openai.com/api/docs/guides/tools-tool-search)允许服务端按需加载标有 `defer_loading` 的函数定义。下面用本地模拟订单演示查询流程。应用只执行 `get_order_status` 并回传 `function_call_output`，最多请求 4 轮。

```python
# 首次运行前在终端执行 python -m pip install --upgrade requests
import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

url = "https://www.dmxapi.cn/v1/responses"
headers = {"Authorization": f"Bearer {API_KEY}"}

orders = {"A102": "已发货", "A103": "待发货"}
tools = [
    {"type": "tool_search"},
    {
        "type": "function",
        "name": "get_order_status",
        "description": "按订单号查询发货状态。",
        "defer_loading": True,
        "parameters": {
            "type": "object",
            "properties": {"order_id": {"type": "string"}},
            "required": ["order_id"],
            "additionalProperties": False,
        },
    },
]


def respond(history, tools):
    response = requests.post(
        url,
        headers=headers,
        json={
            "model": "gpt-5.4",
            "input": history,
            "tools": tools,
            "store": False,
            "include": ["reasoning.encrypted_content"],
        },
        timeout=120,
    )
    response.raise_for_status()
    result = response.json()
    if result.get("status") != "completed" or not result.get("output"):
        raise RuntimeError(f"未收到完整响应，状态为 {result.get('status')}")
    return result["output"]


def answer(output):
    text = "".join(
        part["text"]
        for item in output if item["type"] == "message"
        for part in item.get("content") or [] if part["type"] == "output_text"
    )
    if not text.strip():
        raise RuntimeError("没有收到回答正文")
    return text


history = [{"role": "user", "content": "请先搜索订单工具，再查询订单 A102 的发货状态。"}]
for _ in range(4):
    output = respond(history, tools)
    # 保留服务端的工具搜索记录、推理项和函数调用。
    history.extend(output)
    print("本轮输出类型", [item["type"] for item in output])
    calls = [item for item in output if item["type"] == "function_call"]
    if not calls:
        print(answer(output))
        break
    for call in calls:
        if call.get("name") != "get_order_status" or not call.get("call_id"):
            raise ValueError("工具名错误或缺少调用 ID")
        args = json.loads(call["arguments"])
        if not isinstance(args, dict) or not isinstance(args.get("order_id"), str):
            raise ValueError("缺少有效的订单号")
        history.append({
            "type": "function_call_output",
            "call_id": call["call_id"],
            "output": orders.get(args["order_id"], "未找到订单"),
        })
else:
    raise RuntimeError("已达到 4 轮上限，尚未得到最终回答")
```

查看打印的输出类型。`tool_search_call` 和 `tool_search_output` 是服务端搜索记录，`function_call` 是需要应用处理的函数调用。如果只返回正文，不能据此断定模型搜索或执行了工具。



<p align="center">
  <small>© 2026 GPT-5.4 使用指南</small>
</p>
