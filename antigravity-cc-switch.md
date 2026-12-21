# CC Switch 配置 Antigravity 桌面端教程

Google Antigravity 是 Google 面向智能体开发的桌面端平台。本文参考 [CC Switch 配置 Claude Code 教程](https://doc.dmxapi.cn/claude-code-cli-cc-switch.html) 的结构，介绍如何使用 CC Switch 将 Antigravity 接入 DMXAPI，并配置 Antigravity 专区模型。

## 环境准备

在开始配置前，请先准备以下内容

- 安装 **Antigravity 桌面端**，前往 [Antigravity 官方下载页](https://antigravity.google/download/) 选择对应系统版本。Windows 用户下载并运行 `.exe` 安装程序即可。
- 下载并安装 [CC Switch](https://ccswitch.io/zh/)。
- 准备一个 DMXAPI API Key，可在 [DMXAPI 控制台](https://www.dmxapi.cn/keys) 的 API 令牌页面创建。

::: tip 提示
本文中的配置截图来自 CC Switch。不同版本的 CC Switch 可能会调整按钮名称或界面布局，请以当前界面显示为准。
:::

## 配置 Antigravity

### 步骤 1 选择 Antigravity 并添加供应商

打开 CC Switch，在左侧应用列表中选择 **Antigravity**，然后点击右上角的 **添加供应商**。

![选择 Antigravity 并添加供应商](img/Antigravity1.png)

### 步骤 2 选择 DMXAPI 预设

进入添加供应商页面后，在搜索框中输入 `dmxapi`，然后选择 **DMXAPI** 预设。

![搜索并选择 DMXAPI](img/Antigravity2.png)

### 步骤 3 填写供应商基本信息

在供应商配置页面填写以下内容

- **API Key** 填入 DMXAPI 控制台创建的 API Key。
- **名称** 可填写 `DMXAPI`，也可以根据用途自定义名称。
- **请求地址** 填写 `https://www.dmxapi.cn`，不要在地址末尾添加多余的斜杠。
- **协议** 选择 **Gemini 原生（genai）**。

![填写 API Key、名称和请求地址](img/Antigravity3.png)

::: warning 注意
API Key 属于敏感凭证，请勿将包含完整 Key 的截图或配置文件公开分享。
:::

## 配置默认 Gemini 模型

如果需要直接使用配置页面中已经提供的默认 Gemini 模型，可以保留模型列表中的默认值。

截图中的默认模型包括以下内容

- `gemini-4-hydrogen`
- `gemini-4-neon`
- `gemini-4-carbon`

截图中的参考配置如下

| 模型 | 上下文窗口 | 最大输出 Token | 思考等级 | 图片输入 |
| --- | ---: | ---: | --- | --- |
| `gemini-4-hydrogen` | `1048576` | `65536` | `low` 到 `xhigh` | 开启 |
| `gemini-4-neon` | `1048576` | `65536` | `low` 到 `xhigh` | 开启 |
| `gemini-4-carbon` | `1048576` | `32768` | `low` 到 `high` | 开启 |

页面已经自动填充时，通常可以直接保留这些值，然后点击 **添加** 保存供应商。

::: tip 参数说明
这里的数值来自当前配置截图。不同模型或 CC Switch 版本显示的参数可能不同，请以模型列表自动填充的值为准。
:::

![确认默认 Gemini 模型配置并添加](img/Antigravity4.png)

## 配置 Antigravity 专区模型

如果要使用 DMXAPI 中带有 `-ant` 后缀的 Antigravity 专区模型，请在模型列表中选择对应模型。下面的 `-ant` 模型名称来自当前 CC Switch 与 DMXAPI 的模型列表，具体可用模型以配置页面实际显示为准。

### 步骤 1 打开模型选择

在供应商配置页面中点击 **选择模型**。

![打开模型选择](img/Antigravity5.png)

### 步骤 2 搜索并选择专区模型

在模型选择窗口的搜索框中输入 `ant`，勾选需要使用的 Antigravity 专区模型，然后点击 **应用**。

截图中展示的模型包括以下内容

- `gemini-4-carbon-ant`
- `gemini-4-hydrogen-ant`
- `gemini-4-neon-ant`
- `gemini-helium-ant`

![搜索并选择 Antigravity 专区模型](img/Antigravity6.png)

部分模型列表中会显示三个 Antigravity 专区模型，选择当前列表中可用且符合需求的模型即可。

![选择可用的 Antigravity 专区模型](img/Antigravity9.png)

### 步骤 3 检查模型参数

点击 **「应用」** 后，确认 **「协议」** 为 **Gemini 原生（genai）**。点击模型 ID 左侧的箭头，逐个展开已选模型，参考下表核对参数。

| 模型 ID | 上下文窗口 | 最大输出 Token | 思考等级 | 图片输入 |
| --- | ---: | ---: | --- | --- |
| `gemini-4-carbon-ant` | `512000` | `64000` | `low` 到 `high` | 开启 |
| `gemini-4-hydrogen-ant` | `512000` | `64000` | `low` 到 `xhigh` | 开启 |
| `gemini-4-neon-ant` | `512000` | `64000` | `low` 到 `xhigh` | 开启 |
| `gemini-helium-ant` | `512000` | `64000` | `low` 到 `xhigh` | 开启 |

表中数值来自下方截图。请留意 **思考等级** 一栏，`gemini-4-carbon-ant` 的最高等级为 `high`，其余三个模型为 `xhigh`。如果 CC Switch 已自动填入参数，请以各模型当前显示的配置为准。

![检查 Antigravity 专区模型配置](img/Antigravity7.png)

### 步骤 4 保存供应商配置

确认 API Key、请求地址、协议和模型参数无误后，点击右下角的 **添加**。如果页面处于编辑状态，则点击 **保存**。

![保存 Antigravity 供应商配置](img/Antigravity8.png)

## 启用并验证配置

1. 返回 CC Switch 的 **Antigravity** 供应商列表。
2. 在刚刚创建的 DMXAPI 配置卡片上点击 **启用** 或 **使用**。
3. 如果 CC Switch 提示需要重启 Antigravity，请关闭已经打开的 Antigravity 窗口后重新启动。
4. 在 Antigravity 中新建会话，选择刚刚配置的模型并发送一条简单消息。
5. 模型能够正常返回内容时，说明配置完成。

::: tip 提示
切换供应商或模型后，建议新建会话再进行测试。已经打开的会话可能继续使用切换前的配置。
:::

## 相关链接

- [Antigravity 官网](https://antigravity.google/)
- [Antigravity 官方下载页](https://antigravity.google/download/)
- [Antigravity 模型说明](https://antigravity.google/docs/models/)
- [CC Switch 官网](https://ccswitch.io/zh/)
- [DMXAPI 控制台](https://www.dmxapi.cn/keys)
- [CC Switch 配置 Claude Code 参考教程](https://doc.dmxapi.cn/claude-code-cli-cc-switch.html)

<p align="center">
  <small>© 2026 DMXAPI CC Switch 配置 Antigravity 桌面端教程</small>
</p>
