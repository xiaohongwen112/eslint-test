import React, { useMemo, useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card,
  Button,
  Typography,
  Space,
  Row,
  Col,
  Tag,
  Divider,
  message,
  Spin,
  Slider,
  Radio,
} from 'antd';
import { ArrowLeftOutlined, ReloadOutlined } from '@ant-design/icons';
import { useProjectStore } from '../stores/projectStore';
import { ProjectPhase } from '../types';
import { compareImagesSSIM } from '../utils/imageCompare';

const { Title, Text } = Typography;

// 对比模式
enum CompareMode {
  SIDE_BY_SIDE = 'side_by_side', // 并排对比
  OVERLAY = 'overlay', // 重叠对比
  DIFF = 'diff', // 差异高亮
}

const ImageCompare: React.FC = () => {
  const { projectId, phase, itemId } = useParams<{
    projectId: string;
    phase: string;
    itemId: string;
  }>();
  const navigate = useNavigate();

  const projects = useProjectStore((state) => state.projects);
  const updateChecklistItemSimilarity = useProjectStore(
    (state) => state.updateChecklistItemSimilarity
  );

  // 获取当前检查项
  const checklistItem = useMemo(() => {
    if (!projectId || !phase || !itemId) return null;
    const project = projects.find((p) => p.id === projectId);
    if (!project) return null;

    for (const stage of project.stages) {
      if (stage.phase === phase) {
        const item = stage.items.find((i) => i.id === itemId);
        if (item) {
          return {
            item,
            stage,
            project,
          };
        }
      }
    }
    return null;
  }, [projectId, phase, itemId, projects]);

  const [compareMode, setCompareMode] = useState<CompareMode>(CompareMode.SIDE_BY_SIDE);
  const [overlayOpacity, setOverlayOpacity] = useState(50); // 重叠模式的透明度 0-100
  const [zoomLevel, setZoomLevel] = useState(100); // 缩放级别 50-200
  const [similarity, setSimilarity] = useState<number | null>(null);
  const [isComparing, setIsComparing] = useState(false);
  const [imageLoaded, setImageLoaded] = useState({ screenshot: false, design: false });

  const screenshotImgRef = useRef<HTMLImageElement>(null);
  const designImgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // 计算相似度
  const handleCompare = async () => {
    if (!checklistItem?.item.screenshot || !checklistItem?.item.designImage) {
      message.warning('请先上传项目图和设计图');
      return;
    }

    setIsComparing(true);
    try {
      // 使用 SSIM 算法进行更准确的对比
      const sim = await compareImagesSSIM(
        checklistItem.item.screenshot,
        checklistItem.item.designImage
      );
      setSimilarity(sim);

      // 保存相似度到 store
      if (projectId && phase && itemId) {
        updateChecklistItemSimilarity(projectId, phase as ProjectPhase, itemId, sim);
      }

      message.success(`相似度计算完成: ${sim}%`);
    } catch (error) {
      console.error('对比失败:', error);
      message.error('图片对比失败，请重试');
    } finally {
      setIsComparing(false);
    }
  };

  // 自动计算相似度（如果还没有计算过）
  useEffect(() => {
    if (
      checklistItem?.item.screenshot &&
      checklistItem?.item.designImage &&
      !checklistItem.item.similarity &&
      !similarity
    ) {
      handleCompare();
    } else if (checklistItem?.item.similarity) {
      setSimilarity(checklistItem.item.similarity);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checklistItem?.item.screenshot, checklistItem?.item.designImage]);

  // 绘制差异图
  useEffect(() => {
    if (compareMode !== CompareMode.DIFF || !canvasRef.current) return;
    if (!checklistItem?.item.screenshot || !checklistItem?.item.designImage) return;
    if (!imageLoaded.screenshot || !imageLoaded.design) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img1 = screenshotImgRef.current;
    const img2 = designImgRef.current;
    if (!img1 || !img2 || !img1.complete || !img2.complete) return;

    // 设置 canvas 尺寸
    const maxWidth = Math.max(img1.naturalWidth, img2.naturalWidth);
    const maxHeight = Math.max(img1.naturalHeight, img2.naturalHeight);
    canvas.width = maxWidth;
    canvas.height = maxHeight;

    // 创建临时 canvas 来获取图片数据
    const tempCanvas1 = document.createElement('canvas');
    const tempCanvas2 = document.createElement('canvas');
    tempCanvas1.width = img1.naturalWidth;
    tempCanvas1.height = img1.naturalHeight;
    tempCanvas2.width = img2.naturalWidth;
    tempCanvas2.height = img2.naturalHeight;

    const ctx1 = tempCanvas1.getContext('2d')!;
    const ctx2 = tempCanvas2.getContext('2d')!;
    ctx1.drawImage(img1, 0, 0);
    ctx2.drawImage(img2, 0, 0);

    const data1 = ctx1.getImageData(0, 0, img1.naturalWidth, img1.naturalHeight);
    const data2 = ctx2.getImageData(0, 0, img2.naturalWidth, img2.naturalHeight);

    // 创建差异图像数据
    const diffData = ctx.createImageData(maxWidth, maxHeight);

    for (let y = 0; y < maxHeight; y++) {
      for (let x = 0; x < maxWidth; x++) {
        const idx = (y * maxWidth + x) * 4;

        // 获取两个图像的像素值（如果超出边界则使用黑色）
        let r1 = 0,
          g1 = 0,
          b1 = 0;
        let r2 = 0,
          g2 = 0,
          b2 = 0;

        if (x < img1.naturalWidth && y < img1.naturalHeight) {
          const idx1 = (y * img1.naturalWidth + x) * 4;
          r1 = data1.data[idx1];
          g1 = data1.data[idx1 + 1];
          b1 = data1.data[idx1 + 2];
        }

        if (x < img2.naturalWidth && y < img2.naturalHeight) {
          const idx2 = (y * img2.naturalWidth + x) * 4;
          r2 = data2.data[idx2];
          g2 = data2.data[idx2 + 1];
          b2 = data2.data[idx2 + 2];
        }

        // 计算差异（红色高亮差异区域）
        const rDiff = Math.abs(r1 - r2);
        const gDiff = Math.abs(g1 - g2);
        const bDiff = Math.abs(b1 - b2);
        const diff = (rDiff + gDiff + bDiff) / 3;

        if (diff > 10) {
          // 差异区域用红色高亮
          diffData.data[idx] = 255; // R
          diffData.data[idx + 1] = 0; // G
          diffData.data[idx + 2] = 0; // B
          diffData.data[idx + 3] = Math.min(255, diff * 2); // A
        } else {
          // 相同区域用灰色
          diffData.data[idx] = (r1 + r2) / 2;
          diffData.data[idx + 1] = (g1 + g2) / 2;
          diffData.data[idx + 2] = (b1 + b2) / 2;
          diffData.data[idx + 3] = 100; // 半透明
        }
      }
    }

    ctx.putImageData(diffData, 0, 0);
  }, [compareMode, checklistItem, imageLoaded]);

  if (!checklistItem) {
    return (
      <div style={{ padding: '24px', textAlign: 'center' }}>
        <Text type="secondary">未找到检查项</Text>
        <br />
        <Button onClick={() => navigate(-1)}>返回</Button>
      </div>
    );
  }

  const { item, project } = checklistItem;

  return (
    <div style={{ padding: '24px', background: '#f0f2f5', minHeight: '100vh' }}>
      <Card>
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          {/* 头部信息 */}
          <div>
            <Space>
              <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>
                返回
              </Button>
              <Divider type="vertical" />
              <Title level={4} style={{ margin: 0 }}>
                {item.title}
              </Title>
            </Space>
            <div style={{ marginTop: '16px' }}>
              <Text type="secondary">项目: {project.name}</Text>
              <Divider type="vertical" />
              <Text type="secondary">版本: {project.version}</Text>
            </div>
          </div>

          {/* 相似度信息 */}
          <Card size="small" style={{ background: '#fafafa' }}>
            <Row gutter={16} align="middle">
              <Col flex="auto">
                <Space>
                  <Text strong>相似度:</Text>
                  {similarity !== null ? (
                    <Tag
                      color={similarity >= 95 ? 'success' : similarity >= 80 ? 'warning' : 'error'}
                      style={{ fontSize: '16px', padding: '4px 12px' }}
                    >
                      {similarity}%
                    </Tag>
                  ) : (
                    <Tag>未计算</Tag>
                  )}
                </Space>
              </Col>
              <Col>
                <Button
                  type="primary"
                  icon={<ReloadOutlined />}
                  loading={isComparing}
                  onClick={handleCompare}
                  disabled={!item.screenshot || !item.designImage}
                >
                  重新计算相似度
                </Button>
              </Col>
            </Row>
          </Card>

          {/* 对比模式选择 */}
          <div>
            <Text strong style={{ marginRight: '16px' }}>
              对比模式:
            </Text>
            <Radio.Group
              value={compareMode}
              onChange={(e) => setCompareMode(e.target.value)}
              buttonStyle="solid"
            >
              <Radio.Button value={CompareMode.SIDE_BY_SIDE}>并排对比</Radio.Button>
              <Radio.Button value={CompareMode.OVERLAY}>重叠对比</Radio.Button>
              <Radio.Button value={CompareMode.DIFF}>差异高亮</Radio.Button>
            </Radio.Group>
          </div>

          {/* 控制选项 */}
          <Row gutter={16}>
            <Col span={12}>
              <Space direction="vertical" style={{ width: '100%' }}>
                <Text>缩放: {zoomLevel}%</Text>
                <Slider
                  min={50}
                  max={200}
                  value={zoomLevel}
                  onChange={setZoomLevel}
                  marks={{ 50: '50%', 100: '100%', 150: '150%', 200: '200%' }}
                />
              </Space>
            </Col>
            {compareMode === CompareMode.OVERLAY && (
              <Col span={12}>
                <Space direction="vertical" style={{ width: '100%' }}>
                  <Text>透明度: {overlayOpacity}%</Text>
                  <Slider
                    min={0}
                    max={100}
                    value={overlayOpacity}
                    onChange={setOverlayOpacity}
                    marks={{ 0: '0%', 50: '50%', 100: '100%' }}
                  />
                </Space>
              </Col>
            )}
          </Row>

          {/* 图片对比区域 */}
          <Card
            style={{
              background: '#fff',
              minHeight: '500px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {!item.screenshot || !item.designImage ? (
              <Text type="secondary">请先上传项目图和设计图</Text>
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  overflow: 'auto',
                  position: 'relative',
                }}
              >
                {compareMode === CompareMode.SIDE_BY_SIDE && (
                  <Row gutter={16}>
                    <Col span={12}>
                      <Card size="small" title="项目图" style={{ textAlign: 'center' }}>
                        <div
                          style={{
                            transform: `scale(${zoomLevel / 100})`,
                            transformOrigin: 'top center',
                          }}
                        >
                          <img
                            ref={screenshotImgRef}
                            src={item.screenshot}
                            alt="项目图"
                            style={{ maxWidth: '100%', height: 'auto' }}
                            onLoad={() => setImageLoaded((prev) => ({ ...prev, screenshot: true }))}
                          />
                        </div>
                      </Card>
                    </Col>
                    <Col span={12}>
                      <Card size="small" title="UI设计图" style={{ textAlign: 'center' }}>
                        <div
                          style={{
                            transform: `scale(${zoomLevel / 100})`,
                            transformOrigin: 'top center',
                          }}
                        >
                          <img
                            ref={designImgRef}
                            src={item.designImage}
                            alt="UI设计图"
                            style={{ maxWidth: '100%', height: 'auto' }}
                            onLoad={() => setImageLoaded((prev) => ({ ...prev, design: true }))}
                          />
                        </div>
                      </Card>
                    </Col>
                  </Row>
                )}

                {compareMode === CompareMode.OVERLAY && (
                  <div style={{ position: 'relative', textAlign: 'center' }}>
                    <div
                      style={{
                        transform: `scale(${zoomLevel / 100})`,
                        transformOrigin: 'top center',
                        display: 'inline-block',
                      }}
                    >
                      <img
                        ref={screenshotImgRef}
                        src={item.screenshot}
                        alt="项目图"
                        style={{
                          maxWidth: '100%',
                          height: 'auto',
                          position: 'relative',
                          zIndex: 1,
                        }}
                        onLoad={() => setImageLoaded((prev) => ({ ...prev, screenshot: true }))}
                      />
                      <img
                        ref={designImgRef}
                        src={item.designImage}
                        alt="UI设计图"
                        style={{
                          maxWidth: '100%',
                          height: 'auto',
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          opacity: overlayOpacity / 100,
                          zIndex: 2,
                        }}
                        onLoad={() => setImageLoaded((prev) => ({ ...prev, design: true }))}
                      />
                    </div>
                  </div>
                )}

                {compareMode === CompareMode.DIFF && (
                  <div style={{ textAlign: 'center' }}>
                    <Card size="small" title="差异高亮图（红色区域表示差异）">
                      <Spin spinning={!imageLoaded.screenshot || !imageLoaded.design}>
                        <canvas
                          ref={canvasRef}
                          style={{
                            maxWidth: '100%',
                            height: 'auto',
                            transform: `scale(${zoomLevel / 100})`,
                            transformOrigin: 'top center',
                            display: 'block',
                            margin: '0 auto',
                          }}
                        />
                      </Spin>
                    </Card>
                  </div>
                )}
              </div>
            )}
          </Card>
        </Space>
      </Card>
    </div>
  );
};

export default ImageCompare;
