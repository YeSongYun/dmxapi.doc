# magi-2 首尾帧生视频 API 使用文档

通过指定首帧（`first_frame`）与尾帧（`last_frame`）两张图片调用 `magi-2` 生成 1080p 过渡视频，可搭配 1 条文本提示词描述转场与运镜效果，支持 4-30 秒时长、原生音频开关及随机种子。接口采用异步任务模式，先提交任务获取 `id`，再轮询结果并下载视频。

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

首帧和尾帧分别使用 `first_frame`、`last_frame`，各提供一张图片。每张图片都可以使用公网 HTTPS 直链。支持 Base64 的渠道还可在 `image_url.url` 中填写完整的 Data URI，例如 `data:image/png;base64,<图片编码>`。示例中的两个图片来源可以独立设置，脚本会将本地文件自动编码。

手动拼接 Data URI 时，请保留与文件类型匹配的 MIME 前缀，逗号后填写完整的标准 Base64 编码。含内联素材的 JSON 请求体上限为 64,000,000 字节，其中非媒体部分最多 2 MiB。仅支持链接的渠道请使用公网 HTTPS 直链。

## 首尾帧生视频 示例代码

```python
import base64
import json
from pathlib import Path

import requests

# ===============================================================
# 步骤1: 配置 API 连接信息
# ===============================================================

# 通过 POST 向 DMXAPI 网关提交 magi-2 首尾帧生视频任务。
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
# 步骤3: 配置首尾帧图片来源
# ===============================================================

# 图片规格限制：JPEG/PNG/WebP/BMP/TIFF/GIF/HEIC/HEIF，单张 < 30 MB，单边 16-10000 px，总像素 <= 16,000,000，长宽比 <= 100:1。

# 【方式一】分别填写首帧和尾帧的公网 HTTPS 直链。
first_frame_source = "https://arkdocs.tos-cn-beijing.volces.com/images/video-generation/seepro_first_frame.jpeg"
last_frame_source = "https://arkdocs.tos-cn-beijing.volces.com/images/video-generation/seepro_last_frame.jpeg"

# 【方式二】按需取消下面各行的注释，脚本会将本地图片转换为 Base64 Data URI。
# first_frame_source = "./start.png"
# last_frame_source = "./end.jpg"

# ===============================================================
# 步骤4: 配置请求参数
# ===============================================================

payload = {
    # 【model】(string, 必填) 模型 ID，大小写敏感，固定填写 "magi-2"。
    "model": "magi-2",

    # 【content】(object[], 必填) 输入内容数组，总条目 1-21 条。
    # 首尾帧（F2F）模式：需同时提供 1 张 role="first_frame" 和 1 张 role="last_frame"，可搭配最多 1 条 text。
    "content": [
        {
            # 【type】(string, 必填) 内容类型，文本项固定填写 "text"。
            "type": "text",

            # 【text】(string, 可选，写文本项时必填) 描述首帧到尾帧的过渡运动，不超过 15000 字符。
            "text": "画面从起始场景自然平滑过渡到结尾场景，运镜流畅连贯",
        },
        {
            # 【type】(string, 必填) 内容类型，图片项固定填写 "image_url"。
            "type": "image_url",

            # 【image_url】(object, 必填) 首帧图片。
            # 【image_url.url】(string, 必填) 图片公网直链或完整的图片 Data URI。
            "image_url": {"url": first_frame_source},

            # 【role】(string, 必填) 首帧固定填写 "first_frame"。
            "role": "first_frame",
        },
        {
            # 【type】(string, 必填) 内容类型，图片项固定填写 "image_url"。
            "type": "image_url",

            # 【image_url】(object, 必填) 尾帧图片。
            # 【image_url.url】(string, 必填) 图片公网直链或完整的图片 Data URI。
            "image_url": {"url": last_frame_source},

            # 【role】(string, 必填) 尾帧固定填写 "last_frame"。
            "role": "last_frame",
        },
    ],

    # 【ratio】(string, 必填) 输出视频画面比例。
    # 首尾帧模式支持："16:9"、"9:16"、"1:1"、"4:3"、"3:4"（不支持 "21:9"）。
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

## 提交返回示例

```json
{
  "id": "task_YsLG42igbtjoevi1u6CyJvQefBtOyuga"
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

task_id = "task_YsLG42igbtjoevi1u6CyJvQefBtOyuga"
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
    "video_url": "https://api.machgen.ai/api/v0/assets/b95fb085-ea28-4c0c-902b-3fb3e84c073c?token=EXAMPLE_SIGNATURE"
  },
  "created_at": 1797223541,
  "duration": 4,
  "generate_audio": true,
  "id": "task_YsLG42igbtjoevi1u6CyJvQefBtOyuga",
  "model": "magi-2",
  "ratio": "16:9",
  "resolution": "1080p",
  "seed": 3339239287,
  "service_tier": "default",
  "status": "succeeded",
  "updated_at": 1797223681
}
```

<p align="center">
  <small>© 2026 DMXAPI magi-2 首尾帧生视频</small>
</p>
