# Kling 4.5 Preview 文生视频 API 使用文档

输入一段提示词，即可生成 3 至 45 秒的视频。文生视频支持指定画面比例，例如用 `16:9` 制作横屏镜头，或用 `9:16` 制作竖屏短片。下面用一只随水漂流的纸船演示如何异步生成 3 秒样片并下载 MP4。

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| 提交文生视频任务 | POST | `https://www.dmxapi.cn/text-to-video/kling-4.5-preview` |
| 查询单个任务 | GET | `https://www.dmxapi.cn/tasks` |

:::warning 妥善保管 API Key
在提交和查询脚本顶部填写自己的 DMXAPI 密钥。不要将密钥、带签名的下载地址或原始结果文件公开分享。
:::

:::warning 异步任务，请妥善保存任务 ID
提交成功后，保存响应中的 `data.id`，并填入查询脚本的 `task_id`。查询参数 `task_ids` 每次只接收一个网关任务编号。若等待超时，请继续查询原任务，重复提交会创建新的计费任务。
:::

## 模型名称

- `kling-4.5-preview`

## 文生视频示例代码

将下面两段 Python 代码分别保存为提交脚本和查询脚本。运行前执行 `python -m pip install requests` 安装依赖。

先用 `settings.resolution = "480p"` 确认镜头效果。要直接生成正片，把它改成 `"1080p"`。只有 `settings.resolution` 能指定输出规格。

通过 `settings.aspect_ratio` 指定比例时，参数优先于提示词。默认值 `adaptive` 会先识别提示词中的比例，未识别到时使用 `16:9`。

设置 `settings.duration` 时请填 3 至 45 的整数秒。省略时网关按 45 秒预扣，模型先识别提示词中的时长，未识别到则默认 30 秒。成功后按 `data[0].usage.output_duration` 结算。

```python
import json
import re
from pathlib import Path

import requests

# ===============================================================
# API 配置
# 步骤 1  配置 Kling 4.5 Preview 文生视频接口
# ===============================================================
url = "https://www.dmxapi.cn/text-to-video/kling-4.5-preview"
api_key = "sk-*****************************************"
output_dir = Path(__file__).resolve().parent / "视频结果"

# ===============================================================
# 请求头
# 步骤 2  配置认证信息
# ===============================================================
headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# ===============================================================
# 请求参数
# 步骤 3  配置文生视频参数
# ===============================================================
payload = {
    # 【model】(string，可选) 网关路径已指定 kling-4.5-preview。传入时必须与路径一致。
    # "model": "kling-4.5-preview",
    # 【prompt】(string，必填) 描述主体、环境、动作和镜头，可以同时写入正向与负向要求。
    # 英文最多 52000 个字符，非英文最多 22000 个字符。混合输入时，英文字符数/52000 + 非英文字符数/22000 ≤ 1。
    "prompt": "清晨，一只暖黄色的折纸小船从画面左侧顺流漂向右侧，涟漪沿船身轻轻散开。河面倒映着青绿色的树影，侧逆光，近景固定机位，保持纸船在画面内。",
    # 【settings】(object，可选) 视频输出规格。
    "settings": {
        # 【resolution】(string，可选) 480p 为样片，1080p 为正片。默认 1080p，提示词中的分辨率描述不改变此设置。
        "resolution": "480p",
        # 【duration】(int，可选) 3 至 45 秒的整数。填写后优先于提示词，省略时从提示词识别，未识别到则默认 30 秒。
        # 省略时网关按 45 秒预扣，最终按查询结果中的 usage.output_duration 结算。
        "duration": 3,
        # 【aspect_ratio】(string，可选) 支持 21:9、16:9、4:3、1:1、3:4、9:16、adaptive。
        # 默认 adaptive，优先识别提示词指定的比例，未识别到时采用 16:9。图生视频不传此字段。
        "aspect_ratio": "16:9",
        # 【prompt_mode】(string，可选) director 为默认导演模式。
        # "prompt_mode": "director",
    },
    # 【options】(object，可选) 回调、自定义任务编号和水印设置。
    # "options": {
    #     # 【callback_url】(string，可选) 任务状态变更时由上游通知的 HTTP(S) 地址，仅填写可信地址。
    #     "callback_url": "https://example.org/callback",
    #     # 【external_task_id】(string，可选) 自定义编号，需保证唯一。网关查询请使用提交响应的 data.id。
    #     "external_task_id": "demo_45_1",
    #     # 【watermark_info】(object，可选) 设置是否额外生成带水印版本。
    #     "watermark_info": {
    #         # 【enabled】(boolean，可选) True 为同时生成带水印版本，默认 False。
    #         "enabled": False,
    #     },
    # },
}

# ===============================================================
# 步骤 4  提交一次任务，保存网关任务编号
# ===============================================================

def main():
    if "*" in api_key:
        raise ValueError("请先在 API 配置区填写DMXAPI 密钥")
    request_body = payload
    response = requests.post(url, headers=headers, json=request_body, timeout=(15, 180), allow_redirects=False)
    print("status:", response.status_code)
    response.raise_for_status()
    result = response.json()
    print(json.dumps(result, ensure_ascii=False, indent=2))
    if result.get("code") not in (0, "0"):
        raise RuntimeError(result.get("message") or "任务提交失败")
    task_id = result["data"]["id"]
    if not re.fullmatch(r"task_[A-Za-z0-9]+", task_id):
        raise ValueError("提交响应缺少有效的网关任务编号")
    folder = output_dir / task_id
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / "submit.json"
    path.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print("saved", path)
    print("task_id:", task_id)


if __name__ == "__main__":
    main()
```

## 提交返回示例

`submitted` 表示任务已受理。脚本将响应保存到 `视频结果/<任务编号>/submit.json`。

```json
{
  "code": 0,
  "data": {
    "create_time": 1797914132954,
    "id": "task_UJI8jyna6wtlu3D6X7epDQyTYR89b76x",
    "status": "submitted",
    "update_time": 1797914132954
  },
  "message": "SUCCEED",
  "request_id": "604c493c-ff7c-484f-a20d-58191e74c099"
}
```

## 获取生成视频示例代码

把提交响应中的 `data.id` 填入下方脚本。脚本每 12 秒查询一次，遇到 `submitted` 或 `processing` 继续等待。任务结束后保存 `result.json`，成功时从 `data[0].outputs[].url` 下载视频，并在有 `watermark_url` 时一并下载水印版。

下载请求直接访问视频链接，无需附带 DMXAPI 密钥。生成文件保留 30 天，请及时保存到本地。

```python
import json
import re
import time
from pathlib import Path
from urllib.parse import urlsplit

import requests

# ===============================================================
# API 配置
# 步骤 1  配置 Kling 4.5 Preview 视频查询和下载
# ===============================================================
url = "https://www.dmxapi.cn/tasks"
api_key = "sk-*****************************************"
task_id = "请填写提交返回的网关任务编号"
output_dir = Path(__file__).resolve().parent / "视频结果"
poll_interval = 12
wait_timeout = 3600

# ===============================================================
# 请求头
# 步骤 2  仅在查询网关时使用密钥
# ===============================================================
headers = {
    "Authorization": f"Bearer {api_key}",
    "Accept": "application/json",
}

# ===============================================================
# 请求参数
# 步骤 3  配置查询条件
# ===============================================================
params = {
    # 【task_ids】(string，必填) 填入本次提交响应 data.id，单次只查询一个网关任务。请勿填写样片编号。
    "task_ids": task_id,
}

# ===============================================================
# 步骤 4  等待任务完成，保存终态响应并下载视频
# ===============================================================

def _download(link, file):
    parsed = urlsplit(link)
    if parsed.scheme not in ("http", "https") or not parsed.hostname or parsed.username or parsed.password:
        raise ValueError("视频下载地址无效")
    part = file.with_suffix(".part")
    try:
        # 上游下载链接不附带 DMXAPI 密钥。先验证响应和 MP4 文件头，再保存为视频。
        with requests.get(link, stream=True, timeout=(15, 180)) as response:
            print("status:", response.status_code)
            response.raise_for_status()
            mime = response.headers.get("Content-Type", "").split(";")[0].lower().strip()
            if response.status_code != 200 or not (mime.startswith("video/") or mime in ("application/octet-stream", "binary/octet-stream")):
                raise ValueError(f"下载响应不是有效视频，Content-Type 为 {mime}")
            with part.open("wb") as out:
                for chunk in response.iter_content(256 * 1024):
                    if chunk:
                        out.write(chunk)
            size = part.stat().st_size
            if "Content-Length" in response.headers and not response.headers.get("Content-Encoding"):
                if size != int(response.headers["Content-Length"]):
                    raise ValueError("视频下载不完整，请重新运行查询脚本")
            with part.open("rb") as f:
                if size < 16 or f.read(12)[4:8] != b"ftyp":
                    raise ValueError("文件为空或缺少 MP4 文件头")
            part.replace(file)
            print("saved", file, mime, size, "bytes")
    except requests.RequestException as exc:
        raise RuntimeError(f"视频下载失败，{type(exc).__name__}，可用原任务编号再次下载") from None
    finally:
        part.unlink(missing_ok=True)


def main():
    if "*" in api_key or not re.fullmatch(r"task_[A-Za-z0-9]+", task_id):
        raise ValueError("请先在 API 配置区填写密钥和网关任务编号")
    folder = output_dir / task_id
    folder.mkdir(parents=True, exist_ok=True)
    deadline = time.monotonic() + wait_timeout
    while time.monotonic() < deadline:
        try:
            response = requests.get(url, headers=headers, params=params, timeout=(10, 60), allow_redirects=False)
        except requests.RequestException as exc:
            print("查询连接异常，稍后重试", type(exc).__name__)
            time.sleep(poll_interval)
            continue
        print("status:", response.status_code)
        if response.status_code in (429, 500, 502, 503, 504):
            time.sleep(poll_interval)
            continue
        response.raise_for_status()
        result = response.json()
        if result.get("code") not in (0, "0"):
            raise RuntimeError(result.get("message") or "任务查询失败")
        task = next((row for row in result.get("data", []) if row.get("id") == task_id), None)
        if task is None:
            raise ValueError("查询结果未包含本次请求的任务编号")
        status = task.get("status")
        print("task:", task_id, status)
        if status in ("submitted", "processing", "queued"):
            time.sleep(poll_interval)
            continue
        if status not in ("succeeded", "failed", "cancelled", "canceled", "expired", "timed_out"):
            raise RuntimeError(f"未识别的状态 {status}，请保留原任务编号以便复查")
        path = folder / "result.json"
        path.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
        print("saved", path)
        print(json.dumps(result, ensure_ascii=False, indent=2))
        if status != "succeeded":
            raise RuntimeError(task.get("message") or "视频生成失败")
        videos = [item for item in task.get("outputs", []) if item.get("type") == "video" and item.get("url")]
        if not videos:
            raise ValueError("任务已完成但缺少视频下载地址")
        for index, item in enumerate(videos, 1):
            _download(item["url"], folder / f"video_{index:02d}.mp4")
            if item.get("watermark_url"):
                _download(item["watermark_url"], folder / f"video_{index:02d}_watermark.mp4")
            if item.get("expires_at") and item.get("id"):
                print("draft_id:", item["id"])
        return
    raise TimeoutError(f"等待超时，请用原任务编号 {task_id} 继续查询，不要重复提交")


if __name__ == "__main__":
    main()
```

## 查询返回示例

以下结果与上面的提交响应来自同一任务。下载链接已脱敏，请用自己的查询结果下载视频。

```json
{
  "code": 0,
  "data": [
    {
      "create_time": 1797914132954,
      "id": "task_UJI8jyna6wtlu3D6X7epDQyTYR89b76x",
      "outputs": [
        {
          "duration": "3.041",
          "expires_at": 1799123817557,
          "id": "draft_task_UJI8jyna6wtlu3D6X7epDQyTYR89b76x_0",
          "type": "video",
          "url": "https://media.example.com/kling/text.mp4"
        }
      ],
      "status": "succeeded",
      "update_time": 1797914217557,
      "usage": {
        "output_duration": "3"
      }
    }
  ],
  "message": "SUCCEED",
  "request_id": "34143526-407c-469c-9cda-8e8752ff1470"
}
```

本例的 MP4 为 848×480，`outputs[0].duration` 为 `"3.041"` 秒，计费采用 `usage.output_duration` 的 `"3"` 秒。若要用这段样片[样片生正片](/kling-4.5-preview-draft-to-video)，请保存 `outputs[0].id`。成功后 14 天内可用，截止时间见 `expires_at`（Unix 毫秒时间戳）。

<p align="center">
  <small>© 2026 DMXAPI Kling 4.5 Preview 文生视频</small>
</p>
