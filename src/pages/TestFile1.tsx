import React, { useState } from 'react';

// 这个文件包含多个 ESLint 错误，用于测试错误提示

const TestFile1 = () => {
  const [count, setCount] = useState(0);
  const unusedVariable = 'test'; // 未使用的变量
  const anyType: any = {}; // 使用 any 类型

  // console.log('Debug'); // console.log 不在允许列表中

  const handleClick = () => {
    setCount(count + 1);
    console.log(count); // console.log 虽然在允许列表，但这里是为了测试
  };

  // 缺少 key prop
  const items = [1, 2, 3].map((item) => <div>{item}</div>);

  return (
    <div>
      <h1>Test File 1</h1>
      <button onClick={handleClick}>Click me</button>
      <p>Count: {count}</p>
      {items}
    </div>
  );
};

export default TestFile1;
