# happywan-prime 参考生视频 API 使用文档

全能参考视频生成模型（优速版，任务完成速度更快） `happywan-prime` 的全模态参考生视频接口，最多支持 **70 个参考输入**（50 张图片 + 10 段视频 + 10 段音频自由组合）。在提示词中按同类素材顺序用“图1”“视频1”“音频1”精准指代主体、动作、场景与声音，采用异步任务模式输出 480P / 720P / 1080P、最长 45 秒视频。

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| 提交任务 | POST | `https://www.dmxapi.cn/api/v1/services/aigc/video-generation/video-synthesis` |
| 查询任务结果 | GET | `https://www.dmxapi.cn/api/v1/tasks/{task_id}` |

:::warning
请妥善保管您的 API Key！严禁将密钥泄露给他人、硬编码到代码中或提交到公开的代码仓库。运行示例代码前，请先将占位密钥替换为您的真实 DMXAPI 密钥。
:::

:::warning 异步任务，请妥善保存任务 ID
本接口为**异步任务**：提交成功后不会直接返回视频，仅返回网关任务 ID（`output.task_id`）。`task_id` 与生成结果下载链接有效期均为 **24 小时**，请立即保存 `task_id` 并通过下方轮询脚本查询与转存产物；一旦丢失任务 ID 将无法找回结果。
:::

## 模型名称

- `happywan-prime`

## 参考生视频 示例代码

```python
import base64
import binascii
import json
import os

import requests

# ===============================================================
# 步骤1: 配置 API 连接信息
# ===============================================================

url = "https://www.dmxapi.cn/api/v1/services/aigc/video-generation/video-synthesis"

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
# 步骤3: 配置多模态参考素材来源
# ===============================================================

# 参考图片（支持公网 URL / 本地图片路径；最多 50 张，单边 [240, 8000] px，长宽比 <= 8:1，单张 <= 30 MB）
ref_image_1 = "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260408/sjuytr/wan-r2v-object-girl.jpg"

# 参考视频（仅支持公网 HTTP(S) URL，不支持 Base64）
# 视频使用 MP4 或 MOV 容器，编码为 H.264 或 H.265。
# 如带音轨，MP4 支持 AAC、MP3，MOV 还支持 PCM。
# 每段 2~45 秒，最多 10 段，总时长不超过 45 秒，每段不超过 200 MB。
# 帧率为 24~60 fps，宽和高均为 240~4096 像素，长边最多为短边的 8 倍（8:1）。
ref_video_1 = "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/qigswt/wan-r2v-role2.mp4"

# 参考音频（可选；支持公网 URL / 本地 wav 或 mp3 文件）
# 限制: wav/mp3，最多 10 段，单段 [2, 45] 秒且总时长 <= 45 秒，单文件 <= 15 MB
# ref_audio_1 = "https://example.com/reference.mp3"

# ===============================================================
# 步骤4: 配置请求参数
# ===============================================================

payload = {
    # 【model】(string, 必填) 模型名称，本页对应 happywan-prime（优速版）
    "model": "happywan-prime",

    # 【input】(object, 必填) 输入的基本信息
    # 同类素材按数组顺序分别计数，prompt 中可用 "图1"、"视频1"、"音频1" 指代对应素材
    "input": {
        # 【prompt】(string, 可选) 文本提示词，不超过 25000 个字符
        # 无需提示词时请删除整行 prompt，传入空字符串或纯空格会校验失败。
        "prompt": "视频1在阳光温暖的房间里弹奏吉他，图1微笑着从旁边走过并轻轻点头打招呼，电影级自然光。",

        # 【media】(object[], 必填) 参考生成至少传入 1 个素材，最多 50 张图片、10 段视频和 10 段音频
        # reference_image / reference_video / reference_audio 可自由组合，但不可与 first_frame / last_frame 混用
        "media": [
            {
                # 【type】(string, 必填) 第 1 个 reference_image 对应 prompt 中的 "图1"
                "type": "reference_image",
                # 【url】(string, 必填) 图像 URL 或 Base64 Data URI
                "url": ref_image_1,
            },
            {
                # 【type】(string, 必填) 第 1 个 reference_video 对应 prompt 中的 "视频1"
                "type": "reference_video",
                # 【url】(string, 必填) 视频公网 URL（不支持 Base64）
                "url": ref_video_1,
            },
            # 如需参考音频，请同时取消上方 ref_audio_1 和下方音频对象的注释，并填写实际音频地址或文件路径。
            # {
            #     "type": "reference_audio",
            #     "url": ref_audio_1,
            # },
        ],
    },

    # 【parameters】(object, 可选) 视频处理参数
    "parameters": {
        # 【reference_task_type】(string, 可选，默认值 "auto") 视频生成的任务类型
        # 本页使用 "reference" 指定参考生成，也可用 "auto" 让模型根据提示词和素材判断。
        "reference_task_type": "reference",

        # 【resolution】(string, 可选，默认值 "1080P") 生成视频的分辨率档位
        # 可选值: "480P" / "720P" / "1080P"
        # 各宽高比对应像素值:
        #   - 480P : 16:9 854x480、4:3 752x560、1:1 640x640、3:4 560x752、9:16 480x854、21:9 992x432
        #   - 720P : 16:9 1280x720、4:3 1112x834、1:1 960x960、3:4 834x1112、9:16 720x1280、21:9 1470x630
        #   - 1080P: 16:9 1920x1080、4:3 1664x1248、1:1 1440x1440、3:4 1248x1664、9:16 1080x1920、21:9 2206x946
        # 输入与输出视频单价均按输出视频分辨率确定
        "resolution": "480P",

        # 【ratio】(string, 可选，默认值 "adaptive") 生成视频的宽高比
        # 可选值: "adaptive"（自动适配，可能输出非固定比例像素）/ "21:9" / "16:9" / "4:3" / "1:1" / "3:4" / "9:16"
        "ratio": "adaptive",

        # 【duration】(integer, 可选，默认值 -1) 生成视频的时长，单位: 秒
        # 可填 -1（智能时长）或 2~45 的整数。DMXAPI 按指定秒数预扣输出费用，省略或填 -1 时按 45 秒预扣。
        # 含 reference_video 时，DMXAPI 另按 45 秒预扣输入费用。完成后按实际输入、输出视频时长分别结算。
        "duration": 3,

        # 【audio】(boolean, 可选，默认值 True) 输出视频是否包含音频
        # True: 输出视频包含声音 / False: 输出视频不包含音轨（开关声音价格相同）
        "audio": True,

        # 【return_last_frame】(boolean, 可选，默认值 False) 是否返回生成视频的尾帧图像
        # True: 任务成功后额外返回 JPEG 格式尾帧 URL，宽高与生成视频一致，无水印
        # False: 不返回尾帧图像
        "return_last_frame": False,

        # 【output_format】(string, 可选，默认值 "mp4") 输出视频的容器格式
        # 可选值: "mp4"（H.264 编码，兼容性好）/ "mov"（QuickTime ProRes 编码，文件体积较大）
        "output_format": "mp4",

        # 【watermark】(boolean, 可选，默认值 False) 是否添加水印标识
        # True: 添加水印 / False: 不添加水印
        "watermark": False,
    },
}

# 媒体校验与本地文件转 Data URI 辅助逻辑（无需修改）
_MEDIA_RULES = {
    "reference_image": {
        "allow_url": True,
        "allow_data_uri": True,
        "allow_local_file": True,
        "max_bytes": 30 * 1024 * 1024,
        "file_formats": {
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".png": "image/png",
            ".bmp": "image/bmp",
            ".webp": "image/webp",
            ".heic": "image/heic",
            ".heif": "image/heif",
            ".tif": "image/tiff",
            ".tiff": "image/tiff",
            ".gif": "image/gif",
        },
        "data_types": {
            "image/jpeg",
            "image/jpg",
            "image/png",
            "image/bmp",
            "image/webp",
            "image/heic",
            "image/heif",
            "image/tiff",
            "image/gif",
        },
    },
    "reference_video": {
        "allow_url": True,
        "allow_data_uri": False,
        "allow_local_file": False,
        "max_bytes": 200 * 1024 * 1024,
        "file_formats": {},
        "data_types": set(),
    },
    "reference_audio": {
        "allow_url": True,
        "allow_data_uri": True,
        "allow_local_file": True,
        "max_bytes": 15 * 1024 * 1024,
        "file_formats": {
            ".mp3": "audio/mp3",
            ".wav": "audio/wav",
        },
        "data_types": {
            "audio/mp3",
            "audio/mpeg",
            "audio/wav",
            "audio/x-wav",
            "audio/wave",
        },
    },
}


def _resolve_media(value: str, rule: dict, field: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{field} 必须是非空字符串")
    source = value.strip()
    if source.lower().startswith(("http://", "https://")) and rule["allow_url"]:
        return source
    if source.lower().startswith("data:"):
        if not rule["allow_data_uri"]:
            raise ValueError(f"{field} 不支持 Base64 Data URI，请传入公网 HTTP(S) URL")
        header, sep, encoded = source.partition(",")
        mime = header[5:].split(";", 1)[0].strip().lower()
        if not sep or not header.lower().endswith(";base64") or mime not in rule["data_types"]:
            raise ValueError(f"{field} 的 Data URI MIME 不受支持: {mime}")
        try:
            raw = base64.b64decode("".join(encoded.split()), validate=True)
        except (binascii.Error, ValueError) as exc:
            raise ValueError(f"{field} 的 Base64 内容无效") from exc
        if len(raw) == 0 or len(raw) > rule["max_bytes"]:
            raise ValueError(f"{field} 大小超出限制")
        return source
    if os.path.isfile(source):
        if not rule["allow_local_file"]:
            raise ValueError(f"{field} 不支持本地文件 Base64 上传，请改传公网 HTTP(S) URL")
        ext = os.path.splitext(source)[1].lower()
        if ext not in rule["file_formats"]:
            raise ValueError(f"{field} 不支持的文件扩展名: {ext}")
        with open(source, "rb") as f:
            raw = f.read()
        if len(raw) == 0 or len(raw) > rule["max_bytes"]:
            raise ValueError(f"{field} 文件为空或超出大小限制")
        return f"data:{rule['file_formats'][ext]};base64,{base64.b64encode(raw).decode('ascii')}"
    raise ValueError(f"{field} 不符合媒体输入格式: {source}")

# ===============================================================
# 步骤5: 发送请求并输出结果
# ===============================================================


def main():
    media = payload["input"].get("media")
    if not isinstance(media, list) or not media:
        raise ValueError("参考生成需要在 input.media 中提供至少 1 个参考素材")
    for idx, item in enumerate(media):
        if not isinstance(item, dict) or item.get("type") not in _MEDIA_RULES:
            raise ValueError(f"input.media[{idx}].type 必须为 reference_image、reference_video 或 reference_audio")
        rule = _MEDIA_RULES[item["type"]]
        item["url"] = _resolve_media(item.get("url"), rule, f"input.media[{idx}].url")
    response = requests.post(url, headers=headers, json=payload, timeout=(10, 120))
    print("status:", response.status_code)
    if not response.ok:
        raise SystemExit(f"提交失败 (HTTP {response.status_code}): {response.text[:800]}")
    result = response.json()
    print(json.dumps(result, indent=2, ensure_ascii=False))
    task_id = (result.get("output") or {}).get("task_id", "")
    if task_id:
        print(f"请保存 task_id 用于轮询查询: {task_id}")


if __name__ == "__main__":
    main()
```

## 提交返回示例

```json
{
  "output": {
    "task_id": "task_h2b23JnsiFzJ1FZ5j7r22dkpzYmGK9bN",
    "task_status": "PENDING"
  },
  "request_id": "28ad9a28-7f81-9042-bd6a-ff79b95aeaf4"
}
```

## 获取生成视频 示例代码

```python
import json
import os
import time
from urllib.parse import quote, urlsplit

import requests

# ===============================================================
# 步骤1: 配置 API 连接信息
# ===============================================================

# DMXAPI 任务查询端点
url = "https://www.dmxapi.cn/api/v1/tasks"

# DMXAPI 密钥（需与提交任务时使用同一把密钥）
api_key = "sk-*****************************************"

# 轮询间隔与总超时（单位: 秒），视频生成通常需数分钟，建议间隔 15 秒
poll_interval = 15
wait_timeout = 900

# 产物保存目录
output_dir = "outputs"

# ===============================================================
# 步骤2: 配置请求头
# ===============================================================

headers = {
    "Authorization": f"Bearer {api_key}",
    "Accept": "application/json",
}

# ===============================================================
# 步骤3: 填写提交响应中的 output.task_id
# ===============================================================

task_id = "task_h2b23JnsiFzJ1FZ5j7r22dkpzYmGK9bN"

# ===============================================================
# 步骤4: 轮询任务状态并自动下载产物
# ===============================================================

MIME_EXT = {
    "video/mp4": ".mp4",
    "video/quicktime": ".mov",
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}


def _retry_delay(response, default_delay: float) -> float:
    raw = (response.headers.get("Retry-After") or "").strip()
    try:
        return max(1.0, float(raw))
    except ValueError:
        return float(default_delay)


def _is_signed_url(raw_url: str) -> bool:
    query = urlsplit(raw_url).query.lower()
    return any(
        key in query
        for key in ("access=", "signature=", "x-oss-signature=", "x-amz-signature=", "x-tos-signature=", "sig=")
    )


def _is_trusted_dmxapi_origin(raw_url: str) -> bool:
    try:
        target = urlsplit(raw_url)
        trusted = urlsplit(url)
        if target.scheme.lower() != "https" or trusted.scheme.lower() != "https":
            return False
        target_host = (target.hostname or "").lower()
        trusted_host = (trusted.hostname or "").lower()
        return bool(target_host) and target_host == trusted_host and (target.port or 443) == (trusted.port or 443)
    except ValueError:
        return False


def _download_file(session: requests.Session, download_url: str, target_base: str, default_ext: str) -> str:
    # 仅向同源 HTTPS 的可信 DMXAPI 未签名地址携带 Authorization，避免向第三方主机泄露密钥
    attach_auth = _is_trusted_dmxapi_origin(download_url) and not _is_signed_url(download_url)
    req_headers = {"Authorization": f"Bearer {api_key}"} if attach_auth else {}
    with session.get(download_url, headers=req_headers, stream=True, timeout=(15, 300)) as resp:
        if resp.status_code != 200:
            raise RuntimeError(f"下载失败 (HTTP {resp.status_code}): {resp.text[:300]}")
        content_type = (resp.headers.get("Content-Type") or "").split(";", 1)[0].strip().lower()
        if content_type in ("text/html", "application/json", "text/plain"):
            raise RuntimeError(f"下载返回了非媒体内容 ({content_type}): {resp.text[:300]}")
        ext = MIME_EXT.get(content_type, "")
        if not ext:
            path_ext = os.path.splitext(urlsplit(download_url).path)[1].lower()
            ext = path_ext if path_ext in (".mp4", ".mov", ".jpg", ".jpeg", ".png", ".webp") else default_ext
        target_path = target_base + ext
        total = 0
        with open(target_path, "wb") as f:
            for chunk in resp.iter_content(chunk_size=1024 * 256):
                if chunk:
                    f.write(chunk)
                    total += len(chunk)
        if total == 0:
            os.remove(target_path)
            raise RuntimeError(f"下载文件为空: {target_path}")
        print(f"saved {target_path} ({total} bytes, {content_type or 'unknown'})")
        return target_path


def main():
    os.makedirs(output_dir, exist_ok=True)
    query_url = f"{url}/{quote(task_id, safe='')}"
    deadline = time.monotonic() + wait_timeout
    consecutive_errors = 0

    with requests.Session() as session:
        while True:
            if time.monotonic() > deadline:
                raise TimeoutError(f"轮询超时（超过 {wait_timeout} 秒），请保留 task_id 稍后重试: {task_id}")
            delay = float(poll_interval)
            try:
                resp = session.get(query_url, headers=headers, timeout=(10, 60))
                if resp.status_code in (429, 500, 502, 503, 504):
                    delay = _retry_delay(resp, poll_interval)
                    resp.raise_for_status()
                if not resp.ok:
                    raise SystemExit(f"查询失败 (HTTP {resp.status_code}): {resp.text[:500]}")
                result = resp.json()
            except (requests.RequestException, ValueError) as exc:
                consecutive_errors += 1
                if consecutive_errors >= 5:
                    raise SystemExit(f"查询连续失败 {consecutive_errors} 次 (task_id={task_id}): {exc}") from exc
                print(f"临时查询异常 ({consecutive_errors}/5): {exc}，{delay:.0f}s 后重试...")
                time.sleep(delay)
                continue

            consecutive_errors = 0
            output = result.get("output") or {}
            returned_id = output.get("task_id", "")
            if returned_id and returned_id != task_id:
                raise ValueError(f"返回 task_id ({returned_id}) 与请求 ({task_id}) 不一致")

            status = (output.get("task_status") or "").upper()
            print(f"task_id={task_id} status={status}")
            if status in ("PENDING", "RUNNING"):
                time.sleep(poll_interval)
                continue

            result_path = os.path.join(output_dir, f"{task_id}_result.json")
            with open(result_path, "w", encoding="utf-8") as f:
                json.dump(result, f, indent=2, ensure_ascii=False)
            print(json.dumps(result, indent=2, ensure_ascii=False))
            print(f"saved {result_path}")

            if status != "SUCCEEDED":
                code = output.get("code") or result.get("code") or ""
                message = output.get("message") or result.get("message") or "任务未成功"
                raise SystemExit(f"任务未成功 (status={status}, code={code}): {message}")

            output_fmt = (output.get("output_format") or (result.get("usage") or {}).get("output_format") or "mp4").lower()
            default_video_ext = ".mov" if output_fmt == "mov" else ".mp4"
            video_url = output.get("video_url") or ""
            last_frame_url = output.get("last_frame_url") or ""

            if video_url:
                _download_file(session, video_url, os.path.join(output_dir, f"{task_id}_video"), default_video_ext)
            if last_frame_url:
                _download_file(session, last_frame_url, os.path.join(output_dir, f"{task_id}_last_frame"), ".jpg")
            break


if __name__ == "__main__":
    main()
```

## 查询返回示例

```json
{
  "model": "happywan-prime",
  "output": {
    "end_time": "2026-12-08 01:02:31.364",
    "orig_prompt": "",
    "output_format": "mp4",
    "scheduled_time": "2026-12-08 01:01:13.604",
    "submit_time": "2026-12-08 01:01:13.543",
    "task_id": "task_h2b23JnsiFzJ1FZ5j7r22dkpzYmGK9bN",
    "task_status": "SUCCEEDED",
    "video_url": "https://www.dmxapi.cn/v1/tasks/task_h2b23JnsiFzJ1FZ5j7r22dkpzYmGK9bN/artifacts/video/content?access=EXAMPLE_SIGNATURE"
  },
  "request_id": "a2a632b6-7958-9d43-ba94-f9e67c2030ce",
  "usage": {
    "SR": 480,
    "duration": 8,
    "fps": 24,
    "input_video_duration": 5,
    "output_video_duration": 3,
    "ratio": "415:554",
    "video_count": 1
  }
}
```

<p align="center">
  <small>© 2026 DMXAPI happywan-prime 参考生视频</small>
</p>
