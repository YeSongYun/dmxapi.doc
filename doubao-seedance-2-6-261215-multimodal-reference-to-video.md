# doubao-seedance-2-6-261215 全模态参考生视频 API 使用文档

用图片、视频或音频作为参考，生成一个新镜头。三种素材可以单独使用，也可以组合。本例将 `omni_reference_task_type` 设为 `reference`，参考图片里的纸船造型和视频中的水面运动，生成俯拍镜头。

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

- `doubao-seedance-2-6-261215`

## 全模态参考生视频 示例代码

先用 `pip install requests` 安装依赖。

**在步骤 3 的 `image_sources` 中每行填一张图。** 本地图片、公网直链和素材 ID 可以混用。列表顺序对应提示词里的“图片1”“图片2”。

**只用参考图时**，把 `video_source` 和 `audio_source` 都填成 `""`，再把步骤 4 的提示词改成只描述图片，例如“参考图片1的纸船造型，俯拍小船划过水面”。脚本会跳过空项，无需删除 `content` 中的对象。

```python
import base64
import json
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

headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# ===============================================================
# 步骤3  配置参考图片、视频和音频来源（至少提供一种）
# ===============================================================

# 参考图片（标准版最多 30 张，每行一张，行末保留逗号）
# 使用自己的文件路径、公网直链或方舟素材 ID。无需参考图时写 image_sources = []。
image_sources = [
    # "https://example.com/boat.png",  # 网络图片 URL
    "C:/images/boat.png",              # 本地图片路径，脚本自动编码
    # "asset://<IMAGE_ASSET_ID>",      # 方舟素材 ID
]

# 参考视频（两种方式选一种，不用视频时填 video_source = ""）
video_source = "https://example.com/water.mp4"  # 公网视频直链，请换成自己的地址
# video_source = "asset://<VIDEO_ASSET_ID>"     # 方舟素材 ID

# 参考音频（三种方式选一种，不用音频时填 audio_source = ""）
# audio_source = "https://example.com/waves.wav"  # 公网音频直链
audio_source = "C:/audio/waves.wav"               # 本地 WAV 或 MP3，脚本自动编码
# audio_source = "asset://<AUDIO_ASSET_ID>"       # 方舟素材 ID

# ===============================================================
# 步骤4  配置请求参数
# ===============================================================

payload = {
    # 【model】(字符串，必填) 本例使用 Seedance 2.6 标准版。
    "model": "doubao-seedance-2-6-261215",

    # 【content】(对象数组，必填) 至少保留一项参考素材。图片、视频、音频任选或组合，可附一条非空文本。
    # 标准版最多 30 张图、10 个视频、10 段音频。
    # 参考素材不能与 first_frame、last_frame 混用。
    # 图片和音频编码后，整个 JSON 请求体不得超过 64 MB。大文件建议使用公网直链。
    # 使用素材 ID 时，当前渠道须有权访问该素材。请勿直接上传含真人人脸的图片或视频。
    # 如需人像，请使用方舟预置虚拟人像、已授权真人素材或符合方舟要求的模型原始产物。
    # DMXAPI 仅对纯文本开放联网搜索。
    "content": [
        {
            # 【type】(字符串，文本项必填) 固定为 text。
            "type": "text",
            # 【text】(字符串，文本项必填) 内容不能为空。中文建议不超过 500 字，英文建议不超过 1000 词。
            # 按同类素材在数组中的顺序，用“图片1”“视频1”“音频1”等指明参照对象。
            # 支持中文、英语、西班牙语、印度尼西亚语、葡萄牙语、日语、马来语、泰语、阿拉伯语、越南语和韩语。
            # 建议用下方请求字段。也可在提示词末尾加 --rs 720p --rt 16:9 --dur 4 --wm false
            # 四项依次对应 resolution、ratio、duration、watermark。DMXAPI 会校验取值，冲突时拒绝提交。
            "text": "参考图片1的纸船造型和视频1中水面的运动，生成新镜头。俯拍一只折纸小船在青绿色池塘里绕过一片睡莲叶，画面中没有人物和文字。",
        },
        *[
            {
                # 【type】(字符串，参考图项必填) 参考图固定为 image_url。
                "type": "image_url",
                # 【role】(字符串，参考图项必填) 每张参考图都填 reference_image。省略时可能被当成首帧。
                "role": "reference_image",
                # 【image_url】(对象，参考图项必填) 支持 JPEG、PNG、WEBP、BMP、TIFF、GIF、HEIC、HEIF。
                # 图片宽、高各为 300～6000 像素，宽高比 0.4～2.5。单张小于 30 MB。
                "image_url": {
                    # 【url】(字符串，参考图项必填) 取自步骤 3 的 image_sources，每张图生成一个独立的参考图对象。
                    # 接口接受公网 HTTP(S) 图片直链、完整 Data URI 或 asset://<ASSET_ID>。
                    # 已有完整 Data URI 可直接填入步骤 3，如 data:image/png;base64,...（省略号换成编码内容）。
                    # 格式名用小写，JPG 写作 jpeg。请勿只填 Base64 字符串。
                    "url": image_source,
                },
            }
            for image_source in image_sources
        ],
        {
            # 【type】(字符串，视频项必填) 视频固定为 video_url。
            "type": "video_url",
            # 【role】(字符串，视频项必填) reference_video 表示参考视频。传入视频即按有视频输入的档位计费。
            "role": "reference_video",
            # 【video_url】(对象，视频项必填) 每段 2～30 秒且不超过 200 MB，所有视频合计不超过 30 秒。
            # 视频容器为 MP4 或 MOV，编码为 H.264 或 H.265。音轨支持 AAC、MP3，MOV 还支持 PCM。
            # 输入视频支持 480p、720p、1080p 和 4K。宽高各 300～6000 像素，宽高比 0.4～2.5。
            # 每帧总像素数为 407696～8847360，帧率为 24～60 fps。标准版最多 10 个视频。
            "video_url": {
                # 【url】(字符串，视频项必填) 取自步骤 3 的 video_source。
                # 仅支持公网 HTTP(S) 直链或 asset:// 素材 ID。
                # 视频不支持本地路径、裸 Base64 或 Data URI。
                "url": video_source,
            },
        },
        {
            # 【type】(字符串，音频项必填) 音频固定为 audio_url。
            "type": "audio_url",
            # 【role】(字符串，音频项必填) reference_audio 表示参考音频，可以单独使用。
            "role": "reference_audio",
            # 【audio_url】(对象，音频项必填) WAV 或 MP3，每段 2～30 秒且不超过 15 MB，音频合计不超过 30 秒。
            "audio_url": {
                # 【url】(字符串，音频项必填) 取自步骤 3 的 audio_source。
                # 支持公网 HTTP(S) 直链、完整 Data URI 或素材 ID。
                # 本地文件自动转为 data:audio/wav;base64,... 或 data:audio/mp3;base64,...。
                # 音频素材 ID 用于方舟虚拟人音频，填写 asset://<ASSET_ID>。
                "url": audio_source,
            },
        },
    ],

    # 【omni_reference_task_type】(字符串，可选) 仅用于全模态参考。默认 auto，根据素材和提示词判断任务类型。
    # reference 参考素材生成新片，edit 编辑原片，extend 向前或向后延长。显式指定可提前校验参数。
    # edit 和 extend 至少要有一个 reference_video，ratio 只能是 adaptive。
    # edit 还要求待编辑原片长 4～30 秒，duration 为 -1。
    # 提示词与指定类型不符时，即使已拿到任务 ID，任务仍可能在执行时失败。
    "omni_reference_task_type": "reference",

    # 【resolution】(字符串，可选) 标准版输出默认 720p，可选 720p、1080p、4k。请求 4K 时填小写 4k。
    "resolution": "720p",

    # 【ratio】(字符串，可选) 默认 adaptive，模型根据提示词选择宽高比。
    # 如需固定宽高比，可填 16:9、4:3、1:1、3:4、9:16、21:9。
    # 固定宽高比对应的输出尺寸（宽 × 高，像素）
    # ratio        720p         1080p        4k
    # 16:9         1280×720     1920×1080    3840×2160
    # 4:3          1112×834     1664×1248    3326×2494
    # 1:1          960×960      1440×1440    2880×2880
    # 3:4          834×1112     1248×1664    2494×3326
    # 9:16         720×1280     1080×1920    2160×3840
    # 21:9         1470×630     2206×946     4398×1886
    "ratio": "16:9",

    # 【duration】(整数，可选) 默认 -1，模型在 4～30 秒内选择时长。也可填 4～30 的整数，单位秒。
    # 传 -1 时按 30 秒输出预估。有视频输入时，所有输入视频合计按 30 秒预估一次。
    # 成功后按计费 Token 数多退少补。
    "duration": 4,

    # 【generate_audio】(布尔值，可选) 默认 True，生成与画面同步的双声道音频。本例填 False，输出静音视频。
    # audio_url 提供参考音频，是否为成片生成声音由 generate_audio 单独控制。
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
}


# 以下代码自动识别素材来源并处理本地文件，无需修改。
_MEDIA_RULES = {
    "image_url": {"jpg": "jpeg", "jpeg": "jpeg", "png": "png", "webp": "webp", "bmp": "bmp",
                  "tif": "tiff", "tiff": "tiff", "gif": "gif", "heic": "heic", "heif": "heif"},
    "audio_url": {"wav": "wav", "mp3": "mp3"},
}


def _resolve_media(kind, value):
    value = value.strip()
    if value.startswith("asset://"):
        if value == "asset://" or "<" in value or ">" in value:
            raise ValueError("请在步骤 3 把 asset:// 后的占位符换成实际素材 ID")
        return value
    if value.startswith(("https://", "http://")):
        if urlsplit(value).hostname in (None, "example.com"):
            raise ValueError("请在步骤 3 填写自己的公网文件直链")
        return value
    if kind == "video_url":
        raise ValueError("请在步骤 3 填写公网视频直链或有权限的 asset:// 素材 ID")
    if value.startswith(f"data:{kind[:-4]}/") and ";base64," in value:
        return value
    path = Path(value)
    fmt = _MEDIA_RULES[kind].get(path.suffix.lower().lstrip("."))
    if not fmt:
        raise ValueError("请检查步骤 3 的文件扩展名或填写完整的 Data URI")
    if not path.is_file():
        raise FileNotFoundError(f"请检查步骤 3 的本地文件路径，未找到 {path}")
    size = path.stat().st_size
    if not size or (size >= 30 * 1024**2 if kind == "image_url" else size > 15 * 1024**2):
        raise ValueError("文件不可为空，图片应小于 30 MB，音频不得超过 15 MB")
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{kind[:-4]}/{fmt};base64,{encoded}"

# ===============================================================
# 步骤5  发送请求并输出结果
# ===============================================================

def main():
    if not api_key.strip() or "*" in api_key:
        raise ValueError("请先填写自己的 DMXAPI 令牌")
    # 跳过未填写的素材，按原顺序提交其余图片、视频和音频。
    content = []
    for item in payload["content"]:
        kind = item["type"]
        if kind != "text":
            source = item[kind]["url"].strip()
            if not source:
                continue
            item[kind]["url"] = _resolve_media(kind, source)
        content.append(item)
    if not any(item["type"] != "text" for item in content):
        raise ValueError("请在步骤 3 至少填写一张参考图、一段视频或一段音频")
    payload["content"] = content
    raw = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    if len(raw) > 64 * 1024**2:
        raise ValueError("请求体超过 64 MB，请改用公网直链")
    # 提交只执行一次，网络超时后先核对任务记录，避免重复生成。
    response = requests.post(url, headers=headers, data=raw, timeout=(10, 120), allow_redirects=False)
    print("status:", response.status_code)
    response.raise_for_status()
    result = response.json()
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
```

## 返回示例

本页两段 JSON 取自同一笔标准版文生视频任务，用于展示提交和查询的返回格式。运行时请使用本次全模态参考生视频返回的 `id`。

```json
{
  "id": "task_EXAMPLE_standard_text"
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

下面是同一笔标准版文生视频任务的查询结果，任务 ID 和下载链接已脱敏。

查询的 `duration` 按成片总帧数除以 24 后向下取整，单位为秒。有视频输入时，`usage.completion_tokens` 已计入输入视频及适用的最低计费用量，结算时无需再加一次。

```json
{
  "content": {
    "video_url": "https://media.example.com/result/video.mp4",
    "last_frame_url": "https://media.example.com/result/last_frame.jpg"
  },
  "created_at": 1798092649,
  "draft": false,
  "duration": 4,
  "execution_expires_after": 3600,
  "framespersecond": 24,
  "generate_audio": false,
  "id": "task_EXAMPLE_standard_text",
  "model": "doubao-seedance-2-6-261215",
  "output_format": "mp4",
  "priority": 0,
  "ratio": "16:9",
  "resolution": "720p",
  "seed": 66036,
  "service_tier": "default",
  "status": "succeeded",
  "updated_at": 1798092918,
  "usage": {
    "completion_tokens": 87300,
    "total_tokens": 87300
  }
}
```

<p align="center">
  <small>© 2026 DMXAPI doubao-seedance-2-6-261215 全模态参考生视频</small>
</p>
