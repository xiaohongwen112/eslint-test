import React from 'react';
import { Button } from 'antd';

// 这个文件也用于测试 ESLint 配置
// 包含不同的 ESLint 错误类型

interface Props {
  // 错误1: 使用 any 类型
  data: any;
  // 错误2: 未使用的属性
  unusedProp?: string;
}

const ESLintTest2: React.FC<Props> = ({ data }) => {
  // 错误3: 未使用的变量
  const unusedValue = 'not used';

  // 错误4: 格式问题 - 对象格式错误 (prettier)
  const config = { api: 'https://api.test.com', timeout: 5000 };

  // 错误5: 条件中使用赋值而不是比较 (应该会触发 no-cond-assign)
  let isValid = false;
  if ((isValid = true)) {
    console.warn('This is wrong');
  }

  // 错误6: 使用 var
  const deprecated = 'var is deprecated';

  // 错误7: 格式问题 - 多余的符号
  const value = 100;

  // 错误8: 格式问题 - 箭头函数格式
  const multiply = (x: number) => x * 2;

  // 错误9: 格式问题 - 字符串使用双引号而不是单引号 (prettier)
  const message = 'should use single quotes';

  // 错误10: 空函数体 (可能在某些规则下警告)
  const emptyFn = () => {};

  return (
    <div>
      <h1>ESLint Test File 2</h1>
      <Button>Test Button</Button>
      <p>Config: {config.api}</p>
      <p>Value: {value}</p>
      <p>Multiply: {multiply(5)}</p>
      <p>Message: {message}</p>
      <p>Deprecated: {deprecated}</p>
      {/* 错误11: 缺少 key prop (react/jsx-key) */}
      {[1, 2, 3].map((item) => (
        <span>{item}</span>
      ))}
    </div>
  );
};

export default ESLintTest2;
