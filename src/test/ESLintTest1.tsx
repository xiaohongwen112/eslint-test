import React, { useState } from 'react';

// 这个文件用于测试 ESLint 配置是否正确工作
// 包含多种常见的 ESLint 错误

const ESLintTest1: React.FC = () => {
  // 错误1: 使用 any 类型 (应该会触发 @typescript-eslint/no-explicit-any)
  const data: any = { name: 'test' };

  // 错误2: 未使用的变量 (应该会触发 @typescript-eslint/no-unused-vars)
  const unusedVar = 'this is not used';

  // 错误3: console.log 应该允许，但这里故意写错格式来测试 prettier
  console.log('Test', data);

  // 错误4: 使用 var 而不是 const/let (应该会触发 no-var)
  const oldVariable = 'should use const or let';

  // 错误5: 未使用的参数 (应该会触发 @typescript-eslint/no-unused-vars)
  const handleClick = (event: React.MouseEvent, unusedParam: string) => {
    console.log('clicked');
  };

  // 错误6: React Hooks 顺序问题 (应该会触发 react-hooks/rules-of-hooks)
  const condition = true;
  if (condition) {
    useState('wrong hook usage');
  }

  // 错误7: 格式问题 - 缺少分号 (应该会触发 prettier/prettier)
  const name = 'test';
  const count = 10;

  return (
    <div>
      <h1>ESLint Test File 1</h1>
      <button onClick={(e) => handleClick(e, 'test')}>Click Me</button>
      <p>{name}</p>
      <p>{count}</p>
      <p>{oldVariable}</p>
    </div>
  );
};

export default ESLintTest1;
