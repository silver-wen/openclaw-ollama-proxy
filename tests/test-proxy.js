#!/usr/bin/env node

/**
 * OpenClaw Ollama 代理测试脚本
 */

const http = require('http');

// 测试配置
const TEST_CONFIG = {
  qwen: {
    url: 'http://127.0.0.1:18890/v1/chat/completions',
    model: 'qwen3:4b'
  },
  deepseek: {
    url: 'http://127.0.0.1:18891/v1/chat/completions',
    model: 'deepseek-r1:7b'
  }
};

// 测试函数
function testProxy(config, name) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      model: config.model,
      messages: [
        {
          role: 'user',
          content: '你好，请回复"测试成功"'
        }
      ],
      max_tokens: 50
    });

    const options = {
      hostname: '127.0.0.1',
      port: config.url.split(':')[2].split('/')[0],
      path: '/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      },
      timeout: 30000
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          if (res.statusCode === 200) {
            console.log(`✅ ${name} 代理测试成功`);
            console.log(`   状态码: ${res.statusCode}`);
            console.log(`   响应: ${result.choices[0].message.content.substring(0, 50)}...`);
            resolve(true);
          } else {
            console.log(`❌ ${name} 代理测试失败`);
            console.log(`   状态码: ${res.statusCode}`);
            console.log(`   错误: ${result.error?.message || '未知错误'}`);
            resolve(false);
          }
        } catch (error) {
          console.log(`❌ ${name} 代理响应解析失败: ${error.message}`);
          resolve(false);
        }
      });
    });

    req.on('error', (err) => {
      console.log(`❌ ${name} 代理连接失败: ${err.message}`);
      resolve(false);
    });

    req.on('timeout', () => {
      console.log(`⏰ ${name} 代理请求超时`);
      req.destroy();
      resolve(false);
    });

    req.write(postData);
    req.end();
  });
}

// 主测试函数
async function runTests() {
  console.log('🧪 开始 OpenClaw Ollama 代理测试...\n');

  // 测试 Qwen 代理
  console.log('1. 测试 Qwen 代理...');
  const qwenResult = await testProxy(TEST_CONFIG.qwen, 'Qwen');
  
  console.log('\n2. 测试 DeepSeek 代理...');
  const deepseekResult = await testProxy(TEST_CONFIG.deepseek, 'DeepSeek');

  console.log('\n📊 测试结果汇总:');
  console.log(`   Qwen 代理: ${qwenResult ? '✅ 通过' : '❌ 失败'}`);
  console.log(`   DeepSeek 代理: ${deepseekResult ? '✅ 通过' : '❌ 失败'}`);

  if (qwenResult && deepseekResult) {
    console.log('\n🎉 所有代理测试通过！');
    process.exit(0);
  } else {
    console.log('\n⚠️  部分代理测试失败，请检查配置和代理状态');
    process.exit(1);
  }
}

// 运行测试
runTests().catch((error) => {
  console.error(`❌ 测试运行失败: ${error.message}`);
  process.exit(1);
});