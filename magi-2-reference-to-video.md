# magi-2 参考生视频 API 使用文档

通过自由组合参考图片（`reference_image`，支持 1-10 张多图参考）、参考视频（`reference_video`，最多 5 段）、参考音频（`reference_audio`，最多 5 段）与文本提示词调用 `magi-2` 生成 1080p 多模态参考视频，支持全部 6 种画面比例（含 `21:9`）、4-30 秒时长与原生音频。接口采用异步任务模式，先提交任务获取 `id`，再轮询状态并下载成片。

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| 提交任务 | POST | `https://www.dmxapi.cn/api/v3/contents/generations/tasks` |
| 查询任务 | GET | `https://www.dmxapi.cn/api/v3/contents/generations/tasks/{task_id}` |

:::warning
请妥善保管 API Key。运行前请将示例中的占位符替换为您自己的 DMXAPI 密钥，分享代码或提交至公开仓库前请务必移除真实密钥。
:::

:::warning 异步任务，请妥善保存任务 ID
请保存提交接口返回的 `id`，并用它查询任务进度。任务成功后，请及时通过 `content.video_url` 下载成片。临时链接的有效期取决于渠道。
:::

## 模型名称

- `magi-2`

## 素材传入方式

| 素材 | `role` | 输入字段 | 传入方式 |
| --- | --- | --- | --- |
| 图片 | `reference_image` | `image_url.url` | 公网 HTTPS 直链或 `data:image/png;base64,<图片编码>` 等图片 Data URI |
| 视频 | `reference_video` | `video_url.url` | 仅公网 HTTPS 直链 |
| 音频 | `reference_audio` | `audio_url.url` | 公网 HTTPS 直链或 `data:audio/wav;base64,<音频编码>` 等音频 Data URI |

按需保留 `content` 中的素材项。例如，只参考音频时，保留 `text` 和 `audio_url`，将提示词改为对画面和节奏的描述。渠道支持 Base64 时，可在 `image_source` 和 `audio_source` 中填写本地文件路径，脚本会自动转换为完整的 Data URI。

手动拼接 Data URI 时，请保留与文件类型匹配的 MIME 前缀，逗号后填写完整的标准 Base64 编码。含内联素材的 JSON 请求体上限为 64,000,000 字节，其中非媒体部分最多 2 MiB。仅支持链接的渠道请使用公网 HTTPS 直链。

## 参考生视频 示例代码

::: code-group

```python [全模态参考（图+视频+音频）]
import base64
import json
from pathlib import Path

import requests

# ===============================================================
# 步骤1: 配置 API 连接信息
# ===============================================================

# 通过 POST 向 DMXAPI 网关提交 magi-2 参考视频生成（R2V）任务。
url = "https://www.dmxapi.cn/api/v3/contents/generations/tasks"

# DMXAPI 密钥（请替换为您的真实密钥）
api_key = "sk-*****************************************"

# ===============================================================
# 步骤2: 配置请求头
# ===============================================================

headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# ===============================================================
# 步骤3: 配置参考素材来源
# ===============================================================

# 参考图片：最多 10 张，JPEG/PNG/WebP/BMP/TIFF/GIF/HEIC/HEIF，单张 < 30 MB，单边 16-10000 px，总像素 <= 16,000,000，长宽比 <= 100:1。
# 参考视频：最多 5 段，MP4/MOV（H.264/H.265，MP4 支持 AAC/MP3，MOV 另支持 PCM），单段 <= 200 MB、2-30 秒，总时长 <= 30 秒。
# 参考音频：最多 5 段，WAV/MP3，单段 <= 15 MB、2-30 秒，独立参考音频总时长 <= 30 秒。

# 【方式一】填写公网 HTTPS 直链。参考视频始终使用直链。
image_source = "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260408/sjuytr/wan-r2v-object-girl.jpg"
video_source = "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/qigswt/wan-r2v-role2.mp4"
audio_source = "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260408/gbqewz/wan-r2v-girl-voice.mp3"

# 【方式二】按需取消下面各行的注释，脚本会将本地图片或音频转换为 Base64 Data URI。
# image_source = "./reference.png"
# audio_source = "./reference.wav"

# ===============================================================
# 步骤4: 配置请求参数
# ===============================================================

payload = {
    # 【model】(string, 必填) 模型 ID，大小写敏感，固定填写 "magi-2"。
    "model": "magi-2",

    # 【content】(object[], 必填) 输入内容数组，总条目 1-21 条。
    # 参考视频生成（R2V）模式：可按需组合 reference_image / reference_video / reference_audio，并可搭配最多 1 条 text。
    "content": [
        {
            # 【type】(string, 必填) 内容类型，文本项固定填写 "text"。
            "type": "text",

            # 【text】(string, 可选，写文本项时必填) 描述参考素材的融合动作与场景，不超过 15000 字符。
            "text": "参考图片中的女生走进参考视频的室内场景，面带微笑自然说话，使用参考音频的音色，镜头缓慢推进",
        },
        {
            # 【type】(string, 必填) 内容类型，图片项固定填写 "image_url"。
            "type": "image_url",

            # 【image_url】(object, 必填) 参考图片。
            # 【image_url.url】(string, 必填) 图片公网直链或完整的图片 Data URI。
            "image_url": {"url": image_source},

            # 【role】(string, 必填) 参考图片固定填写 "reference_image"。
            "role": "reference_image",
        },
        {
            # 【type】(string, 必填) 内容类型，视频项固定填写 "video_url"。
            "type": "video_url",

            # 【video_url】(object, 必填) 参考视频。
            # 【video_url.url】(string, 必填) 参考视频使用公网 HTTPS 直链。
            "video_url": {"url": video_source},

            # 【role】(string, 必填) 参考视频固定填写 "reference_video"。
            "role": "reference_video",
        },
        {
            # 【type】(string, 必填) 内容类型，音频项固定填写 "audio_url"。
            "type": "audio_url",

            # 【audio_url】(object, 必填) 参考音频。
            # 【audio_url.url】(string, 必填) 音频公网直链或完整的音频 Data URI。
            "audio_url": {"url": audio_source},

            # 【role】(string, 必填) 参考音频固定填写 "reference_audio"。
            "role": "reference_audio",
        },
    ],

    # 【ratio】(string, 必填) 输出视频画面比例。
    # 参考视频生成支持："16:9"、"9:16"、"1:1"、"4:3"、"3:4"、"21:9"。
    "ratio": "16:9",

    # 【duration】(integer, 必填) 输出视频生成时长，单位为秒。
    # 取值范围：4-30 的整数（含边界）。
    "duration": 4,

    # 【resolution】(string, 可选，默认 "1080p") 输出视频分辨率。
    # 仅支持 "1080p"，省略时默认 "1080p"。
    "resolution": "1080p",

    # 【generate_audio】(boolean, 可选，默认 True) 是否生成原生音频。
    # True 生成同步声音；False 输出无声视频。
    "generate_audio": True,

    # 【seed】(integer, 可选) 随机种子，省略或传 -1 表示随机；传 0-4294967295（含边界）的整数可固定种子。
    # "seed": 42,
}

# ===============================================================
# 素材处理（无需修改）
# ===============================================================

_MEDIA_RULES = {
    "image_url": {
        "type": "image",
        "formats": ("jpeg", "jpg", "png", "webp", "bmp", "gif", "tiff", "heic", "heif"),
        "max_bytes": 29_999_999,
    },
    "audio_url": {
        "type": "audio",
        "formats": ("wav", "x-wav", "mpeg", "mp3"),
        "max_bytes": 15_000_000,
    },
}


def _resolve_media(source, field):
    if not isinstance(source, str) or not source.strip():
        raise ValueError(f"{field} 需要填写素材来源")
    source = source.strip()
    if source.startswith(("https://", "http://")):
        return source
    if field == "video_url":
        raise ValueError("参考视频请填写公网 HTTPS 直链")
    if source.lower().startswith("asset://"):
        raise ValueError("素材 ID 不能用于此接口，请填写公网直链或 Data URI")
    rule = _MEDIA_RULES[field]
    if source.lower().startswith("data:"):
        header, _, encoded = source.partition(",")
        headers_allowed = {f"data:{rule['type']}/{fmt};base64" for fmt in rule["formats"]}
        if header.lower() not in headers_allowed or not encoded:
            raise ValueError(f"请检查 {field} 的 MIME 类型和 Base64 数据")
        size = len(base64.b64decode(encoded, validate=True))
        if not 0 < size <= rule["max_bytes"]:
            raise ValueError(f"{field} 的素材为空或超出大小限制")
        return source

    path = Path(source)
    extension = path.suffix.lower().lstrip(".")
    subtype = {"jpg": "jpeg", "tif": "tiff", "mp3": "mpeg"}.get(extension, extension)
    if subtype not in rule["formats"] or not path.is_file():
        raise ValueError(f"请为 {field} 提供公网直链、完整 Data URI 或有效的本地素材路径")
    if not 0 < path.stat().st_size <= rule["max_bytes"]:
        raise ValueError(f"{field} 的素材为空或超出大小限制")
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{rule['type']}/{subtype};base64,{encoded}"


for item in payload["content"]:
    field = item["type"]
    if field in ("image_url", "audio_url", "video_url"):
        item[field]["url"] = _resolve_media(item[field]["url"], field)

# ===============================================================
# 步骤5: 发送请求并输出结果
# ===============================================================

response = requests.post(url, headers=headers, json=payload, timeout=(10, 60))
print("status:", response.status_code)
if not response.ok:
    raise SystemExit(f"提交失败（HTTP {response.status_code}）：{response.text[:500]}")
print(json.dumps(response.json(), indent=2, ensure_ascii=False))
```

```python [多张参考图（最多 10 张）]
import base64
import json
from pathlib import Path

import requests

# ===============================================================
# 步骤1: 配置 API 连接信息
# ===============================================================

# 通过 POST 向 DMXAPI 网关提交 magi-2 多张参考图生视频（R2V）任务。
# 注意：普通图生视频（不填 role）仅支持 1 张图片；上传多张图片必须使用参考生视频模式，
# 并为每张图片显式填写 "role": "reference_image"（最多 10 张）。
url = "https://www.dmxapi.cn/api/v3/contents/generations/tasks"

# DMXAPI 密钥（请替换为您的真实密钥）
api_key = "sk-*****************************************"

# ===============================================================
# 步骤2: 配置请求头
# ===============================================================

headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# ===============================================================
# 步骤3: 配置图片来源（1-10 张）
# ===============================================================

# 图片规格限制：最多 10 张，JPEG/PNG/WebP/BMP/TIFF/GIF/HEIC/HEIF，单张 < 30 MB，单边 16-10000 px，总像素 <= 16,000,000，长宽比 <= 100:1。

# 【方式一】填写公网 HTTPS 直链，每个列表项对应一张图片。
image_sources = [
    "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260408/sjuytr/wan-r2v-object-girl.jpg",
    "https://arkdocs.tos-cn-beijing.volces.com/images/video-generation/seepro_first_frame.jpeg",
    # 按需继续追加，最多支持 10 张参考图片：
    # "https://example.com/reference-image-3.jpg",
]

# 【方式二】取消下一行的注释，改用本地图片。脚本会自动编码，也可将其中一项换成公网直链。
# image_sources = ["./subject.png", "./scene.jpg"]

# ===============================================================
# 步骤4: 配置请求参数
# ===============================================================

payload = {
    # 【model】(string, 必填) 模型 ID，大小写敏感，固定填写 "magi-2"。
    "model": "magi-2",

    # 【content】(object[], 必填) 输入内容数组，总条目 1-21 条。
    # 多张参考图模式：传入 1-10 条 role="reference_image" 的图片项，可搭配最多 1 条 text。
    "content": [
        {
            # 【type】(string, 必填) 内容类型，文本项固定填写 "text"。
            "type": "text",

            # 【text】(string, 可选，写文本项时必填) 描述多张参考图的主体融合与镜头运动，不超过 15000 字符。
            "text": "参考第一张图片中的女生走进第二张图片的场景中，面带微笑自然环顾四周，光影柔和，镜头缓慢推进",
        },
        *[
            {
                # 【type】(string, 必填) 内容类型，图片项固定填写 "image_url"。
                "type": "image_url",

                # 【image_url】(object, 必填) 参考图片。
                # 【image_url.url】(string, 必填) 图片公网直链或完整的图片 Data URI。
                "image_url": {"url": image_url},

                # 【role】(string, 必填) 多张参考图每项均须填写 "reference_image"。
                "role": "reference_image",
            }
            for image_url in image_sources
        ],
    ],

    # 【ratio】(string, 必填) 输出视频画面比例。
    # 参考视频生成支持："16:9"、"9:16"、"1:1"、"4:3"、"3:4"、"21:9"。
    "ratio": "16:9",

    # 【duration】(integer, 必填) 输出视频生成时长，单位为秒。
    # 取值范围：4-30 的整数（含边界）。
    "duration": 4,

    # 【resolution】(string, 可选，默认 "1080p") 输出视频分辨率。
    # 仅支持 "1080p"，省略时默认 "1080p"。
    "resolution": "1080p",

    # 【generate_audio】(boolean, 可选，默认 True) 是否生成原生音频。
    # True 生成同步声音；False 输出无声视频。
    "generate_audio": True,

    # 【seed】(integer, 可选) 随机种子，省略或传 -1 表示随机；传 0-4294967295（含边界）的整数可固定种子。
    # "seed": 42,
}

# ===============================================================
# 素材处理（无需修改）
# ===============================================================

_MEDIA_RULES = {
    "image_url": {
        "type": "image",
        "formats": ("jpeg", "jpg", "png", "webp", "bmp", "gif", "tiff", "heic", "heif"),
        "max_bytes": 29_999_999,
    },
}


def _resolve_media(source, field):
    if not isinstance(source, str) or not source.strip():
        raise ValueError(f"{field} 需要填写素材来源")
    source = source.strip()
    if source.startswith(("https://", "http://")):
        return source
    if source.lower().startswith("asset://"):
        raise ValueError("素材 ID 不能用于此接口，请填写公网直链或 Data URI")
    rule = _MEDIA_RULES[field]
    if source.lower().startswith("data:"):
        header, _, encoded = source.partition(",")
        headers_allowed = {f"data:{rule['type']}/{fmt};base64" for fmt in rule["formats"]}
        if header.lower() not in headers_allowed or not encoded:
            raise ValueError(f"请检查 {field} 的 MIME 类型和 Base64 数据")
        size = len(base64.b64decode(encoded, validate=True))
        if not 0 < size <= rule["max_bytes"]:
            raise ValueError(f"{field} 的素材为空或超出大小限制")
        return source

    path = Path(source)
    extension = path.suffix.lower().lstrip(".")
    subtype = {"jpg": "jpeg", "tif": "tiff"}.get(extension, extension)
    if subtype not in rule["formats"] or not path.is_file():
        raise ValueError(f"请为 {field} 提供公网直链、完整 Data URI 或有效的本地素材路径")
    if not 0 < path.stat().st_size <= rule["max_bytes"]:
        raise ValueError(f"{field} 的素材为空或超出大小限制")
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{rule['type']}/{subtype};base64,{encoded}"


if not 1 <= len(image_sources) <= 10:
    raise ValueError("请输入 1 到 10 张图片")

for item in payload["content"]:
    if item["type"] == "image_url":
        item["image_url"]["url"] = _resolve_media(item["image_url"]["url"], "image_url")

# ===============================================================
# 步骤5: 发送请求并输出结果
# ===============================================================

response = requests.post(url, headers=headers, json=payload, timeout=(10, 60))
print("status:", response.status_code)
if not response.ok:
    raise SystemExit(f"提交失败（HTTP {response.status_code}）：{response.text[:500]}")
print(json.dumps(response.json(), indent=2, ensure_ascii=False))
```

:::

## 提交返回示例

```json
{
  "id": "task_QEMJ1BreYPafVW98XlgMIjPnnYHTNt82"
}
```

## 获取生成视频 示例代码

```python
import json
import os
import time
from urllib.parse import quote

import requests

# ===============================================================
# 步骤1: 配置 API 连接信息
# ===============================================================

url = "https://www.dmxapi.cn/api/v3/contents/generations/tasks"
api_key = "sk-*****************************************"

# ===============================================================
# 步骤2: 配置请求头
# ===============================================================

headers = {
    "Authorization": f"Bearer {api_key}",
}

# ===============================================================
# 步骤3: 填写提交接口返回的任务 ID 与下载配置
# ===============================================================

task_id = "task_QEMJ1BreYPafVW98XlgMIjPnnYHTNt82"
poll_interval = 10   # 轮询间隔（秒），建议 5-10 秒
wait_timeout = 900   # 最大等待时间（秒）
output_dir = "output_magi2"

query_url = f"{url}/{quote(task_id, safe='')}"

# ===============================================================
# 步骤4: 轮询任务状态并在成功后下载视频
# ===============================================================

deadline = time.monotonic() + wait_timeout
consecutive_errors = 0
result = None

with requests.Session() as session:
    while True:
        if time.monotonic() >= deadline:
            raise SystemExit(f"等待超时（>{wait_timeout}s），请保留原任务 ID 稍后继续查询：{task_id}")

        delay = poll_interval
        try:
            response = session.get(query_url, headers=headers, timeout=(10, 60))
            if response.status_code in (429, 500, 502, 503, 504):
                retry_after = response.headers.get("Retry-After", "")
                if retry_after.isdecimal():
                    delay = max(poll_interval, int(retry_after))
                response.raise_for_status()
            if not response.ok:
                raise SystemExit(f"查询失败（HTTP {response.status_code}）：{response.text[:500]}")
            result = response.json()
        except (requests.RequestException, ValueError) as error:
            consecutive_errors += 1
            if consecutive_errors >= 5:
                raise SystemExit(f"查询连续失败 5 次（task_id={task_id}）：{error}") from error
            time.sleep(delay)
            continue

        consecutive_errors = 0
        status = result.get("status")
        print(f"status: {status}")
        if status not in ("queued", "running"):
            break
        time.sleep(poll_interval)

    os.makedirs(output_dir, exist_ok=True)
    result_path = os.path.join(output_dir, f"{task_id}_result.json")
    with open(result_path, "w", encoding="utf-8") as file:
        json.dump(result, file, indent=2, ensure_ascii=False)

    print(json.dumps(result, indent=2, ensure_ascii=False))
    print(f"saved result json: {result_path}")

    if result.get("status") != "succeeded":
        raise SystemExit(f"任务未成功，最终状态为：{result.get('status')}")

    video_url = (result.get("content") or {}).get("video_url")
    if not video_url:
        raise SystemExit("任务状态为 succeeded，但响应中缺少 content.video_url")

    # 下载临时视频链接时省略 DMXAPI 鉴权头。
    download_resp = session.get(video_url, timeout=(15, 300), stream=True)
    if download_resp.status_code != 200:
        raise SystemExit(f"下载视频失败（HTTP {download_resp.status_code}）：{download_resp.text[:300]}")

    content_type = (download_resp.headers.get("Content-Type") or "").lower()
    if "text/html" in content_type or "application/json" in content_type:
        raise SystemExit(f"下载返回异常内容类型（{content_type}）：{download_resp.text[:300]}")

    video_path = os.path.join(output_dir, f"{task_id}.mp4")
    total_bytes = 0
    with open(video_path, "wb") as video_file:
        for chunk in download_resp.iter_content(chunk_size=1024 * 256):
            if chunk:
                video_file.write(chunk)
                total_bytes += len(chunk)

    if total_bytes <= 0:
        raise SystemExit("下载的视频文件为空")

    print(f"saved video: {video_path} ({total_bytes} bytes)")
```

## 查询返回示例

```json
{
  "content": {
    "video_url": "https://api.machgen.ai/api/v0/assets/217d1fe5-2552-4616-ba45-abb7f315dc48?token=EXAMPLE_SIGNATURE"
  },
  "created_at": 1797223551,
  "duration": 4,
  "generate_audio": true,
  "id": "task_QEMJ1BreYPafVW98XlgMIjPnnYHTNt82",
  "model": "magi-2",
  "ratio": "16:9",
  "resolution": "1080p",
  "seed": 2621101510,
  "service_tier": "default",
  "status": "succeeded",
  "updated_at": 1797223715
}
```

<p align="center">
  <small>© 2026 DMXAPI magi-2 参考生视频</small>
</p>
