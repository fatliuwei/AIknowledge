/**
 * 知识点分析工具
 * 分析输入的知识点，确定学科、交互类型和难度
 */

import type { KnowledgeAnalysis, Subject, InteractiveType, ComponentType } from '@/types'

// 数学关键词映射
const MATH_KEYWORDS = {
  basic: ['加法', '减法', '乘法', '除法', '加减乘除', '四则运算', '运算顺序', '括号运算', '估算'],
  fraction: ['分数', '分母', '分子', '通分', '约分', '真分数', '假分数', '带分数', '分数加减法', '分数乘法', '分数除法'],
  decimal: ['小数', '小数点', '小数加减法', '小数乘法', '小数除法', '小数化分数', '分数化小数'],
  geometry: ['面积', '周长', '圆', '长方形', '正方形', '三角形', '梯形', '平行四边形', '圆周率', 'π', '体积', '表面积', '长方体', '正方体', '圆柱体', '圆锥体'],
  function: ['函数', '图像', '坐标', '一次函数', '二次函数', '正比例函数', '反比例函数', '函数表达式'],
  algebra: ['方程', '一元一次方程', '二元一次方程', '一元二次方程', '不等式', '因式分解', '代数表达式'],
  statistics: ['平均数', '中位数', '众数', '概率', '统计图表', '条形图', '折线图', '饼图'],
  number: ['整数', '自然数', '负数', '绝对值', '质数', '合数', '因数', '倍数', '最大公约数', '最小公倍数'],
  ratio: ['比例', '比例尺', '比例分配', '正比例', '反比例'],
  measurement: ['长度', '质量', '时间', '面积', '体积', '单位换算'],
}

// 科学关键词映射
const SCIENCE_KEYWORDS = {
  physics: ['浮力', '重力', '摩擦力', '惯性', '牛顿', '力学', '电', '磁', '光', '声', '热', '能量', '功', '功率', '动能', '势能', '机械能', '内能', '热传导', '热对流', '热辐射', '电路', '电阻', '电流', '电压', '磁场', '电磁感应', '光的反射', '光的折射', '光的色散', '声波', '声速', '声音的传播', '力的合成', '力的分解', '牛顿运动定律', '动量', '冲量', '万有引力', '向心力', '离心力'],
  chemistry: ['化学反应', '分子', '原子', '酸', '碱', '盐', '氧化', '还原', '化学方程式', '化学平衡', '化学反应速率', '摩尔质量', '物质的量', '原子结构', '元素周期表', '化学键', '共价键', '离子键', '金属键', '有机物', '无机物', '碳水化合物', '蛋白质', '脂肪', '酸碱性', 'pH值', '中和反应', '氧化还原反应', '置换反应', '分解反应', '化合反应', '催化剂'],
  biology: ['细胞', '光合作用', '呼吸作用', '植物', '动物', '器官', '组织', '细胞结构', '细胞膜', '细胞质', '细胞核', '叶绿体', '线粒体', '细胞分裂', '有丝分裂', '减数分裂', '遗传', '基因', 'DNA', 'RNA', '蛋白质合成', '进化', '自然选择', '生态系统', '食物链', '食物网', '生态平衡', '环境保护', '人体系统', '消化系统', '呼吸系统', '循环系统', '神经系统', '内分泌系统', '生殖系统', '免疫系统', '植物生长', '植物激素', '种子发芽', '光合作用原理', '呼吸作用原理'],
  general: ['水', '三态', '固体', '液体', '气体', '温度', '压力', '密度', '质量', '体积', '时间', '长度', '能量', '功率', '力', '速度', '加速度', '动量', '冲量', '功', '热', '光', '声', '电', '磁', '物质', '能量守恒', '质量守恒', '动量守恒', '电荷守恒', '生态系统', '环境保护', '可持续发展', '科学方法', '实验设计', '数据分析', '科学伦理'],
}

/**
 * 分析知识点
 * @param knowledgePoint 知识点文本
 * @returns 分析结果
 */
export function analyzeKnowledgePoint(knowledgePoint: string): KnowledgeAnalysis {
  const text = knowledgePoint.toLowerCase()

  // 1. 确定学科
  const subject = detectSubject(text)

  // 2. 根据学科确定交互类型
  const interactiveType = determineInteractiveType(subject, text)
  const component = mapTypeToComponent(interactiveType)

  // 3. 确定难度
  const difficulty = determineDifficulty(text)

  return {
    subject,
    type: interactiveType,
    component,
    difficulty,
  }
}

/**
 * 检测学科
 */
function detectSubject(text: string): Subject {
  // 检查数学关键词
  for (const category of Object.values(MATH_KEYWORDS)) {
    if (category.some(keyword => text.includes(keyword))) {
      return 'math'
    }
  }

  // 检查科学关键词
  for (const [category, keywords] of Object.entries(SCIENCE_KEYWORDS)) {
    if (keywords.some(keyword => text.includes(keyword))) {
      switch (category) {
        case 'physics':
          return 'physics'
        case 'chemistry':
          return 'chemistry'
        case 'biology':
          return 'biology'
        default:
          return 'science'
      }
    }
  }

  // 默认为数学
  return 'math'
}

/**
 * 确定交互类型
 */
function determineInteractiveType(subject: Subject, text: string): InteractiveType {
  // 数学类型
  if (subject === 'math') {
    if (MATH_KEYWORDS.geometry.some(k => text.includes(k))) {
      return 'slider' // 几何图形用滑块
    }
    if (MATH_KEYWORDS.function.some(k => text.includes(k))) {
      return 'animation' // 函数用动画
    }
    if (MATH_KEYWORDS.algebra.some(k => text.includes(k))) {
      return 'quiz' // 代数用选择题
    }
    if (MATH_KEYWORDS.statistics.some(k => text.includes(k))) {
      return 'dragdrop' // 统计用拖拽配对
    }
    if (MATH_KEYWORDS.fraction.some(k => text.includes(k)) || MATH_KEYWORDS.decimal.some(k => text.includes(k))) {
      return 'quiz' // 分数和小数用选择题
    }
    return 'quiz' // 默认用选择题
  }

  // 科学类型
  if (['physics', 'chemistry', 'biology'].includes(subject)) {
    if (SCIENCE_KEYWORDS.physics.some(k => text.includes(k)) ||
        SCIENCE_KEYWORDS.general.some(k => text.includes(k))) {
      return 'dragdrop' // 物理/通用用拖拽
    }
    if (SCIENCE_KEYWORDS.biology.some(k => text.includes(k))) {
      return 'dragdrop' // 生物用拖拽配对
    }
    if (SCIENCE_KEYWORDS.chemistry.some(k => text.includes(k))) {
      return 'animation' // 化学用动画演示
    }
    return 'animation' // 默认用动画演示
  }

  return 'quiz' // 默认返回选择题
}

/**
 * 映射交互类型到组件名
 */
function mapTypeToComponent(type: InteractiveType): ComponentType {
  const map: Record<InteractiveType, ComponentType> = {
    quiz: 'Quiz',
    dragdrop: 'DragDrop',
    slider: 'SliderInteract',
    animation: 'AnimationDemo',
  }
  return map[type]
}

/**
 * 确定难度
 */
function determineDifficulty(text: string): 'easy' | 'medium' | 'hard' {
  const hardKeywords = [
    '导数', '积分', '微分', '复合函数', '化学反应速率', '量子力学', '相对论', 
    '有机化学', '分子生物学', '遗传工程', '微积分', '立体几何', '三角函数',
    '概率统计', '电磁感应', '核反应', 'DNA结构', '蛋白质合成', '生态系统',
    '二次函数', '一元二次方程', '因式分解', '化学平衡', '动能定理', '动量守恒'
  ]
  const mediumKeywords = [
    '分数', '函数', '浮力', '光合作用', '细胞', '方程', '几何', '物理',
    '化学', '生物', '科学', '小数', '比例', '统计', '电路', '磁场',
    '光的折射', '化学反应', '植物生长', '动物器官', '生态平衡', '环境保护',
    '一元一次方程', '长方形面积', '三角形面积', '圆的周长', '小数加减法',
    '分数加减法', '力的合成', '牛顿运动定律', '光的反射', '声音传播'
  ]

  if (hardKeywords.some(k => text.includes(k))) {
    return 'hard'
  }
  if (mediumKeywords.some(k => text.includes(k))) {
    return 'medium'
  }
  return 'easy'
}

/**
 * 生成热门知识点标签
 */
export function getPopularTopics() {
  return [
    // 小学低年级（1-3年级）
    { text: '长方形周长', subject: 'math', grade: '小学1-3年级' },
    { text: '三角形面积', subject: 'math', grade: '小学1-3年级' },
    { text: '小数乘法', subject: 'math', grade: '小学1-3年级' },
    
    // 小学高年级（4-6年级）
    { text: '圆的面积公式', subject: 'math', grade: '小学4-6年级' },
    { text: '分数加减法', subject: 'math', grade: '小学4-6年级' },
    { text: '一元一次方程', subject: 'math', grade: '小学4-6年级' },
    { text: '比例比例尺', subject: 'math', grade: '小学4-6年级' },
    { text: '植物生长', subject: 'biology', grade: '小学4-6年级' },
    { text: '水的三态变化', subject: 'science', grade: '小学4-6年级' },
    
    // 初中
    { text: '二次函数', subject: 'math', grade: '初中' },
    { text: '概率统计', subject: 'math', grade: '初中' },
    { text: '立体图形体积', subject: 'math', grade: '初中' },
    { text: '浮力原理', subject: 'physics', grade: '初中' },
    { text: '牛顿第一定律', subject: 'physics', grade: '初中' },
    { text: '光的反射', subject: 'physics', grade: '初中' },
    { text: '电路原理', subject: 'physics', grade: '初中' },
    { text: '声音的传播', subject: 'physics', grade: '初中' },
    { text: '光合作用', subject: 'biology', grade: '初中' },
    { text: '细胞结构', subject: 'biology', grade: '初中' },
    { text: '化学反应', subject: 'chemistry', grade: '初中' },
    { text: '酸碱性', subject: 'chemistry', grade: '初中' },
    
    // 高中
    { text: '力的合成', subject: 'physics', grade: '高中' },
    { text: '生态系统', subject: 'biology', grade: '高中' },
    { text: '人体消化系统', subject: 'biology', grade: '高中' },
    { text: '分子结构', subject: 'chemistry', grade: '高中' },
    { text: '元素周期表', subject: 'chemistry', grade: '高中' },
    { text: '能量守恒', subject: 'science', grade: '高中' },
    { text: '环境保护', subject: 'science', grade: '高中' },
  ]
}
