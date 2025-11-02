package main

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/fatih/color"
)

// CommitReport 定义接收的数据结构
type CommitReport struct {
	Timestamp   string                 `json:"timestamp"`
	ProjectID   string                 `json:"projectId"`
	Git         *GitInfo              `json:"git"`
	IgnoreStatus map[string]bool       `json:"ignoreStatus"`
	ESLint      *ESLintInfo           `json:"eslint"`
	CodeChanges []CodeChange          `json:"codeChanges"`
	Environment *EnvironmentInfo      `json:"environment"`
}

type GitInfo struct {
	CommitHash    string   `json:"commitHash"`
	CommitMessage string   `json:"commitMessage"`
	Author        Author   `json:"author"`
	CommitDate    string   `json:"commitDate"`
	Branch        string   `json:"branch"`
	ChangedFiles  []string `json:"changedFiles"`
	FileCount     int      `json:"fileCount"`
}

type Author struct {
	Name  string `json:"name"`
	Email string `json:"email"`
}

type ESLintInfo struct {
	Success       bool        `json:"success"`
	TotalFiles    int         `json:"totalFiles"`
	FilesWithIssues int       `json:"filesWithIssues"`
	ErrorCount    int         `json:"errorCount"`
	WarningCount  int         `json:"warningCount"`
	Files         []FileIssue `json:"files"`
}

type FileIssue struct {
	FilePath     string    `json:"filePath"`
	ErrorCount   int       `json:"errorCount"`
	WarningCount int       `json:"warningCount"`
	Messages     []Message `json:"messages"`
}

type Message struct {
	Line     int    `json:"line"`
	Column   int    `json:"column"`
	RuleID   string `json:"ruleId"`
	Message  string `json:"message"`
	Severity string `json:"severity"`
}

type CodeChange struct {
	FilePath string `json:"filePath"`
	Diff     string `json:"diff"`
}

type EnvironmentInfo struct {
	NodeVersion string `json:"nodeVersion"`
	Platform    string `json:"platform"`
	Cwd         string `json:"cwd"`
}

type Response struct {
	Success   bool   `json:"success"`
	Message   string `json:"message,omitempty"`
	Timestamp string `json:"timestamp,omitempty"`
	Error     string `json:"error,omitempty"`
}

func main() {
	// 创建彩色输出
	cyan := color.New(color.FgCyan)
	green := color.New(color.FgGreen)
	yellow := color.New(color.FgYellow)
	red := color.New(color.FgRed)
	blue := color.New(color.FgBlue)

	port := os.Getenv("PORT")
	if port == "" {
		port = "3000"
	}

	// 设置路由
	http.HandleFunc("/getCommit", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
			return
		}

		// 解析 JSON 数据
		var report CommitReport
		decoder := json.NewDecoder(r.Body)
		if err := decoder.Decode(&report); err != nil {
			log.Printf("解析 JSON 失败: %v", err)
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusBadRequest)
			json.NewEncoder(w).Encode(Response{
				Success: false,
				Error:   "Invalid JSON",
			})
			return
		}

		// 显示接收到的数据
		fmt.Println()
		cyan.Println("═══════════════════════════════════════════════════════════════════")
		green.Println("✅ 收到 Commit 上报数据")
		cyan.Println("═══════════════════════════════════════════════════════════════════")
		fmt.Println()

		// 基本信息
		blue.Println("📊 基本信息:")
		fmt.Printf("   时间戳: %s\n", report.Timestamp)
		fmt.Printf("   项目ID: %s\n", report.ProjectID)
		fmt.Println()

		// Git 信息
		if report.Git != nil {
			blue.Println("👤 Git 信息:")
			fmt.Printf("   提交哈希: %s\n", report.Git.CommitHash)
			fmt.Printf("   提交信息: %s\n", report.Git.CommitMessage)
			yellow.Printf("   提交人: %s <%s>\n", report.Git.Author.Name, report.Git.Author.Email)
			fmt.Printf("   分支: %s\n", report.Git.Branch)
			fmt.Printf("   变更文件数: %d\n", report.Git.FileCount)
			if len(report.Git.ChangedFiles) > 0 {
				fmt.Println("   文件列表:")
				for _, file := range report.Git.ChangedFiles {
					fmt.Printf("     - %s\n", file)
				}
			}
			fmt.Println()
		}

		// 忽略状态
		if len(report.IgnoreStatus) > 0 {
			blue.Println("🚫 忽略状态:")
			var ignoredFiles []string
			var notIgnoredFiles []string
			for file, ignored := range report.IgnoreStatus {
				if ignored {
					ignoredFiles = append(ignoredFiles, file)
				} else {
					notIgnoredFiles = append(notIgnoredFiles, file)
				}
			}
			fmt.Printf("   被忽略文件数: %d\n", len(ignoredFiles))
			fmt.Printf("   未忽略文件数: %d\n", len(notIgnoredFiles))
			if len(ignoredFiles) > 0 {
				fmt.Println("   被忽略的文件:")
				for _, file := range ignoredFiles {
					yellow.Printf("     - %s ✓ 被忽略\n", file)
				}
			}
			if len(notIgnoredFiles) > 0 {
				fmt.Println("   未忽略的文件:")
				for _, file := range notIgnoredFiles {
					green.Printf("     - %s ✗ 未忽略\n", file)
				}
			}
			fmt.Println()
		}

		// ESLint 信息
		if report.ESLint != nil {
			blue.Println("🔍 ESLint 信息:")
			if report.ESLint.Success {
				green.Printf("   检查成功: 是\n")
			} else {
				red.Printf("   检查成功: 否\n")
			}
			fmt.Printf("   错误数: %d\n", report.ESLint.ErrorCount)
			fmt.Printf("   警告数: %d\n", report.ESLint.WarningCount)
			if len(report.ESLint.Files) > 0 {
				fmt.Printf("   有问题的文件数: %d\n", len(report.ESLint.Files))
			}
			fmt.Println()
		}

		// 代码变更
		if len(report.CodeChanges) > 0 {
			blue.Println("💻 代码变更:")
			fmt.Printf("   变更文件数: %d\n", len(report.CodeChanges))
			for i, change := range report.CodeChanges {
				fmt.Printf("\n   %d. %s\n", i+1, change.FilePath)
				// 简单显示 diff（实际项目中可以更详细地解析和显示）
				lines := splitLines(change.Diff)
				maxLines := 10
				if len(lines) > maxLines {
					lines = lines[:maxLines]
				}
				for _, line := range lines {
					if len(line) > 0 && line[0] == '+' {
						green.Printf("      %s\n", line)
					} else if len(line) > 0 && line[0] == '-' {
						red.Printf("      %s\n", line)
					} else {
						fmt.Printf("      %s\n", line)
					}
				}
				if len(splitLines(change.Diff)) > maxLines {
					yellow.Printf("      ... (还有更多内容)\n")
				}
			}
			fmt.Println()
		}

		// 环境信息
		if report.Environment != nil {
			blue.Println("🌍 环境信息:")
			fmt.Printf("   Node 版本: %s\n", report.Environment.NodeVersion)
			fmt.Printf("   平台: %s\n", report.Environment.Platform)
			fmt.Printf("   工作目录: %s\n", report.Environment.Cwd)
			fmt.Println()
		}

		cyan.Println("═══════════════════════════════════════════════════════════════════")
		fmt.Println()

		// 返回成功响应
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(Response{
			Success:   true,
			Message:   "数据接收成功",
			Timestamp: time.Now().Format(time.RFC3339),
		})
	})

	// 健康检查端点
	http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(Response{
			Success:   true,
			Message:   "Server is running",
			Timestamp: time.Now().Format(time.RFC3339),
		})
	})

	// 启动服务器
	cyan.Println("═══════════════════════════════════════════════════════════════════")
	green.Println("🚀 Commit 上报服务器已启动")
	cyan.Println("═══════════════════════════════════════════════════════════════════")
	fmt.Println()
	cyan.Printf("📍 监听地址: http://localhost:%s/getCommit\n", port)
	cyan.Println("💡 现在可以提交代码或运行: npm run commit:report")
	yellow.Println("⚠️  按 Ctrl+C 停止服务器")
	fmt.Println()

	log.Fatal(http.ListenAndServe(":"+port, nil))
}

// splitLines 辅助函数：按行分割字符串
func splitLines(s string) []string {
	var lines []string
	current := ""
	for _, char := range s {
		if char == '\n' {
			lines = append(lines, current)
			current = ""
		} else {
			current += string(char)
		}
	}
	if current != "" {
		lines = append(lines, current)
	}
	return lines
}

