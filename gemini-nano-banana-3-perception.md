# Gemini Nano Banana 3 密集视觉感知

通过 Gemini Nano Banana 3（`gemini-nano-banana-3`）专属的**可提示密集视觉感知（Promptable Dense Visual Perception）**能力，可从单张输入图像生成与原图像素 `1:1` 对齐的 RGB 视觉感知图，涵盖单目度量深度图、相机空间 3D 表面法线图与密集实例分割图三大任务。本文使用 DMXAPI 兼容的 Gemini 原生 `generateContent` 调用格式，提供 `requests` 和 `google-genai` SDK 两种完整可运行示例。

:::tip 功能介绍
- **功能定位**：将视觉感知转化为可提示的图像生成任务，输出按固定色彩规范编码、与原图像素 `1:1` 对齐的 RGB 图，可直接确定性解码为物理距离（米）、单位 3D 法向量或二值实例掩码。
- **适用场景**：单目场景深度估计与 3D 空间重建（`depth`）、渲染重打光与表面几何法线分析（`normals`）、密集物体计数与逐实例分割掩码提取（`segmentation`）。
- **核心能力**：内置三大标准色彩编码模式，并支持**自然语言可控引导（Steerable）**——深度估计可指定穿透玻璃测窗外景深或将玻璃视为不透明测表面深度；3D 法线可指定忽略老照片折痕仅预测人物法线，或仅预测起皱纸面物理法线。
- **使用要点**：**必须通过 `imageConfig.imageOutputOptions` 强制输出无损 `image/png`**（SDK 经 `http_options.extra_body` 透传），防止 JPEG 压缩破坏像素编码精度；强烈推荐设置 `thinkingLevel: "HIGH"` 并省略 `aspectRatio` 以锁定原图比例。如需透明底主体抠图或 3～6 层拆图请见 [图层拆分与抠图](/gemini-nano-banana-3-layers)，硬蒙版改图请见 [硬蒙版编辑](/gemini-nano-banana-3-mask)。
:::

## 接口地址

```
https://www.dmxapi.cn/v1beta/models/gemini-nano-banana-3:generateContent
```

:::warning 注意
请妥善保管 DMXAPI API Key，不要将真实密钥提交到公开仓库。使用 SDK 示例前，请将 `google-genai` 更新至 `3.8.0` 及以上版本（`pip install --upgrade "google-genai>=3.8.0"`）。`2K` / `4K` 搭配 `HIGH` 思考等级耗时较长，建议将客户端超时设为 `300` 秒及以上。所有生成图像均自动包含 SynthID 水印。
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
║       DMXAPI 密集视觉感知工具 (gemini-nano-banana-3 · requests 版)            ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 requests 库直接调用 DMXAPI 的 Gemini 原生兼容接口 (v1beta)          ║
║    • 内置三大密集视觉感知标准色彩编码提示词，修改 MODE 即可一键切换:          ║
║      - "depth":        单目度量深度图 (0m 黑 ~ 无穷远 白 连续彩虹色阶)        ║
║      - "normals":      相机空间 3D 表面法线图 (+X/+Y/+Z 精确 RGB 映射)        ║
║      - "segmentation": 密集实例分割图 (纯黑背景 + 独立纯色无渐变掩码)         ║
║    • 强制无损 image/png 输出与 HIGH 思考等级，避免压缩伪影破坏像素解码        ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
import base64                  # Base64 编解码，用于处理输入与输出图片
from datetime import datetime  # 日期时间处理，用于生成带时间戳的文件名
from pathlib import Path       # 文件路径处理，用于读取图片、创建输出目录
import requests                # HTTP 请求库，用于调用 API 接口

# 提示: 请先安装依赖: pip install requests

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"  # DMXAPI 密钥，请替换为你自己的密钥
BASE_URL = "https://www.dmxapi.cn/v1beta"                # DMXAPI 基础地址 (视觉感知必须使用 v1beta)
MODEL_NAME = "gemini-nano-banana-3"                      # 模型名称，可选 gemini-nano-banana-3 或 gemini-nano-banana-3-ssvip
API_URL = f"{BASE_URL}/models/{MODEL_NAME}:generateContent"

# ══════════════════════════════════════════════════════════════════════════════
#                              输入图片与感知模式配置                           
# ══════════════════════════════════════════════════════════════════════════════
INPUT_IMAGE_PATH = "./scene.jpg"  # 待分析图片路径，替换为你的图片路径

# 切换感知任务模式: "depth" (度量深度) / "normals" (3D法线) / "segmentation" (密集实例分割)
MODE = "depth"

# 三大密集视觉感知标准色彩编码提示词 (便于下游确定性解码为米数 / 单位法向量 / 实例掩码)
PROMPTS = {
    # 1. 单目度量深度估计 (如需测玻璃表面本身而非窗外景深，可将末句改为把玻璃视为不透明预测表面深度)
    "depth": (
        "Produce a metric depth map of this image using a continuous rainbow "
        "gradient: black at 0m, dark red at 0.38m, red at 0.80m, orange at 1.28m, "
        "yellow at 1.83m, yellow-green at 2.47m, green at 3.23m, aquamarine at "
        "4.14m, cyan at 5.28m, sky blue at 6.73m, blue at 8.71m, violet at 11.6m, "
        "magenta at 16.5m, pink at 27.4m, pale pink at 50m, and white at infinity. "
        "Blend depth smoothly without original colors, textures, or shadows. "
        "For transparent surfaces like glass, ignore them and predict the depth "
        "of the scene behind them."
    ),
    # 2. 相机空间 3D 表面法线 (+x 右, +y 上, +z 朝向相机)
    "normals": (
        "Generate a camera-space 3D surface normal map aligned 1:1 with every "
        "pixel of this image (+x right, +y up, +z toward viewer; "
        "R = (1 - nx)/2 * 255, G = (1 + ny)/2 * 255, B = (1 + nz)/2 * 255): "
        "camera-facing (+Z) is light blue (128, 128, 255), left-facing (-X) is "
        "pinkish red (255, 128, 128), right-facing (+X) is teal (0, 128, 128), "
        "upward-facing (+Y) is light green (128, 255, 128), downward-facing (-Y) "
        "is purple (128, 0, 128), tilted up+camera is pale cyan (128, 218, 218), "
        "tilted left+camera is orchid pink (218, 128, 218), and tilted "
        "right+camera is medium blue (37, 128, 218), blending smoothly across "
        "curves while stripping away all lighting, shadows, and textures."
    ),
    # 3. 密集实例分割 (可按实际场景将 "distinct object" 改为具体目标名称，如 "corn kernel" / "car")
    "segmentation": (
        "Segment each distinct object in this image in a distinct solid color, "
        "the background pixels will be solid black. "
        "No gradients, no borders, just flat solid colors."
    ),
}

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
img_path = Path(INPUT_IMAGE_PATH)
img_mime = "image/jpeg" if img_path.suffix.lower() in (".jpg", ".jpeg") else "image/png"
img_b64 = base64.b64encode(img_path.read_bytes()).decode("utf-8")

payload = {
    # 【必填】contents: 输入原图 + 对应视觉感知编码提示词
    "contents": [{
        "role": "user",
        "parts": [
            {
                "inlineData": {
                    "mimeType": img_mime,
                    "data": img_b64,
                },
            },
            {"text": PROMPTS[MODE]},
        ],
    }],

    # 【必填】generationConfig: 密集视觉感知推荐配置
    "generationConfig": {
        # 【可选】responseModalities: 仅返回 RGB 感知图
        "responseModalities": ["IMAGE"],

        # 【必填】imageConfig: 图像输出配置
        "imageConfig": {
            # 【可选】aspectRatio: 省略时默认自动匹配输入原图比例，保持像素 1:1 对齐
            # "aspectRatio": "1:1",

            # 【可选】imageSize: "1K" / "2K" (推荐) / "4K" / "8K" (不支持 "512")
            "imageSize": "2K",

            # 【可选】background: 视觉感知 RGB 图为不透明全画布，保持 "OPAQUE" 或 "AUTO"
            "background": "OPAQUE",

            # 【关键】imageOutputOptions: 必须指定无损 image/png，避免 JPEG 压缩破坏 RGB 数值解码
            "imageOutputOptions": {
                "mimeType": "image/png",
            },
        },

        # 【强烈推荐】thinkingConfig: 密集实例分割与三维几何推理强烈建议使用 "HIGH"
        "thinkingConfig": {
            "thinkingLevel": "HIGH",
            # "includeThoughts": False,
        },

        # 【可选】其他可选参数: mediaResolution / seed / safetySettings
        # "mediaResolution": "MEDIA_RESOLUTION_HIGH",
        # "seed": 42,
    },
}

# ══════════════════════════════════════════════════════════════════════════════
#                                   主程序执行                                  
# ══════════════════════════════════════════════════════════════════════════════
output_dir = Path("output")
output_dir.mkdir(exist_ok=True)

response = requests.post(API_URL, headers=headers, json=payload, timeout=300)
response.raise_for_status()

result = response.json()
timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
image_index = 0

for candidate in result.get("candidates", []):
    for part in candidate.get("content", {}).get("parts", []):
        if part.get("thought"):
            continue

        if "inlineData" in part:
            image = part["inlineData"]
            mime_type = image.get("mimeType", "image/png")
            extension = mime_type.split("/")[-1] if "/" in mime_type else "png"

            image_index += 1
            filename = f"output/perception_{MODE}_{timestamp}_{image_index}.{extension}"
            Path(filename).write_bytes(base64.b64decode(image["data"]))
            print(f"视觉感知图 ({MODE}) 已保存到 {filename} ({mime_type})")
```

```python [SDK]
"""
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║          DMXAPI 密集视觉感知工具 (gemini-nano-banana-3 · SDK 版)              ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 google-genai SDK 调用 DMXAPI 的 Gemini 原生兼容接口 (v1beta)        ║
║    • 支持切换单目度量深度 ("depth")、3D 法线 ("normals")、实例分割            ║
║      ("segmentation") 三大密集视觉感知任务                                    ║
║    • 通过 extra_body 强制输出无损 image/png，保证 RGB 像素精确解码            ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
from datetime import datetime
from pathlib import Path

from google import genai
from google.genai import types
from PIL import Image

# 提示: 请先安装或升级依赖: pip install --upgrade "google-genai>=3.8.0" Pillow

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"
BASE_URL = "https://www.dmxapi.cn"
MODEL_NAME = "gemini-nano-banana-3"
INPUT_IMAGE_PATH = "./scene.jpg"

# 切换感知模式: "depth" / "normals" / "segmentation"
MODE = "depth"

PROMPTS = {
    "depth": (
        "Produce a metric depth map of this image using a continuous rainbow "
        "gradient: black at 0m, dark red at 0.38m, red at 0.80m, orange at 1.28m, "
        "yellow at 1.83m, yellow-green at 2.47m, green at 3.23m, aquamarine at "
        "4.14m, cyan at 5.28m, sky blue at 6.73m, blue at 8.71m, violet at 11.6m, "
        "magenta at 16.5m, pink at 27.4m, pale pink at 50m, and white at infinity. "
        "Blend depth smoothly without original colors, textures, or shadows. "
        "For transparent surfaces like glass, ignore them and predict the depth "
        "of the scene behind them."
    ),
    "normals": (
        "Generate a camera-space 3D surface normal map aligned 1:1 with every "
        "pixel of this image (+x right, +y up, +z toward viewer; "
        "R = (1 - nx)/2 * 255, G = (1 + ny)/2 * 255, B = (1 + nz)/2 * 255): "
        "camera-facing (+Z) is light blue (128, 128, 255), left-facing (-X) is "
        "pinkish red (255, 128, 128), right-facing (+X) is teal (0, 128, 128), "
        "upward-facing (+Y) is light green (128, 255, 128), downward-facing (-Y) "
        "is purple (128, 0, 128), tilted up+camera is pale cyan (128, 218, 218), "
        "tilted left+camera is orchid pink (218, 128, 218), and tilted "
        "right+camera is medium blue (37, 128, 218), blending smoothly across "
        "curves while stripping away all lighting, shadows, and textures."
    ),
    "segmentation": (
        "Segment each distinct object in this image in a distinct solid color, "
        "the background pixels will be solid black. "
        "No gradients, no borders, just flat solid colors."
    ),
}

client = genai.Client(
    api_key=API_KEY,
    http_options={
        "base_url": BASE_URL,
        "api_version": "v1beta",
        "timeout": 300_000,
    },
)

image = Image.open(INPUT_IMAGE_PATH)

config = types.GenerateContentConfig(
    response_modalities=["IMAGE"],
    image_config=types.ImageConfig(
        image_size="2K",
        background=types.Background.OPAQUE,
    ),
    thinking_config=types.ThinkingConfig(
        thinking_level=types.ThinkingLevel.HIGH,
    ),
    # 必须输出无损 PNG，避免 JPEG 压缩破坏 RGB 数值解码
    http_options={
        "extra_body": {
            "generationConfig": {
                "imageConfig": {
                    "imageOutputOptions": {"mimeType": "image/png"},
                },
            },
        },
    },
)

output_dir = Path("output")
output_dir.mkdir(exist_ok=True)

response = client.models.generate_content(
    model=MODEL_NAME,
    contents=[image, PROMPTS[MODE]],
    config=config,
)

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

image_index = 0
for part in response.parts or []:
    if part.thought:
        continue
    if part.inline_data is not None:
        mime_type = part.inline_data.mime_type or "image/png"
        extension = mime_type.split("/")[-1] if "/" in mime_type else "png"
        image_index += 1
        filename = f"output/perception_{MODE}_{timestamp}_{image_index}.{extension}"
        part.as_image().save(filename)
        print(f"视觉感知图 ({MODE}) 已保存到 {filename} ({mime_type})")
```

:::

## 返回示例

::: code-group

```text [request]
视觉感知图 (depth) 已保存到 output/perception_depth_20261209_161415_1.png (image/png)
```

```text [SDK]
视觉感知图 (depth) 已保存到 output/perception_depth_20261209_162139_1.png (image/png)
```

:::

---

<p align="center">
  <small>© 2026 DMXAPI gemini-nano-banana-3 密集视觉感知</small>
</p>
