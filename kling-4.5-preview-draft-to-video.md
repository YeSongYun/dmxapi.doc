# Kling 4.5 Preview 样片生正片 API 使用文档

用已生成的 480p 样片创建一条 1080p 正片任务。正片沿用样片的内容、画幅和计费时长，提交时只需填写 `draft_id`。服务会异步生成正片，并返回一个新的任务编号。

:::warning 先生成一条 480p 样片
使用同一账号调用[文生视频](/kling-4.5-preview-text-to-video)、[首帧图生视频](/kling-4.5-preview-first-frame-to-video)或[首尾帧图生视频](/kling-4.5-preview-first-last-frame-to-video)，将 `settings.resolution` 设为 `"480p"`。查询到 `succeeded` 后，复制 `data[0].outputs[0].id` 作为 `draft_id`。样片成功后 14 天内可用于生成正片，具体截止时间见 `expires_at`（Unix 毫秒时间戳）。
:::

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| 提交样片生正片任务 | POST | `https://www.dmxapi.cn/draft-to-video/kling-4.5-preview` |
| 查询单个任务 | GET | `https://www.dmxapi.cn/tasks` |

:::warning 妥善保管 API Key
在提交和查询脚本顶部填写自己的 DMXAPI 密钥。不要将密钥、带签名的下载地址或原始结果文件公开分享。
:::

:::warning 异步任务，请妥善保存任务 ID
提交成功后，保存响应中的 `data.id`，并填入查询脚本的 `task_id`。查询参数 `task_ids` 每次只接收一个网关任务编号。若等待超时，请继续查询原任务，重复提交会创建新的计费任务。
:::

## 模型名称

- `kling-4.5-preview`

## 样片生正片示例代码

将下面两段 Python 代码分别保存为提交脚本和查询脚本。运行前执行 `python -m pip install requests` 安装依赖。

把自己的样片编号填入 `payload["draft_id"]`。请勿传入 `prompt`、`contents`、`duration`、`aspect_ratio` 或 `prompt_mode`。同一份样片可以多次生成正片，每次提交都会单独计费。

| 用途 | 应填写的编号 |
| --- | --- |
| 查询原样片 | 样片提交响应的 `data.id` |
| 发起正片生成 | 样片查询结果中对应视频的 `outputs[].id` |
| 查询新正片 | 本次正片提交响应的 `data.id` |

```python
import json
import re
from pathlib import Path

import requests

# ===============================================================
# API 配置
# 步骤 1  配置 Kling 4.5 Preview 样片生正片接口
# ===============================================================
url = "https://www.dmxapi.cn/draft-to-video/kling-4.5-preview"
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
# 步骤 3  配置样片生正片参数
# ===============================================================
payload = {
    # 【model】(string，可选) 网关路径已指定 kling-4.5-preview。传入时必须与路径一致。
    # "model": "kling-4.5-preview",
    # 【draft_id】(string，必填) 填写本人 480p 样片成功后查询结果中的 data[0].outputs[0].id。
    # 样片成功后 14 天内可用，截止时间以 outputs[0].expires_at 的 Unix 毫秒时间戳为准。
    # 转正片沿用原样片的时长和画幅，每次提交均独立计费。请勿填写提交时的 data.id。
    "draft_id": "请填写样片编号",
    # 【settings】(object，可选) 正片输出设置。无需重复传入素材、提示词、时长、画幅或提示词模式。
    # "settings": {
    #     # 【resolution】(string，可选) 仅支持 1080p，默认 1080p。
    #     "resolution": "1080p",
    # },
    # 【options】(object，可选) 回调、自定义任务编号和水印设置。
    # "options": {
    #     # 【callback_url】(string，可选) 任务状态变更时由上游通知的 HTTP(S) 地址，仅填写可信地址。
    #     "callback_url": "https://example.org/callback",
    #     # 【external_task_id】(string，可选) 自定义编号，需保证唯一。网关查询请使用提交响应的 data.id。
    #     "external_task_id": "demo_45_4",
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
    if not request_body["draft_id"].startswith("draft_"):
        raise ValueError("请将 draft_id 替换为 480p 样片查询结果中的 outputs[0].id")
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
    "create_time": 1797914257424,
    "id": "task_XYIzpUWISrWrrketLmTp1D6liPMpU4D0",
    "status": "submitted",
    "update_time": 1797914257424
  },
  "message": "SUCCEED",
  "request_id": "7c4ea32d-cd5a-4384-b80a-dfcca111f426"
}
```

## 获取生成视频示例代码

把正片提交响应中的 `data.id` 填入下方脚本。脚本每 12 秒查询一次，遇到 `submitted` 或 `processing` 继续等待。任务结束后保存 `result.json`，成功时从 `data[0].outputs[].url` 下载视频，并在有 `watermark_url` 时一并下载水印版。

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
      "create_time": 1797914257424,
      "id": "task_XYIzpUWISrWrrketLmTp1D6liPMpU4D0",
      "outputs": [
        {
          "duration": "3.041",
          "id": "964199058615571221",
          "type": "video",
          "url": "https://media.example.com/kling/final.mp4"
        }
      ],
      "status": "succeeded",
      "update_time": 1797914288662,
      "usage": {
        "output_duration": "3"
      }
    }
  ],
  "message": "SUCCEED",
  "request_id": "d0c4c238-8b1a-43d2-84fa-51b119775151"
}
```

本例沿用了样片的 3 秒计费时长。输出规格为 `1080p`，这次下载的 MP4 实测为 **1888×1072**。如果下游要求固定像素尺寸，请在下载后检查视频流的宽和高。

<p align="center">
  <small>© 2026 DMXAPI Kling 4.5 Preview 样片生正片</small>
</p>
