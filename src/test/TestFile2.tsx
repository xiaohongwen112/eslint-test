import React from 'react';
import { Card, Typography, Space } from 'antd';

// 这个文件也包含多个 ESLint 错误，用于测试错误提示和快速定位

const TestFile2: React.FC = () => {
  // 错误1: 使用 any 类型
  const userInfo: any = {
    id: 1,
    name: 'John',
    email: 'john@example.com',
  };

  // 错误2: 未使用的变量
  const tempData = [1, 2, 3];

  // 错误3: 格式问题（缩进不一致，多余空格等）
  const getUserName = () => {
    return userInfo.name;
  };

  // 错误4: 条件判断中使用赋值
  let isValid = false;
  if ((isValid = true)) {
    console.warn('This is a warning');
  }

  // 错误5: 空函数体（某些规则会警告）
  const emptyFunction = () => {};

  // 错误6: 使用 var（应该用 let 或 const）
  const oldVariable = 'old';

  // 错误7: 多余的分号（根据配置可能报错）
  const value = 100;

  return (
    <Card>
      <Typography.Title>Test File 2</Typography.Title>
      <Space direction="vertical">
        <p>User: {getUserName()}</p>
        <p>Value: {value}</p>
        <p>Old Variable: {oldVariable}</p>
      </Space>
    </Card>
  );
};

export default TestFile2;
