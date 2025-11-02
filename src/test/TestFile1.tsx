import React, { useState, useEffect } from 'react';
import { Button } from 'antd';

// 这个文件包含多个 ESLint 错误，用于测试错误提示

const TestFile1: React.FC = () => {
  // 错误1: 未使用的变量
  const unusedVariable = 'test';

  // 错误2: 使用 any 类型
  const data: any = { name: 'test' };

  // 错误3: console.log（虽然允许 log，但这里会触发格式警告）
  console.log('Test file 1');

  // 错误4: 未使用的参数
  const handleClick = (unusedParam: string) => {
    console.log('clicked');
  };

  // 错误5: 未使用的导入
  // useEffect 导入了但没有使用

  // 错误6: 格式问题（缺少分号等）
  const name = 'test';
  const age = 20;

  // 错误7: React Hooks 顺序问题
  if (true) {
    useState('');
  }

  return (
    <div>
      <h1>Test File 1</h1>
      <Button onClick={() => handleClick('test')}>Click Me</Button>
      <p>{name}</p>
      <p>{data.name}</p>
    </div>
  );
};

// 错误8: 未使用的导出（在某些配置下会报错）
export const unusedExport = 'test';

export default TestFile1;
