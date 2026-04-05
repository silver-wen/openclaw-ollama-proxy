#!/usr/bin/env node

/**
 * OpenClaw Qwen 本地代理
 * 连接本地 Ollama 的 qwen3:4b 模型
 */

const OllamaProxy = require('./base-proxy');

// 创建 Qwen 代理实例
const qwenProxy = new OllamaProxy({
  port: 18890,
  model: 'qwen3:4b',
  name: 'Qwen Local Proxy (qwen3:4b)'
});

// 启动代理
qwenProxy.start();

// 处理退出信号
process.on('SIGINT', () => {
  console.log('\n🛑 收到停止信号，正在关闭代理...');
  qwenProxy.stop();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 收到终止信号，正在关闭代理...');
  qwenProxy.stop();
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