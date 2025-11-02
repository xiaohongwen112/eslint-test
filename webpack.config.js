const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const ForkTsCheckerWebpackPlugin = require('fork-ts-checker-webpack-plugin');
const ESLintPlugin = require('eslint-webpack-plugin');

module.exports = (env, argv) => {
  const isProduction = argv.mode === 'production';

  return {
    entry: './src/main.tsx',
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: isProduction ? '[name].[contenthash].js' : '[name].js',
      clean: true,
      publicPath: '/',
    },
    resolve: {
      extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
    module: {
      rules: [
        {
          test: /\.tsx?$/,
          use: {
            loader: 'ts-loader',
            options: {
              // 开发模式下使用 transpileOnly 提高速度，类型检查由 ForkTsCheckerWebpackPlugin 处理
              // 生产模式下进行完整类型检查
              transpileOnly: !isProduction,
            },
          },
          exclude: /node_modules/,
        },
        {
          test: /\.css$/,
          use: ['style-loader', 'css-loader'],
        },
        {
          test: /\.(png|jpe?g|gif|svg|ico)$/i,
          type: 'asset/resource',
        },
        {
          test: /\.(woff|woff2|eot|ttf|otf)$/i,
          type: 'asset/resource',
        },
      ],
    },
    plugins: [
      new HtmlWebpackPlugin({
        template: './index.html',
        filename: 'index.html',
        inject: 'body',
      }),
      // 开发模式下启用 TypeScript 类型检查（在单独进程中，不阻塞构建）
      ...(isProduction
        ? []
        : [
            new ForkTsCheckerWebpackPlugin({
              typescript: {
                diagnosticOptions: {
                  semantic: true,
                  syntactic: true,
                },
                mode: 'write-references',
              },
              issue: {
                exclude: [{ file: '**/src/test/**/*' }, { file: '**/src/pages/TestFile*.tsx' }],
              },
            }),
          ]),
      // 开发模式下启用 ESLint 检查，使用美化格式显示错误
      ...(isProduction
        ? []
        : [
            new ESLintPlugin({
              extensions: ['ts', 'tsx'],
              exclude: ['node_modules', 'dist', 'src/test', 'src/pages/TestFile*.tsx'],
              formatter: (results) => {
                // 使用自定义格式化器（带图标和分割线）
                try {
                  const customFormatter = require(
                    path.resolve(__dirname, 'scripts', 'eslint-formatter-custom.js')
                  );
                  return customFormatter(results);
                } catch (error) {
                  // 降级到 pretty 格式化器
                  try {
                    const prettyFormatter = require('eslint-formatter-pretty');
                    return typeof prettyFormatter === 'function'
                      ? prettyFormatter(results)
                      : prettyFormatter.default
                        ? prettyFormatter.default(results)
                        : JSON.stringify(results, null, 2);
                  } catch (e) {
                    // 最后的降级方案
                    return JSON.stringify(results, null, 2);
                  }
                }
              },
              emitError: true,
              emitWarning: true,
              failOnError: false,
              failOnWarning: false,
              lintDirtyModulesOnly: true,
              cache: true,
              cacheLocation: path.resolve(__dirname, 'node_modules/.cache/.eslintcache'),
            }),
          ]),
    ],
    devServer: {
      static: {
        directory: path.join(__dirname, 'public'),
      },
      port: 3000,
      open: true,
      hot: true,
      historyApiFallback: true,
      compress: true,
      client: {
        overlay: {
          errors: true,
          warnings: false,
        },
      },
    },
    devtool: isProduction ? 'source-map' : 'eval-source-map',
    optimization: {
      splitChunks: {
        chunks: 'all',
        cacheGroups: {
          vendor: {
            test: /[\\/]node_modules[\\/]/,
            name: 'vendors',
            priority: 10,
          },
        },
      },
    },
  };
};
