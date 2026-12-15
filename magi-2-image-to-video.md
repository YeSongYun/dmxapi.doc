# magi-2 图生视频 API 使用文档

使用 `magi-2` 生成 4–30 秒的 1080p 视频。单图可用作首帧，也可用 1–10 张图片作为参考。需要组合视频或音频时，请查看 [参考生视频](/magi-2-reference-to-video)。需要指定起始和结束画面时，请查看 [首尾帧生视频](/magi-2-first-last-frame-to-video)。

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

## 图生视频 示例代码

```python
import base64
import json
from pathlib import Path

import requests

# ===============================================================
# 步骤1: 配置 API 连接信息
# ===============================================================

# 通过 POST 向 DMXAPI 网关提交 magi-2 图生视频任务（支持传入 1-10 张图片）。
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
# 步骤3: 配置请求参数
# ===============================================================

payload = {
    # 【model】(string, 必填) 填写已开通的模型 "magi-2"。
    "model": "magi-2",

    # 【content】(array, 必填) 包含 1–21 项，每项只传一种内容。
    # 公网直链需免鉴权。使用本地文件或 Data URI 时，渠道需支持 Base64。
    # 参考模式可使用 1–10 张图片和最多一条提示词。所有图片项均填写 role="reference_image"。
    # 单图作为首帧时，只保留一条图片项，role 填 "first_frame" 或省略。
    "content": [
        {
            # 【type】(string, 必填) 文本项填 "text"。省略提示词时移除整个文本项。
            "type": "text",

            # 【text】(string, 文本项必填) 提示词须包含非空白字符，最多 15,000 个 Unicode 码点。
            "text": "参考第一张图片中的女生走进第二张图片的场景中，面带微笑自然环顾四周，光影柔和，镜头缓慢推进",
        },
        {
            # 【type】(string, 必填) 参考图 1。
            "type": "image_url",
            # 【image_url】(object, 图片项必填) 对象名与 type 相同。
            "image_url": {
                # 【url】(string, 必填) 使用公网 HTTPS 直链或图片 Base64 Data URI，三行任选一行。
                # JPEG、PNG、WebP、BMP、TIFF、GIF、HEIC 或 HEIF，每张小于 30 MB。
                # 宽、高各 16–10,000 像素，共计最多 1600 万像素，长边最多为短边的 100 倍。
                "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260408/sjuytr/wan-r2v-object-girl.jpg",
                # "url": "./subject.png",  # 脚本读取本地图片并自动转为 Base64
                # "url": "data:image/png;base64,<图片的Base64编码>",
            },
            # 【role】(string, 参考图必填) 参考图填 "reference_image"。
            "role": "reference_image",
        },
        {
            # 【type】(string, 必填) 参考图 2。
            "type": "image_url",
            # 【image_url】(object, 图片项必填) 对象名与 type 相同。
            "image_url": {
                # 【url】(string, 必填) 使用公网 HTTPS 直链或图片 Base64 Data URI，三行任选一行。
                "url": "https://arkdocs.tos-cn-beijing.volces.com/images/video-generation/seepro_first_frame.jpeg",
                # "url": "./scene.png",  # 脚本读取本地图片并自动转为 Base64
                # "url": "data:image/png;base64,<图片的Base64编码>",
            },
            # 【role】(string, 参考图必填) 参考图填 "reference_image"。
            "role": "reference_image",
        },
    ],

    # 【ratio】(string, 必填) 固定比例有 "16:9"、"9:16"、"1:1"、"4:3"、"3:4"、"21:9"。
    # 单图首帧使用 "21:9" 需渠道支持。支持自适应比例的渠道可填 "adaptive"，由模型自动选择宽高比。
    "ratio": "16:9",

    # 【duration】(integer, 必填) 输出时长为 4–30 秒，须填写整数。
    "duration": 4,

    # 【resolution】(string, 可选) 输出分辨率固定为 "1080p"，省略时使用该默认值。
    "resolution": "1080p",

    # 【generate_audio】(boolean, 可选) 控制输出音轨，默认 True。设为 False 时生成无声视频。
    "generate_audio": True,

    # 以下两个开关按渠道开放，按需取消对应行的注释。
    # 【watermark】(boolean, 可选) True 添加显式水印，默认 False。
    # "watermark": True,

    # 【enhance_prompt】(boolean, 可选) True 开启提示词增强，False 关闭。省略时使用模型默认配置。
    # "enhance_prompt": False,

    # 【seed】(integer, 可选) 随机种子。省略或传 -1 时随机，指定时可填 0–4294967295 的整数。
    # "seed": 42,
}

# ===============================================================
# 步骤4: 处理素材（无需修改）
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


image_count = sum(item["type"] == "image_url" for item in payload["content"])
if not 1 <= image_count <= 10:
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

## 提交返回示例

```json
{
  "id": "task_aW20UMt1tUcIIjJFMwmTWMZhjpSeWSMp"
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

# 【task_id】(string, 必填) 复制提交响应中的 id，放入 GET 请求路径。
task_id = "task_aW20UMt1tUcIIjJFMwmTWMZhjpSeWSMp"
poll_interval = 10   # 建议每 10–15 秒查询一次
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
        # queued 表示排队中，running 表示生成中。两种状态都需要继续轮询。
        # succeeded、failed、cancelled、expired 分别表示成功、失败、取消和过期。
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

    # 成功后用 content.video_url 下载成片。结算优先采用返回的 duration，缺失时沿用提交时长。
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

查询结果中的 `id` 与提交响应一致，`model` 为 `magi-2`。帧率、随机种子、音轨开关等附加字段以实际返回为准。

```json
{
  "content": {
    "video_url": "https://api.machgen.ai/api/v0/assets/53824e97-79ae-4141-a09a-bbc97e000b58?token=EXAMPLE_SIGNATURE"
  },
  "created_at": 1797235378,
  "duration": 4,
  "generate_audio": true,
  "id": "task_aW20UMt1tUcIIjJFMwmTWMZhjpSeWSMp",
  "model": "magi-2",
  "ratio": "16:9",
  "resolution": "1080p",
  "seed": 2013747255,
  "service_tier": "default",
  "status": "succeeded",
  "updated_at": 1797235504
}
```

<p align="center">
  <small>© 2026 DMXAPI magi-2 图生视频</small>
</p>
