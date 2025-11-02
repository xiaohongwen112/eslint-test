import React, { useEffect, useState } from 'react';

// 这个文件也包含 ESLint 错误，用于测试

const TestFile2 = (props: any) => {
  // 使用 any 类型 - ESLint 警告
  const [data, setData] = useState<string | null>(null);
  const [age, setAge] = useState(0);

  // 缺少依赖项 - ESLint 警告
  useEffect(() => {
    fetchData();
  }, []); // 应该包含 fetchData

  const fetchData = () => {
    // 未使用的函数参数 - ESLint 警告
    const processData = (unusedParam: string) => {
      return 'data';
    };

    setData('test');
  };

  // 未使用的变量 - ESLint 警告
  const unused = 'unused';

  // 格式问题（Prettier 会修复）
  const obj = { a: 1, b: 2 };

  return (
    <div style={{ padding: '10px' }}>
      <h1>Test File 2</h1>
      <p>{data}</p>
      <div>
        {/* 自闭合标签格式 */}
        <input type="text" value="test" />
      </div>
    </div>
  );
};

export default TestFile2;
