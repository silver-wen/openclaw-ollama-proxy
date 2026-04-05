# OpenClaw 配置指南

本文档介绍如何在 OpenClaw 中配置和使用本地 Ollama 代理。

## 配置步骤

### 1. 启动代理服务器

首先启动代理服务器：

```bash
# 启动 Qwen 代理
node src/proxies/qwen-proxy.js

# 启动 DeepSeek 代理
node src/proxies/deepseek-proxy.js

# 或使用启动脚本同时启动两个代理
chmod +x scripts/start-all.sh
./scripts/start-all.sh
```

### 2. 配置 OpenClaw

#### 方法一：使用命令行配置

```bash
# 配置 Qwen 代理
openclaw config set models.local-qwen-proxy.url http://127.0.0.1:18890/v1
openclaw config set models.local-qwen-proxy.apiKey "not-needed"
openclaw config set models.local-qwen-proxy.type "openai"
openclaw config set models.local-qwen-proxy.defaultModel "qwen3:4b"

# 配置 DeepSeek 代理
openclaw config set models.local-deepseek-proxy.url http://127.0.0.1:18891/v1
openclaw config set models.local-deepseek-proxy.apiKey "not-needed"
openclaw config set models.local-deepseek-proxy.type "openai"
openclaw config set models.local-deepseek-proxy.defaultModel "deepseek-r1:7b"
```

#### 方法二：直接编辑配置文件

编辑 OpenClaw 配置文件（通常位于 `~/.openclaw/config.json`）：

```json
{
  "models": {
    "local-qwen-proxy": {
      "url": "http://127.0.0.1:18890/v1",
      "apiKey": "not-needed",
      "type": "openai",
      "defaultModel": "qwen3:4b"
    },
    "local-deepseek-proxy": {
      "url": "http://127.0.0.1:18891/v1",
      "apiKey": "not-needed",
      "type": "openai",
      "defaultModel": "deepseek-r1:7b"
    }
  }
}
```

### 3. 验证配置

```bash
# 查看配置
openclaw config get models.local-qwen-proxy
openclaw config get models.local-deepseek-proxy

# 测试连接
curl -X POST http://127.0.0.1:18890/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model":"qwen3:4b","messages":[{"role":"user","content":"你好"}]}'
```

## 在 OpenClaw 控制 UI 中使用

1. **打开 OpenClaw 控制界面**
   - 访问：http://127.0.0.1:18789
   - 或使用命令行：`openclaw dashboard`

2. **选择模型提供商**
   - 在模型选择下拉菜单中，选择：
     - **local-qwen-proxy** (Qwen Local Proxy)
     - **local-deepseek-proxy** (DeepSeek Local Proxy)

3. **选择模型**
   - 选择对应的模型：
     - **qwen3:4b** (Qwen 3 4B 参数)
     - **deepseek-r1:7b** (DeepSeek R1 7B 参数)

4. **开始对话**
   - 在聊天界面输入消息
   - 代理将调用本地 Ollama 模型并返回响应

## 配置别名（可选）

为了方便使用，可以配置别名：

```bash
# 配置 Qwen 别名
openclaw config set models.local-qwen-proxy.alias "Qwen-Local-Proxy"

# 配置 DeepSeek 别名
openclaw config set models.local-deepseek-proxy.alias "DeepSeek-Local-Proxy"
```

配置别名后，在 OpenClaw UI 中会显示更友好的名称。

## 故障排除

### 1. 代理无法连接

**症状**：OpenClaw 显示连接错误或超时

**解决方案**：
```bash
# 检查代理是否运行
ps aux | grep "qwen-proxy\|deepseek-proxy"

# 检查端口监听
netstat -an | grep 18890
netstat -an | grep 18891

# 重启代理
pkill -f "qwen-proxy\|deepseek-proxy"
node src/proxies/qwen-proxy.js &
node src/proxies/deepseek-proxy.js &
```

### 2. Ollama 服务不可用

**症状**：代理启动时显示 "Ollama 服务不可用"

**解决方案**：
```bash
# 检查 Ollama 服务
ollama list

# 启动 Ollama 服务
ollama serve

# 下载所需模型
ollama pull qwen3:4b
ollama pull deepseek-r1:7b
```

### 3. 模型响应慢

**症状**：模型响应时间较长

**解决方案**：
- 确保有足够的内存（建议 8GB+）
- 使用 GPU 加速（如果可用）
- 调整 Ollama 参数：
  ```bash
  # 设置 GPU 层数
  OLLAMA_NUM_GPU=4 ollama run qwen3:4b
  ```

## 高级配置

### 自定义端口

如果需要使用其他端口，修改代理启动参数：

```javascript
// 在代理文件中修改
const qwenProxy = new OllamaProxy({
  port: 19990,  // 自定义端口
  model: 'qwen3:4b',
  name: 'Qwen Local Proxy'
});
```

然后更新 OpenClaw 配置：
```bash
openclaw config set models.local-qwen-proxy.url http://127.0.0.1:19990/v1
```

### 添加新模型

1. 创建新的代理文件（参考 `src/proxies/qwen-proxy.js`）
2. 修改模型名称和端口
3. 更新 OpenClaw 配置

## 性能优化建议

1. **内存优化**：
   - 关闭不必要的应用程序
   - 增加虚拟内存（swap）

2. **模型优化**：
   - 使用量化版本模型（如 qwen3:4b-q4_K_M）
   - 调整上下文长度

3. **网络优化**：
   - 使用本地回环地址（127.0.0.1）
   - 避免网络代理干扰

## 安全注意事项

1. **本地运行**：代理仅在本地运行，不暴露到公网
2. **无需认证**：本地使用无需 API 密钥
3. **数据隐私**：所有数据在本地处理，不上传到云端

## 更新日志

### v1.0.0 (2026-04-05)
- 初始版本发布
- 支持 Qwen 和 DeepSeek 模型
- 完整的 OpenClaw 集成
- 详细的配置文档