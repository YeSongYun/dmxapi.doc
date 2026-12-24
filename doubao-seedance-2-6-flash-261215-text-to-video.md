# doubao-seedance-2-6-flash-261215 文生视频 API 使用文档

输入一段提示词，描述主体、动作和镜头，即可生成视频。时长可指定为 4～30 秒，也可由模型选择。Flash 支持 480p、720p 和 1080p。本例生成一段 4 秒的静音视频，并在查询成功后下载视频和尾帧。

## 接口地址

| 接口 | 请求方式 | URL |
|------|---------|-----|
| 提交任务 | POST | `https://www.dmxapi.cn/api/v3/contents/generations/tasks` |
| 获取结果 | GET | `https://www.dmxapi.cn/api/v3/contents/generations/tasks/{task_id}` |

:::warning
请将两段代码中的 `api_key` 替换为自己的 DMXAPI 令牌。请妥善保管令牌，不要随代码一起分享或提交到公开仓库。
:::

:::warning 异步任务，请妥善保存任务 ID
提交成功后，请立即保存响应体中的 `id`。将它填入下方查询代码的 `task_id`，使用同一把 API Key 查询进度。丢失该 ID 将无法通过本接口找回任务，重复提交会创建新的计费任务。
:::

## 模型名称

- `doubao-seedance-2-6-flash-261215`

## 文生视频 示例代码

先用 `pip install requests` 安装依赖。

```python
import json

import requests

# ===============================================================
# 步骤1  API 配置
# ===============================================================

url = "https://www.dmxapi.cn/api/v3/contents/generations/tasks"
api_key = "sk-*****************************************"

# ===============================================================
# 步骤2  配置请求头
# ===============================================================

headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# ===============================================================
# 步骤3  配置请求参数
# ===============================================================

payload = {
    # 【model】(字符串，必填) 本例使用 Seedance 2.6 Flash。
    "model": "doubao-seedance-2-6-flash-261215",

    # 【content】(对象数组，必填) 文生视频只传一条非空文本。
    # 如需联网搜索，请启用下方的 tools。本场景请省略 omni_reference_task_type。
    # 整个 JSON 请求体不得超过 64 MB。
    "content": [
        {
            # 【type】(字符串，必填) 固定为 text。
            "type": "text",
            # 【text】(字符串，必填) 内容不能为空。中文建议不超过 500 字，英文建议不超过 1000 词。
            # 说明主体、环境和运镜。
            # 支持中文、英语、西班牙语、印度尼西亚语、葡萄牙语、日语、马来语、泰语、阿拉伯语、越南语和韩语。
            # 建议用下方请求字段。也可在提示词末尾加 --rs 480p --rt 16:9 --dur 4 --wm false
            # 四项依次对应 resolution、ratio、duration、watermark。DMXAPI 会校验取值，冲突时拒绝提交。
            "text": "安静的湖面上，一只折纸小红船随水波匀速向右漂动，远处是薄雾中的青山。固定低机位，柔和晨光，一镜到底。画面无人，无字。",
        },
    ],

    # 【resolution】(字符串，可选) Flash 输出默认 720p，可选 480p、720p、1080p。本例指定 480p。
    "resolution": "480p",

    # 【ratio】(字符串，可选) 默认 adaptive，模型根据提示词选择宽高比。
    # 如需固定宽高比，可填 16:9、4:3、1:1、3:4、9:16、21:9。
    # 固定宽高比对应的输出尺寸（宽 × 高，像素）
    # ratio        480p         720p         1080p
    # 16:9         854×480      1280×720     1920×1080
    # 4:3          752×560      1112×834     1664×1248
    # 1:1          640×640      960×960      1440×1440
    # 3:4          560×752      834×1112     1248×1664
    # 9:16         480×854      720×1280     1080×1920
    # 21:9         992×432      1470×630     2206×946
    "ratio": "16:9",

    # 【duration】(整数，可选) 默认 -1，模型在 4～30 秒内选择时长。也可填 4～30 的整数，单位秒。
    # 传 -1 时按 30 秒输出预估用量。成功后按计费 Token 数多退少补。
    "duration": 4,

    # 【generate_audio】(布尔值，可选) 默认 True，生成与画面同步的双声道音频。本例填 False，输出静音视频。
    "generate_audio": False,

    # 【watermark】(布尔值，可选) 默认 False，不显示水印。True 时在视频右下角显示“AI 生成”水印。
    "watermark": False,

    # 【return_last_frame】(布尔值，可选) 默认 False，不返回尾帧。设为 True 可获取成片的 JPEG 尾帧。
    # 下载地址在查询结果的 content.last_frame_url 中。
    # 尾帧与成片尺寸相同，水印由 watermark 控制。
    "return_last_frame": True,

    # 【output_format】(字符串，可选) 默认 mp4，可选 mp4 或 mov。
    # mp4 适合通用播放，mov 适合调色、合成等后期处理，部分播放器不兼容。
    "output_format": "mp4",

    # 【execution_expires_after】(整数，可选) 排队和执行共用的时限，默认 172800 秒（48 小时）。
    # 从 created_at 起计时，范围 3600～259200 秒。本例设为 3600 秒，超时后任务终止，状态为 expired。
    # 此参数不影响本地等待时间或下载链接有效期。
    "execution_expires_after": 3600,

    # 【callback_url】(字符串，可选) 填写能接收方舟 POST 通知的公网 HTTP(S) 地址。省略时自行轮询。
    # 状态变化时发送，通知体结构同查询结果，状态包括 queued、running、succeeded、failed、expired。
    # 对 succeeded、failed 通知，方舟在 5 秒内未收到成功响应时会回调三次。请按任务 ID 和状态去重。
    # 回调中的方舟任务 ID 可能与 DMXAPI 的 id 不同。查询请使用 DMXAPI 提交响应中的 id。
    # "callback_url": "https://example.com/seedance/callback",

    # 【tools】(对象数组，可选) DMXAPI 仅对纯文本开放联网搜索。省略或传 [] 表示不启用，最多配置一个工具。
    # 模型按需搜索，可能增加等待时间。启用后 usage.tool_usage.web_search 表示实际搜索次数，0 表示没有搜索。
    # 如需启用，请取消下面整个数组的外层注释。
    # "tools": [
    #     {
    #         # 【type】(字符串，工具项必填) 固定为 web_search，表示联网搜索。
    #         "type": "web_search",
    #     },
    # ],
}

# ===============================================================
# 步骤4  发送请求并输出结果
# ===============================================================

def main():
    if not api_key.strip() or "*" in api_key:
        raise ValueError("请先填写自己的 DMXAPI 令牌")
    # 提交只执行一次，网络超时后先核对任务记录，避免重复生成。
    response = requests.post(url, headers=headers, json=payload, timeout=(10, 120), allow_redirects=False)
    print("status:", response.status_code)
    response.raise_for_status()
    result = response.json()
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
```

## 返回示例

```json
{
  "id": "task_EXAMPLE_flash_text"
}
```

## 获取生成视频 示例代码

以下代码可以单独运行。成功后会在当前目录下创建以任务 ID 命名的文件夹，保存 `result.json`、视频（MP4 或 MOV）和可选的 JPEG 尾帧。若本地等待超时，使用原任务 ID 再次运行查询代码即可。

视频和尾帧链接有效期为 24 小时，每个链接最多下载 100 次。请及时保存文件，并妥善保管包含临时下载链接的查询结果。

```python
import json
import re
import time
from pathlib import Path
from urllib.parse import urlsplit

import requests

# ===============================================================
# 步骤1  API 配置
# ===============================================================

url = "https://www.dmxapi.cn/api/v3/contents/generations/tasks"
api_key = "sk-*****************************************"

# ===============================================================
# 步骤2  配置请求头
# ===============================================================

headers = {"Authorization": f"Bearer {api_key}"}

# ===============================================================
# 步骤3  填写任务 ID 和轮询参数
# ===============================================================

# 【task_id】(字符串，必填) 查询路径参数，填入 DMXAPI 本次提交返回的 id。
task_id = ""
# 【poll_interval】(整数，可选) 本地轮询间隔，单位秒。脚本设为 8 秒，建议 5～10 秒。
poll_interval = 8
# 【wait_timeout】(整数，可选) 本地等待上限，单位秒。脚本设为 1800 秒，停止等待不会取消任务。
wait_timeout = 1800

# ===============================================================
# 步骤4  查询任务状态并下载文件
# ===============================================================

def query():
    deadline = time.monotonic() + wait_timeout
    while time.monotonic() < deadline:
        delay = poll_interval
        try:
            response = requests.get(f"{url}/{task_id}", headers=headers,
                                    timeout=(10, 30), allow_redirects=False)
        except requests.RequestException:
            print("网络暂时不可用，稍后重试")
        else:
            print("status:", response.status_code)
            if response.status_code in (429, 500, 502, 503, 504):
                retry_after = response.headers.get("Retry-After", "")
                if retry_after.isdecimal():
                    delay = max(delay, int(retry_after))
            else:
                response.raise_for_status()
                if response.status_code != 200:
                    raise RuntimeError("查询未返回 HTTP 200，请检查接口地址")
                result = response.json()
                if result.get("id") != task_id:
                    raise RuntimeError("查询返回的任务 ID 不一致")
                status = result.get("status")
                print("task:", task_id, status)
                if status in ("succeeded", "failed", "cancelled", "canceled", "expired"):
                    return result
                if status not in ("queued", "running"):
                    raise RuntimeError(f"未识别的任务状态 {status}，请使用原 ID 核对")
        time.sleep(max(0, min(delay, deadline - time.monotonic())))
    raise TimeoutError(f"本地等待超时，请继续查询 {task_id}，无需重新提交")


def download(link, path):
    if not link or urlsplit(link).scheme != "https" or not urlsplit(link).hostname:
        raise ValueError("未取得有效下载地址，请检查 result.json 的 content 字段")
    # 下载使用完整签名地址，不传 DMXAPI 的 headers。
    temp = path.with_suffix(path.suffix + ".part")
    try:
        with requests.get(link, stream=True, timeout=(10, 120)) as response:
            print("status:", response.status_code)
            response.raise_for_status()
            mime = response.headers.get("Content-Type", "").split(";")[0].lower().strip()
            is_frame = path.suffix == ".jpg"
            expected = "image/jpeg" if is_frame else "video/"
            if response.status_code != 200 or not (mime.startswith(expected) or mime == "application/octet-stream"):
                raise RuntimeError(f"下载响应类型异常 {mime}")
            with temp.open("wb") as file:
                for chunk in response.iter_content(1024 * 1024):
                    file.write(chunk)
        with temp.open("rb") as file:
            head = file.read(12)
        if not (head.startswith(b"\xff\xd8") if is_frame else head[4:8] == b"ftyp"):
            raise RuntimeError("下载内容为空或格式不符，请检查链接有效期")
        temp.replace(path)
        print("saved", path.resolve())
    finally:
        temp.unlink(missing_ok=True)


def main():
    if not api_key.strip() or "*" in api_key or not re.fullmatch(r"task_[A-Za-z0-9_-]+", task_id):
        raise ValueError("请填写自己的 api_key 和提交返回的 task_id")
    # queued 和 running 需要继续查询。拿到终态后，先将完整响应保存到任务目录。
    result = query()
    folder = Path(task_id)
    folder.mkdir(exist_ok=True)
    path = folder / "result.json"
    text = json.dumps(result, ensure_ascii=False, indent=2)
    path.write_text(text, encoding="utf-8")
    print(text)
    print("saved", path.resolve())
    if result["status"] != "succeeded":
        raise RuntimeError(f"任务 {result['status']}，{result.get('error') or '请查看 result.json'}")
    content = result.get("content") or {}
    fmt = result.get("output_format") or "mp4"
    if fmt not in ("mp4", "mov"):
        raise ValueError(f"未知的视频格式 {fmt}")
    download(content.get("video_url"), folder / f"video.{fmt}")
    if content.get("last_frame_url"):
        download(content["last_frame_url"], folder / "last_frame.jpg")


if __name__ == "__main__":
    main()
```

## 返回示例

任务 ID 和下载地址已脱敏。

查询的 `duration` 按成片总帧数除以 24 后向下取整，单位为秒。结算用量见 `usage.completion_tokens`。

```json
{
  "content": {
    "video_url": "https://media.example.com/result/video.mp4",
    "last_frame_url": "https://media.example.com/result/last_frame.jpg"
  },
  "created_at": 1798092635,
  "draft": false,
  "duration": 4,
  "execution_expires_after": 3600,
  "framespersecond": 24,
  "generate_audio": false,
  "id": "task_EXAMPLE_flash_text",
  "model": "doubao-seedance-2-6-flash-261215",
  "output_format": "mp4",
  "priority": 0,
  "ratio": "16:9",
  "resolution": "480p",
  "seed": 16437,
  "service_tier": "default",
  "status": "succeeded",
  "updated_at": 1798092696,
  "usage": {
    "completion_tokens": 38830,
    "total_tokens": 38830
  }
}
```

<p align="center">
  <small>© 2026 DMXAPI doubao-seedance-2-6-flash-261215 文生视频</small>
</p>
