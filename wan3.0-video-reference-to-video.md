# wan3.0-video 参考生视频 API 使用文档

基于通义万相 3.0 视频生成模型的全能参考生视频接口，通过 `/v1/responses` 端点以异步任务方式调用。单次最多接收 10 张参考图像 + 5 段参考视频 + 5 段参考音频（视频与音频总时长各不超过 15 秒），并在提示词中用「图1」「视频1」「音频1」按数组顺序精确指代素材，完成主体一致的多素材混合创作；支持 480P / 720P / 1080P 三档分辨率、2~30 秒自定义时长与原生音频输出，适合角色换装、多主体合成、参考运镜复刻等复杂创意场景。

## 接口地址

| 接口 | 请求方式 | URL |
|------|---------|-----|
| 提交任务 | POST | `https://www.dmxapi.cn/v1/responses` |
| 获取结果 | POST | `https://www.dmxapi.cn/v1/responses` |

:::warning
请妥善保管您的 API Key！严禁将密钥泄露给他人、硬编码到代码中或提交到公开的代码仓库。如果怀疑密钥已泄露，请立即前往 DMXAPI 官网重新生成。
:::

:::warning 异步任务，请保存任务 ID
提交成功后，请保存 `output[0].content[0].text` 中的任务 ID。查询时将该字符串直接传给 `input`。如果提交请求超时，请先核实任务是否已创建，避免重复生成。
:::

## 模型名称

- `wan3.0-video`

## 参考生视频 示例代码

```python
import requests
import json
import base64
import binascii
import os

# ===============================================================
# 步骤1: 配置 API 连接信息
# ===============================================================

# DMXAPI 服务端点地址
url = "https://www.dmxapi.cn/v1/responses"

# DMXAPI 密钥 (请替换为您自己的密钥)
# 获取方式: 登录 DMXAPI 官网 -> 个人中心 -> API 密钥管理
api_key = "sk-*****************************************"

# ===============================================================
# 步骤2: 配置请求头
# ===============================================================

headers = {
    "Content-Type": "application/json",      # 指定请求体为 JSON 格式
    "Authorization": f"Bearer {api_key}",
}

# ===============================================================
# 步骤3: 配置图片来源（选择一种即可）
# ===============================================================

# 参数位置: payload["input"]["media"][0]["url"]

# 【方式一】网络图片 URL（支持 HTTP / HTTPS 协议）

# image_source = "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260408/sjuytr/wan-r2v-object-girl.jpg"

# 【方式二】本地图片路径（代码自动转换为 Data URL）

image_source = "C:/path/input_image.png"

# ---------------------------------------------------------------

# 参数位置: payload["input"]["media"][2]["url"]

# 【方式一】网络图片 URL（支持 HTTP / HTTPS 协议）

# image_source_2 = "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/rtjeqf/wan-r2v-object3.png"

# 【方式二】本地图片路径（代码自动转换为 Data URL）

image_source_2 = "C:/path/input_image.png"

# ---------------------------------------------------------------

# 参数位置: payload["input"]["media"][3]["url"]

# 【方式一】网络图片 URL（支持 HTTP / HTTPS 协议）

# image_source_3 = "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/qpzxps/wan-r2v-object4.png"

# 【方式二】本地图片路径（代码自动转换为 Data URL）

image_source_3 = "C:/path/input_image.png"

# ---------------------------------------------------------------

# 参数位置: payload["input"]["media"][4]["url"]

# 【方式一】网络图片 URL（支持 HTTP / HTTPS 协议）

# image_source_4 = "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/wfjikw/wan-r2v-backgroud5.png"

# 【方式二】本地图片路径（代码自动转换为 Data URL）

image_source_4 = "C:/path/input_image.png"

# ===============================================================
# 步骤4: 配置请求参数
# ===============================================================

payload = {
    # 【input】(object, 必填) 输入的基本信息
    # prompt 和 media 必填其一
    "input": {
        # 【media】(array[object], 条件必选) 媒体素材数组
        # 支持图像、视频、音频、文件和网页作为输入，和 prompt 必填其一
        # 数组中每个元素为一个媒体对象，包含 type 与 url 字段
        # 在参考生视频模式下，按照数组顺序定义 prompt 中素材引用的顺序
        # 图和视频分别计数，即可同时存在图1、视频1:
        #   - 第 1 个 reference_image 对应 图1，第 2 个对应 图2，以此类推
        #   - 第 1 个 reference_video 对应 视频1，第 2 个对应 视频2，以此类推
        #   - 第 1 个 reference_audio 对应 音频1，第 2 个对应 音频2，以此类推
        # 注意: reference_xx / file / link 类型和 first_frame / last_frame 类型互斥，
        # 不能在同一请求中混用
        "media": [
            {
                # 【type】(string, 必选) 媒体素材类型
                # 本示例取值 "reference_image"：参考图像。最多 10 张
                "type": "reference_image",
                # 【url】(string, 必选) 媒体素材 URL 或 Base64 编码数据
                # 图像 URL 或 Base64 编码数据。图像限制:
                #   - 格式: JPEG、JPG、PNG(不支持透明通道)、BMP、WEBP
                #   - 分辨率: 单边 [240, 8000] 像素
                #   - 长宽比: 不超过 8:1
                #   - 文件大小: 不超过 20MB
                # 支持公网 URL(HTTP / HTTPS)、OSS 协议临时 URL、Base64 编码字符串
                "url": image_source
            },
            {
                # 【type】(string, 必选) 媒体素材类型
                # 本示例取值 "reference_video"：参考视频。最多 5 段，总时长不大于 15 秒
                "type": "reference_video",
                # 【url】(string, 必选) 媒体素材 URL 或 Base64 编码数据
                # 参考视频 URL。视频限制:
                #   - 格式: mp4、mov
                #   - 时长: 单个 [1, 15] 秒，总时长不大于 15 秒
                #   - 分辨率: 单边 [240, 4096] 像素
                #   - 长宽比: 不超过 8:1
                #   - 单文件大小: 不超过 100MB
                # 支持公网 URL(HTTP / HTTPS)、OSS 协议临时 URL
                "url": "https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20260129/qigswt/wan-r2v-role2.mp4"
            },
            {
                # 【type】(string, 必选) 媒体素材类型
                # 本示例取值 "reference_image"：参考图像。最多 10 张
                "type": "reference_image",
                # 【url】(string, 必选) 媒体素材 URL 或 Base64 编码数据
                # 图像 URL 或 Base64 编码数据。图像限制:
                #   - 格式: JPEG、JPG、PNG(不支持透明通道)、BMP、WEBP
                #   - 分辨率: 单边 [240, 8000] 像素
                #   - 长宽比: 不超过 8:1
                #   - 文件大小: 不超过 20MB
                # 支持公网 URL(HTTP / HTTPS)、OSS 协议临时 URL、Base64 编码字符串
                "url": image_source_2
            },
            {
                # 【type】(string, 必选) 媒体素材类型
                # 本示例取值 "reference_image"：参考图像。最多 10 张
                "type": "reference_image",
                # 【url】(string, 必选) 媒体素材 URL 或 Base64 编码数据
                # 图像 URL 或 Base64 编码数据。图像限制:
                #   - 格式: JPEG、JPG、PNG(不支持透明通道)、BMP、WEBP
                #   - 分辨率: 单边 [240, 8000] 像素
                #   - 长宽比: 不超过 8:1
                #   - 文件大小: 不超过 20MB
                # 支持公网 URL(HTTP / HTTPS)、OSS 协议临时 URL、Base64 编码字符串
                "url": image_source_3
            },
            {
                # 【type】(string, 必选) 媒体素材类型
                # 本示例取值 "reference_image"：参考图像。最多 10 张
                "type": "reference_image",
                # 【url】(string, 必选) 媒体素材 URL 或 Base64 编码数据
                # 图像 URL 或 Base64 编码数据。图像限制:
                #   - 格式: JPEG、JPG、PNG(不支持透明通道)、BMP、WEBP
                #   - 分辨率: 单边 [240, 8000] 像素
                #   - 长宽比: 不超过 8:1
                #   - 文件大小: 不超过 20MB
                # 支持公网 URL(HTTP / HTTPS)、OSS 协议临时 URL、Base64 编码字符串
                "url": image_source_4
            },
        ],
        # 【prompt】(string, 条件必选) 文本提示词，用来描述期望生成的视频内容
        # 和 media 必填其一
        # 支持中英文，每个汉字/字母占一个字符，不超过 20000 个字符，超过部分会自动截断
        # 在全能参考模式下，prompt 中可以用"图1""视频1""音频1"等指代 media 数组中
        # 对应顺序的媒体素材
        "prompt": "视频1抱着图3，在图4的椅子上弹奏一支舒缓的乡村民谣，并说道：\"今天的阳光真好。\"图1手中拿着图2，路过视频1，把手中的图2放到视频1旁边的桌子上，并说道：\"真好听，能不能再唱一遍\"。"
    },

    # 【model】(string, 必填) 调用的模型名称
    # wan3.0-video：标准版
    "model": "wan3.0-video",

    # 【parameters】(object, 可选) 视频处理参数
    "parameters": {
        # 【duration】(integer, 可选) 生成视频的时长，单位为秒
        # 默认值为 5
        #   - 无视频输入时: 取值范围为 [2, 30] 的整数
        #   - 有视频输入时: 输入视频总时长 + 输出视频时长不超过 30 秒
        #   - 传 -1 时: 智能时长模式，模型根据输入的 prompt、内容和富媒体自动推荐合适时长生成
        "duration": 5,
        # 【prompt_extend】(boolean, 可选) 是否开启 prompt 智能改写
        # 开启后使用大模型对输入 prompt 进行智能改写
        # 对于较短的 prompt 生成效果提升明显，但会增加耗时
        # 可选值: True(默认值，开启智能改写) / False(不开启智能改写)
        "prompt_extend": True,
        # 【ratio】(string, 可选) 生成视频的宽高比
        # 可选值:
        #   - "adaptive"(默认值，自适应长宽比，根据输入媒体比例和意图自动推荐合适的长宽比)
        #   - "16:9" / "4:3" / "1:1" / "3:4" / "9:16"
        "ratio": "adaptive",
        # 【resolution】(string, 可选) 生成视频的分辨率档位
        # 默认值为 1080P
        # 可选值: "1080P" / "720P" / "480P"
        "resolution": "480P",
        # 【audio】(boolean, 可选) 输出视频是否包含音频
        # 可选值:
        #   - True(默认值，输出视频包含声音)
        #   - False(输出视频不包含音轨)
        # 开关声音价格相同
        "audio": True,
        # 【seed】(integer, 可选) 随机种子，用于复现生成结果
        # 取值范围: [0, 2147483647]
        "seed": 0,
        # 【watermark】(boolean, 可选) 是否添加水印标识
        # 可选值: False(默认值，不添加水印) / True(添加水印)
        "watermark": False
    },
}

# 媒体处理逻辑（无需修改）
_MEDIA_RULES = {
    "rule_1": {
        "allow_url": True,
        "allow_data_uri": True,
        "allow_raw_base64": False,
        "allow_asset": False,
        "allow_local_file": True,
        "local_encoding": "data_uri",
        "file_formats": {
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".png": "image/png",
            ".bmp": "image/bmp",
            ".webp": "image/webp",
            ".gif": "image/gif",
            ".heic": "image/heic",
            ".heif": "image/heif",
        },
        "data_types": ["image/bmp", "image/gif", "image/heic", "image/heif", "image/jpeg", "image/png", "image/webp"],
    },
    "rule_2": {
        "allow_url": True,
        "allow_data_uri": True,
        "allow_raw_base64": False,
        "allow_asset": False,
        "allow_local_file": True,
        "local_encoding": "data_uri",
        "file_formats": {
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".png": "image/png",
            ".bmp": "image/bmp",
            ".webp": "image/webp",
            ".gif": "image/gif",
            ".heic": "image/heic",
            ".heif": "image/heif",
        },
        "data_types": ["image/bmp", "image/gif", "image/heic", "image/heif", "image/jpeg", "image/png", "image/webp"],
    },
    "rule_3": {
        "allow_url": True,
        "allow_data_uri": True,
        "allow_raw_base64": False,
        "allow_asset": False,
        "allow_local_file": True,
        "local_encoding": "data_uri",
        "file_formats": {
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".png": "image/png",
            ".bmp": "image/bmp",
            ".webp": "image/webp",
            ".gif": "image/gif",
            ".heic": "image/heic",
            ".heif": "image/heif",
        },
        "data_types": ["image/bmp", "image/gif", "image/heic", "image/heif", "image/jpeg", "image/png", "image/webp"],
    },
    "rule_4": {
        "allow_url": True,
        "allow_data_uri": True,
        "allow_raw_base64": False,
        "allow_asset": False,
        "allow_local_file": True,
        "local_encoding": "data_uri",
        "file_formats": {
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".png": "image/png",
            ".bmp": "image/bmp",
            ".webp": "image/webp",
            ".gif": "image/gif",
            ".heic": "image/heic",
            ".heif": "image/heif",
        },
        "data_types": ["image/bmp", "image/gif", "image/heic", "image/heif", "image/jpeg", "image/png", "image/webp"],
    },
}

def _resolve_media(value: str, rule: dict, field: str) -> tuple:
    if not isinstance(value, str) or not value:
        raise ValueError(f"{field} 必须是非空字符串")
    if value.startswith(("http://", "https://")):
        if rule["allow_url"]:
            return value, "url"
        raise ValueError(f"{field} 不接受 URL")
    if value.startswith("data:"):
        if not rule["allow_data_uri"]:
            raise ValueError(f"{field} 不接受 Data URI")
        header, sep, encoded = value.partition(",")
        expected = {f"data:{media_type};base64" for media_type in rule["data_types"]}
        if not sep or header not in expected or not encoded:
            raise ValueError(f"{field} 的 Data URI 头无效；允许: {sorted(expected)}")
        try:
            base64.b64decode(encoded, validate=True)
        except (binascii.Error, ValueError):
            raise ValueError(f"{field} 的 Data URI 正文不是合法 Base64")
        return value, "data_uri"
    if value.lower().startswith("asset://"):
        if rule["allow_asset"] and len(value) > len("asset://"):
            return value, "asset"
        raise ValueError(f"{field} 不接受素材 ID，或素材 ID 为空")
    if os.path.isfile(value):
        if not rule["allow_local_file"]:
            raise ValueError(f"{field} 不接受本地文件")
        ext = os.path.splitext(value)[1].lower()
        if ext not in rule["file_formats"]:
            raise ValueError(f"{field} 不支持本地文件格式 {ext}；允许: {sorted(rule['file_formats'])}")
        with open(value, "rb") as f:
            encoded = base64.b64encode(f.read()).decode("ascii")
        if rule["local_encoding"] == "raw_base64":
            return encoded, "raw_base64"
        media_type = rule["file_formats"][ext]
        return f"data:{media_type};base64,{encoded}", "data_uri"
    if rule["allow_raw_base64"]:
        try:
            base64.b64decode(value, validate=True)
            return value, "raw_base64"
        except (binascii.Error, ValueError):
            pass
    raise ValueError(f"{field} 不符合接口媒体契约")

payload["input"]["media"][0]["url"] = _resolve_media(payload["input"]["media"][0]["url"], _MEDIA_RULES["rule_1"], "payload[\"input\"][\"media\"][0][\"url\"]")[0]
payload["input"]["media"][2]["url"] = _resolve_media(payload["input"]["media"][2]["url"], _MEDIA_RULES["rule_2"], "payload[\"input\"][\"media\"][2][\"url\"]")[0]
payload["input"]["media"][3]["url"] = _resolve_media(payload["input"]["media"][3]["url"], _MEDIA_RULES["rule_3"], "payload[\"input\"][\"media\"][3][\"url\"]")[0]
payload["input"]["media"][4]["url"] = _resolve_media(payload["input"]["media"][4]["url"], _MEDIA_RULES["rule_4"], "payload[\"input\"][\"media\"][4][\"url\"]")[0]

# ===============================================================
# 步骤5: 发送请求并输出结果
# ===============================================================

# 保留错误响应体，方便定位参数和素材问题。
response = requests.post(url, headers=headers, json=payload, timeout=(10, 120))
print("HTTP", response.status_code)
try:
    result = response.json()
except ValueError as exc:
    request_id = response.headers.get("X-Oneapi-Request-Id", "")
    raise RuntimeError(f"提交未返回 JSON，HTTP {response.status_code}，请求 ID {request_id}") from exc

print(json.dumps(result, indent=2, ensure_ascii=False))
error = result.get("error") or {}
if response.status_code != 200 or error:
    raise RuntimeError(f"提交失败，{error.get('code', '')}，{error.get('message') or response.reason}")

task_id = result["output"][0]["content"][0]["text"]
print("请保存任务 ID", task_id)
```

## 提交返回示例

本例中 `provider_metadata.task_status` 为 `PENDING`，表示任务已排队。请用 `output[0].content[0].text` 中的任务 ID 查询结果。`request_id` 用于排查单次请求。

```json
{
  "output": [
    {
      "type": "message",
      "content": [
        {
          "type": "output_text",
          "text": "e202df7f-f06c-4f4f-8d6e-79da2c75b4cb"
        }
      ]
    }
  ],
  "provider_metadata": {
    "task_id": "e202df7f-f06c-4f4f-8d6e-79da2c75b4cb",
    "task_status": "PENDING"
  },
  "request_id": "e78c197e-4ecb-90f0-a19e-fabb0046175c",
  "usage": {
    "input_tokens": 0,
    "input_tokens_details": {
      "cached_tokens": 0
    },
    "output_tokens": 15000,
    "output_tokens_details": {
      "reasoning_tokens": 0
    },
    "total_tokens": 15000
  }
}
```

## 获取生成视频 示例代码

将下方的 `input` 替换为自己的任务 ID，`model` 填写 `wan3.0-get`。服务端会等待任务完成，单次查询最长等待 10 分钟。遇到超时或审核失败时，请参考[查询状态与错误处理](#query-status)。

```python
import json
import requests

url = "https://www.dmxapi.cn/v1/responses"
api_key = "sk-*****************************************"
headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

payload = {
    # 【model】(string，必填) 查询模型固定为 wan3.0-get。
    "model": "wan3.0-get",
    # 【input】(string，必填) 替换为本次提交返回的任务 ID。
    "input": "e202df7f-f06c-4f4f-8d6e-79da2c75b4cb",
}

# 查询会等待视频生成，请为读取响应预留足够时间。
response = requests.post(url, headers=headers, json=payload, timeout=(10, 630))
print("HTTP", response.status_code)
try:
    result = response.json()
except ValueError as exc:
    request_id = response.headers.get("X-Oneapi-Request-Id", "")
    raise RuntimeError(f"查询未返回 JSON，HTTP {response.status_code}，请求 ID {request_id}") from exc

print(json.dumps(result, indent=2, ensure_ascii=False))
status = result.get("status")
error = result.get("error") or {}
if status in ("FAILED", "CANCELED", "UNKNOWN") or error.get("code") == "upstream_failed":
    raise RuntimeError(f"任务已结束，{status or 'upstream_failed'}，{error.get('message', '')}")
if response.status_code != 200 or error:
    raise RuntimeError(f"查询失败，{error.get('code', '')}，{error.get('message') or response.reason}")
if status == "SUCCEEDED":
    print("视频地址", result["output"][0]["content"][0]["text"])
else:
    print("请保留任务 ID 并核对响应", payload["input"])
```

## 查询成功返回示例

当顶层 `status` 为 `SUCCEEDED` 时，`output[0].content[0].text` 是视频下载地址。示例地址已脱敏，请使用实际返回的完整链接。

```json
{
  "status": "SUCCEEDED",
  "output": [
    {
      "type": "message",
      "content": [
        {
          "type": "output_text",
          "text": "https://cdn.example.com/videos/e202df7f-f06c-4f4f-8d6e-79da2c75b4cb.mp4"
        }
      ]
    }
  ],
  "request_id": "3e83a581-d413-94b4-b4b7-2e1701311bdc",
  "usage": {
    "SR": 480,
    "duration": 10.0,
    "fps": 30,
    "input_tokens": 0,
    "input_tokens_details": {
      "cached_tokens": 0
    },
    "input_video_duration": 5,
    "output_tokens": 0,
    "output_tokens_details": {
      "reasoning_tokens": 0
    },
    "output_video_duration": 5,
    "ratio": "415:554",
    "total_tokens": 0,
    "video_count": 1
  }
}
```

## 查询状态与错误处理 {#query-status}

<!--@include: /.vitepress/includes/wan3-video-query-status.md-->

<p align="center">
  <small>© 2026 DMXAPI wan3.0-video 参考生视频</small>
</p>
