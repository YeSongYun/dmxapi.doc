# DMXAPI 文档

> 全球大模型 · 人民币计价 · 聚合平台

DMXAPI 大模型API聚合平台的官方文档站点。

**在线访问**：[doc.dmxapi.cn](https://doc.dmxapi.cn)

## 关于 DMXAPI

**DMX** 取自"大模型"拼音首字母，由 [LangChain 中文网](https://www.langchain.com.cn) 提供。

DMXAPI 聚合中国和全球 **300+ 多模态大模型**，支持文生文、文生图、文生视频、文生音频等多种模态能力。

## 平台特色

- **人民币计价** - 直连全球模型，无需外币支付
- **模型原厂集采直供** - 去除中间环节，价格更优
- **SVIP 企业级服务** - 专业 API 解决方案
  - 无 RPM/TPM 限制
  - 无限并发
  - 公对公付款
  - 正规发票

## 快速开始

### 环境要求

- Node.js 18+

### 安装依赖

```bash
npm install
```

### 本地开发

```bash
npm run docs:dev
```

访问 `http://localhost:5173` 查看文档站点。

### 生产构建

```bash
npm run docs:build
```

构建产物输出到 `.vitepress/dist` 目录。

### 预览构建结果

```bash
npm run docs:preview
```

## 配置文档部署的 SSH 主机公钥

推送标签时，`.cnb.yml` 的 `deploy` 任务从 CNB 密钥仓库的 `deploy.yml` 读取 `SSH_HOST_KEY`，用于在上传前验证服务器身份。首次部署或更换服务器时，请核对 `DOC_SSH_HOST` 和 `DOC_SSH_PORT` 对应的 SSH 服务。

### 从服务器获取公钥（推荐）

通过云服务器控制台或已验证身份的 SSH 连接登录目标服务器。若 OpenSSH 使用默认的 Ed25519 主机密钥，执行以下命令获取公钥和 SHA256 指纹。

```bash
sudo awk '{print $1, $2}' /etc/ssh/ssh_host_ed25519_key.pub
sudo ssh-keygen -E sha256 -lf /etc/ssh/ssh_host_ed25519_key.pub
```

复制第一条命令输出的完整一行，第二条命令输出的指纹仅用于核对。只读取以 `.pub` 结尾的公钥文件，切勿复制服务器私钥。

### 在 macOS 上核对已信任的主机记录

如果这台 Mac 曾通过非默认端口连接并验证过目标服务器，可在终端输入与 `deploy.yml` 一致的 IP 和端口，查询本地记录。

```bash
printf '服务器 IP > '
read -r DOC_SSH_HOST
printf 'SSH 端口 > '
read -r DOC_SSH_PORT
target="[${DOC_SSH_HOST}]:${DOC_SSH_PORT}"
ssh-keygen -F "$target" -f "$HOME/.ssh/known_hosts" -l -E sha256
ssh-keygen -F "$target" -f "$HOME/.ssh/known_hosts" | awk '$2 == "ssh-ed25519" {print $2, $3}'
```

将本地 `ED25519` 记录的 SHA256 指纹与服务器控制台显示的指纹比对。匹配后可使用最后一条命令输出的公钥。若没有记录或指纹不一致，请通过服务器控制台确认主机身份，暂勿使用本地记录。

### 写入密钥仓库

在 `deploy.yml` 中设置 `SSH_HOST_KEY`。用已核验的整行公钥替换示例中双引号内的全部内容。

```yaml
SSH_HOST_KEY: "ssh-ed25519 <Base64 编码的公钥>"
```

保留 `ssh-ed25519` 和公钥之间的空格。流水线会自动拼接 IP 和端口，无需在值中填写地址、端口、指纹或注释。仅更换端口且主机公钥未变时，可沿用原值。

## 项目结构

```
cn.doc/
├── .vitepress/
│   ├── config.mts          # VitePress 配置文件
│   ├── theme/              # 主题配置
│   └── dist/               # 构建输出目录
├── img/                    # 文档图片资源
├── public/                 # 静态资源
├── index.md                # 首页
└── *.md                    # 文档页面
```

## 文档内容

### 平台接口

- 余额查询、令牌管理、模型列表
- 模型统计、日志查询、消耗明细

### API 调用指南

- **OpenAI 格式**：文本对话、流式输出、图片分析、函数调用、TTS/STT
- **Gemini 格式**：文本、PDF/视频/音频分析、联网搜索
- **Claude 格式**：文本对话、图片分析、函数调用、缓存

### 多模态模型

- **绘图**：OpenAI DALL-E、豆包梦想、Gemini、Flux、百度
- **视频**：MiniMax 海螺、Sora2、Vidu、Kling
- **音频**：TTS、STT (Whisper、GPT-4o)
- **音乐**：Suno、MiniMax-music

### 第三方应用集成

Claude Code、Cherry Studio、Dify、Coze、ChatBox、VSCode Cline、Cursor 等

## 许可证

Copyright © DMXAPI
