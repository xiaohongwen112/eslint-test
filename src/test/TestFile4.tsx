import React, { useState, useEffect } from 'react';
import { Card, Input, Typography } from 'antd';

// 这个测试文件也包含多种 ESLint 错误，用于测试 ESLint 检测能力

interface Props {
  // 错误1: 使用 any 类型
  data: any;
  // 错误2: 未使用的属性
  unusedProp?: string;
}

const TestFile4: React.FC<Props> = ({ data }) => {
  // 错误3: 未使用的状态
  const [unusedState, setUnusedState] = useState('');

  // 错误4: 使用 any 类型
  const fetchData = async (): Promise<any> => {
    return { result: 'test' };
  };

  // 错误5: useEffect 缺少依赖项
  useEffect(() => {
    console.log('Data changed:', data);
    fetchData();
  }, []); // 应该包含 data 和 fetchData

  // 错误6: Prettier 格式错误
  const items = [1, 2, 3, 4, 5];
  const obj = { a: 1, b: 2, c: 3 };

  // 错误7: 未使用的变量
  const tempValue = 'temp';

  // 错误8: 条件中使用赋值（应该是 == 或 ===）
  let isValid = false;
  if ((isValid = true)) {
    console.warn('This is wrong');
  }

  // 错误9: 空函数体
  const doNothing = () => {};

  // 错误10: 格式问题 - 箭头函数格式
  const process = (x: number) => x * 2;

  // 错误11: 使用 var
  const deprecated = 'var';

  // 错误12: 多余的符号
  const value = 100;
  const another = 200;

  // 错误13: 字符串格式问题
  const message = 'double quotes instead of single';

  return (
    <Card>
      <Typography.Title>Test File 4 - More ESLint Errors</Typography.Title>
      <Input placeholder="Test input" />
      <div>
        {items.map((item) => (
          // 错误14: 缺少 key prop
          <span>{item}</span>
        ))}
      </div>
      <p>Value: {value}</p>
      <p>Message: {message}</p>
      <p>Processed: {process(5)}</p>
    </Card>
  );
};

export default TestFile4;
