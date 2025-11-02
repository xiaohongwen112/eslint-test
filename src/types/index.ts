// 项目阶段枚举
export enum ProjectPhase {
  DEV_SELF_TEST = 'dev_self_test', // 开发自测
  GRAY_RELEASE = 'gray_release', // 灰度发布
  PRE_ONLINE = 'pre_online', // 上线前确认
  POST_ONLINE = 'post_online', // 上线后监控
}

// 项目模块枚举
export enum ProjectModule {
  FLIGHT = 'flight', // 机票
  TRAIN = 'train', // 火车票
  HOTEL = 'hotel', // 酒店
}

// 检查项状态
export interface ChecklistItem {
  id: string;
  title: string;
  required: boolean; // 是否必填
  completed: boolean;
  completedBy?: string; // 完成人
  completedAt?: string; // 完成时间
  needScreenshot?: boolean; // 是否需要上传截图
  screenshot?: string; // 截图（base64或URL）
  designImage?: string; // 设计图（base64或URL）
  similarity?: number; // 图片相似度 (0-100)
  remark?: string; // 备注信息
  link?: string; // 关联链接（如监控面板、日志链接等）
  category?: string; // 分类（如：性能、安全、日志等）
  grayCompanyIds?: string[]; // 灰度公司ID列表
  regressionContent?: string; // 回归测试内容
  testCases?: string[]; // 测试用例列表
}

// 检查清单阶段
export interface ChecklistStage {
  phase: ProjectPhase;
  title: string;
  items: ChecklistItem[];
}

// 项目信息
export interface Project {
  id: string;
  name: string;
  version: string;
  requirement: string; // 需求名称
  owner: string; // 负责人
  module: ProjectModule; // 项目模块（机票/火车票/酒店）
  createdAt: string;
  updatedAt: string;
  currentPhase: ProjectPhase;
  stages: ChecklistStage[];
}

// 项目统计信息
export interface ProjectStats {
  totalItems: number;
  completedItems: number;
  completionRate: number; // 完成率 0-100
}
