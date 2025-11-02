import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Project, ProjectPhase } from '../types';

// localStorage 存储键名
const STORAGE_KEY = 'project-checklist-storage';

// 存储版本，用于数据迁移
const STORAGE_VERSION = 1;

interface ProjectStore {
  projects: Project[];
  currentUser: string;

  // Actions
  createProject: (
    project: Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'currentPhase' | 'stages'>
  ) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  toggleChecklistItem: (projectId: string, phase: ProjectPhase, itemId: string) => void;
  updateChecklistItemImages: (
    projectId: string,
    phase: ProjectPhase,
    itemId: string,
    screenshot?: string,
    designImage?: string
  ) => void;
  updateChecklistItemMetadata: (
    projectId: string,
    phase: ProjectPhase,
    itemId: string,
    remark?: string,
    link?: string
  ) => void;
  updateChecklistItemSimilarity: (
    projectId: string,
    phase: ProjectPhase,
    itemId: string,
    similarity: number
  ) => void;
  updateChecklistItemGrayInfo: (
    projectId: string,
    phase: ProjectPhase,
    itemId: string,
    grayCompanyIds?: string[],
    regressionContent?: string,
    testCases?: string[]
  ) => void;
  getProjectById: (id: string) => Project | undefined;
}

// 默认检查清单配置
const createDefaultStages = (): Project['stages'] => {
  return [
    {
      phase: ProjectPhase.DEV_SELF_TEST,
      title: '开发自测',
      items: [
        {
          id: 'dev_1',
          title: '代码合并到目标分支',
          required: true,
          completed: false,
          category: '代码管理',
        },
        {
          id: 'dev_2',
          title: '代码审查通过（Code Review）',
          required: true,
          completed: false,
          category: '代码质量',
        },
        {
          id: 'dev_3',
          title: '本地构建无错误',
          required: true,
          completed: false,
          category: '构建',
        },
        {
          id: 'dev_4',
          title: '单元测试通过（覆盖率>80%）',
          required: true,
          completed: false,
          category: '测试',
        },
        {
          id: 'dev_5',
          title: '集成测试通过',
          required: true,
          completed: false,
          category: '测试',
        },
        {
          id: 'dev_6',
          title: '依赖包版本检查（无高危漏洞）',
          required: true,
          completed: false,
          category: '安全',
        },
        {
          id: 'dev_7',
          title: '环境变量配置检查',
          required: true,
          completed: false,
          category: '配置',
        },
        {
          id: 'dev_8',
          title: '数据库迁移脚本验证',
          required: false,
          completed: false,
          category: '数据库',
        },
        {
          id: 'dev_9',
          title: 'API接口文档更新',
          required: false,
          completed: false,
          category: '文档',
        },
      ],
    },
    {
      phase: ProjectPhase.GRAY_RELEASE,
      title: '灰度发布',
      items: [
        {
          id: 'gray_1',
          title: '灰度服务器部署成功',
          required: true,
          completed: false,
          category: '部署',
        },
        {
          id: 'gray_2',
          title: '核心业务路径测试',
          required: true,
          completed: false,
          category: '功能测试',
        },
        {
          id: 'gray_2_1',
          title: '灰度配置（公司ID、回归内容、测试用例）',
          required: true,
          completed: false,
          category: '配置管理',
        },
        {
          id: 'gray_3',
          title: '性能测试（响应时间、并发量）',
          required: true,
          completed: false,
          category: '性能',
        },
        {
          id: 'gray_4',
          title: '安全扫描（SQL注入、XSS等）',
          required: true,
          completed: false,
          category: '安全',
        },
        {
          id: 'gray_5',
          title: '浏览器兼容性测试',
          required: true,
          completed: false,
          category: '兼容性',
        },
        {
          id: 'gray_6',
          title: '移动端适配测试',
          required: false,
          completed: false,
          category: '兼容性',
        },
        {
          id: 'gray_7',
          title: '数据库连接和查询性能检查',
          required: true,
          completed: false,
          category: '数据库',
        },
        {
          id: 'gray_8',
          title: '缓存功能验证（Redis等）',
          required: false,
          completed: false,
          category: '缓存',
        },
        {
          id: 'gray_9',
          title: '第三方服务依赖检查（API、SDK等）',
          required: true,
          completed: false,
          category: '依赖服务',
        },
        {
          id: 'gray_10',
          title: '日志输出正常',
          required: true,
          completed: false,
          category: '日志',
        },
        {
          id: 'gray_11',
          title: '监控告警配置检查',
          required: true,
          completed: false,
          category: '监控',
        },
        {
          id: 'gray_12',
          title: '用户体验测试（主要流程）',
          required: true,
          completed: false,
          category: '用户体验',
        },
      ],
    },
    {
      phase: ProjectPhase.PRE_ONLINE,
      title: '上线前确认',
      items: [
        {
          id: 'pre_1',
          title: '回滚方案验证（已测试回滚流程）',
          required: true,
          completed: false,
          category: '应急预案',
        },
        {
          id: 'pre_2',
          title: '数据库备份确认',
          required: true,
          completed: false,
          category: '数据备份',
        },
        {
          id: 'pre_3',
          title: '线上服务器部署成功',
          required: true,
          completed: false,
          category: '部署',
        },
        {
          id: 'pre_4',
          title: '上线时间窗口确认（避开高峰期）',
          required: true,
          completed: false,
          category: '上线计划',
        },
        {
          id: 'pre_5',
          title: '发布公告/通知相关人员',
          required: true,
          completed: false,
          category: '沟通',
        },
        {
          id: 'pre_6',
          title: '监控大盘检查（指标正常）',
          required: true,
          completed: false,
          category: '监控',
          link: '监控面板链接',
        },
        {
          id: 'pre_7',
          title: '依赖服务状态确认（第三方API、数据库等）',
          required: true,
          completed: false,
          category: '依赖服务',
        },
        {
          id: 'pre_8',
          title: 'CDN/静态资源更新确认',
          required: false,
          completed: false,
          category: '资源',
        },
        {
          id: 'pre_9',
          title: '开关/配置项确认（Feature Flag等）',
          required: false,
          completed: false,
          category: '配置',
        },
        {
          id: 'pre_10',
          title: '上传截图并与设计图对比',
          required: true,
          completed: false,
          needScreenshot: true,
          category: 'UI验收',
        },
        {
          id: 'pre_11',
          title: '上线检查清单已发送给团队审核',
          required: true,
          completed: false,
          category: '审核',
        },
      ],
    },
    {
      phase: ProjectPhase.POST_ONLINE,
      title: '上线后监控',
      items: [
        {
          id: 'post_1',
          title: '监控系统错误率（持续观察1小时）',
          required: true,
          completed: false,
          category: '错误监控',
          link: '错误监控链接',
        },
        {
          id: 'post_2',
          title: '性能监控（响应时间、吞吐量）',
          required: true,
          completed: false,
          category: '性能监控',
          link: '性能监控链接',
        },
        {
          id: 'post_3',
          title: '服务器资源监控（CPU、内存、磁盘）',
          required: true,
          completed: false,
          category: '资源监控',
          link: '资源监控链接',
        },
        {
          id: 'post_4',
          title: '数据库监控（连接数、慢查询、死锁）',
          required: true,
          completed: false,
          category: '数据库监控',
          link: '数据库监控链接',
        },
        {
          id: 'post_5',
          title: '日志监控（异常日志、错误日志）',
          required: true,
          completed: false,
          category: '日志监控',
          link: '日志查看链接',
        },
        {
          id: 'post_6',
          title: '业务数据监控（订单量、用户量等关键指标）',
          required: true,
          completed: false,
          category: '业务监控',
          link: '业务监控链接',
        },
        {
          id: 'post_7',
          title: '用户反馈收集（观察是否有异常反馈）',
          required: true,
          completed: false,
          category: '用户反馈',
        },
        {
          id: 'post_8',
          title: '缓存命中率监控',
          required: false,
          completed: false,
          category: '缓存监控',
          link: '缓存监控链接',
        },
        {
          id: 'post_9',
          title: '第三方服务调用监控（API调用成功率）',
          required: true,
          completed: false,
          category: '依赖服务监控',
          link: '服务监控链接',
        },
        {
          id: 'post_10',
          title: '安全监控（异常访问、攻击告警）',
          required: true,
          completed: false,
          category: '安全监控',
          link: '安全监控链接',
        },
        {
          id: 'post_11',
          title: '核心功能验证（上线后再次验证主要流程）',
          required: true,
          completed: false,
          category: '功能验证',
        },
        {
          id: 'post_12',
          title: '监控告警规则验证（触发测试告警）',
          required: true,
          completed: false,
          category: '告警',
        },
        {
          id: 'post_13',
          title: '上线后总结（记录问题、改进建议）',
          required: false,
          completed: false,
          category: '总结',
        },
      ],
    },
  ];
};

export const useProjectStore = create<ProjectStore>()(
  persist(
    (set, get) => ({
      projects: [],
      currentUser: '当前用户',

      createProject: (projectData) => {
        const newProject: Project = {
          ...projectData,
          id: `project_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          currentPhase: ProjectPhase.DEV_SELF_TEST,
          stages: createDefaultStages(),
        };
        set((state) => ({
          projects: [...state.projects, newProject],
        }));
      },

      updateProject: (id, updates) => {
        set((state) => {
          // 创建新的数组引用，确保 Zustand 能检测到变化
          const updatedProjects = state.projects.map((project) =>
            project.id === id
              ? { ...project, ...updates, updatedAt: new Date().toISOString() }
              : project
          );
          // 如果项目没有变化，也需要创建新数组以触发重新渲染
          return {
            projects: updatedProjects,
          };
        });
      },

      deleteProject: (id) => {
        set((state) => ({
          projects: state.projects.filter((project) => project.id !== id),
        }));
      },

      toggleChecklistItem: (projectId, phase, itemId) => {
        const state = get();
        const project = state.projects.find((p) => p.id === projectId);
        if (!project) return;

        const updatedStages = project.stages.map((stage) => {
          if (stage.phase !== phase) return stage;

          const updatedItems = stage.items.map((item) => {
            if (item.id !== itemId) return item;

            const isCompleting = !item.completed;
            return {
              ...item,
              completed: isCompleting,
              completedBy: isCompleting ? state.currentUser : undefined,
              completedAt: isCompleting ? new Date().toISOString() : undefined,
            };
          });

          return { ...stage, items: updatedItems };
        });

        // 检查是否可以进入下一阶段
        let currentPhase = project.currentPhase;
        const currentStageIndex = project.stages.findIndex((s) => s.phase === project.currentPhase);
        const currentStage = updatedStages[currentStageIndex];

        // 如果当前阶段所有必填项都完成了，且不是最后阶段，则进入下一阶段
        if (
          currentStage &&
          currentStage.items.every((item) => !item.required || item.completed) &&
          currentStageIndex < updatedStages.length - 1
        ) {
          const phases = Object.values(ProjectPhase);
          const currentPhaseIndex = phases.indexOf(currentPhase);
          if (currentPhaseIndex < phases.length - 1) {
            currentPhase = phases[currentPhaseIndex + 1];
          }
        }

        state.updateProject(projectId, {
          stages: updatedStages,
          currentPhase,
        });
      },

      updateChecklistItemImages: (projectId, phase, itemId, screenshot, designImage) => {
        set((state) => {
          const project = state.projects.find((p) => p.id === projectId);
          if (!project) return state;

          // 创建全新的对象引用，确保 Zustand 能检测到变化
          const updatedProjects = state.projects.map((p) => {
            if (p.id !== projectId) return p;

            const updatedStages = p.stages.map((stage) => {
              if (stage.phase !== phase) return stage;

              const updatedItems = stage.items.map((item) => {
                if (item.id !== itemId) return item;

                // 处理截图：如果参数传递了，则更新（空字符串表示删除）
                let finalScreenshot = item.screenshot;
                if (screenshot !== undefined) {
                  finalScreenshot = screenshot === '' ? undefined : screenshot;
                }

                // 处理设计图：如果参数传递了，则更新（空字符串表示删除）
                let finalDesignImage = item.designImage;
                if (designImage !== undefined) {
                  finalDesignImage = designImage === '' ? undefined : designImage;
                }
                const shouldComplete = !!finalScreenshot && !!finalDesignImage;
                const wasCompleted = item.completed;

                return {
                  ...item,
                  screenshot: finalScreenshot,
                  designImage: finalDesignImage,
                  // 如果上传了截图和设计图，自动标记为完成
                  completed: shouldComplete,
                  // 如果从未完成变为完成，记录完成人和完成时间
                  completedBy:
                    shouldComplete && !wasCompleted ? state.currentUser : item.completedBy,
                  completedAt:
                    shouldComplete && !wasCompleted ? new Date().toISOString() : item.completedAt,
                };
              });

              return { ...stage, items: updatedItems };
            });

            return {
              ...p,
              stages: updatedStages,
              updatedAt: new Date().toISOString(),
            };
          });

          // 调试日志
          const updatedItem = updatedProjects
            .find((p) => p.id === projectId)
            ?.stages.find((s) => s.phase === phase)
            ?.items.find((i) => i.id === itemId);

          console.log('Store更新: updateChecklistItemImages', {
            projectId,
            phase,
            itemId,
            screenshotParam:
              screenshot !== undefined ? (screenshot ? '有值' : '空字符串') : '未传递',
            designImageParam:
              designImage !== undefined ? (designImage ? '有值' : '空字符串') : '未传递',
            finalScreenshot: !!updatedItem?.screenshot,
            finalScreenshotLength: updatedItem?.screenshot?.length || 0,
            finalDesignImage: !!updatedItem?.designImage,
            finalDesignImageLength: updatedItem?.designImage?.length || 0,
          });

          return {
            ...state,
            projects: updatedProjects,
          };
        });
      },

      updateChecklistItemMetadata: (projectId, phase, itemId, remark, link) => {
        const state = get();
        const project = state.projects.find((p) => p.id === projectId);
        if (!project) return;

        const updatedStages = project.stages.map((stage) => {
          if (stage.phase !== phase) return stage;

          const updatedItems = stage.items.map((item) => {
            if (item.id !== itemId) return item;

            return {
              ...item,
              remark: remark !== undefined ? remark : item.remark,
              link: link !== undefined ? link : item.link,
            };
          });

          return { ...stage, items: updatedItems };
        });

        state.updateProject(projectId, {
          stages: updatedStages,
        });
      },

      updateChecklistItemSimilarity: (projectId, phase, itemId, similarity) => {
        const state = get();
        const project = state.projects.find((p) => p.id === projectId);
        if (!project) return;

        const updatedStages = project.stages.map((stage) => {
          if (stage.phase !== phase) return stage;

          const updatedItems = stage.items.map((item) => {
            if (item.id !== itemId) return item;

            return {
              ...item,
              similarity,
            };
          });

          return { ...stage, items: updatedItems };
        });

        state.updateProject(projectId, {
          stages: updatedStages,
        });
      },

      updateChecklistItemGrayInfo: (
        projectId,
        phase,
        itemId,
        grayCompanyIds,
        regressionContent,
        testCases
      ) => {
        set((state) => {
          const project = state.projects.find((p) => p.id === projectId);
          if (!project) return state;

          const updatedProjects = state.projects.map((p) => {
            if (p.id !== projectId) return p;

            const updatedStages = p.stages.map((stage) => {
              if (stage.phase !== phase) return stage;

              const updatedItems = stage.items.map((item) => {
                if (item.id !== itemId) return item;

                return {
                  ...item,
                  grayCompanyIds:
                    grayCompanyIds !== undefined ? grayCompanyIds : item.grayCompanyIds,
                  regressionContent:
                    regressionContent !== undefined ? regressionContent : item.regressionContent,
                  testCases: testCases !== undefined ? testCases : item.testCases,
                };
              });

              return { ...stage, items: updatedItems };
            });

            return {
              ...p,
              stages: updatedStages,
              updatedAt: new Date().toISOString(),
            };
          });

          return {
            ...state,
            projects: updatedProjects,
          };
        });
      },

      getProjectById: (id) => {
        return get().projects.find((project) => project.id === id);
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      version: STORAGE_VERSION,
      // 存储失败时的错误处理
      onRehydrateStorage: () => (_state, error) => {
        if (error) {
          console.error('存储恢复失败:', error);
        }
      },
      // 使用默认的序列化/反序列化
      // 注意：图片数据（base64）可能会占用较大存储空间
      // 如果 localStorage 超出限制，可以考虑压缩图片或使用 IndexedDB
    }
  )
);
