import React, { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card,
  Steps,
  Checkbox,
  Button,
  Typography,
  Progress,
  Descriptions,
  Tag,
  Space,
  Divider,
  message,
  Upload,
  Image,
  Row,
  Col,
  Input,
  Modal,
  Form,
} from 'antd';
import {
  ArrowLeftOutlined,
  UploadOutlined,
  DeleteOutlined,
  LinkOutlined,
  EditOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  PictureOutlined,
  FileImageOutlined,
  EyeOutlined,
  ReloadOutlined,
  InfoCircleOutlined,
  TagOutlined,
  SwapOutlined,
  CarOutlined,
  HomeOutlined,
} from '@ant-design/icons';
import type { UploadProps } from 'antd';
import { useProjectStore } from '../stores/projectStore';
import { ProjectPhase, ProjectModule } from '../types';
import { compareImages } from '../utils/imageCompare';

const { Title, Text } = Typography;

const ProjectDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  // 直接订阅 projects，确保任何更新都会触发重新渲染
  const projects = useProjectStore((state) => state.projects);
  const toggleChecklistItem = useProjectStore((state) => state.toggleChecklistItem);
  const updateChecklistItemImages = useProjectStore((state) => state.updateChecklistItemImages);
  const updateChecklistItemMetadata = useProjectStore((state) => state.updateChecklistItemMetadata);
  const updateChecklistItemSimilarity = useProjectStore(
    (state) => state.updateChecklistItemSimilarity
  );

  // 从 projects 中获取项目，这样当 projects 更新时组件会自动重新渲染
  const project = useMemo(() => {
    const found = id ? projects.find((p) => p.id === id) : undefined;
    // 调试：输出项目数据和图片信息
    if (found && id) {
      const itemsWithImages = found.stages.flatMap((s) =>
        s.items
          .filter((i) => i.screenshot || i.designImage)
          .map((i) => ({
            id: i.id,
            title: i.title,
            hasScreenshot: !!i.screenshot,
            screenshotLength: i.screenshot?.length || 0,
            hasDesignImage: !!i.designImage,
            designImageLength: i.designImage?.length || 0,
          }))
      );
      console.log('当前项目数据:', {
        id: found.id,
        name: found.name,
        stagesCount: found.stages.length,
        itemsWithImages: itemsWithImages.length,
        itemsWithImagesDetails: itemsWithImages,
      });
    }
    return found;
  }, [id, projects]);

  // 使用版本号强制重新渲染
  const [renderKey, setRenderKey] = useState(0);

  // 监听 projects 变化，强制重新渲染
  React.useEffect(() => {
    console.log('Projects 数组变化，触发重新渲染，projects长度:', projects.length);
    setRenderKey((prev) => prev + 1);
  }, [projects]);

  const [metadataModal, setMetadataModal] = useState<{
    visible: boolean;
    phase?: ProjectPhase;
    itemId?: string;
    remark?: string;
    link?: string;
  }>({ visible: false });
  const [metadataForm] = Form.useForm();

  // 计算项目统计信息
  const stats = useMemo(() => {
    if (!project) return { totalItems: 0, completedItems: 0, completionRate: 0 };

    const totalItems = project.stages.reduce((sum, stage) => sum + stage.items.length, 0);
    const completedItems = project.stages.reduce(
      (sum, stage) => sum + stage.items.filter((item) => item.completed).length,
      0
    );
    const completionRate = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

    return { totalItems, completedItems, completionRate };
  }, [project]);

  // 获取阶段步骤
  const getSteps = () => {
    if (!project) return [];
    return project.stages.map((stage) => {
      const stageItems = stage.items;
      const isCurrent = project.currentPhase === stage.phase;
      const isPast =
        Object.values(ProjectPhase).indexOf(project.currentPhase) >
        Object.values(ProjectPhase).indexOf(stage.phase);

      let status: 'wait' | 'process' | 'finish' = 'wait';
      if (isPast) {
        status = 'finish';
      } else if (isCurrent) {
        status = 'process';
      }

      return {
        title: stage.title,
        description: `${stageItems.filter((item) => item.completed).length}/${stageItems.length} 已完成`,
        status,
      };
    });
  };

  const handleCheckboxChange = (phase: ProjectPhase, itemId: string) => {
    if (!id) return;
    toggleChecklistItem(id, phase, itemId);
    message.success('检查项状态已更新');
  };

  // 将文件转换为 base64
  const getBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  // 计算并保存相似度
  const calculateAndSaveSimilarity = async (
    phase: ProjectPhase,
    itemId: string,
    screenshot: string,
    designImage: string
  ) => {
    if (!id) return;
    try {
      message.loading({ content: '正在计算图片相似度...', key: 'similarity', duration: 0 });
      const similarity = await compareImages(screenshot, designImage);
      updateChecklistItemSimilarity(id, phase, itemId, similarity);
      message.success({
        content: `图片对比完成，相似度：${similarity}%`,
        key: 'similarity',
        duration: 3,
      });
    } catch (error) {
      console.error('计算相似度失败:', error);
      message.error({
        content: '计算相似度失败，请重试',
        key: 'similarity',
        duration: 3,
      });
    }
  };

  // 处理截图上传
  const handleScreenshotUpload = async (phase: ProjectPhase, itemId: string, file: File) => {
    if (!id) return;
    try {
      // 显示加载提示
      const hideLoading = message.loading('正在上传截图...', 0);

      const base64 = await getBase64(file);

      // 验证 base64 数据格式
      if (!base64 || typeof base64 !== 'string') {
        throw new Error('图片数据格式错误');
      }

      // 更新图片（立即更新，触发重新渲染）
      updateChecklistItemImages(id, phase, itemId, base64);

      // 立即强制重新渲染，确保图片显示
      setRenderKey((prev) => prev + 1);

      hideLoading();
      message.success('截图上传成功！', 2);

      // 延迟检查并自动计算相似度
      setTimeout(() => {
        const currentProjects = useProjectStore.getState().projects;
        const updatedProject = currentProjects.find((p) => p.id === id);
        const updatedItem = updatedProject?.stages
          .find((s) => s.phase === phase)
          ?.items.find((item) => item.id === itemId);

        // 如果两张图都存在，自动计算相似度
        if (updatedItem?.screenshot && updatedItem?.designImage) {
          calculateAndSaveSimilarity(
            phase,
            itemId,
            updatedItem.screenshot,
            updatedItem.designImage
          );
        }
      }, 300);
    } catch (error) {
      console.error('截图上传失败:', error);
      message.error('截图上传失败：' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  // 处理设计图上传
  const handleDesignImageUpload = async (phase: ProjectPhase, itemId: string, file: File) => {
    if (!id) return;
    try {
      // 显示加载提示
      const hideLoading = message.loading('正在上传设计图...', 0);

      const base64 = await getBase64(file);

      // 验证 base64 数据格式
      if (!base64 || typeof base64 !== 'string') {
        throw new Error('图片数据格式错误');
      }

      // 更新图片（立即更新，触发重新渲染）
      updateChecklistItemImages(id, phase, itemId, undefined, base64);

      // 立即强制重新渲染，确保图片显示
      setRenderKey((prev) => prev + 1);

      hideLoading();
      message.success('设计图上传成功！', 2);

      // 延迟检查并自动计算相似度
      setTimeout(() => {
        const currentProjects = useProjectStore.getState().projects;
        const updatedProject = currentProjects.find((p) => p.id === id);
        const updatedItem = updatedProject?.stages
          .find((s) => s.phase === phase)
          ?.items.find((item) => item.id === itemId);

        // 如果两张图都存在，自动计算相似度
        if (updatedItem?.screenshot && updatedItem?.designImage) {
          calculateAndSaveSimilarity(
            phase,
            itemId,
            updatedItem.screenshot,
            updatedItem.designImage
          );
        }
      }, 300);
    } catch (error) {
      console.error('设计图上传失败:', error);
      message.error('设计图上传失败：' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  // 删除截图
  const handleDeleteScreenshot = (phase: ProjectPhase, itemId: string) => {
    if (!id) return;
    updateChecklistItemImages(id, phase, itemId, '');
    message.success('截图已删除');
  };

  // 删除设计图
  const handleDeleteDesignImage = (phase: ProjectPhase, itemId: string) => {
    if (!id) return;
    updateChecklistItemImages(id, phase, itemId, undefined, '');
    message.success('设计图已删除');
  };

  // 打开备注和链接编辑对话框
  const handleOpenMetadataModal = (
    phase: ProjectPhase,
    itemId: string,
    currentRemark?: string,
    currentLink?: string
  ) => {
    setMetadataModal({ visible: true, phase, itemId, remark: currentRemark, link: currentLink });
    metadataForm.setFieldsValue({ remark: currentRemark || '', link: currentLink || '' });
  };

  // 保存备注和链接
  const handleSaveMetadata = () => {
    if (!id || !metadataModal.phase || !metadataModal.itemId) return;
    const values = metadataForm.getFieldsValue();
    updateChecklistItemMetadata(
      id,
      metadataModal.phase,
      metadataModal.itemId,
      values.remark,
      values.link
    );
    message.success('保存成功');
    setMetadataModal({ visible: false });
  };

  // 截图上传配置
  const screenshotUploadProps: UploadProps = {
    beforeUpload: (file) => {
      const isImage = file.type.startsWith('image/');
      if (!isImage) {
        message.error('只能上传图片文件！');
        return Upload.LIST_IGNORE;
      }
      const isLt10M = file.size / 1024 / 1024 < 10;
      if (!isLt10M) {
        message.error('图片大小不能超过 10MB！');
        return Upload.LIST_IGNORE;
      }
      return false; // 阻止自动上传
    },
    showUploadList: false,
  };

  if (!project) {
    return (
      <div style={{ padding: '24px', textAlign: 'center' }}>
        <Title level={3}>项目不存在</Title>
        <Button onClick={() => navigate('/')}>返回项目列表</Button>
      </div>
    );
  }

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
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/')}
          style={{
            marginBottom: '16px',
            background: 'rgba(255, 255, 255, 0.2)',
            border: '2px solid rgba(255, 255, 255, 0.3)',
            color: '#fff',
            borderRadius: '8px',
            height: '36px',
          }}
        >
          返回列表
        </Button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
          <Title level={2} style={{ margin: 0, color: '#fff', fontWeight: 600 }}>
            📊 {project.name}
          </Title>
          {project.module === ProjectModule.FLIGHT && (
            <Tag
              color="blue"
              icon={<CarOutlined />}
              style={{ fontSize: '14px', padding: '4px 12px', borderRadius: '12px' }}
            >
              机票模块
            </Tag>
          )}
          {project.module === ProjectModule.TRAIN && (
            <Tag
              color="green"
              style={{ fontSize: '14px', padding: '4px 12px', borderRadius: '12px' }}
            >
              🚄 火车票模块
            </Tag>
          )}
          {project.module === ProjectModule.HOTEL && (
            <Tag
              color="purple"
              icon={<HomeOutlined />}
              style={{ fontSize: '14px', padding: '4px 12px', borderRadius: '12px' }}
            >
              酒店模块
            </Tag>
          )}
        </div>
        <p style={{ marginTop: '8px', color: 'rgba(255, 255, 255, 0.9)', fontSize: '14px' }}>
          版本：{project.version} | 负责人：{project.owner}
        </p>
      </div>

      {/* 项目基本信息 */}
      <Card
        style={{
          marginBottom: '24px',
          background: '#fff',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
        }}
        className="fade-in"
      >
        <Descriptions
          title={<span style={{ fontSize: '16px', fontWeight: 600 }}>📋 项目信息</span>}
          bordered
          column={2}
        >
          <Descriptions.Item label="项目模块">
            {project.module === ProjectModule.FLIGHT && (
              <Tag
                color="blue"
                icon={<CarOutlined />}
                style={{ fontSize: '13px', padding: '4px 12px' }}
              >
                机票模块
              </Tag>
            )}
            {project.module === ProjectModule.TRAIN && (
              <Tag color="green" style={{ fontSize: '13px', padding: '4px 12px' }}>
                🚄 火车票模块
              </Tag>
            )}
            {project.module === ProjectModule.HOTEL && (
              <Tag
                color="purple"
                icon={<HomeOutlined />}
                style={{ fontSize: '13px', padding: '4px 12px' }}
              >
                酒店模块
              </Tag>
            )}
          </Descriptions.Item>
          <Descriptions.Item label="项目名称">
            <Text strong>{project.name}</Text>
          </Descriptions.Item>
          <Descriptions.Item label="版本号">
            <Tag color="blue" style={{ fontSize: '13px', padding: '4px 12px' }}>
              {project.version}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="需求名称">{project.requirement}</Descriptions.Item>
          <Descriptions.Item label="负责人">
            <Text strong style={{ color: '#1890ff' }}>
              {project.owner}
            </Text>
          </Descriptions.Item>
          <Descriptions.Item label="创建时间">
            {new Date(project.createdAt).toLocaleString('zh-CN')}
          </Descriptions.Item>
          <Descriptions.Item label="最后更新">
            {new Date(project.updatedAt).toLocaleString('zh-CN')}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      {/* 进度总览 */}
      <Card
        style={{
          marginBottom: '24px',
          background: '#fff',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
        }}
        className="fade-in"
      >
        <div style={{ marginBottom: '20px' }}>
          <Text strong style={{ fontSize: '15px' }}>
            📈 总体进度：
          </Text>
          <Text style={{ marginLeft: '12px', fontSize: '15px', color: '#595959' }}>
            {stats.completedItems} / {stats.totalItems} 项已完成
          </Text>
          <Tag
            color={stats.completionRate === 100 ? 'success' : 'processing'}
            style={{ marginLeft: '16px', fontSize: '13px', padding: '4px 12px' }}
          >
            {stats.completionRate}%
          </Tag>
        </div>
        <Progress
          percent={stats.completionRate}
          status={stats.completionRate === 100 ? 'success' : 'active'}
          strokeColor={stats.completionRate === 100 ? '#52c41a' : undefined}
          style={{ fontSize: '14px' }}
          strokeWidth={12}
        />
      </Card>

      {/* 阶段步骤 */}
      <Card
        style={{
          marginBottom: '24px',
          background: '#fff',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
        }}
        className="fade-in"
      >
        <Title level={4} style={{ marginBottom: '24px', fontWeight: 600 }}>
          🚀 项目阶段
        </Title>
        <Steps
          current={project.stages.findIndex((s) => s.phase === project.currentPhase)}
          items={getSteps()}
          style={{ padding: '16px 0' }}
        />
      </Card>

      {/* 检查清单 */}
      <Card
        style={{
          background: '#fff',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
        }}
        className="fade-in"
      >
        <Title level={4} style={{ marginBottom: '24px', fontWeight: 600 }}>
          ✅ 检查清单
        </Title>
        {project.stages.map((stage, stageIndex) => {
          const isCurrentPhase = project.currentPhase === stage.phase;
          const isPastPhase =
            Object.values(ProjectPhase).indexOf(project.currentPhase) >
            Object.values(ProjectPhase).indexOf(stage.phase);

          return (
            <div
              key={stage.phase}
              style={{ marginBottom: stageIndex < project.stages.length - 1 ? '32px' : 0 }}
            >
              <div
                style={{
                  marginBottom: '20px',
                  padding: '16px',
                  background: isCurrentPhase
                    ? 'linear-gradient(135deg, #e6f7ff 0%, #bae7ff 100%)'
                    : isPastPhase
                      ? 'linear-gradient(135deg, #f6ffed 0%, #d9f7be 100%)'
                      : 'linear-gradient(135deg, #fafafa 0%, #f0f0f0 100%)',
                  borderRadius: '12px',
                  border: isCurrentPhase
                    ? '2px solid #91d5ff'
                    : isPastPhase
                      ? '2px solid #b7eb8f'
                      : '1px solid #e8e8e8',
                }}
              >
                <Title level={5} style={{ margin: 0, fontWeight: 600 }}>
                  {stage.title}
                  {isCurrentPhase && (
                    <Tag
                      color="processing"
                      style={{
                        marginLeft: '12px',
                        fontSize: '12px',
                        padding: '4px 12px',
                        borderRadius: '12px',
                      }}
                    >
                      ⏳ 当前阶段
                    </Tag>
                  )}
                  {isPastPhase && (
                    <Tag
                      color="success"
                      style={{
                        marginLeft: '12px',
                        fontSize: '12px',
                        padding: '4px 12px',
                        borderRadius: '12px',
                      }}
                    >
                      ✓ 已完成
                    </Tag>
                  )}
                </Title>
              </div>
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                {stage.items.map((item) => {
                  // 调试：在渲染时输出日志
                  if (item.screenshot || item.designImage) {
                    console.log('渲染检查项，itemId:', item.id, {
                      hasScreenshot: !!item.screenshot,
                      screenshotLength: item.screenshot?.length || 0,
                      hasDesignImage: !!item.designImage,
                      designImageLength: item.designImage?.length || 0,
                    });
                  }
                  return (
                    <Card
                      key={item.id}
                      size="small"
                      style={{
                        backgroundColor: item.completed ? '#f6ffed' : '#fff',
                        borderColor: item.completed ? '#b7eb8f' : '#e8e8e8',
                        borderRadius: '12px',
                        boxShadow: item.completed
                          ? '0 4px 12px rgba(82, 196, 26, 0.15)'
                          : '0 2px 8px rgba(0, 0, 0, 0.08)',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        marginBottom: '12px',
                        border: item.completed ? '2px solid #b7eb8f' : '1px solid #e8e8e8',
                      }}
                      hoverable
                      onMouseEnter={(e) => {
                        if (!item.completed) {
                          e.currentTarget.style.boxShadow = '0 4px 16px rgba(0, 0, 0, 0.12)';
                          e.currentTarget.style.transform = 'translateY(-2px)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!item.completed) {
                          e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.08)';
                          e.currentTarget.style.transform = 'translateY(0)';
                        }
                      }}
                    >
                      {/* 卡片头部 */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          justifyContent: 'space-between',
                          marginBottom: '12px',
                          paddingBottom: '12px',
                          borderBottom: item.completed ? '1px solid #b7eb8f' : '1px solid #f0f0f0',
                        }}
                      >
                        <div
                          style={{ flex: 1, display: 'flex', alignItems: 'flex-start', gap: '8px' }}
                        >
                          {/* 完成状态图标 */}
                          <div
                            style={{
                              marginTop: '2px',
                              color: item.completed ? '#52c41a' : '#d9d9d9',
                              fontSize: '18px',
                            }}
                          >
                            {item.completed ? <CheckCircleOutlined /> : <ClockCircleOutlined />}
                          </div>

                          <div style={{ flex: 1 }}>
                            {/* 标题行 */}
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                flexWrap: 'wrap',
                                marginBottom: '8px',
                              }}
                            >
                              <Checkbox
                                checked={item.completed}
                                onChange={() => handleCheckboxChange(stage.phase, item.id)}
                                disabled={isPastPhase}
                                style={{ marginRight: '4px' }}
                              >
                                <Text
                                  strong={item.required}
                                  style={{
                                    color: item.required
                                      ? '#ff4d4f'
                                      : item.completed
                                        ? '#52c41a'
                                        : '#262626',
                                    fontSize: '15px',
                                    textDecoration: item.completed ? 'line-through' : 'none',
                                    opacity: item.completed ? 0.7 : 1,
                                  }}
                                >
                                  {item.title}
                                  {item.required && (
                                    <Text type="danger" style={{ fontSize: '16px' }}>
                                      {' '}
                                      *
                                    </Text>
                                  )}
                                </Text>
                              </Checkbox>

                              {/* 分类标签 */}
                              {item.category && (
                                <Tag
                                  icon={<TagOutlined />}
                                  color="blue"
                                  style={{
                                    margin: 0,
                                    borderRadius: '12px',
                                    fontSize: '12px',
                                    padding: '2px 8px',
                                  }}
                                >
                                  {item.category}
                                </Tag>
                              )}

                              {/* 截图状态标识 */}
                              {item.needScreenshot && (
                                <Tag
                                  icon={
                                    item.screenshot && item.designImage ? (
                                      <CheckCircleOutlined />
                                    ) : (
                                      <PictureOutlined />
                                    )
                                  }
                                  color={
                                    item.screenshot && item.designImage ? 'success' : 'default'
                                  }
                                  style={{
                                    margin: 0,
                                    borderRadius: '12px',
                                    fontSize: '12px',
                                    padding: '2px 8px',
                                  }}
                                >
                                  {item.screenshot && item.designImage
                                    ? '图片已上传'
                                    : '需上传图片'}
                                </Tag>
                              )}
                            </div>

                            {/* 完成信息 */}
                            {item.completed && item.completedBy && item.completedAt && (
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '12px',
                                  marginTop: '6px',
                                  padding: '6px 10px',
                                  backgroundColor: '#e6f7ff',
                                  borderRadius: '6px',
                                  fontSize: '12px',
                                }}
                              >
                                <Text type="secondary">
                                  <CheckCircleOutlined
                                    style={{ color: '#52c41a', marginRight: '4px' }}
                                  />
                                  完成人：
                                  <Text strong style={{ color: '#1890ff' }}>
                                    {item.completedBy}
                                  </Text>
                                </Text>
                                <Text type="secondary">
                                  <ClockCircleOutlined style={{ marginRight: '4px' }} />
                                  完成时间：{new Date(item.completedAt).toLocaleString('zh-CN')}
                                </Text>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* 操作按钮组 */}
                        <div style={{ display: 'flex', gap: '4px', marginLeft: '12px' }}>
                          {item.link && (
                            <Button
                              type="text"
                              size="small"
                              icon={<LinkOutlined />}
                              href={item.link}
                              target="_blank"
                              onClick={(e) => {
                                if (
                                  !item.link ||
                                  item.link === '监控面板链接' ||
                                  item.link === '错误监控链接' ||
                                  item.link === '性能监控链接'
                                ) {
                                  e.preventDefault();
                                  message.info('请先编辑并填写正确的监控链接');
                                }
                              }}
                              style={{
                                color: '#1890ff',
                                border: '1px solid #91d5ff',
                                borderRadius: '6px',
                              }}
                            >
                              查看监控
                            </Button>
                          )}
                          {!isPastPhase && (
                            <Button
                              type="text"
                              size="small"
                              icon={<EditOutlined />}
                              onClick={() =>
                                handleOpenMetadataModal(
                                  stage.phase,
                                  item.id,
                                  item.remark,
                                  item.link
                                )
                              }
                              style={{
                                color: '#722ed1',
                                border: '1px solid #d3adf7',
                                borderRadius: '6px',
                              }}
                            >
                              编辑
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* 备注信息 */}
                      {item.remark && (
                        <div
                          style={{
                            marginBottom: '12px',
                            padding: '10px 12px',
                            backgroundColor: '#fff7e6',
                            borderRadius: '6px',
                            borderLeft: '3px solid #faad14',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                            <InfoCircleOutlined style={{ color: '#faad14', marginTop: '2px' }} />
                            <div style={{ flex: 1 }}>
                              <Text
                                type="secondary"
                                style={{
                                  fontSize: '13px',
                                  display: 'block',
                                  marginBottom: '4px',
                                  color: '#8c6910',
                                }}
                              >
                                <strong>备注信息</strong>
                              </Text>
                              <Text style={{ fontSize: '13px', color: '#595959' }}>
                                {item.remark}
                              </Text>
                            </div>
                          </div>
                        </div>
                      )}

                      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                        {/* 截图上传功能 */}
                        {item.needScreenshot && !isPastPhase && (
                          <div
                            key={`upload-${item.id}-${renderKey}`}
                            style={{
                              marginTop: '12px',
                              padding: '16px',
                              backgroundColor: '#fafafa',
                              borderRadius: '8px',
                              border: '1px solid #e8e8e8',
                            }}
                          >
                            <Row gutter={16}>
                              <Col span={12}>
                                <div
                                  style={{
                                    marginBottom: '12px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                  }}
                                >
                                  <FileImageOutlined
                                    style={{ color: '#1890ff', fontSize: '16px' }}
                                  />
                                  <Text strong style={{ fontSize: '14px' }}>
                                    实际截图
                                  </Text>
                                  {item.screenshot && (
                                    <Tag
                                      color="success"
                                      style={{ margin: 0, fontSize: '11px', padding: '1px 6px' }}
                                    >
                                      已上传
                                    </Tag>
                                  )}
                                </div>
                                {item.screenshot ? (
                                  <div
                                    style={{
                                      position: 'relative',
                                      display: 'block',
                                      width: '100%',
                                      padding: '8px',
                                      backgroundColor: '#f0f7ff',
                                      borderRadius: '8px',
                                      border: '2px solid #91d5ff',
                                      boxShadow: '0 2px 8px rgba(24, 144, 255, 0.15)',
                                    }}
                                  >
                                    <Image
                                      key={`screenshot-${item.id}-${renderKey}`}
                                      src={item.screenshot || ''}
                                      alt="截图"
                                      style={{
                                        width: '100%',
                                        height: 'auto',
                                        maxHeight: '400px',
                                        objectFit: 'contain',
                                        borderRadius: '6px',
                                        display: 'block',
                                        background: '#fff',
                                      }}
                                      preview={{
                                        mask: '点击查看大图',
                                        maskClassName: 'custom-preview-mask',
                                      }}
                                      fallback="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMIAAADDCAYAAADQvc6UAAABRWlDQ1BJQ0MgUHJvZmlsZQAAKJFjYGASSSwoyGFhYGDIzSspCnJ3UoiIjFJgf8LAwSDCIMogwMCcmFxc4BgQ4ANUwgCjUcG3awyMIPqyLsis7PPOq3QdDFcvjV3jOD1boQVTPQrgSkktTgbSf4A4LbmgqISBgTEFyFYuLykAsTuAbJEioKOA7DkgdjqEvQHEToKwj4DVhAQ5A9k3gGyB5IxEoBmML4BsnSQk8XQkNtReEOBxcfXxUQg1Mjc0dyHgXNJBSWpFCYh2zi+oLMpMzyhRcASGUqqCZ16yno6CkYGRAQMDKMwhqj/fAIcloxgHQqxAjIHBEugw5sUIsSQpBobtQPdLciLEVJYyMPEMHczRAxswqDvgfJKQUxwQjA8OBhJDiSJWDMyBTvmBhN4OQjxJ4dubg4FkKwqKdgMDA/YCLKT1mFiUDA9gO"
                                      onError={() => {
                                        console.error('图片加载失败:', {
                                          hasScreenshot: !!item.screenshot,
                                          screenshotLength: item.screenshot?.length || 0,
                                          screenshotPreview: item.screenshot?.substring(0, 50),
                                        });
                                        message.error('图片加载失败，请重新上传');
                                      }}
                                      onLoad={() => {
                                        console.log('截图加载成功');
                                      }}
                                    />
                                    <Button
                                      type="primary"
                                      danger
                                      icon={<DeleteOutlined />}
                                      size="small"
                                      style={{
                                        position: 'absolute',
                                        top: '12px',
                                        right: '12px',
                                        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)',
                                      }}
                                      onClick={() => handleDeleteScreenshot(stage.phase, item.id)}
                                    >
                                      删除
                                    </Button>
                                  </div>
                                ) : (
                                  <Upload
                                    {...screenshotUploadProps}
                                    onChange={(info) => {
                                      // 文件选择后立即处理
                                      if (info.file.originFileObj) {
                                        // 验证文件类型和大小（在 beforeUpload 中已验证，这里再检查一次）
                                        const file = info.file.originFileObj;
                                        if (
                                          file.type.startsWith('image/') &&
                                          file.size / 1024 / 1024 < 10
                                        ) {
                                          handleScreenshotUpload(stage.phase, item.id, file);
                                        }
                                      }
                                    }}
                                  >
                                    <Button icon={<UploadOutlined />}>上传截图</Button>
                                  </Upload>
                                )}
                              </Col>
                              <Col span={12}>
                                <div
                                  style={{
                                    marginBottom: '12px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                  }}
                                >
                                  <PictureOutlined style={{ color: '#722ed1', fontSize: '16px' }} />
                                  <Text strong style={{ fontSize: '14px' }}>
                                    设计图
                                  </Text>
                                  {item.designImage && (
                                    <Tag
                                      color="success"
                                      style={{ margin: 0, fontSize: '11px', padding: '1px 6px' }}
                                    >
                                      已上传
                                    </Tag>
                                  )}
                                </div>
                                {item.designImage ? (
                                  <div
                                    style={{
                                      position: 'relative',
                                      display: 'block',
                                      width: '100%',
                                      padding: '8px',
                                      backgroundColor: '#f9f0ff',
                                      borderRadius: '8px',
                                      border: '2px solid #efdbff',
                                      boxShadow: '0 2px 8px rgba(114, 46, 209, 0.15)',
                                    }}
                                  >
                                    <Image
                                      key={`design-${item.id}-${renderKey}`}
                                      src={item.designImage}
                                      alt="设计图"
                                      style={{
                                        width: '100%',
                                        height: 'auto',
                                        maxHeight: '400px',
                                        objectFit: 'contain',
                                        borderRadius: '6px',
                                        display: 'block',
                                        background: '#fff',
                                      }}
                                      preview={{
                                        mask: '点击查看大图',
                                        maskClassName: 'custom-preview-mask',
                                      }}
                                      fallback="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMIAAADDCAYAAADQvc6UAAABRWlDQ1BJQ0MgUHJvZmlsZQAAKJFjYGASSSwoyGFhYGDIzSspCnJ3UoiIjFJgf8LAwSDCIMogwMCcmFxc4BgQ4ANUwgCjUcG3awyMIPqyLsis7PPOq3QdDFcvjV3jOD1boQVTPQrgSkktTgbSf4A4LbmgqISBgTEFyFYuLykAsTuAbJEioKOA7DkgdjqEvQHEToKwj4DVhAQ5A9k3gGyB5IxEoBmML4BsnSQk8XQkNtReEOBxcfXxUQg1Mjc0dyHgXNJBSWpFCYh2zi+oLMpMzyhRcASGUqqCZ16yno6CkYGRAQMDKMwhqj/fAIcloxgHQqxAjIHBEugw5sUIsSQpBobtQPdLciLEVJYyMPEMHczRAxswqDvgfJKQUxwQjA8OBhJDiSJWDMyBTvmBhN4OQjxJ4dubg4FkKwqKdgMDA/YCLKT1mFiUDA9gO"
                                      onError={() => {
                                        console.error(
                                          '图片加载失败:',
                                          item.designImage?.substring(0, 50)
                                        );
                                        message.error('图片加载失败，请重新上传');
                                      }}
                                      onLoad={() => {
                                        console.log('设计图加载成功');
                                      }}
                                    />
                                    <Button
                                      type="primary"
                                      danger
                                      icon={<DeleteOutlined />}
                                      size="small"
                                      style={{
                                        position: 'absolute',
                                        top: '12px',
                                        right: '12px',
                                        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)',
                                      }}
                                      onClick={() => handleDeleteDesignImage(stage.phase, item.id)}
                                    >
                                      删除
                                    </Button>
                                  </div>
                                ) : (
                                  <Upload
                                    {...screenshotUploadProps}
                                    onChange={(info) => {
                                      // 文件选择后立即处理
                                      if (info.file.originFileObj) {
                                        // 验证文件类型和大小（在 beforeUpload 中已验证，这里再检查一次）
                                        const file = info.file.originFileObj;
                                        if (
                                          file.type.startsWith('image/') &&
                                          file.size / 1024 / 1024 < 10
                                        ) {
                                          handleDesignImageUpload(stage.phase, item.id, file);
                                        }
                                      }
                                    }}
                                  >
                                    <Button icon={<UploadOutlined />}>上传设计图</Button>
                                  </Upload>
                                )}
                              </Col>
                            </Row>

                            {/* 对比视图 */}
                            {item.screenshot && item.designImage && (
                              <div
                                style={{
                                  marginTop: '16px',
                                  padding: '18px',
                                  backgroundColor: '#fff',
                                  borderRadius: '8px',
                                  border: '2px solid #e8f4fd',
                                  boxShadow: '0 2px 8px rgba(24, 144, 255, 0.1)',
                                }}
                              >
                                {/* 对比头部 */}
                                <div
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    marginBottom: '16px',
                                    paddingBottom: '12px',
                                    borderBottom: '1px solid #e8f4fd',
                                  }}
                                >
                                  <div
                                    style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                                  >
                                    <EyeOutlined style={{ color: '#1890ff', fontSize: '18px' }} />
                                    <Text strong style={{ fontSize: '15px', color: '#1890ff' }}>
                                      图片对比视图
                                    </Text>
                                  </div>
                                  <Space>
                                    {item.similarity !== undefined && (
                                      <Tag
                                        color={
                                          item.similarity >= 90
                                            ? 'success'
                                            : item.similarity >= 70
                                              ? 'warning'
                                              : 'error'
                                        }
                                        style={{
                                          fontSize: '14px',
                                          padding: '6px 14px',
                                          borderRadius: '16px',
                                          fontWeight: 'bold',
                                          boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                                        }}
                                      >
                                        {item.similarity >= 90
                                          ? '✓'
                                          : item.similarity >= 70
                                            ? '~'
                                            : '✗'}
                                        相似度：{item.similarity}%
                                      </Tag>
                                    )}
                                    <Button
                                      type="default"
                                      size="small"
                                      icon={<SwapOutlined />}
                                      onClick={() => {
                                        if (id) {
                                          navigate(
                                            `/project/${id}/${stage.phase}/${item.id}/compare`
                                          );
                                        }
                                      }}
                                      style={{
                                        borderRadius: '6px',
                                        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                                      }}
                                    >
                                      详细对比
                                    </Button>
                                    <Button
                                      type="primary"
                                      size="small"
                                      icon={<ReloadOutlined />}
                                      onClick={() => {
                                        if (item.screenshot && item.designImage) {
                                          calculateAndSaveSimilarity(
                                            stage.phase,
                                            item.id,
                                            item.screenshot,
                                            item.designImage
                                          );
                                        }
                                      }}
                                      style={{
                                        borderRadius: '6px',
                                        boxShadow: '0 2px 4px rgba(24, 144, 255, 0.2)',
                                      }}
                                    >
                                      重新对比
                                    </Button>
                                  </Space>
                                </div>

                                {/* 图片对比 */}
                                <Row gutter={16}>
                                  <Col span={12}>
                                    <div
                                      style={{
                                        padding: '8px',
                                        backgroundColor: '#f0f7ff',
                                        borderRadius: '6px',
                                        border: '1px solid #bae7ff',
                                      }}
                                    >
                                      <div
                                        style={{
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: '6px',
                                          marginBottom: '10px',
                                        }}
                                      >
                                        <FileImageOutlined style={{ color: '#1890ff' }} />
                                        <Text
                                          type="secondary"
                                          style={{ fontSize: '13px', fontWeight: 500 }}
                                        >
                                          实际截图
                                        </Text>
                                      </div>
                                      <Image
                                        src={item.screenshot}
                                        alt="实际截图"
                                        style={{
                                          width: '100%',
                                          borderRadius: '6px',
                                          border: '1px solid #d9d9d9',
                                          boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                                        }}
                                        preview={true}
                                      />
                                    </div>
                                  </Col>
                                  <Col span={12}>
                                    <div
                                      style={{
                                        padding: '8px',
                                        backgroundColor: '#f9f0ff',
                                        borderRadius: '6px',
                                        border: '1px solid #efdbff',
                                      }}
                                    >
                                      <div
                                        style={{
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: '6px',
                                          marginBottom: '10px',
                                        }}
                                      >
                                        <PictureOutlined style={{ color: '#722ed1' }} />
                                        <Text
                                          type="secondary"
                                          style={{ fontSize: '13px', fontWeight: 500 }}
                                        >
                                          设计图
                                        </Text>
                                      </div>
                                      <Image
                                        src={item.designImage}
                                        alt="设计图"
                                        style={{
                                          width: '100%',
                                          borderRadius: '6px',
                                          border: '1px solid #d9d9d9',
                                          boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                                        }}
                                        preview={true}
                                      />
                                    </div>
                                  </Col>
                                </Row>

                                {/* 相似度结果提示 */}
                                {item.similarity !== undefined && (
                                  <div
                                    style={{
                                      marginTop: '16px',
                                      padding: '12px 16px',
                                      backgroundColor:
                                        item.similarity >= 90
                                          ? '#f6ffed'
                                          : item.similarity >= 70
                                            ? '#fffbe6'
                                            : '#fff1f0',
                                      borderRadius: '6px',
                                      borderLeft: `4px solid ${
                                        item.similarity >= 90
                                          ? '#52c41a'
                                          : item.similarity >= 70
                                            ? '#faad14'
                                            : '#ff4d4f'
                                      }`,
                                    }}
                                  >
                                    <div
                                      style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                                    >
                                      <Text
                                        style={{
                                          fontSize: '20px',
                                          lineHeight: 1,
                                        }}
                                      >
                                        {item.similarity >= 90
                                          ? '✅'
                                          : item.similarity >= 70
                                            ? '⚠️'
                                            : '❌'}
                                      </Text>
                                      <Text
                                        style={{
                                          fontSize: '14px',
                                          color:
                                            item.similarity >= 90
                                              ? '#389e0d'
                                              : item.similarity >= 70
                                                ? '#d48806'
                                                : '#cf1322',
                                          fontWeight: 500,
                                        }}
                                      >
                                        {item.similarity >= 90
                                          ? '相似度很高，符合设计要求'
                                          : item.similarity >= 70
                                            ? '相似度中等，建议检查细节差异'
                                            : '相似度较低，建议重新核对实现'}
                                      </Text>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </Space>
                    </Card>
                  );
                })}
              </Space>
              {stageIndex < project.stages.length - 1 && <Divider />}
            </div>
          );
        })}
      </Card>

      {/* 备注和链接编辑对话框 */}
      <Modal
        title="编辑备注和链接"
        open={metadataModal.visible}
        onOk={handleSaveMetadata}
        onCancel={() => setMetadataModal({ visible: false })}
        okText="保存"
        cancelText="取消"
      >
        <Form form={metadataForm} layout="vertical">
          <Form.Item label="备注" name="remark" extra="可以记录检查过程中的注意事项或问题">
            <Input.TextArea rows={3} placeholder="请输入备注信息..." />
          </Form.Item>
          <Form.Item label="监控链接" name="link" extra="填写监控面板、日志查看等链接地址">
            <Input placeholder="请输入链接地址，如：https://monitor.example.com" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ProjectDetail;
