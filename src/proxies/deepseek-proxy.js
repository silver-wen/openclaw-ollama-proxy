#!/usr/bin/env node

/**
 * OpenClaw DeepSeek 本地代理
 * 连接本地 Ollama 的 deepseek-r1:7b 模型
 */

const OllamaProxy = require('./base-proxy');

// 创建 DeepSeek 代理实例
const deepseekProxy = new OllamaProxy({
  port: 18891,
  model: 'deepseek-r1:7b',
  name: 'DeepSeek Local Proxy (deepseek-r1:7b)'
});

// 启动代理
deepseekProxy.start();

// 处理退出信号
process.on('SIGINT', () => {
  console.log('\n🛑 收到停止信号，正在关闭代理...');
  deepseekProxy.stop();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 收到终止信号，正在关闭代理...');
  deepseekProxy.stop();
  process.exit(0);
});

// 未捕获异常处理
process.on('uncaughtException', (err) => {
  console.error(`❌ 未捕获异常: ${err.message}`);
  console.error(err.stack);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error(`❌ 未处理的 Promise 拒绝: ${reason}`);
});