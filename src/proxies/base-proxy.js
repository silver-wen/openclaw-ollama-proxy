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





// ==================== 核心提取函数 ====================

/**
 * 从OpenClaw消息中提取用户文本（主函数）
 * @param {any} message - 原始消息
 * @returns {string} 提取到的用户文本
 */
extractUserTextFromMessage(message) {
  console.log('🔍 开始提取用户文本');
  
  // 记录原始消息类型用于调试
  console.log('📊 消息类型:', typeof message);
  console.log('📊 是数组吗:', Array.isArray(message));
  
  // 如果是数组，记录长度和内容
  if (Array.isArray(message)) {
    console.log('📊 数组长度:', message.length);
    if (message.length > 0) {
      console.log('📊 第一个元素类型:', typeof message[0]);
      console.log('📊 第一个元素:', message[0]);
    }
  }
  
  // 如果是对象，记录键
  if (message && typeof message === 'object' && !Array.isArray(message)) {
    console.log('📊 对象键:', Object.keys(message));
  }
  
  // 提取文本
  const userText = this.extractText(message);
  
  if (userText) {
    console.log('✅ 提取的用户内容:', userText);
  } else {
    console.log('⚠️ 未找到用户消息，返回空字符串');
  }
  
  return userText;
}

/**
 * 实际提取逻辑
 */
extractText(input) {
  // 1. 处理字符串
  if (typeof input === 'string') {
    return this.extractFromString(input);
  }
  
  // 2. 处理数组
  if (Array.isArray(input)) {
    return this.extractFromArray(input);
  }
  
  // 3. 处理对象
  if (input && typeof input === 'object') {
    return this.extractFromObject(input);
  }
  
  return '';
}

/**
 * 从字符串提取
 */
extractFromString(str) {
  if (!str) return '';
  
  // 匹配 OpenClaw 时间戳格式: [Mon 2026-04-06 19:14 GMT+8] 消息内容
  const timestampPattern = /\[(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}\s+GMT[+-]\d+\]\s*(.+)/;
  const match = str.match(timestampPattern);
  
  if (match && match[1]) {
    return match[1].trim();
  }
  
  // 如果没有时间戳，返回去除空格的字符串
  return str.trim();
}

/**
 * 从数组提取
 */
extractFromArray(arr) {
  if (!Array.isArray(arr)) return '';
  
  // 遍历数组查找文本
  for (const item of arr) {
    if (!item) continue;
    
    // 如果是文本对象 {type: 'text', text: '...'}
    if (typeof item === 'object' && item.type === 'text' && item.text) {
      const text = this.extractFromString(item.text);
      if (text) return text;
    }
    
    // 如果是字符串
    if (typeof item === 'string') {
      const text = this.extractFromString(item);
      if (text) return text;
    }
    
    // 如果是嵌套对象
    if (typeof item === 'object') {
      const text = this.extractFromObject(item);
      if (text) return text;
    }
  }
  
  return '';
}

/**
 * 从对象提取
 */
extractFromObject(obj) {
  if (!obj || typeof obj !== 'object') return '';
  
  // 检查常见属性
  const properties = ['text', 'message', 'content', 'value', 'data'];
  
  for (const prop of properties) {
    if (obj[prop] !== undefined && obj[prop] !== null) {
      // 如果是字符串
      if (typeof obj[prop] === 'string') {
        const text = this.extractFromString(obj[prop]);
        if (text) return text;
      }
      
      // 如果是数组
      if (Array.isArray(obj[prop])) {
        const text = this.extractFromArray(obj[prop]);
        if (text) return text;
      }
      
      // 如果是对象
      if (typeof obj[prop] === 'object') {
        const text = this.extractFromObject(obj[prop]);
        if (text) return text;
      }
    }
  }
  
  return '';
}




  // 提取用户消息文本（处理 OpenClaw 格式）
  extractUserText(text) {
    if (text === null || text === undefined) return '';
    
    // 如果是字符串，直接返回
    if (typeof text === 'string') return text;
    
    return  this.extractUserTextFromMessage(text);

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
    
    return promptStr + "\n\n请根据以上对话给出简洁的回答：\n";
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
          
          //console.log(`大模型返回：${data}`);
          //const result = JSON.parse(data);
          //callback(null, result.response);
          callback(null, data);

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
                console.log(`error：  ${err}`);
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

/*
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
*/

                  //  console.log(`\n response：  ${response}\n`);

                            // 按行分割处理多个 JSON 对象
                            let buffer = '';
                            let hasSentResponse = false;
                            const lines = response.split('\n');
                            buffer = lines.pop(); // 保留未完成的行
                            
                            //console.log(`\n\n📊 收到 ${lines.length} 行数据，缓冲区剩余: ${buffer.length} 字符`);
                            let line = response;
                           // for (const line of lines) {
                              //  console.log(`行： ${line}`);
                                if (line.trim()) {
                                   // console.log(`📄 处理行: ${line.substring(0, 100)}${line.length > 100 ? '...' : ''}`);
                                    try {
                                        const data = JSON.parse(line);
                                        if(data.response !='') {
                                           console.log(`🔍 解析结果: response="${data.response || '(空)'}", done=${data.done}`);
                                        }
                                        if (data.response && data.response.trim()) {
                                            // 转换为 OpenAI 流式格式
                                            const event = {
                                                id: 'chatcmpl-' + Date.now(),
                                                object: 'chat.completion.chunk',
                                                created: Math.floor(Date.now() / 1000),
                                                model: this.model,
                                                choices: [{
                                                    index: 0,
                                                    delta: { content: data.response },
                                                    finish_reason: data.done ? 'stop' : null
                                                }]
                                            };
                                            
                                           // console.log(`📤 发送 SSE 事件，内容长度: ${data.response.length} 字符`);
                                            res.write(`data: ${JSON.stringify(event)}\n\n`);
                                            hasSentResponse = true;
                                        } else if (data.response === '') {
                                           // console.log('⚠️ 收到空响应，跳过');
                                        }
                                        
                                        if (data.done) {
                                           // console.log('🏁 收到完成信号，发送 [DONE]');
                                            
                                            // 如果完成时还没有发送过任何响应，发送默认响应
                                            if (!hasSentResponse) {
                                                //console.log('⚠️ 完成时没有有效响应，发送默认响应');
                                                const defaultEvent = {
                                                    id: 'chatcmpl-' + Date.now(),
                                                    object: 'chat.completion.chunk',
                                                    created: Math.floor(Date.now() / 1000),
                                                    model: this.model,
                                                    choices: [{
                                                        index: 0,
                                                        delta: { content: 'I received your message. How can I help you?' },
                                                        finish_reason: 'stop'
                                                    }]
                                                };
                                                res.write(`data: ${JSON.stringify(defaultEvent)}\n\n`);
                                            }
                                            
                                            res.write('data: [DONE]\n\n');
                                            res.end();
                                            console.log('✅ 流式响应完成');
                                        }
                                    } catch (e) {
                                        console.log(`❌ 解析失败: ${e.message}`);
                                    }
                                }
                          //  }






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
