# Gemini Nano Banana 3 文生图

通过 Gemini Nano Banana 3（`gemini-nano-banana-3`）模型根据纯文字提示词从零生成高质量图像，原生支持 `1K`～`8K` 四档分辨率、14 种宽高比、原生 Alpha 透明背景与 Google 网页/图片搜索增强。本文使用 DMXAPI 兼容的 Gemini 原生 `generateContent` 调用格式，提供 `requests` 和 `google-genai` SDK 两种写法，并在代码注释中详述全部支持参数。

:::tip 功能介绍
- **功能定位**：根据自然语言描述直接生成写实摄影、插画设计、精准文字排版或透明底素材，是 Nano Banana 3 最基础、最通用的图像创作入口。
- **适用场景**：营销海报与电商主图生成、IP 角色与概念原画创作、透明背景贴纸/图标素材制作、结合实时搜索信息的资讯配图与信息图。
- **核心能力**：原生支持 `1K` / `2K` / `4K` / `8K` 四档分辨率（16:9 的 8K 输出为 `10880x6120`）及 14 种宽高比；支持 `imageConfig.background: "TRANSPARENT"` 直出 RGBA 透明 PNG；支持 Google 网页搜索与图片搜索（`google_search`）增强；支持 `MINIMAL` / `MEDIUM`（默认）/ `HIGH` 三档思考等级。
- **使用要点**：默认输出 `1K` 且不支持 `512`；透明背景模式不可搭配 `"image/jpeg"`。如需进阶专项能力，可切换对应文档：[分层 SVG 生成](/gemini-nano-banana-3-svg)、[直接超分放大](/gemini-nano-banana-3-upscale)、[硬蒙版编辑](/gemini-nano-banana-3-mask)、[图层拆分与抠图](/gemini-nano-banana-3-layers)、[密集视觉感知](/gemini-nano-banana-3-perception)、[视频参考生图](/gemini-nano-banana-3-video)。
:::

## 接口地址

```
https://www.dmxapi.cn/v1beta/models/gemini-nano-banana-3:generateContent
```

:::warning 注意
请妥善保管 DMXAPI API Key，不要将真实密钥提交到公开仓库。使用 SDK 示例前，请将 `google-genai` 更新至 `3.8.0` 及以上版本（`pip install --upgrade "google-genai>=3.8.0"`，旧版缺少 `Background`、`ImageTask` 等类型）。生成 `4K` / `8K` 图像或启用 `HIGH` 思考等级时耗时可能长达数分钟，建议将客户端超时时间设为 `300` 秒及以上。所有生成图像均自动包含 SynthID 水印。
:::

## 模型名称

- `gemini-nano-banana-3`
- `gemini-nano-banana-3-ssvip`

## 示例代码

::: code-group

```python [request]
"""
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║            DMXAPI 文生图工具 (gemini-nano-banana-3 · requests 版)             ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 requests 库直接调用 DMXAPI 的 Gemini 原生兼容接口                   ║
║    • 根据文字描述生成 AI 图片 (文生图)                                        ║
║    • 涵盖全部请求参数: 分辨率(1K/2K/4K/8K)、14种宽高比、透明背景、            ║
║      分层 SVG、思考等级/摘要、Google 搜索、输入采样分辨率、安全过滤等         ║
║    • 自动兼容多图输出及 SVG + PNG 双产物保存至 output 文件夹                  ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
import base64                  # Base64 编解码，用于处理返回的图片 / SVG 数据
from datetime import datetime  # 日期时间处理，用于生成带时间戳的文件名
from pathlib import Path       # 文件路径处理，用于创建输出目录、保存产物
import requests                # HTTP 请求库，用于调用 API 接口

# 提示: 请先安装依赖: pip install requests

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"  # DMXAPI 密钥，请替换为你自己的密钥
BASE_URL = "https://www.dmxapi.cn/v1beta"                # DMXAPI 基础地址 (透明背景、SVG 等新特性需使用 v1beta)
MODEL_NAME = "gemini-nano-banana-3"                      # 模型名称，可选 gemini-nano-banana-3 或 gemini-nano-banana-3-ssvip

# 完整的 API 端点由基础地址和模型名称拼接而成，无需手动填写完整地址
API_URL = f"{BASE_URL}/models/{MODEL_NAME}:generateContent"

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
payload = {
    # 【必填】contents: 对话内容列表，文生图传入包含文字提示词的 user 消息
    # 支持在 parts 中传入 text、inlineData(图片/视频 Base64) 或 fileData(文件/YouTube 视频 URI)
    "contents": [{
        "role": "user",
        "parts": [
            # 【必填】parts[].text: 图像描述提示词
            # 支持语言: zh-CN、EN、ja-JP、ko-KR、fr-FR、de-DE、es-MX 等 15 种优化语言
            # 提示: 生成透明背景图时，请勿在提示词中写"棋盘格/白色背景/纯色背景"，避免边缘残留色边
            {"text": "生成一个美丽的日落风景，色彩丰富，充满艺术感。"},
        ],
    }],

    # 【可选】systemInstruction: 系统指令，用于设定全局视觉风格、品牌色值(HEX)或画面约束
    # "systemInstruction": {
    #     "parts": [
    #         {"text": "所有生成的画面均采用极简电影级构图，色调偏暖，画面干净无多余水印文字。"},
    #     ],
    # },

    # 【可选】generationConfig: 生成配置 (HTTP JSON 使用驼峰命名)
    "generationConfig": {
        # 【可选】responseModalities: 设置返回内容的模态类型
        # - ["IMAGE"]:         只返回图片 (本例)
        # - ["TEXT", "IMAGE"]: 同时返回文字说明和图片 (默认值；使用 SVG_LAYERING 时建议开启)
        "responseModalities": ["IMAGE"],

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
            # 注: Nano Banana 3 按像素面积分档，因此 16:9 8K 输出为 10880x6120 (~66.6 MP)
            "aspectRatio": "1:1",

            # 【可选】imageSize: 设置输出图片的分辨率档位
            # - "1K": 1K 分辨率 (默认值，1,120 tokens)
            # - "2K": 2K 分辨率 (1,680 tokens，密集文字/UI/精细纹理推荐)
            # - "4K": 4K 分辨率 (3,780 tokens)
            # - "8K": 8K 分辨率 (11,340 tokens)
            # 注意: 字母 K 必须大写，不能写成 "1k"；本模型不支持 "512"
            "imageSize": "1K",

            # 【可选】background: 背景透明通道模式
            # - "AUTO":        默认值 (同 "BACKGROUND_UNSPECIFIED")，由模型按提示词自动判断透明或实体背景；
            #                  未指定输出格式时，透明图返回 image/png，不透明图返回 image/jpeg
            # - "TRANSPARENT": 强制生成带原生 Alpha 透明通道的 RGBA PNG 图片
            #                  (禁止与 image/jpeg 输出格式同用，否则返回 400 INVALID_ARGUMENT)
            # - "OPAQUE":      强制生成不透明实体背景
            "background": "AUTO",

            # 【可选】task: 专项图像任务模式
            # - 省略 / "TASK_UNSPECIFIED": 默认值，由模型按提示词自动执行文生图/编辑等常规任务
            # - "SVG_LAYERING":            分层 SVG 生成，同时返回可编辑矢量图 (image/svg+xml，含可编辑
            #                              <text> 与 <g> 分组) 及一张扁平化 PNG 预览图；仅支持单轮请求且不支持 tools
            # - "UPSCALE":                 直接超分放大 (仅适用于 1~14 张纯图片输入，不传文字且不设 aspectRatio，文生图请勿设置)
            # "task": "SVG_LAYERING",
            # 【可选】imageOutputOptions: 指定图片输出编码格式与压缩质量
            # 未指定且为不透明图时默认返回 image/jpeg；需要无损 PNG 输出时可设为 "image/png"
            # mimeType 可选值: "image/png" / "image/jpeg" (当 background="TRANSPARENT" 时不可设为 "image/jpeg")
            # compressionQuality: 仅 image/jpeg 生效，取值 1~100
            # "imageOutputOptions": {
            #     "mimeType": "image/png",
            #     # "compressionQuality": 90,
            # },
        },

        # 【可选】thinkingConfig: 思考等级配置 (思考过程默认启用且计费，无法完全关闭)
        "thinkingConfig": {
            # 【可选】thinkingLevel: 生成图片前的内部视觉推理深度
            # - "MINIMAL": 较少思考，延迟最低、速度最快
            # - "MEDIUM":  均衡模式 (默认值)
            # - "HIGH":    深度思考，适合密集文字排版、复杂空间构图及 4K/8K 高精细画面
            "thinkingLevel": "MEDIUM",

            # 【可选】includeThoughts: 是否在响应中返回思考摘要 (默认 False)
            # - True:  返回带有 thought=True 标记的思考文本或中间草图 (下方解析代码已自动跳过保存)
            # - False: 隐藏思考过程，仅返回最终结果 (内部思考仍会执行)
            # "includeThoughts": False,
        },

        # 【可选】mediaResolution: 输入媒体(图片/视频)的全局采样分辨率 (文生图通常无需设置)
        # 可选值: "MEDIA_RESOLUTION_LOW"(64 tokens) / "MEDIA_RESOLUTION_MEDIUM"(256 tokens) /
        #         "MEDIA_RESOLUTION_HIGH"(256 tokens + 缩放重框选)
        # "mediaResolution": "MEDIA_RESOLUTION_MEDIUM",

        # 【可选】seed: 随机种子 (整数)，固定数值有助于提高重复生成的一致性；省略时随机生成
        # "seed": 42,

        # 【可选】candidateCount: 返回的候选结果数量 (默认 1)
        # "candidateCount": 1,

        # 注意: temperature、topP、topK 已被弃用 (传入后会被静默忽略)，
        #       maxOutputTokens 不受支持 (传入可能导致返回不完整或报错)，请勿设置以上参数。
    },

    # 【可选】tools: Google 实时搜索工具 (Grounding with Google Search)
    # - 仅启用网页搜索 (实时天气、新闻、赛事、图表等):
    # "tools": [{"google_search": {}}],
    #
    # - 同时启用网页搜索 + 图片搜索 (Image Search，从网络检索真实参考图辅助生成):
    #   注: 也可在 google_search 中可选配置 time_range_filter 限定检索时间区间 (start_time 与 end_time 需成对填写)
    #   限制: 不支持检索真实人物照片；当 imageConfig.task 为 "SVG_LAYERING" 或 "UPSCALE" 时不支持 tools
    # "tools": [{
    #     "google_search": {
    #         "search_types": {
    #             "web_search": {},
    #             "image_search": {},
    #         },
    #         # "time_range_filter": {
    #         #     "start_time": "2026-01-01T00:00:00Z",
    #         #     "end_time": "2026-12-31T23:59:59Z",
    #         # },
    #     },
    # }],

    # 【可选】safetySettings: 内容安全过滤阈值配置
    # category 可选值: HARM_CATEGORY_HARASSMENT / HARM_CATEGORY_HATE_SPEECH /
    #                  HARM_CATEGORY_SEXUALLY_EXPLICIT / HARM_CATEGORY_DANGEROUS_CONTENT / HARM_CATEGORY_JAILBREAK
    # threshold 可选值: BLOCK_LOW_AND_ABOVE / BLOCK_MEDIUM_AND_ABOVE / BLOCK_ONLY_HIGH / BLOCK_NONE / OFF
    # "safetySettings": [
    #     {"category": "HARM_CATEGORY_HATE_SPEECH", "threshold": "BLOCK_MEDIUM_AND_ABOVE"},
    #     {"category": "HARM_CATEGORY_DANGEROUS_CONTENT", "threshold": "BLOCK_MEDIUM_AND_ABOVE"},
    # ],
}

# ══════════════════════════════════════════════════════════════════════════════
#                                   主程序执行                                  
# ══════════════════════════════════════════════════════════════════════════════
# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 1: 创建输出文件夹                                                  │
# │         检查 output 目录是否存在，不存在则创建                          │
# └─────────────────────────────────────────────────────────────────────────┘
output_dir = Path("output")
output_dir.mkdir(exist_ok=True)

# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 2: 发送 API 请求                                                   │
# │         向 DMXAPI 发送 POST 请求；4K/8K 或 SVG 任务耗时较长，设足超时   │
# └─────────────────────────────────────────────────────────────────────────┘
response = requests.post(API_URL, headers=headers, json=payload, timeout=300)
response.raise_for_status()  # 检查 HTTP 状态码，若有错误则抛出异常

# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 3: 解析响应并保存产物                                              │
# │         遍历 candidates 下的每个 part，兼容 PNG/JPEG 及 SVG 矢量保存    │
# └─────────────────────────────────────────────────────────────────────────┘
result = response.json()
timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
image_index = 0

for candidate in result.get("candidates", []):  # 遍历候选结果
    for part in candidate.get("content", {}).get("parts", []):
        # 跳过思考过程中的临时内容 (thought=True)，只处理最终结果
        if part.get("thought"):
            continue

        # 文字片段 (仅 responseModalities 包含 TEXT 时返回)
        if "text" in part:
            print(part["text"])

        # 图片 / SVG 片段 (inlineData 内嵌 Base64 数据)
        elif "inlineData" in part:
            image = part["inlineData"]
            mime_type = image.get("mimeType", "image/png")

            # 按返回的 MIME 类型确定文件扩展名 (image/svg+xml -> svg, image/png -> png)
            extension = "svg" if "svg" in mime_type else mime_type.split("/")[-1]

            # 使用时间戳 + 序号命名，避免 SVG_LAYERING 或多图返回时互相覆盖
            image_index += 1
            filename = f"output/generated_image_{timestamp}_{image_index}.{extension}"

            # 解码 Base64 数据并写入文件
            Path(filename).write_bytes(base64.b64decode(image["data"]))

            # 输出保存成功的提示信息
            print(f"产物已保存到 {filename} ({mime_type})")
```

```python [SDK]
"""
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║              DMXAPI 文生图工具 (gemini-nano-banana-3 · SDK 版)                ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 google-genai SDK 调用 DMXAPI 的 Gemini 原生兼容接口                 ║
║    • 根据文字描述生成 AI 图片 (文生图)                                        ║
║    • 涵盖全部 SDK 参数: 分辨率(1K/2K/4K/8K)、14种宽高比、透明背景、           ║
║      分层 SVG、思考等级/摘要、Google 搜索、安全过滤、随机种子等               ║
║    • 自动兼容多图输出及 SVG + PNG 双产物保存至 output 文件夹                  ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
from datetime import datetime  # 日期时间处理，用于生成带时间戳的文件名
from pathlib import Path       # 文件路径处理，用于创建输出目录、保存产物

from google import genai        # Google GenAI SDK，用于调用 Gemini 原生接口
from google.genai import types  # SDK 配置类型: 生成配置 / 图片配置 / 思考配置 / 安全配置

# 提示: 请先安装或升级依赖: pip install --upgrade "google-genai>=3.8.0" Pillow

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"  # DMXAPI 密钥，请替换为你自己的密钥
BASE_URL = "https://www.dmxapi.cn"                       # DMXAPI 基础地址，SDK 会自动拼接接口路径
MODEL_NAME = "gemini-nano-banana-3"                      # 模型名称，可选 gemini-nano-banana-3 或 gemini-nano-banana-3-ssvip

# ══════════════════════════════════════════════════════════════════════════════
#                                创建 API 客户端                                
# ══════════════════════════════════════════════════════════════════════════════
# genai.Client 是 SDK 的统一入口；api_version="v1beta" 确保新特性可用，timeout 单位为毫秒 (300_000 = 300秒)
client = genai.Client(
    api_key=API_KEY,  # 身份验证: 使用 DMXAPI 密钥
    http_options={
        "base_url": BASE_URL,    # 关键配置: 将 SDK 默认的 Google 地址改为 DMXAPI
        "api_version": "v1beta", # 使用 v1beta 接口以支持透明背景、SVG 分层等 Nano Banana 3 特性
        "timeout": 300_000,      # 超时时间 300 秒 (单位: 毫秒)，适配 4K/8K 及复杂任务
    },
)

# ══════════════════════════════════════════════════════════════════════════════
#                                  构建请求参数                                 
# ══════════════════════════════════════════════════════════════════════════════
# 【必填】图像描述提示词，描述需要生成的画面内容
prompt = "生成一个美丽的日落风景，色彩丰富，充满艺术感。"

# GenerateContentConfig: 一次生成请求的全部配置 (SDK 使用下划线命名)
config = types.GenerateContentConfig(
    # 【可选】system_instruction: 系统指令，用于设定全局视觉风格、品牌色值(HEX)或画面约束
    # system_instruction="所有生成的画面均采用极简电影级构图，色调偏暖，画面干净无多余水印文字。",

    # 【可选】response_modalities: 设置返回内容的类型
    # - ["IMAGE"]:         只返回图片 (本例)
    # - ["TEXT", "IMAGE"]: 同时返回文字说明和图片 (默认值；使用 SVG_LAYERING 时建议开启)
    response_modalities=["IMAGE"],

    # 【可选】image_config: 图像输出核心配置
    image_config=types.ImageConfig(
        # 【可选】aspect_ratio: 设置输出图片的宽高比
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
        aspect_ratio="1:1",

        # 【可选】image_size: 设置输出图片的分辨率档位
        # - "1K": 1K 分辨率 (默认值，1,120 tokens)
        # - "2K": 2K 分辨率 (1,680 tokens)
        # - "4K": 4K 分辨率 (3,780 tokens)
        # - "8K": 8K 分辨率 (11,340 tokens)
        # 注意: 字母 K 必须大写，不能写成 "1k"；本模型不支持 "512"
        image_size="1K",

        # 【可选】background: 背景透明通道模式
        # - types.Background.AUTO:        默认值，模型按提示词自动判断透明(PNG)或不透明(JPEG)
        # - types.Background.TRANSPARENT: 强制生成带原生 Alpha 透明通道的 RGBA PNG 图片
        # - types.Background.OPAQUE:      强制生成不透明实体背景
        background=types.Background.AUTO,

        # 【可选】task: 专项图像任务模式
        # - types.ImageTask.SVG_LAYERING: 分层 SVG 生成，返回可编辑 image/svg+xml + 扁平化 PNG 预览图
        #                                 (仅支持单轮请求，不支持 tools)
        # - types.ImageTask.UPSCALE:      直接超分放大 (仅适用于纯图片输入，文生图请勿设置)
        # task=types.ImageTask.SVG_LAYERING,
    ),

    # 【可选】thinking_config: 思考等级配置 (思考过程默认启用且计费，无法完全关闭)
    thinking_config=types.ThinkingConfig(
        # 【可选】thinking_level: 生成图片前的内部视觉推理深度
        # - types.ThinkingLevel.MINIMAL: 较少思考，速度最快
        # - types.ThinkingLevel.MEDIUM:  均衡模式 (默认值)
        # - types.ThinkingLevel.HIGH:    深度思考，适合密集文字排版、复杂构图及 4K/8K 高精细画面
        thinking_level=types.ThinkingLevel.MEDIUM,

        # 【可选】include_thoughts: 是否在响应中返回思考摘要 (默认 False)
        # include_thoughts=False,
    ),

    # 【可选】media_resolution: 输入媒体(图片/视频)的全局采样分辨率
    # 可选值: types.MediaResolution.MEDIA_RESOLUTION_LOW / MEDIUM / HIGH
    # media_resolution=types.MediaResolution.MEDIA_RESOLUTION_MEDIUM,

    # 【可选】seed: 随机种子 (整数)，固定数值有助于提高重复生成的一致性
    # seed=42,

    # 【可选】candidate_count: 返回的候选结果数量 (默认 1)
    # candidate_count=1,

    # 【可选】tools: Google 实时搜索工具 (Grounding with Google Search)
    # - 仅启用网页搜索:
    # tools=[types.Tool(google_search=types.GoogleSearch())],
    #
    # - 同时启用网页搜索 + 图片搜索 (Image Search)，可选配置时间区间过滤:
    # tools=[types.Tool(google_search=types.GoogleSearch(
    #     search_types=types.SearchTypes(
    #         web_search=types.WebSearch(),
    #         image_search=types.ImageSearch(),
    #     ),
    #     # time_range_filter=types.Interval(
    #     #     start_time="2026-01-01T00:00:00Z",
    #     #     end_time="2026-12-31T23:59:59Z",
    #     # ),
    # ))],

    # 【可选】safety_settings: 内容安全过滤阈值配置
    # safety_settings=[
    #     types.SafetySetting(
    #         category=types.HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    #         threshold=types.HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    #     ),
    #     types.SafetySetting(
    #         category=types.HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
    #         threshold=types.HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    #     ),
    # ],

    # 【可选】http_options: 若需在 SDK 中强制输出无损 PNG，可通过 extra_body 透传 imageOutputOptions:
    # http_options={"extra_body": {"generationConfig": {"imageConfig": {"imageOutputOptions": {"mimeType": "image/png"}}}}},
)

# ══════════════════════════════════════════════════════════════════════════════
#                                   主程序执行                                  
# ══════════════════════════════════════════════════════════════════════════════
# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 1: 创建输出文件夹                                                  │
# │         检查 output 目录是否存在，不存在则创建                          │
# └─────────────────────────────────────────────────────────────────────────┘
output_dir = Path("output")
output_dir.mkdir(exist_ok=True)

# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 2: 发送 API 请求                                                   │
# │         调用 generate_content 方法，传入模型名称、提示词和生成配置      │
# └─────────────────────────────────────────────────────────────────────────┘
response = client.models.generate_content(
    model=MODEL_NAME,   # 【必填】模型名称，使用上面 API 配置区的 MODEL_NAME
    contents=[prompt],  # 【必填】输入内容，文生图只传文字提示词
    config=config,      # 上面构建的生成配置
)

# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 3: 解析响应并保存产物                                              │
# │         遍历返回的每个内容片段，跳过思考内容，兼容栅格图和 SVG 矢量保存 │
# └─────────────────────────────────────────────────────────────────────────┘
timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
image_index = 0

for part in response.parts or []:
    # 跳过思考过程中的临时内容，只处理最终结果
    if part.thought:
        continue

    # 文字片段 (仅 response_modalities 包含 TEXT 时返回)
    if part.text is not None:
        print(part.text)

    # 图片 / SVG 片段 (inline_data 内嵌二进制数据)
    elif part.inline_data is not None:
        mime_type = part.inline_data.mime_type or "image/png"
        extension = "svg" if "svg" in mime_type else mime_type.split("/")[-1]

        # 生成带时间戳和序号的文件名，避免多产物输出时互相覆盖
        image_index += 1
        filename = f"output/generated_image_{timestamp}_{image_index}.{extension}"

        # SVG 矢量文件直接写入原始字节；常规栅格图使用 as_image().save() 保存
        if extension == "svg":
            Path(filename).write_bytes(part.inline_data.data)
        else:
            part.as_image().save(filename)

        # 输出保存成功的提示信息
        print(f"产物已保存到 {filename} ({mime_type})")
```

:::

## 返回示例

::: code-group

```text [request]
产物已保存到 output/generated_image_20261209_150241_1.jpeg (image/jpeg)
```

```text [SDK]
产物已保存到 output/generated_image_20261209_150252_1.jpeg (image/jpeg)
```

:::

---

<p align="center">
  <small>© 2026 DMXAPI gemini-nano-banana-3 文生图</small>
</p>
