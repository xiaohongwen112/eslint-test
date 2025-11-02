import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Form, Input, Button, message, Typography, Space, Radio } from 'antd';
import { CarOutlined, HomeOutlined } from '@ant-design/icons';
import { useProjectStore } from '../stores/projectStore';
import { ProjectModule } from '../types';

const { Title } = Typography;

const ProjectCreate: React.FC = () => {
  const navigate = useNavigate();
  const { createProject } = useProjectStore();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  console.log(2123);
  // 调试：确保组件已加载
  useEffect(() => {
    console.log('ProjectCreate component mounted');
  }, []);

  const handleSubmit = async (values: {
    name: string;
    version: string;
    requirement: string;
    owner: string;
    module: ProjectModule;
  }) => {
    setLoading(true);
    try {
      createProject({
        name: values.name,
        version: values.version,
        requirement: values.requirement,
        owner: values.owner,
        module: values.module,
      });
      message.success('项目创建成功！');
      navigate('/');
    } catch {
      message.error('项目创建失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '32px', maxWidth: '900px', margin: '0 auto', minHeight: '100vh' }}>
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
        <Title level={2} style={{ margin: 0, color: '#fff', fontWeight: 600 }}>
          ✨ 新建项目
        </Title>
        <p style={{ marginTop: '8px', color: 'rgba(255, 255, 255, 0.9)', fontSize: '14px' }}>
          填写项目基本信息，开始创建您的项目清单
        </p>
      </div>

      <Card
        style={{
          minHeight: '500px',
          background: '#fff',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
        }}
        className="fade-in"
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          autoComplete="off"
          style={{ maxWidth: '600px', margin: '0 auto' }}
        >
          <Form.Item
            label={<span style={{ fontSize: '15px', fontWeight: 600 }}>项目模块</span>}
            name="module"
            rules={[{ required: true, message: '请选择项目模块' }]}
            initialValue={ProjectModule.FLIGHT}
          >
            <Radio.Group size="large" style={{ width: '100%' }}>
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <Radio.Button
                  value={ProjectModule.FLIGHT}
                  style={{
                    width: '100%',
                    height: '60px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '16px',
                    fontWeight: 500,
                  }}
                >
                  <CarOutlined style={{ fontSize: '20px', marginRight: '8px', color: '#1890ff' }} />
                  机票模块
                </Radio.Button>
                <Radio.Button
                  value={ProjectModule.TRAIN}
                  style={{
                    width: '100%',
                    height: '60px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '16px',
                    fontWeight: 500,
                  }}
                >
                  <span style={{ fontSize: '20px', marginRight: '8px' }}>🚄</span>
                  火车票模块
                </Radio.Button>
                <Radio.Button
                  value={ProjectModule.HOTEL}
                  style={{
                    width: '100%',
                    height: '60px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '16px',
                    fontWeight: 500,
                  }}
                >
                  <HomeOutlined
                    style={{ fontSize: '20px', marginRight: '8px', color: '#722ed1' }}
                  />
                  酒店模块
                </Radio.Button>
              </Space>
            </Radio.Group>
          </Form.Item>

          <Form.Item
            label={<span style={{ fontSize: '15px', fontWeight: 600 }}>项目名称</span>}
            name="name"
            rules={[
              { required: true, message: '请输入项目名称' },
              { max: 100, message: '项目名称不能超过100个字符' },
            ]}
          >
            <Input placeholder="请输入项目名称" size="large" style={{ borderRadius: '8px' }} />
          </Form.Item>

          <Form.Item
            label={<span style={{ fontSize: '15px', fontWeight: 600 }}>版本号</span>}
            name="version"
            rules={[
              { required: true, message: '请输入版本号' },
              {
                pattern: /^v?\d+\.\d+\.\d+$/,
                message: '版本号格式不正确，例如：v1.2.0 或 1.2.0',
              },
            ]}
            extra={
              <span style={{ color: '#8c8c8c', fontSize: '13px' }}>格式：v1.2.0 或 1.2.0</span>
            }
          >
            <Input
              placeholder="请输入版本号，如：v1.2.0"
              size="large"
              style={{ borderRadius: '8px' }}
            />
          </Form.Item>

          <Form.Item
            label={<span style={{ fontSize: '15px', fontWeight: 600 }}>需求名称</span>}
            name="requirement"
            rules={[
              { required: true, message: '请输入需求名称' },
              { max: 200, message: '需求名称不能超过200个字符' },
            ]}
          >
            <Input placeholder="请输入需求名称" size="large" style={{ borderRadius: '8px' }} />
          </Form.Item>

          <Form.Item
            label={<span style={{ fontSize: '15px', fontWeight: 600 }}>负责人</span>}
            name="owner"
            rules={[
              { required: true, message: '请输入负责人' },
              { max: 50, message: '负责人姓名不能超过50个字符' },
            ]}
          >
            <Input placeholder="请输入负责人姓名" size="large" style={{ borderRadius: '8px' }} />
          </Form.Item>

          <Form.Item style={{ marginTop: '32px', marginBottom: 0 }}>
            <Space size="middle">
              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                size="large"
                style={{
                  height: '44px',
                  padding: '0 32px',
                  fontSize: '16px',
                  fontWeight: 600,
                  borderRadius: '8px',
                }}
              >
                创建项目
              </Button>
              <Button
                onClick={() => navigate('/')}
                size="large"
                style={{
                  height: '44px',
                  padding: '0 32px',
                  fontSize: '16px',
                  borderRadius: '8px',
                }}
              >
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

export default ProjectCreate;
