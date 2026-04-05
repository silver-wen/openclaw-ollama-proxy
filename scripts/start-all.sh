#!/bin/bash

# OpenClaw Ollama 代理启动脚本
# 同时启动 Qwen 和 DeepSeek 代理

echo "🚀 启动 OpenClaw Ollama 代理集群..."

# 检查 Node.js 是否安装
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装，请先安装 Node.js"
    exit 1
fi

# 检查 Ollama 是否运行
if ! curl -s http://127.0.0.1:11434/api/tags > /dev/null; then
    echo "⚠️  Ollama 服务未运行或不可访问"
    echo "   请先启动 Ollama: ollama serve"
    echo "   或安装 Ollama: https://ollama.ai"
fi

# 启动 Qwen 代理
echo "🔧 启动 Qwen 代理 (qwen3:4b)..."
node src/proxies/qwen-proxy.js &
QWEN_PID=$!
echo "✅ Qwen 代理已启动 (PID: $QWEN_PID)"

# 等待 2 秒
sleep 2

# 启动 DeepSeek 代理
echo "🔧 启动 DeepSeek 代理 (deepseek-r1:7b)..."
node src/proxies/deepseek-proxy.js &
DEEPSEEK_PID=$!
echo "✅ DeepSeek 代理已启动 (PID: $DEEPSEEK_PID)"

echo ""
echo "🎉 代理集群启动完成！"
echo ""
echo "📡 代理端点:"
echo "   Qwen:     http://127.0.0.1:18890/v1/chat/completions"
echo "   DeepSeek: http://127.0.0.1:18891/v1/chat/completions"
echo ""
echo "🤖 模型:"
echo "   Qwen:     qwen3:4b"
echo "   DeepSeek: deepseek-r1:7b"
echo ""
echo "🛑 停止所有代理: kill $QWEN_PID $DEEPSEEK_PID"
echo ""

# 等待用户输入退出
read -p "按 Enter 键停止所有代理..."

# 停止代理
echo "🛑 正在停止代理..."
kill $QWEN_PID $DEEPSEEK_PID 2>/dev/null
wait $QWEN_PID $DEEPSEEK_PID 2>/dev/null

echo "✅ 所有代理已停止"