/**
 * OpenClaw Ollama 代理基础类
 * 提供通用的代理功能
 */

const http = require('http');

class OllamaProxy {
  constructor(options = {}) {
    this.port = options.port || 18890;
    this.model = options.model || 'qwen3:4b';
    this.name = options.name || 'Ollama Proxy';
    this.server = null;
  }

  // 检查 Ollama 服务是否可用
  checkOllama(callback) {
    const testReq = http.request({
      hostname: '127.0.0.1',
      port: 11434,
      path: '/api/tags',
      method: 'GET',
      timeout: 3000
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          callback(true, result);
        } catch (e) {
          callback(false, null);
        }
      });
    });

    testReq.on('error', () => callback(false, null));
    testReq.on('timeout', () => {
      testReq.destroy();
      callback(false, null);
    });

    testReq.end();
  }

  // 提取用户消息文本（处理 OpenClaw 格式）
  extractUserText(text) {
    if (text === null || text === undefined) return '';
    
    // 如果是字符串，直接返回
    if (typeof text === 'string') return text;
    
    // 如果是数组，查找第一个文本项
    if (Array.isArray(text)) {
      for (const item of text) {
        if (item && typeof item === 'object' && item.text) {
          return String(item.text);
        }
        if (typeof item === 'string') {
          return item;
        }
      }
      return '';
    }
    
    // 如果是对象，尝试提取文本
    if (typeof text === 'object') {
      const str = text.text || text.message || text.content || text.prompt;
      if (str !== undefined) {
        return String(str);
      }
      return '[Object]';
    }
    
    // 其他类型转换为字符串
    return String(text);
  }

  // 构建提示
  buildPrompt(messages) {
    let prompt = '';
    
    for (const msg of messages.slice(-5)) {
      if (msg.role === 'user') {
        const content = this.extractUserText(msg.content);
        const contentStr = String(content || '');
        if (contentStr.trim()) {
          prompt += `用户: ${contentStr}\n`;
        }
      } else if (msg.role === 'assistant' && msg.content) {
        const assistantContent = String(msg.content || '');
        if (assistantContent.trim()) {
          prompt += `助手: ${assistantContent}\n`;
        }
      }
    }
    
    const promptStr = String(prompt || '');
    if (!promptStr.trim()) {
      return "请说点什么吧";
    }
    
    return promptStr + "\n请回复:";
  }

  // 调用 Ollama API
  callOllama(prompt, callback) {
    const postData = JSON.stringify({
      model: this.model,
      prompt: prompt,
      stream: false
    });

    const req = http.request({
      hostname: '127.0.0.1',
      port: 11434,
      path: '/api/generate',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      },
      timeout: 60000
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          callback(null, result.response);
        } catch (e) {
          callback(e, null);
        }
      });
    });

    req.on('error', (err) => callback(err, null));
    req.on('timeout', () => {
      req.destroy();
      callback(new Error('Ollama request timeout'), null);
    });

    req.write(postData);
    req.end();
  }

  // 启动代理服务器
  start() {
    console.log(`🚀 启动 ${this.name}...`);
    console.log(`🔍 检查 Ollama 服务...`);

    this.checkOllama((available, tags) => {
      if (available) {
        console.log(`✅ Ollama 服务可用`);
        if (tags && tags.models) {
          console.log(`📋 可用模型: ${tags.models.map(m => m.name).join(', ')}`);
        }
      } else {
        console.log(`⚠️  Ollama 服务不可用，代理仍将启动`);
      }

      this.server = http.createServer((req, res) => {
        if (req.method === 'POST' && req.url === '/v1/chat/completions') {
          let body = '';
          req.on('data', (chunk) => body += chunk);
          req.on('end', () => {
            try {
              const data = JSON.parse(body);
              const messages = data.messages || [];
              const prompt = this.buildPrompt(messages);
              
              console.log(`📨 收到请求 - 模型: ${this.model}`);
              console.log(`📝 提示: ${prompt.substring(0, 100)}...`);

              this.callOllama(prompt, (err, response) => {
                if (err) {
                  console.error(`❌ Ollama 调用失败: ${err.message}`);
                  res.writeHead(500, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify({
                    error: {
                      message: `Ollama error: ${err.message}`,
                      type: 'server_error'
                    }
                  }));
                } else {
                  const completion = {
                    id: 'chatcmpl-' + Date.now(),
                    object: 'chat.completion',
                    created: Math.floor(Date.now() / 1000),
                    model: this.model,
                    choices: [{
                      index: 0,
                      message: {
                        role: 'assistant',
                        content: response
                      },
                      finish_reason: 'stop'
                    }],
                    usage: {
                      prompt_tokens: 0,
                      completion_tokens: 0,
                      total_tokens: 0
                    }
                  };
                  
                  res.writeHead(200, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify(completion));
                  console.log(`✅ 响应发送成功`);
                }
              });
            } catch (error) {
              console.error(`❌ 请求解析错误: ${error.message}`);
              res.writeHead(400, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({
                error: {
                  message: `Invalid request: ${error.message}`,
                  type: 'invalid_request_error'
                }
              }));
            }
          });
        } else {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            error: {
              message: 'Not Found',
              type: 'invalid_request_error'
            }
          }));
        }
      });

      this.server.listen(this.port, '127.0.0.1', () => {
        console.log(`✅ 代理服务器运行在 http://127.0.0.1:${this.port}/v1`);
        console.log(`📡 端点: POST /v1/chat/completions`);
        console.log(`🤖 目标模型: ${this.model}`);
        console.log(`🔄 等待请求...`);
      });

      this.server.on('error', (err) => {
        console.error(`❌ 服务器错误: ${err.message}`);
      });
    });
  }

  // 停止代理服务器
  stop() {
    if (this.server) {
      this.server.close(() => {
        console.log(`🛑 ${this.name} 已停止`);
      });
    }
  }
}

module.exports = OllamaProxy;