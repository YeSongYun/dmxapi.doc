# Gemini Nano Banana 3 多轮对话改图

通过 Gemini Nano Banana 3（`gemini-nano-banana-3`）模型的多轮对话能力，先根据文字提示生成初稿，再基于完整对话历史连续多轮调整背景、文字、配色、透明通道或局部细节，并可在定稿轮次升档输出高清大图。本文使用 DMXAPI 兼容的 Gemini 原生 `generateContent` 调用格式，提供“生成图片 → 保存历史 → 多轮修改”的完整 `requests` 流程示例，并在代码注释中详述全部支持参数。

:::tip 功能介绍
- **功能定位**：以连续多轮对话的方式逐步迭代优化同一幅画面，每轮都在已有生成结果与完整上下文基础上定向改图，保持角色、主体与风格高度连贯。
- **适用场景**：分步骤打磨海报与商业设计稿、反复调整画面文案与配色方案、首轮 `1K` 快速试稿定型后于末轮升档至 `2K`/`4K`/`8K` 出终稿、跨轮切换透明背景与实景背景。
- **核心能力**：支持跨轮保持角色身份与构图一致性；支持在多轮编辑中持续保留 `imageConfig.background: "TRANSPARENT"` 原生 Alpha 透明通道，或改为 `"OPAQUE"` 合入新场景；支持逐轮灵活调整 `imageSize` 与 `thinkingLevel`。
- **使用要点**：**多轮请求必须原样保存并回传模型返回的完整 `content`（含 `thought` 与 `thoughtSignature` 思考签名）**，切勿手工删减；注意 `task: "SVG_LAYERING"` 仅支持单轮请求（请见 [分层 SVG 生成](/gemini-nano-banana-3-svg)）；定稿后如需直接放大或硬蒙版精修，可衔接 [直接超分放大](/gemini-nano-banana-3-upscale) 与 [硬蒙版编辑](/gemini-nano-banana-3-mask)。
:::

## 接口地址

```
https://www.dmxapi.cn/v1beta/models/gemini-nano-banana-3:generateContent
```

:::warning 注意
请妥善保管 DMXAPI API Key，不要将真实密钥提交到公开仓库。示例需要安装 `requests`。本地历史文件包含原图数据、对话记录与思考签名，请按需妥善保存。多轮修改 `4K` / `8K` 图像或启用 `HIGH` 思考等级时耗时较长，建议将超时时间设为 `300` 秒及以上。所有生成图像均自动包含 SynthID 水印。
:::

## 模型名称

- `gemini-nano-banana-3`
- `gemini-nano-banana-3-ssvip`

## 示例代码

::: code-group

```python [生成图片]
"""
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║            DMXAPI 多轮对话改图 (gemini-nano-banana-3 · 生成图片)              ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 requests 库直接调用 DMXAPI 的 Gemini 原生兼容接口                   ║
║    • 首轮文生图，并原样保存完整对话历史 (含思考签名) 供后续轮次使用           ║
║    • 涵盖全部生成参数: 1K/2K/4K/8K、14 种宽高比、透明背景(background)、       ║
║      思考等级/摘要、Google 搜索、输出格式、安全过滤、随机种子等               ║
║    • 本脚本会新建并覆盖历史文件，之后请运行「多轮修改」脚本                   ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
import base64                  # Base64 编解码，用于处理图片数据
from datetime import datetime  # 日期时间处理，用于生成带时间戳的文件名
import json                    # JSON 编解码，用于读写对话历史文件
from pathlib import Path       # 文件路径处理，用于创建输出目录、保存图片
import requests                # HTTP 请求库，用于调用 API 接口

# 提示: 请先安装依赖: pip install requests

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"  # DMXAPI 密钥，请替换为你自己的密钥
BASE_URL = "https://www.dmxapi.cn/v1beta"                # DMXAPI 基础地址
MODEL_NAME = "gemini-nano-banana-3"                      # 模型名称 (多轮调用必须始终使用相同模型)

# 完整的 API 端点由基础地址和模型名称拼接而成，无需手动填写完整地址
API_URL = f"{BASE_URL}/models/{MODEL_NAME}:generateContent"

# 完整对话历史文件，首轮生成和后续多轮修改共用同一个文件
HISTORY_PATH = Path("base64_data/history.json")

# ══════════════════════════════════════════════════════════════════════════════
#                                HTTP 请求头配置                                
# ══════════════════════════════════════════════════════════════════════════════
headers = {
    "x-goog-api-key": API_KEY,           # 身份验证: Gemini 原生格式的密钥请求头
    "Content-Type": "application/json",  # 内容类型: JSON 数据格式
}

# ══════════════════════════════════════════════════════════════════════════════
#                                  构建请求参数                                 
# ══════════════════════════════════════════════════════════════════════════════
user_content = {
    # 【必填】role: 当前输入来自用户
    "role": "user",
    # 【必填】parts[].text: 首轮生成提示词
    "parts": [{"text": "一只可爱的小猫在愉快地玩耍。"}],
}

payload = {
    # 【必填】contents: 首轮只包含用户输入
    "contents": [user_content],

    # 【可选】systemInstruction: 系统指令，用于在整个多轮会话中保持统一美术风格
    # "systemInstruction": {
    #     "parts": [
    #         {"text": "保持自然写实摄影风格，多轮修改时严格维持主体外观、构图与光照连贯。"},
    #     ],
    # },

    # 【可选】generationConfig: 生成配置 (HTTP JSON 使用驼峰命名)
    "generationConfig": {
        # 【推荐】responseModalities: 设置返回内容的类型
        # - 多轮场景建议同时返回文字和图片，文字部分也可能携带思考签名 (thoughtSignature)
        "responseModalities": ["TEXT", "IMAGE"],

        # 【可选】imageConfig: 图像输出核心配置
        "imageConfig": {
            # 【可选】aspectRatio: 设置输出图片的宽高比
            # 省略时: 无输入图时根据提示词上下文选择宽高比，提示词未指定时回退为 16:9；
            #         有输入图时默认匹配输入图比例
            #
            # ┌─────────────────────────────────────────────────────────────────────────┐
            # │ gemini-nano-banana-3 支持的宽高比与分辨率对照表                         │
            # ├────────┬───────────┬───────────┬─────────────┬─────────────┬────────────┤
            # │ 宽高比 │ 1K 分辨率 │ 2K 分辨率 │ 4K 分辨率   │ 8K 分辨率   │ 令牌消耗   │
            # ├────────┼───────────┼───────────┼─────────────┼─────────────┼────────────┤
            # │ 1:1    │ 1024x1024 │ 2048x2048 │ 4096x4096   │ 8192x8192   │ 1K: 1120   │
            # │ 1:4    │ 512x2048  │ 1024x4096 │ 2048x8192   │ 4096x16384  │ 2K: 1680   │
            # │ 1:8    │ 352x2816  │ 704x5632  │ 1408x11264  │ 2816x22528  │ 4K: 3780   │
            # │ 2:3    │ 832x1248  │ 1664x2496 │ 3328x4992   │ 6656x9984   │ 8K: 11340  │
            # │ 3:2    │ 1248x832  │ 2496x1664 │ 4992x3328   │ 9984x6656   │            │
            # │ 3:4    │ 864x1152  │ 1752x2336 │ 3504x4672   │ 7008x9344   │ (各宽高比  │
            # │ 4:1    │ 2048x512  │ 4096x1024 │ 8192x2048   │ 16384x4096  │  同档位    │
            # │ 4:3    │ 1152x864  │ 2336x1752 │ 4672x3504   │ 9344x7008   │  令牌相同) │
            # │ 4:5    │ 895x1120  │ 1817x2272 │ 3634x4544   │ 7268x9088   │            │
            # │ 5:4    │ 1120x895  │ 2272x1817 │ 4544x3634   │ 9088x7268   │            │
            # │ 8:1    │ 2816x352  │ 5632x704  │ 11264x1408  │ 22528x2816  │            │
            # │ 9:16   │ 756x1344  │ 1530x2720 │ 3060x5440   │ 6120x10880  │            │
            # │ 16:9   │ 1344x756  │ 2720x1530 │ 5440x3060   │ 10880x6120  │            │
            # │ 21:9   │ 1493x640  │ 3061x1312 │ 6122x2624   │ 12244x5248  │            │
            # └────────┴───────────┴───────────┴─────────────┴─────────────┴────────────┘
            "aspectRatio": "1:1",

            # 【可选】imageSize: 设置输出图片的分辨率档位
            # - "1K": 1K 分辨率 (默认值，首轮快速预览推荐，1,120 tokens)
            # - "2K": 2K 分辨率 (1,680 tokens)
            # - "4K": 4K 分辨率 (3,780 tokens)
            # - "8K": 8K 分辨率 (11,340 tokens)
            # 注意: 字母 K 必须大写，不能写成 "1k"；本模型不支持 "512"
            "imageSize": "1K",

            # 【可选】background: 背景透明通道模式
            # - "AUTO":        默认值，自动决定透明(PNG)或实体(JPEG)背景
            # - "TRANSPARENT": 强制生成带原生 Alpha 透明通道的 RGBA PNG (禁用 image/jpeg)
            # - "OPAQUE":      强制生成不透明实体背景
            "background": "AUTO",

            # 【可选】imageOutputOptions: 指定图片输出编码格式 ("image/png" / "image/jpeg") 与压缩质量
            # "imageOutputOptions": {
            #     "mimeType": "image/png",
            # },

            # 注意: imageConfig.task="SVG_LAYERING" 仅支持单轮请求，请勿在多轮对话流程中开启
        },

        # 【可选】thinkingConfig: 思考等级配置 (思考过程默认启用且计费，无法完全关闭)
        "thinkingConfig": {
            # 【可选】thinkingLevel: 生成图片前的内部视觉推理深度
            # - "MINIMAL": 较少思考，速度最快
            # - "MEDIUM":  均衡模式 (默认值)
            # - "HIGH":    深度思考，复杂画面质量更稳定
            "thinkingLevel": "MEDIUM",

            # 【可选】includeThoughts: 是否在响应中返回思考摘要 (默认 False)
            # "includeThoughts": False,
        },

        # 【可选】mediaResolution: 输入媒体的全局采样分辨率
        # "mediaResolution": "MEDIA_RESOLUTION_MEDIUM",

        # 【可选】seed: 随机种子 (整数)
        # "seed": 42,

        # 【可选】candidateCount: 返回的候选结果数量 (默认 1)
        # "candidateCount": 1,

        # 注意: temperature、topP、topK 会被忽略，maxOutputTokens 不支持，请勿传入。
    },

    # 【可选】tools: Google 搜索工具 (网页搜索 + 图片搜索)
    # "tools": [{"google_search": {"search_types": {"web_search": {}, "image_search": {}}}}],

    # 【可选】safetySettings: 内容安全过滤阈值配置
    # "safetySettings": [
    #     {"category": "HARM_CATEGORY_HATE_SPEECH", "threshold": "BLOCK_MEDIUM_AND_ABOVE"},
    # ],
}

# ══════════════════════════════════════════════════════════════════════════════
#                                   主程序执行                                  
# ══════════════════════════════════════════════════════════════════════════════
# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 1: 发送 API 请求                                                   │
# │         向 DMXAPI 发送 POST 请求，超时设为 300 秒适配高分辨率生成       │
# └─────────────────────────────────────────────────────────────────────────┘
response = requests.post(API_URL, headers=headers, json=payload, timeout=300)
response.raise_for_status()  # 检查 HTTP 状态码，若有错误则抛出异常
result = response.json()

# 响应中没有候选结果时直接报错，便于排查问题
if not result.get("candidates"):
    raise ValueError(f"响应中没有候选结果：{result}")

# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 2: 保存完整对话历史                                                │
# │         原样保存模型 content，不丢弃文字、图片、思考部分或思考签名      │
# └─────────────────────────────────────────────────────────────────────────┘
model_content = result["candidates"][0]["content"]
history = [user_content, model_content]

HISTORY_PATH.parent.mkdir(exist_ok=True)
HISTORY_PATH.write_text(
    json.dumps(history, ensure_ascii=False, indent=2),
    encoding="utf-8",
)

# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 3: 保存本轮生成的图片                                              │
# │         保存最终图片时跳过 thought=true 的部分；历史中的这些部分仍保留  │
# └─────────────────────────────────────────────────────────────────────────┘
output_dir = Path("output")
output_dir.mkdir(exist_ok=True)
timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
image_index = 0

for part in model_content.get("parts", []):
    if part.get("thought"):
        continue

    # 文字片段直接打印
    if "text" in part:
        print(part["text"])

    # 图片片段 (inlineData 内嵌 Base64 图片数据)
    elif "inlineData" in part:
        image = part["inlineData"]
        mime_type = image.get("mimeType", "image/png")

        # 按返回的 MIME 类型确定文件扩展名
        extension = "svg" if "svg" in mime_type else mime_type.split("/")[-1]

        # 生成带时间戳和序号的文件名，格式: generated_image_20261209_120000_1.jpeg
        image_index += 1
        filename = f"output/generated_image_{timestamp}_{image_index}.{extension}"

        # 解码 Base64 数据并写入图片文件
        Path(filename).write_bytes(base64.b64decode(image["data"]))

        # 输出保存成功的提示信息
        print(f"图片已保存到 {filename} ({mime_type})")

print(f"完整对话历史已保存到 {HISTORY_PATH}")
```

```python [多轮修改]
"""
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║            DMXAPI 多轮对话改图 (gemini-nano-banana-3 · 多轮修改)              ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 requests 库直接调用 DMXAPI 的 Gemini 原生兼容接口                   ║
║    • 读取首轮保存的完整对话历史，在历史基础上继续修改图片或提升分辨率         ║
║    • 本轮的输入和输出会追加回历史文件，可反复运行持续调整                     ║
║    • 支持多轮保持透明背景、引入硬蒙版(imageMetadata)以及全部可选生成参数      ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
import base64                  # Base64 编解码，用于处理图片数据
from datetime import datetime  # 日期时间处理，用于生成带时间戳的文件名
import json                    # JSON 编解码，用于读写对话历史文件
from pathlib import Path       # 文件路径处理，用于创建输出目录、保存图片
import requests                # HTTP 请求库，用于调用 API 接口

# 提示: 请先安装依赖: pip install requests

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"  # DMXAPI 密钥，请替换为你自己的密钥
BASE_URL = "https://www.dmxapi.cn/v1beta"                # DMXAPI 基础地址
MODEL_NAME = "gemini-nano-banana-3"                      # 模型名称 (多轮调用必须与首轮保持完全一致)

# 完整的 API 端点由基础地址和模型名称拼接而成，无需手动填写完整地址
API_URL = f"{BASE_URL}/models/{MODEL_NAME}:generateContent"

# 完整对话历史文件，首轮生成和后续多轮修改共用同一个文件
HISTORY_PATH = Path("base64_data/history.json")

# ══════════════════════════════════════════════════════════════════════════════
#                                HTTP 请求头配置                                
# ══════════════════════════════════════════════════════════════════════════════
headers = {
    "x-goog-api-key": API_KEY,           # 身份验证: Gemini 原生格式的密钥请求头
    "Content-Type": "application/json",  # 内容类型: JSON 数据格式
}

# ══════════════════════════════════════════════════════════════════════════════
#                                  构建请求参数                                 
# ══════════════════════════════════════════════════════════════════════════════
# 读取已有完整历史，保留各个 parts 的内容、顺序、MIME 类型和 thoughtSignature 签名
# 注意: 请先运行「生成图片」脚本创建历史文件
history = json.loads(HISTORY_PATH.read_text(encoding="utf-8"))

user_content = {
    # 【必填】role: 当前轮的用户输入
    "role": "user",
    # 【必填】parts: 基于上一轮结果提出修改要求 (亦可在此追加新的参考图或硬蒙版 MASK)
    "parts": [{
        "text": "给这只小猫加一顶红色帽子，帽子上写着 Jonathan，保持小猫外貌和背景不变。",
    }],
}

payload = {
    # 【必填】contents: 全部历史 + 当前用户输入
    "contents": [*history, user_content],

    # 【可选】systemInstruction: 系统指令
    # "systemInstruction": {
    #     "parts": [
    #         {"text": "保持自然写实摄影风格，多轮修改时严格维持主体外观、构图与光照连贯。"},
    #     ],
    # },

    # 【可选】generationConfig: 生成配置 (HTTP JSON 使用驼峰命名)
    "generationConfig": {
        # 【推荐】responseModalities: 设置返回内容的类型
        # - 多轮场景同时返回文字和图片，保留完整响应与思考签名供下一轮继续使用
        "responseModalities": ["TEXT", "IMAGE"],

        # 【可选】imageConfig: 图像输出核心配置
        "imageConfig": {
            # 【可选】aspectRatio: 设置输出图片的宽高比
            # 省略时: 无输入图时根据提示词上下文选择宽高比，提示词未指定时回退为 16:9；
            #         有输入图时默认匹配输入图比例
            #
            # ┌─────────────────────────────────────────────────────────────────────────┐
            # │ gemini-nano-banana-3 支持的宽高比与分辨率对照表                         │
            # ├────────┬───────────┬───────────┬─────────────┬─────────────┬────────────┤
            # │ 宽高比 │ 1K 分辨率 │ 2K 分辨率 │ 4K 分辨率   │ 8K 分辨率   │ 令牌消耗   │
            # ├────────┼───────────┼───────────┼─────────────┼─────────────┼────────────┤
            # │ 1:1    │ 1024x1024 │ 2048x2048 │ 4096x4096   │ 8192x8192   │ 1K: 1120   │
            # │ 1:4    │ 512x2048  │ 1024x4096 │ 2048x8192   │ 4096x16384  │ 2K: 1680   │
            # │ 1:8    │ 352x2816  │ 704x5632  │ 1408x11264  │ 2816x22528  │ 4K: 3780   │
            # │ 2:3    │ 832x1248  │ 1664x2496 │ 3328x4992   │ 6656x9984   │ 8K: 11340  │
            # │ 3:2    │ 1248x832  │ 2496x1664 │ 4992x3328   │ 9984x6656   │            │
            # │ 3:4    │ 864x1152  │ 1752x2336 │ 3504x4672   │ 7008x9344   │ (各宽高比  │
            # │ 4:1    │ 2048x512  │ 4096x1024 │ 8192x2048   │ 16384x4096  │  同档位    │
            # │ 4:3    │ 1152x864  │ 2336x1752 │ 4672x3504   │ 9344x7008   │  令牌相同) │
            # │ 4:5    │ 895x1120  │ 1817x2272 │ 3634x4544   │ 7268x9088   │            │
            # │ 5:4    │ 1120x895  │ 2272x1817 │ 4544x3634   │ 9088x7268   │            │
            # │ 8:1    │ 2816x352  │ 5632x704  │ 11264x1408  │ 22528x2816  │            │
            # │ 9:16   │ 756x1344  │ 1530x2720 │ 3060x5440   │ 6120x10880  │            │
            # │ 16:9   │ 1344x756  │ 2720x1530 │ 5440x3060   │ 10880x6120  │            │
            # │ 21:9   │ 1493x640  │ 3061x1312 │ 6122x2624   │ 12244x5248  │            │
            # └────────┴───────────┴───────────┴─────────────┴─────────────┴────────────┘
            "aspectRatio": "1:1",

            # 【可选】imageSize: 设置本轮输出图片的分辨率档位 (可在本轮升档输出更高清图像)
            # - "1K": 1K 分辨率 (默认值，1,120 tokens)
            # - "2K": 2K 分辨率 (本例，1,680 tokens)
            # - "4K": 4K 分辨率 (3,780 tokens)
            # - "8K": 8K 分辨率 (11,340 tokens)
            # 注意: 字母 K 必须大写，不能写成 "1k"；本模型不支持 "512"
            "imageSize": "2K",

            # 【可选】background: 背景透明通道模式
            # - "AUTO":        默认值，自动决定透明(PNG)或实体(JPEG)背景
            # - "TRANSPARENT": 在多轮编辑中持续保持原生 Alpha 透明背景 (禁用 image/jpeg)
            # - "OPAQUE":      将透明背景主体转为不透明实体场景背景
            "background": "AUTO",

            # 【可选】imageOutputOptions: 指定图片输出编码格式 ("image/png" / "image/jpeg") 与压缩质量
            # "imageOutputOptions": {
            #     "mimeType": "image/png",
            # },

            # 注意:
            # - 如需对上一轮定稿图做“直接超分放大”，建议取出最终图片单独发起 task="UPSCALE" 纯图请求
            #   (不传 text、不设 aspectRatio；若要超分至 8K，输入图须至少达到 2K 级别)
            # - task="SVG_LAYERING" 仅支持单轮请求，不支持多轮对话
        },

        # 【可选】thinkingConfig: 思考等级配置 (思考过程默认启用且计费，无法完全关闭)
        "thinkingConfig": {
            # 【可选】thinkingLevel: 生成图片前的内部视觉推理深度
            # - "MINIMAL": 较少思考，速度最快
            # - "MEDIUM":  均衡模式 (默认值)
            # - "HIGH":    深度思考，复杂多轮局部改图与密集文字调整推荐
            "thinkingLevel": "MEDIUM",

            # 【可选】includeThoughts: 是否在响应中返回思考摘要 (默认 False)
            # "includeThoughts": False,
        },

        # 【可选】mediaResolution: 输入媒体的全局采样分辨率
        # "mediaResolution": "MEDIA_RESOLUTION_MEDIUM",

        # 【可选】seed: 随机种子 (整数)
        # "seed": 42,

        # 【可选】candidateCount: 返回的候选结果数量 (默认 1)
        # "candidateCount": 1,

        # 注意: temperature、topP、topK 会被忽略，maxOutputTokens 不支持，请勿传入。
    },

    # 【可选】tools: Google 搜索工具 (网页搜索 + 图片搜索)
    # "tools": [{"google_search": {"search_types": {"web_search": {}, "image_search": {}}}}],

    # 【可选】safetySettings: 内容安全过滤阈值配置
    # "safetySettings": [
    #     {"category": "HARM_CATEGORY_HATE_SPEECH", "threshold": "BLOCK_MEDIUM_AND_ABOVE"},
    # ],
}

# ══════════════════════════════════════════════════════════════════════════════
#                                   主程序执行                                  
# ══════════════════════════════════════════════════════════════════════════════
# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 1: 发送 API 请求                                                   │
# │         向 DMXAPI 发送 POST 请求，超时设为 300 秒适配高分辨率改图       │
# └─────────────────────────────────────────────────────────────────────────┘
response = requests.post(API_URL, headers=headers, json=payload, timeout=300)
response.raise_for_status()  # 检查 HTTP 状态码，若有错误则抛出异常
result = response.json()

# 响应中没有候选结果时直接报错，便于排查问题
if not result.get("candidates"):
    raise ValueError(f"响应中没有候选结果：{result}")

# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 2: 将本轮内容追加到历史                                            │
# │         本轮成功后，把用户输入和完整模型输出一起追加到历史文件          │
# └─────────────────────────────────────────────────────────────────────────┘
model_content = result["candidates"][0]["content"]
history.extend([user_content, model_content])

HISTORY_PATH.write_text(
    json.dumps(history, ensure_ascii=False, indent=2),
    encoding="utf-8",
)

# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 3: 保存本轮修改后的图片                                            │
# │         保存最终图片时跳过 thought=true 的部分；历史中的这些部分仍保留  │
# └─────────────────────────────────────────────────────────────────────────┘
output_dir = Path("output")
output_dir.mkdir(exist_ok=True)
timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
image_index = 0

for part in model_content.get("parts", []):
    if part.get("thought"):
        continue

    # 文字片段直接打印
    if "text" in part:
        print(part["text"])

    # 图片片段 (inlineData 内嵌 Base64 图片数据)
    elif "inlineData" in part:
        image = part["inlineData"]
        mime_type = image.get("mimeType", "image/png")

        # 按返回的 MIME 类型确定文件扩展名
        extension = "svg" if "svg" in mime_type else mime_type.split("/")[-1]

        # 生成带时间戳和序号的文件名，格式: edited_image_20261209_120100_1.jpeg
        image_index += 1
        filename = f"output/edited_image_{timestamp}_{image_index}.{extension}"

        # 解码 Base64 数据并写入图片文件
        Path(filename).write_bytes(base64.b64decode(image["data"]))

        # 输出保存成功的提示信息
        print(f"修改后的图片已保存到 {filename} ({mime_type})")

print(f"完整对话历史已更新到 {HISTORY_PATH}")
```

:::

## 返回示例

::: code-group

```text [生成图片]
图片已保存到 output/generated_image_20261209_150435_1.jpeg (image/jpeg)
完整对话历史已保存到 base64_data\history.json
```

```text [多轮修改]
修改后的图片已保存到 output/edited_image_20261209_150453_1.jpeg (image/jpeg)
完整对话历史已更新到 base64_data\history.json
```

:::

---

<p align="center">
  <small>© 2026 DMXAPI gemini-nano-banana-3 多轮对话改图</small>
</p>
