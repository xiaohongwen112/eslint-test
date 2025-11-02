import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  Card,
  Table,
  Tag,
  Progress,
  Popconfirm,
  Space,
  Typography,
  Radio,
  Badge,
} from 'antd';
import {
  PlusOutlined,
  EyeOutlined,
  DeleteOutlined,
  CarOutlined,
  HomeOutlined,
} from '@ant-design/icons';
import { useProjectStore } from '../stores/projectStore';
import { Project, ProjectModule } from '../types';

const { Title } = Typography;
console.log('ProjectList1', A);

const ProjectList: React.FC = () => {
  const navigate = useNavigate();
  const { projects, deleteProject } = useProjectStore();
  const [moduleFilter, setModuleFilter] = useState<ProjectModule | 'all'>('all');

  // 获取模块显示信息
  const getModuleInfo = (module: ProjectModule) => {
    const moduleMap = {
      [ProjectModule.FLIGHT]: {
        label: '机票',
        color: 'blue',
        icon: <CarOutlined />,
      },
      [ProjectModule.TRAIN]: {
        label: '火车票',
        color: 'green',
        icon: <span>🚄</span>,
      },
      [ProjectModule.HOTEL]: {
        label: '酒店',
        color: 'purple',
        icon: <HomeOutlined />,
      },
    };
    return moduleMap[module];
  };

  // 根据模块筛选项目
  const filteredProjects = useMemo(() => {
    if (moduleFilter === 'all') {
      return projects;
    }
    return projects.filter((project) => project.module === moduleFilter);
  }, [projects, moduleFilter]);

  // 统计各模块项目数量
  const moduleStats = useMemo(() => {
    const stats = {
      [ProjectModule.FLIGHT]: 0,
      [ProjectModule.TRAIN]: 0,
      [ProjectModule.HOTEL]: 0,
      all: projects.length,
    };
    projects.forEach((project) => {
      if (stats[project.module] !== undefined) {
        stats[project.module]++;
      }
    });
    return stats;
  }, [projects]);

  // 计算项目完成率
  const calculateProgress = (project: Project): number => {
    const totalItems = project.stages.reduce((sum, stage) => sum + stage.items.length, 0);
    const completedItems = project.stages.reduce(
      (sum, stage) => sum + stage.items.filter((item) => item.completed).length,
      0
    );
    return totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
  };

  // 获取阶段显示名称
  const getPhaseName = (phase: string): string => {
    const phaseMap: Record<string, string> = {
      dev_self_test: '开发自测',
      gray_release: '灰度发布',
      pre_online: '上线前确认',
      post_online: '上线后监控',
    };
    return phaseMap[phase] || phase;
  };

  const columns = [
    {
      title: '项目模块',
      dataIndex: 'module',
      key: 'module',
      width: 120,
      render: (module: ProjectModule) => {
        const info = getModuleInfo(module);
        return (
          <Tag
            color={info.color}
            icon={info.icon}
            style={{ fontSize: '13px', padding: '4px 12px' }}
          >
            {info.label}
          </Tag>
        );
      },
    },
    {
      title: '项目名称',
      dataIndex: 'name',
      key: 'name',
      width: 200,
    },
    {
      title: '版本号',
      dataIndex: 'version',
      key: 'version',
      width: 120,
    },
    {
      title: '需求名称',
      dataIndex: 'requirement',
      key: 'requirement',
      width: 200,
    },
    {
      title: '负责人',
      dataIndex: 'owner',
      key: 'owner',
      width: 120,
    },
    {
      title: '当前阶段',
      dataIndex: 'currentPhase',
      key: 'currentPhase',
      width: 120,
      render: (phase: string) => <Tag color="blue">{getPhaseName(phase)}</Tag>,
    },
    {
      title: '完成进度',
      key: 'progress',
      width: 200,
      render: (_: unknown, record: Project) => {
        const progress = calculateProgress(record);
        return (
          <Progress
            percent={progress}
            status={progress === 100 ? 'success' : 'active'}
            strokeColor={progress === 100 ? '#52c41a' : undefined}
          />
        );
      },
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (time: string) => new Date(time).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_: unknown, record: Project) => (
        <Space>
          <Button
            type="primary"
            icon={<EyeOutlined />}
            size="small"
            onClick={() => navigate(`/project/${record.id}`)}
            style={{ borderRadius: '6px' }}
          >
            查看详情
          </Button>
          <Popconfirm
            title="确定要删除这个项目吗？"
            description="删除后无法恢复，请谨慎操作"
            onConfirm={() => deleteProject(record.id)}
            okText="确定"
            cancelText="取消"
            okButtonProps={{ danger: true }}
          >
            <Button danger icon={<DeleteOutlined />} size="small" style={{ borderRadius: '6px' }}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: '32px', maxWidth: '1400px', margin: '0 auto' }}>
      <div
        style={{
          marginBottom: '32px',
          padding: '24px',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          borderRadius: '16px',
          boxShadow: '0 8px 24px rgba(102, 126, 234, 0.3)',
        }}
        className="fade-in"
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '24px',
          }}
        >
          <Title level={2} style={{ margin: 0, color: '#fff', fontWeight: 600 }}>
            📋 项目清单管理
          </Title>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            size="large"
            onClick={() => navigate('/project/create')}
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: '2px solid rgba(255, 255, 255, 0.3)',
              backdropFilter: 'blur(10px)',
              height: '48px',
              padding: '0 24px',
              fontSize: '16px',
              fontWeight: 600,
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            }}
          >
            新建项目
          </Button>
        </div>

        {/* 模块筛选 */}
        <Card
          size="small"
          style={{
            background: 'rgba(255, 255, 255, 0.15)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
          }}
        >
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Typography.Text strong style={{ color: '#fff', fontSize: '14px' }}>
              按模块筛选：
            </Typography.Text>
            <Radio.Group
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              buttonStyle="solid"
              style={{ width: '100%' }}
            >
              <Space wrap>
                <Radio.Button
                  value="all"
                  style={{ color: '#fff', borderColor: 'rgba(255, 255, 255, 0.5)' }}
                >
                  <Badge
                    count={moduleStats.all}
                    showZero
                    style={{ backgroundColor: 'rgba(255, 255, 255, 0.3)' }}
                  >
                    <span style={{ marginLeft: '8px' }}>全部</span>
                  </Badge>
                </Radio.Button>
                <Radio.Button
                  value={ProjectModule.FLIGHT}
                  style={{ color: '#fff', borderColor: 'rgba(255, 255, 255, 0.5)' }}
                >
                  <CarOutlined style={{ marginRight: '6px' }} />
                  <Badge
                    count={moduleStats[ProjectModule.FLIGHT]}
                    showZero
                    style={{ backgroundColor: 'rgba(24, 144, 255, 0.6)' }}
                  >
                    <span style={{ marginLeft: '8px' }}>机票</span>
                  </Badge>
                </Radio.Button>
                <Radio.Button
                  value={ProjectModule.TRAIN}
                  style={{ color: '#fff', borderColor: 'rgba(255, 255, 255, 0.5)' }}
                >
                  <span style={{ marginRight: '6px', fontSize: '16px' }}>🚄</span>
                  <Badge
                    count={moduleStats[ProjectModule.TRAIN]}
                    showZero
                    style={{ backgroundColor: 'rgba(82, 196, 26, 0.6)' }}
                  >
                    <span style={{ marginLeft: '8px' }}>火车票</span>
                  </Badge>
                </Radio.Button>
                <Radio.Button
                  value={ProjectModule.HOTEL}
                  style={{ color: '#fff', borderColor: 'rgba(255, 255, 255, 0.5)' }}
                >
                  <HomeOutlined style={{ marginRight: '6px' }} />
                  <Badge
                    count={moduleStats[ProjectModule.HOTEL]}
                    showZero
                    style={{ backgroundColor: 'rgba(114, 46, 209, 0.6)' }}
                  >
                    <span style={{ marginLeft: '8px' }}>酒店</span>
                  </Badge>
                </Radio.Button>
              </Space>
            </Radio.Group>
          </Space>
        </Card>
      </div>

      {filteredProjects.length === 0 ? (
        <Card
          style={{
            textAlign: 'center',
            padding: '80px 40px',
            background: 'linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%)',
            border: '2px dashed #d9d9d9',
          }}
          className="fade-in"
        >
          <div style={{ fontSize: '64px', marginBottom: '24px' }}>📁</div>
          <p style={{ fontSize: '18px', color: '#8c8c8c', marginBottom: '8px', fontWeight: 500 }}>
            暂无项目
          </p>
          <p style={{ fontSize: '14px', color: '#bfbfbf', marginBottom: '32px' }}>
            点击右上角"新建项目"按钮开始创建您的第一个项目
          </p>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            size="large"
            onClick={() => navigate('/project/create')}
            style={{ height: '44px', padding: '0 32px', fontSize: '16px' }}
          >
            立即创建
          </Button>
        </Card>
      ) : (
        <Card
          style={{
            background: '#fff',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
          }}
          className="fade-in"
        >
          <Table
            columns={columns}
            dataSource={filteredProjects}
            rowKey="id"
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 个项目`,
              showQuickJumper: true,
              pageSizeOptions: ['10', '20', '50', '100'],
            }}
            style={{ borderRadius: '8px', overflow: 'hidden' }}
          />
        </Card>
      )}
    </div>
  );
};

export default ProjectList;
