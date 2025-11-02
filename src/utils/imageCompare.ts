/**
 * 图片对比工具函数
 * 用于对比两张图片的相似度
 */

/**
 * 加载图片到Canvas
 */
const loadImageToCanvas = (imageSrc: string): Promise<ImageData | null> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        // 限制图片尺寸，避免内存过大
        const maxSize = 400;
        let width = img.width;
        let height = img.height;

        if (width > maxSize || height > maxSize) {
          const ratio = Math.min(maxSize / width, maxSize / height);
          width = width * ratio;
          height = height * ratio;
        }

        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);
        const imageData = ctx.getImageData(0, 0, width, height);
        resolve(imageData);
      } catch (error) {
        console.error('加载图片到Canvas失败:', error);
        resolve(null);
      }
    };
    img.onerror = () => {
      console.error('图片加载失败');
      resolve(null);
    };
    img.src = imageSrc;
  });
};

/**
 * 计算两张图片的相似度（基于像素对比）
 * @param screenshot 截图（base64或URL）
 * @param designImage 设计图（base64或URL）
 * @returns 相似度百分比 (0-100)
 */
export const compareImages = async (screenshot: string, designImage: string): Promise<number> => {
  try {
    const [screenshotData, designData] = await Promise.all([
      loadImageToCanvas(screenshot),
      loadImageToCanvas(designImage),
    ]);

    if (!screenshotData || !designData) {
      return 0;
    }

    // 如果尺寸不同，调整到相同尺寸
    const targetWidth = Math.min(screenshotData.width, designData.width);
    const targetHeight = Math.min(screenshotData.height, designData.height);

    if (screenshotData.width !== designData.width || screenshotData.height !== designData.height) {
      // 需要调整尺寸后再比较
      return await compareResizedImages(screenshot, designImage, targetWidth, targetHeight);
    }

    const screenshotPixels = screenshotData.data;
    const designPixels = designData.data;
    const totalPixels = screenshotPixels.length / 4; // RGBA，每4个值代表一个像素

    let matchedPixels = 0;
    const threshold = 10; // 颜色差异阈值，允许10的差异

    // 逐像素比较
    for (let i = 0; i < screenshotPixels.length; i += 4) {
      const r1 = screenshotPixels[i];
      const g1 = screenshotPixels[i + 1];
      const b1 = screenshotPixels[i + 2];
      const a1 = screenshotPixels[i + 3];

      const r2 = designPixels[i];
      const g2 = designPixels[i + 1];
      const b2 = designPixels[i + 2];
      const a2 = designPixels[i + 3];

      // 计算RGB差异
      const rDiff = Math.abs(r1 - r2);
      const gDiff = Math.abs(g1 - g2);
      const bDiff = Math.abs(b1 - b2);
      const aDiff = Math.abs(a1 - a2);

      // 如果所有颜色通道的差异都在阈值内，认为是匹配的
      if (rDiff <= threshold && gDiff <= threshold && bDiff <= threshold && aDiff <= threshold) {
        matchedPixels++;
      }
    }

    // 计算相似度百分比
    const similarity = (matchedPixels / totalPixels) * 100;
    return Math.round(similarity * 100) / 100; // 保留两位小数
  } catch (error) {
    console.error('图片对比失败:', error);
    return 0;
  }
};

/**
 * 调整图片尺寸后再对比
 */
const compareResizedImages = async (
  screenshot: string,
  designImage: string,
  width: number,
  height: number
): Promise<number> => {
  try {
    const canvas1 = document.createElement('canvas');
    const ctx1 = canvas1.getContext('2d');
    const canvas2 = document.createElement('canvas');
    const ctx2 = canvas2.getContext('2d');

    if (!ctx1 || !ctx2) return 0;

    canvas1.width = width;
    canvas1.height = height;
    canvas2.width = width;
    canvas2.height = height;

    const img1 = new Image();
    const img2 = new Image();

    await Promise.all([
      new Promise<void>((resolve, reject) => {
        img1.onload = () => {
          ctx1.drawImage(img1, 0, 0, width, height);
          resolve();
        };
        img1.onerror = reject;
        img1.src = screenshot;
      }),
      new Promise<void>((resolve, reject) => {
        img2.onload = () => {
          ctx2.drawImage(img2, 0, 0, width, height);
          resolve();
        };
        img2.onerror = reject;
        img2.src = designImage;
      }),
    ]);

    const data1 = ctx1.getImageData(0, 0, width, height);
    const data2 = ctx2.getImageData(0, 0, width, height);

    const pixels1 = data1.data;
    const pixels2 = data2.data;
    const totalPixels = pixels1.length / 4;
    let matchedPixels = 0;
    const threshold = 10;

    for (let i = 0; i < pixels1.length; i += 4) {
      const rDiff = Math.abs(pixels1[i] - pixels2[i]);
      const gDiff = Math.abs(pixels1[i + 1] - pixels2[i + 1]);
      const bDiff = Math.abs(pixels1[i + 2] - pixels2[i + 2]);
      const aDiff = Math.abs(pixels1[i + 3] - pixels2[i + 3]);

      if (rDiff <= threshold && gDiff <= threshold && bDiff <= threshold && aDiff <= threshold) {
        matchedPixels++;
      }
    }

    const similarity = (matchedPixels / totalPixels) * 100;
    return Math.round(similarity * 100) / 100;
  } catch (error) {
    console.error('调整尺寸后对比失败:', error);
    return 0;
  }
};

/**
 * 使用结构相似性（SSIM）算法的简化版本计算相似度
 * 这个方法更准确，但计算量更大
 */
export const compareImagesSSIM = async (
  screenshot: string,
  designImage: string
): Promise<number> => {
  try {
    const [screenshotData, designData] = await Promise.all([
      loadImageToCanvas(screenshot),
      loadImageToCanvas(designImage),
    ]);

    if (!screenshotData || !designData) {
      return 0;
    }

    // 调整到相同尺寸
    const targetWidth = Math.min(screenshotData.width, designData.width);
    const targetHeight = Math.min(screenshotData.height, designData.height);

    if (screenshotData.width !== targetWidth || screenshotData.height !== targetHeight) {
      return await compareResizedImages(screenshot, designImage, targetWidth, targetHeight);
    }

    const screenshotPixels = screenshotData.data;
    const designPixels = designData.data;
    const length = screenshotPixels.length / 4;

    // 转换为灰度图并计算均值
    let sum1 = 0;
    let sum2 = 0;
    const grayscale1: number[] = [];
    const grayscale2: number[] = [];

    for (let i = 0; i < screenshotPixels.length; i += 4) {
      // 灰度值 = 0.299*R + 0.587*G + 0.114*B
      const gray1 =
        screenshotPixels[i] * 0.299 +
        screenshotPixels[i + 1] * 0.587 +
        screenshotPixels[i + 2] * 0.114;
      const gray2 =
        designPixels[i] * 0.299 + designPixels[i + 1] * 0.587 + designPixels[i + 2] * 0.114;

      grayscale1.push(gray1);
      grayscale2.push(gray2);
      sum1 += gray1;
      sum2 += gray2;
    }

    const mean1 = sum1 / length;
    const mean2 = sum2 / length;

    // 计算方差和协方差
    let variance1 = 0;
    let variance2 = 0;
    let covariance = 0;

    for (let i = 0; i < length; i++) {
      const diff1 = grayscale1[i] - mean1;
      const diff2 = grayscale2[i] - mean2;
      variance1 += diff1 * diff1;
      variance2 += diff2 * diff2;
      covariance += diff1 * diff2;
    }

    variance1 /= length;
    variance2 /= length;
    covariance /= length;

    // SSIM公式 (简化版)
    const c1 = 0.01;
    const c2 = 0.03;
    const ssim =
      ((2 * mean1 * mean2 + c1) * (2 * covariance + c2)) /
      ((mean1 * mean1 + mean2 * mean2 + c1) * (variance1 + variance2 + c2));

    // 将SSIM值转换为百分比
    const similarity = Math.max(0, Math.min(100, ssim * 100));
    return Math.round(similarity * 100) / 100;
  } catch (error) {
    console.error('SSIM对比失败:', error);
    return 0;
  }
};
