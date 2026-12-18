# PixVerse V7 错误码说明

先看 HTTP 状态，再看响应体。视频生成和查询使用 `ErrCode`、`ErrMsg`，素材上传失败时查看 [`error.code` 和 `error.message`](#upload)。

## 视频生成 {#generation}

程序按 `ErrCode` 和可选的 `Error.Type` 判断原因。具体提示见 `ErrMsg` 或 `Error.Message`。

| 常见 `ErrCode` | 含义与处理 |
| --- | --- |
| `400`、`400017` | 参数缺失或取值有误。检查提示中的字段、类型和取值范围 |
| `400018`、`400019` | 提示词过长，缩短后再提交 |
| `400032` | 图片 ID 无效，使用[图片上传](/pixverse-v7-image-upload)返回的 `Resp.img_id` |
| `500047`、`701009` | 素材无效或当前账号无权使用，核对素材类型和所属账号 |
| `500054`、`500063` | 内容审核未通过，按提示检查输入文字或素材 |
| `500044`、`500069` | 并发已满或服务繁忙，稍后再试。已取得任务 ID 时请查询原任务 |
| `500073` | 分辨率受限，改用账号支持的画质 |
| `500090` | 可用余额不足 |

例如，音频参考出现 `500047` 且 `Error.Type` 为 `MEDIA_NOT_FOUND` 时，用 `pixverse-video` [重新上传音频](/pixverse-v7-media-upload#upload-audio)，将新的 `Resp.media_id` 填入 `audio_media_id`。

## 任务查询 {#query}

**`ErrCode = 0` 表示查询成功。** 若 `Resp.status` 为 `0`（已删除）、`7`（已禁用或审核拦截）或 `8`（生成失败），请停止轮询。审核原因可能出现在 `Error.Param.Moderation.LabelName` 中。

| 返回值 | 处理方法 |
| --- | --- |
| HTTP `401`、`403` | 检查令牌和账号权限 |
| HTTP `404` 或 `ErrCode` 为 `500008`、`500064` | 任务不存在或已删除。核对提交时返回的完整 `Resp.video_id` |
| `ErrCode` 为 `500085`、`701009` | 确认提交和查询使用同一账号 |
| HTTP `429`、`5xx` 或查询超时 | 稍后用原 ID 继续查询，避免重复提交 |

网关会先校验参数，并在后台查询进度。参数校验失败时可能直接返回 `400`。后台遇到临时限流时，用户看到的可能仍是上一次的任务状态。

## 素材上传 {#upload}

图片使用 `pixverse-picture`，视频和音频均使用 `pixverse-video`。

| 常见 `error.code` | 处理方法 |
| --- | --- |
| `dmxapi_invalid_request` | 检查公网直链或 Base64 编码，去掉 Data URI 前缀 |
| `dmxapi_file_too_large`、`pixverse_500030` | 检查原文件大小。图片每张最大 20 MB，视频每段最大 50 MB，音频每段最大 15 MB |
| `pixverse_500031` 至 `pixverse_500033`、`pixverse_500042` | 检查图片格式和链接。宽和高均不得超过 10,000 像素 |
| `pixverse_500111`、`pixverse_500112` | 视频或音频下载失败，检查直链是否过期或需要登录 |

已取得素材 ID 但生成时提示尺寸不合规，请检查原图或视频的长短边之比。超过 4:1 时，先裁剪或补边，再重新上传。视频最长边不得超过 1920 像素。

<p align="center">
  <small>© 2026 DMXAPI PixVerse V7 错误码说明</small>
</p>
