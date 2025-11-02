# Go 安装指南

## Windows 安装 Go

### 方法一：官方安装包（推荐）

1. **下载 Go**
   - 访问：https://golang.org/dl/
   - 或者：https://go.dev/dl/
   - 下载 Windows 版本（如：go1.21.x.windows-amd64.msi）

2. **运行安装程序**
   - 双击下载的 `.msi` 文件
   - 按照向导完成安装（默认安装到 `C:\Program Files\Go`）
   - 安装程序会自动设置环境变量

3. **验证安装**

   ```powershell
   go version
   ```

   应该显示类似：`go version go1.21.x windows/amd64`

4. **配置 GOPATH（可选）**
   - Go 1.11+ 使用模块模式，通常不需要设置 GOPATH
   - 如果需要，可以在环境变量中设置 `GOPATH`

### 方法二：使用包管理器

#### 使用 Chocolatey

```powershell
# 安装 Chocolatey（如果没有）
# 然后运行：
choco install golang
```

#### 使用 Scoop

```powershell
# 安装 Scoop（如果没有）
# 然后运行：
scoop install go
```

### 方法三：手动安装

1. 下载 ZIP 压缩包：https://go.dev/dl/go1.21.x.windows-amd64.zip
2. 解压到 `C:\Program Files\go`（或其他目录）
3. 添加到系统 PATH：
   - 右键"此电脑" -> 属性 -> 高级系统设置 -> 环境变量
   - 在"系统变量"中找到 `Path`，点击编辑
   - 添加 `C:\Program Files\go\bin`
4. 验证：打开新的 PowerShell，运行 `go version`

## 验证安装

```powershell
# 检查版本
go version

# 检查环境
go env
```

## 常见问题

### 问题1：`go: command not found`

- **原因**：Go 未正确添加到 PATH
- **解决**：检查环境变量 PATH 是否包含 Go 的 bin 目录

### 问题2：安装后仍无法使用

- **解决**：关闭并重新打开 PowerShell/终端

### 问题3：代理设置（可选）

如果需要设置 Go 代理（加速下载依赖）：

```powershell
go env -w GOPROXY=https://goproxy.cn,direct
go env -w GOSUMDB=sum.golang.google.cn
```

## 安装完成后

```powershell
# 进入项目目录
cd commit-server

# 下载依赖
go mod download

# 运行服务器
go run main.go
```

## 替代方案

如果不想安装 Go，可以使用项目中已有的 Node.js 测试服务器：

```powershell
# 在项目根目录运行
npm run test:commit-server
```

这个 Node.js 服务器功能相同，也是接收 `/getCommit` 接口。
