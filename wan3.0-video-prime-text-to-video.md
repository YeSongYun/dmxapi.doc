# wan3.0-video-prime 文生视频 API 使用文档

基于通义万相 3.0 视频生成模型（高速版）的文生视频接口，通过 `/v1/responses` 端点以异步任务方式调用。仅凭一段最长 20000 字符的文本提示词即可直接生成带原生音频的视频，支持 480P / 720P / 1080P 三档分辨率、2~30 秒自定义时长（传 `-1` 进入智能时长模式由模型自行推荐）、6 种宽高比与自适应比例，并内置 prompt 智能改写，适合广告创意、短视频内容、概念演示等从零开始的视频创作场景。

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

- `wan3.0-video-prime`

## 文生视频 示例代码

```python
import requests
import json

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
# 步骤3: 配置请求参数
# ===============================================================

payload = {
    # 【input】(object, 必填) 输入的基本信息
    # prompt 和 media 必填其一
    "input": {
        # 【prompt】(string, 条件必选) 文本提示词，用来描述期望生成的视频内容
        # 和 media 必填其一
        # 支持中英文，每个汉字/字母占一个字符，不超过 20000 个字符，超过部分会自动截断
        # 在全能参考模式下，prompt 中可以用"图1""视频1""音频1"等指代 media 数组中
        # 对应顺序的媒体素材
        "prompt": "一只小猫在月光下的屋顶上奔跑，城市的霓虹灯在远处闪烁，电影级画质，流畅运镜。"
    },

    # 【model】(string, 必填) 调用的模型名称
    # wan3.0-video-prime：高速版，能力对齐标准版，端到端速度显著提升
    "model": "wan3.0-video-prime",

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

# ===============================================================
# 步骤4: 发送请求并输出结果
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
          "text": "07309d04-1309-443e-aeb8-060cbf98b0d8"
        }
      ]
    }
  ],
  "provider_metadata": {
    "task_id": "07309d04-1309-443e-aeb8-060cbf98b0d8",
    "task_status": "PENDING"
  },
  "request_id": "e73a57e5-74f6-928a-ac2e-e256d3e790ad",
  "usage": {
    "input_tokens": 0,
    "input_tokens_details": {
      "cached_tokens": 0
    },
    "output_tokens": 22500,
    "output_tokens_details": {
      "reasoning_tokens": 0
    },
    "total_tokens": 22500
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
    "input": "07309d04-1309-443e-aeb8-060cbf98b0d8",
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
          "text": "https://cdn.example.com/videos/07309d04-1309-443e-aeb8-060cbf98b0d8.mp4"
        }
      ]
    }
  ],
  "request_id": "522c7897-e23f-93b0-bb0f-43f19642ebda",
  "usage": {
    "SR": 480,
    "duration": 5,
    "fps": 30,
    "input_tokens": 0,
    "input_tokens_details": {
      "cached_tokens": 0
    },
    "input_video_duration": 0,
    "output_tokens": 0,
    "output_tokens_details": {
      "reasoning_tokens": 0
    },
    "output_video_duration": 5,
    "ratio": "16:9",
    "total_tokens": 0,
    "video_count": 1
  }
}
```

## 查询状态与错误处理 {#query-status}

<!--@include: /.vitepress/includes/wan3-video-query-status.md-->

<p align="center">
  <small>© 2026 DMXAPI wan3.0-video-prime 文生视频</small>
</p>
