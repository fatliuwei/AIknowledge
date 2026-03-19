import { test, expect } from '@playwright/test';

test('首页功能测试', async ({ page }) => {
  // 访问首页
  await page.goto('http://localhost:3001');

  // 验证输入框存在
  const input = page.getByPlaceholder('想学什么？比如：圆的面积公式、浮力原理、光合作用...');
  await expect(input).toBeVisible();

  // 验证生成按钮存在
  const generateButton = page.getByText('开始学习 🚀');
  await expect(generateButton).toBeVisible();

  // 验证热门标签存在
  const popularTopics = page.locator('.bg-white.rounded-full.text-purple-600.font-medium');
  await expect(popularTopics.first()).toBeVisible();

  // 测试输入知识点并生成
  await input.fill('圆的面积公式');
  await generateButton.click();

  // 等待生成完成（加载动画消失）
  await page.waitForSelector('.fixed.inset-0', { state: 'detached' });

  // 验证生成的学习内容
  const learningContent = page.locator('.five-step-learning');
  await expect(learningContent).toBeVisible();
});

test('热门标签点击测试', async ({ page }) => {
  // 访问首页
  await page.goto('http://localhost:3001');

  // 点击第一个热门标签
  const firstTopic = page.locator('.bg-white.rounded-full.text-purple-600.font-medium').first();
  const topicText = await firstTopic.innerText();
  await firstTopic.click();

  // 等待生成完成
  await page.waitForSelector('.fixed.inset-0', { state: 'detached' });

  // 验证生成的内容
  const learningContent = page.locator('.five-step-learning');
  await expect(learningContent).toBeVisible();
});

test('空输入测试', async ({ page }) => {
  // 访问首页
  await page.goto('http://localhost:3001');

  // 验证生成按钮存在且被禁用
  const generateButton = page.getByText('开始学习 🚀');
  await expect(generateButton).toBeVisible();
  await expect(generateButton).toBeDisabled();

  // 输入一些文本再删除，触发错误
  const input = page.getByPlaceholder('想学什么？比如：圆的面积公式、浮力原理、光合作用...');
  await input.fill('测试');
  await input.fill('');
  
  // 验证按钮仍然被禁用
  await expect(generateButton).toBeDisabled();
});

test('历史记录测试', async ({ page }) => {
  // 访问首页
  await page.goto('http://localhost:3001');

  // 输入知识点并生成
  const input = page.getByPlaceholder('想学什么？比如：圆的面积公式、浮力原理、光合作用...');
  await input.fill('测试知识点');
  const generateButton = page.getByText('开始学习 🚀');
  await generateButton.click();

  // 等待生成完成
  await page.waitForSelector('.fixed.inset-0', { state: 'detached' });

  // 验证生成的内容
  const learningContent = page.locator('.five-step-learning');
  await expect(learningContent).toBeVisible();

  // 刷新页面回到首页
  await page.goto('http://localhost:3001');

  // 验证历史记录区域存在
  const historySection = page.getByText('最近学习：');
  await expect(historySection).toBeVisible();

  // 验证清除记录按钮存在
  const clearButton = page.getByText('清除记录');
  await expect(clearButton).toBeVisible();
});