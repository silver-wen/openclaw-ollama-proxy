#!/bin/bash

# OpenClaw Ollama Proxy GitHub 发布脚本

set -e

echo "🚀 开始发布 OpenClaw Ollama Proxy 到 GitHub..."

# 检查是否在项目根目录
if [ ! -f "package.json" ]; then
    echo "❌ 错误：请在项目根目录运行此脚本"
    exit 1
fi

# 检查 git 是否安装
if ! command -v git &> /dev/null; then
    echo "❌ Git 未安装，请先安装 Git"
    exit 1
fi

# 检查是否有未提交的更改
if [ -n "$(git status --porcelain)" ]; then
    echo "⚠️  有未提交的更改，是否继续？(y/n)"
    read -r response
    if [[ ! "$response" =~ ^[Yy]$ ]]; then
        echo "❌ 发布取消"
        exit 1
    fi
fi

# 获取版本号
VERSION=$(node -p "require('./package.json').version")
echo "📦 当前版本: v$VERSION"

# 询问 GitHub 仓库 URL
echo ""
echo "📝 请输入 GitHub 仓库 URL（例如：https://github.com/yourusername/openclaw-ollama-proxy.git）"
read -p "仓库 URL: " REPO_URL

if [ -z "$REPO_URL" ]; then
    echo "❌ 必须提供 GitHub 仓库 URL"
    exit 1
fi

# 初始化 git 仓库（如果尚未初始化）
if [ ! -d ".git" ]; then
    echo "🔧 初始化 Git 仓库..."
    git init
fi

# 添加远程仓库
echo "🔗 设置远程仓库..."
git remote remove origin 2>/dev/null || true
git remote add origin "$REPO_URL"

# 添加所有文件
echo "📁 添加文件到 Git..."
git add .

# 提交更改
echo "💾 提交更改..."
git commit -m "发布 v$VERSION - OpenClaw Ollama Proxy 插件

功能特性：
- ✅ 本地大模型支持（Qwen、DeepSeek）
- ✅ 断网可用，无需 API 密钥
- ✅ OpenAI 兼容格式
- ✅ 完整的 OpenClaw 集成
- ✅ 详细的配置文档

更新内容：
- 初始版本发布
- 支持 Qwen3:4b 和 DeepSeek-R1:7b 模型
- 提供完整的配置指南
- 包含测试脚本和启动脚本"

# 创建标签
echo "🏷️  创建版本标签 v$VERSION..."
git tag -a "v$VERSION" -m "版本 v$VERSION - OpenClaw Ollama Proxy"

# 推送到 GitHub
echo "🚀 推送到 GitHub..."
git push -u origin main --tags

if [ $? -eq 0 ]; then
    echo ""
    echo "🎉 发布成功！"
    echo ""
    echo "📊 项目信息："
    echo "   版本: v$VERSION"
    echo "   仓库: $REPO_URL"
    echo ""
    echo "🔗 访问 GitHub 仓库查看："
    echo "   $(echo $REPO_URL | sed 's/\.git$//')"
    echo ""
    echo "📦 安装和使用："
    echo "   # 克隆仓库"
    echo "   git clone $REPO_URL"
    echo "   cd openclaw-ollama-proxy"
    echo ""
    echo "   # 启动代理"
    echo "   npm run start:qwen"
    echo "   npm run start:deepseek"
    echo ""
    echo "   # 配置 OpenClaw"
    echo "   参考 docs/openclaw-config.md"
else
    echo "❌ 推送失败，请检查网络连接和仓库权限"
    exit 1
fi

echo ""
echo "✅ 发布流程完成！"