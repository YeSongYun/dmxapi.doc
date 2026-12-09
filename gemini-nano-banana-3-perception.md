# Gemini Nano Banana 3 密集视觉感知

通过 Gemini Nano Banana 3（`gemini-nano-banana-3`）专属的**可提示密集视觉感知（Promptable Dense Visual Perception）**能力，可从单张输入图像生成与原图空间内容对应、保持原图宽高比的 RGB 视觉感知图，涵盖单目度量深度图、相机空间 3D 表面法线图与密集实例分割图三大任务。本文使用 DMXAPI 兼容的 Gemini 原生 `generateContent` 调用格式，提供 `requests` 和 `google-genai` SDK 两种完整可运行示例（含原图与返回图尺寸校验及统一尺寸后处理）。

:::tip 功能介绍
- **功能定位**：将视觉感知转化为可提示的图像生成任务，输出按固定色彩规范编码、与原图空间内容对应的 RGB 感知图；校验双方实际宽高并统一尺寸（或按比例做坐标换算）后，可确定性解码为物理距离（米）、单位 3D 法向量或二值实例掩码。
- **适用场景**：单目场景深度估计与 3D 空间重建（`depth`）、渲染重打光与表面几何法线分析（`normals`）、密集物体计数与逐实例分割掩码提取（`segmentation`）。
- **核心能力**：内置三大标准色彩编码模式，并支持**自然语言可控引导（Steerable）**——深度估计可指定穿透玻璃测窗外景深或将玻璃视为不透明测表面深度；3D 法线可指定忽略老照片折痕仅预测人物法线，或仅预测起皱纸面物理法线。
- **使用要点**：**必须通过 `imageConfig.imageOutputOptions` 强制输出无损 `image/png`**（SDK 经 `http_options.extra_body` 透传），防止 JPEG 压缩破坏像素编码精度；强烈推荐设置 `thinkingLevel: "HIGH"` 并省略 `aspectRatio` 以保持原图宽高比。**注意：省略 `aspectRatio` 仅保持宽高比与空间内容对应，不保证输出像素宽高与原图相同**（例如 `1024x1024` 原图在 `imageSize="2K"` 下返回 `2048x2048`，`768x1024` 原图返回 `1752x2336`）；逐像素叠加、同坐标索引或解码前必须读取并校验实际尺寸，按需缩放统一尺寸（`segmentation` 离散掩码须用最近邻插值 `NEAREST` 防止边缘混色，`depth` / `normals` 连续场可用双线性插值 `BILINEAR`）或做比例坐标换算。如需透明底主体抠图或 3～6 层拆图请见 [图层拆分与抠图](/gemini-nano-banana-3-layers)，硬蒙版改图请见 [硬蒙版编辑](/gemini-nano-banana-3-mask)。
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
║    • 校验原图与返回图实际像素尺寸，必要时按模式统一尺寸后再逐像素叠加/解码    ║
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
import io                      # 内存字节流，用于解析返回的 PNG 图片与校验尺寸
from pathlib import Path       # 文件路径处理，用于读取图片、创建输出目录
from PIL import Image, ImageOps  # 图片读写、EXIF 方向校正与尺寸统一
import requests                # HTTP 请求库，用于调用 API 接口

# 提示: 请先安装依赖: pip install requests Pillow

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
# 先做 EXIF 方向校正并记录原图真实像素宽高，确保后续尺寸校验和坐标对齐方向一致
orig_image = ImageOps.exif_transpose(Image.open(img_path))
orig_size = orig_image.size  # (orig_w, orig_h)
img_mime = "image/jpeg" if img_path.suffix.lower() in (".jpg", ".jpeg") else "image/png"
img_buf = io.BytesIO()
orig_image.save(img_buf, format="PNG" if img_mime == "image/png" else "JPEG", quality=95)
img_b64 = base64.b64encode(img_buf.getvalue()).decode("utf-8")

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
            # 【可选】aspectRatio: 省略时尽量保持输入原图的宽高比与空间内容对应
            # 注意: 省略 aspectRatio 不能保证输出像素宽高等于原图，实际像素尺寸由下方 imageSize 档位决定
            #       (例如 1024x1024 原图按 2K 输出为 2048x2048，768x1024 原图按 2K 输出为 1752x2336)
            # "aspectRatio": "1:1",

            # 【可选】imageSize: 输出分辨率档位，"1K" / "2K" (推荐) / "4K" / "8K" (不支持 "512")
            # 输出尺寸与原图不同时，逐像素叠加、同坐标索引或掩码解码前必须先校验并统一尺寸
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

        # 【可选】其他可选参数: mediaResolution / safetySettings (temperature/topP/topK/seed/maxOutputTokens 不支持)
        # "mediaResolution": "MEDIA_RESOLUTION_HIGH",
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
            raw_bytes = base64.b64decode(image["data"])

            image_index += 1
            filename = f"output/perception_{MODE}_{timestamp}_{image_index}.{extension}"
            Path(filename).write_bytes(raw_bytes)

            # 读取并校验返回图的实际像素尺寸，避免与原图尺寸不一致直接索引导致错位
            out_image = Image.open(io.BytesIO(raw_bytes))
            out_size = out_image.size
            print(
                f"视觉感知图 ({MODE}) 已保存到 {filename} ({mime_type}) | "
                f"原图尺寸: {orig_size[0]}x{orig_size[1]} | 返回尺寸: {out_size[0]}x{out_size[1]}"
            )

            # 逐像素叠加、同坐标索引或解码前，若尺寸不同需显式统一到原图尺寸 (或按比例做坐标换算):
            # - segmentation (离散纯色实例 ID): 必须使用 NEAREST 最近邻插值，防止边缘混色破坏纯色掩码
            # - depth / normals (连续场): 可使用 BILINEAR 双线性插值 (法线缩放后解码时应重新单位归一化)
            if out_size != orig_size:
                resample = (
                    Image.Resampling.NEAREST
                    if MODE == "segmentation"
                    else Image.Resampling.BILINEAR
                )
                aligned_image = out_image.resize(orig_size, resample=resample)
                aligned_filename = f"output/perception_{MODE}_{timestamp}_{image_index}_aligned.{extension}"
                aligned_image.save(aligned_filename)
                print(
                    f"已统一至原图尺寸并保存到 {aligned_filename} "
                    f"({aligned_image.size[0]}x{aligned_image.size[1]}, resample={resample.name})"
                )
            else:
                aligned_image = out_image

            # 统一尺寸后 aligned_image 与 orig_image 尺寸完全一致，可安全逐像素叠加或同坐标解码:
            # overlay = Image.blend(orig_image.convert("RGB"), aligned_image.convert("RGB"), alpha=0.5)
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
║    • 校验原图与返回图实际像素尺寸，必要时按模式统一尺寸后再逐像素叠加/解码    ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
from datetime import datetime
import io
from pathlib import Path

from google import genai
from google.genai import types
from PIL import Image, ImageOps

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

# 先做 EXIF 方向校正并记录原图真实像素宽高，便于后续校验与统一尺寸
orig_image = ImageOps.exif_transpose(Image.open(INPUT_IMAGE_PATH))
orig_size = orig_image.size  # (orig_w, orig_h)

config = types.GenerateContentConfig(
    response_modalities=["IMAGE"],
    image_config=types.ImageConfig(
        # 省略 aspect_ratio 仅保持原图宽高比与空间内容对应，不保证输出像素宽高与原图相同
        # 实际输出分辨率由 image_size 决定 (例如 1024x1024 输入配 "2K" 输出 2048x2048)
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
    contents=[orig_image, PROMPTS[MODE]],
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
        raw_bytes = part.inline_data.data
        image_index += 1
        filename = f"output/perception_{MODE}_{timestamp}_{image_index}.{extension}"
        Path(filename).write_bytes(raw_bytes)

        # 读取并校验返回图的实际像素尺寸，避免与原图尺寸不一致直接索引导致错位
        out_image = Image.open(io.BytesIO(raw_bytes))
        out_size = out_image.size
        print(
            f"视觉感知图 ({MODE}) 已保存到 {filename} ({mime_type}) | "
            f"原图尺寸: {orig_size[0]}x{orig_size[1]} | 返回尺寸: {out_size[0]}x{out_size[1]}"
        )

        # 逐像素叠加、同坐标索引或解码前，若尺寸不同需显式统一到原图尺寸 (或按比例做坐标换算):
        # - segmentation: 必须使用 NEAREST 最近邻插值，防止边缘混色破坏纯色掩码
        # - depth / normals: 可使用 BILINEAR 双线性插值 (法线缩放后解码时应重新单位归一化)
        if out_size != orig_size:
            resample = (
                Image.Resampling.NEAREST
                if MODE == "segmentation"
                else Image.Resampling.BILINEAR
            )
            aligned_image = out_image.resize(orig_size, resample=resample)
            aligned_filename = f"output/perception_{MODE}_{timestamp}_{image_index}_aligned.{extension}"
            aligned_image.save(aligned_filename)
            print(
                f"已统一至原图尺寸并保存到 {aligned_filename} "
                f"({aligned_image.size[0]}x{aligned_image.size[1]}, resample={resample.name})"
            )
        else:
            aligned_image = out_image

        # 统一尺寸后 aligned_image 与 orig_image 尺寸完全一致，可安全逐像素叠加或同坐标解码:
        # overlay = Image.blend(orig_image.convert("RGB"), aligned_image.convert("RGB"), alpha=0.5)
```

:::

## 返回示例

::: code-group

```text [request]
视觉感知图 (depth) 已保存到 output/perception_depth_20261209_175253_1.png (image/png) | 原图尺寸: 1024x1024 | 返回尺寸: 2048x2048
已统一至原图尺寸并保存到 output/perception_depth_20261209_175253_1_aligned.png (1024x1024, resample=BILINEAR)
```

```text [SDK]
视觉感知图 (depth) 已保存到 output/perception_depth_20261209_175259_1.png (image/png) | 原图尺寸: 1024x1024 | 返回尺寸: 2048x2048
已统一至原图尺寸并保存到 output/perception_depth_20261209_175259_1_aligned.png (1024x1024, resample=BILINEAR)
```

:::

---

<p align="center">
  <small>© 2026 DMXAPI gemini-nano-banana-3 密集视觉感知</small>
</p>
