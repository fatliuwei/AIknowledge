/**
 * AI 内容生成 API Route
 * POST /api/generate
 * 
 * 接收知识点，返回可交互的学习内容
 * 支持内容缓存，避免重复生成
 */

import { NextRequest, NextResponse } from 'next/server'
import type { GenerateRequest, GenerateResponse } from '@/types'
import { generateLearningContent } from '@/lib/ai'
import { getCachedContent, saveToCache } from '@/lib/contentCache'

// 预置演示内容（当 AI API 未配置时使用）
const DEMO_CONTENT: Record<string, GenerateResponse['data']> = {
  '圆的面积公式': {
    explanation: '圆的面积公式是：面积 = π × 半径²（S = πr²）。其中 π（圆周率）约等于 3.14，r 是圆的半径。',
    interactiveType: 'slider',
    component: 'SliderInteract',
    props: {
      min: 1,
      max: 10,
      step: 0.5,
      defaultValue: 3,
      label: '半径',
      formula: 'π × r²',
      unit: '',
    },
    questions: [
      {
        id: '1',
        question: '半径为 3 的圆，面积是多少？（π取3.14）',
        options: [
          { id: 'A', text: '9.42', isCorrect: false },
          { id: 'B', text: '28.26', isCorrect: true },
          { id: 'C', text: '18.84', isCorrect: false },
        ],
        explanation: '面积 = π × 3² = 3.14 × 9 = 28.26',
      },
    ],
  },
  '分数的加减法': {
    explanation: '分数加减法的步骤：1. 找公分母；2. 通分（把不同分母的分数变成同分母）；3. 分子相加减；4. 约分到最简形式。',
    interactiveType: 'dragdrop',
    component: 'DragDrop',
    props: {
      items: [
        { id: '1', text: '1/2', imageUrl: '1️⃣' },
        { id: '2', text: '1/3', imageUrl: '2️⃣' },
        { id: '3', text: '5/6', imageUrl: '3️⃣' },
      ],
      targets: [
        { id: 'result', text: '计算结果', acceptedIds: ['3'] },
      ],
    },
    questions: [
      {
        id: '1',
        question: '1/2 + 1/3 = ?',
        options: [
          { id: 'A', text: '2/5', isCorrect: false },
          { id: 'B', text: '5/6', isCorrect: true },
          { id: 'C', text: '2/6', isCorrect: false },
        ],
        explanation: '公分母是6，1/2=3/6，1/3=2/6，所以3/6+2/6=5/6',
      },
    ],
  },
  '浮力原理': {
    explanation: '浮力是指浸在液体中的物体受到液体向上托的力。物体浮沉取决于浮力与重力的大小关系：浮力>重力则上浮，浮力<重力则下沉。',
    interactiveType: 'dragdrop',
    component: 'DragDrop',
    props: {
      items: [
        { id: '1', text: '木块', imageUrl: '🪵' },
        { id: '2', text: '铁块', imageUrl: '🧱' },
      ],
      targets: [
        { id: 'float', text: '上浮', acceptedIds: ['1'] },
        { id: 'sink', text: '下沉', acceptedIds: ['2'] },
      ],
    },
    questions: [
      {
        id: '1',
        question: '把一个木块放入水中，会发生什么？',
        options: [
          { id: 'A', text: '沉入水底', isCorrect: false },
          { id: 'B', text: '浮在水面上', isCorrect: true },
          { id: 'C', text: '悬浮在水中', isCorrect: false },
        ],
        explanation: '木块的密度比水小，所以木块受到的浮力大于重力，会浮在水面上。',
      },
    ],
  },
  '光合作用': {
    explanation: '光合作用是绿色植物利用阳光、二氧化碳和水，在叶绿体中制造有机物并释放氧气的过程。方程式：CO₂ + H₂O → (光/叶绿体) → 有机物 + O₂',
    interactiveType: 'animation',
    component: 'AnimationDemo',
    props: {
      explanation: '光合作用是绿色植物利用阳光、二氧化碳和水制造有机物并释放氧气的过程。',
      animationType: 'photosynthesis',
    },
    questions: [
      {
        id: '1',
        question: '光合作用的原料不包括以下哪个？',
        options: [
          { id: 'A', text: '二氧化碳', isCorrect: false },
          { id: 'B', text: '水', isCorrect: false },
          { id: 'C', text: '氧气', isCorrect: true },
        ],
        explanation: '氧气是光合作用的产物，不是原料。原料是二氧化碳和水。',
      },
    ],
  },
  '水的三态变化': {
    explanation: '水有三种状态：固态（冰）、液态（水）、气态（水蒸气）。状态变化取决于温度：0℃以下结冰，0-100℃为液态，100℃以上为气态。',
    interactiveType: 'animation',
    component: 'AnimationDemo',
    props: {
      explanation: '水有三种状态：固态（冰）、液态（水）、气态（水蒸气），温度决定状态变化。',
      animationType: 'water-state',
    },
    questions: [
      {
        id: '1',
        question: '水在多少摄氏度时沸腾？',
        options: [
          { id: 'A', text: '0℃', isCorrect: false },
          { id: 'B', text: '100℃', isCorrect: true },
          { id: 'C', text: '50℃', isCorrect: false },
        ],
        explanation: '标准大气压下，水在100℃时沸腾，从液态变为气态。',
      },
    ],
  },
  '长方形周长': {
    explanation: '长方形的周长公式是：周长 = 2 × (长 + 宽)。长方形有两条相等的长和两条相等的宽。',
    interactiveType: 'slider',
    component: 'SliderInteract',
    props: {
      min: 1,
      max: 15,
      step: 1,
      defaultValue: 5,
      label: '长',
      formula: '2 × (长 + 宽)',
      unit: 'cm',
    },
    questions: [
      {
        id: '1',
        question: '一个长方形的长是8cm，宽是5cm，周长是多少？',
        options: [
          { id: 'A', text: '26cm', isCorrect: true },
          { id: 'B', text: '40cm', isCorrect: false },
          { id: 'C', text: '13cm', isCorrect: false },
        ],
        explanation: '周长 = 2 × (8 + 5) = 2 × 13 = 26cm',
      },
    ],
  },
  '三角形面积': {
    explanation: '三角形的面积公式是：面积 = 底 × 高 ÷ 2。三角形的面积是同底同高的长方形面积的一半。',
    interactiveType: 'slider',
    component: 'SliderInteract',
    props: {
      min: 1,
      max: 12,
      step: 1,
      defaultValue: 6,
      label: '底',
      formula: '底 × 高 ÷ 2',
      unit: 'cm²',
    },
    questions: [
      {
        id: '1',
        question: '一个三角形的底是10cm，高是6cm，面积是多少？',
        options: [
          { id: 'A', text: '60cm²', isCorrect: false },
          { id: 'B', text: '30cm²', isCorrect: true },
          { id: 'C', text: '16cm²', isCorrect: false },
        ],
        explanation: '面积 = 10 × 6 ÷ 2 = 30cm²',
      },
    ],
  },
  '牛顿第一定律': {
    explanation: '牛顿第一定律（惯性定律）：物体在没有外力作用时，将保持静止或匀速直线运动状态。这就是惯性。',
    interactiveType: 'animation',
    component: 'AnimationDemo',
    props: {
      explanation: '牛顿第一定律说明物体具有惯性，没有外力时保持原有运动状态。',
      animationType: 'default',
    },
    questions: [
      {
        id: '1',
        question: '以下哪个现象可以用牛顿第一定律解释？',
        options: [
          { id: 'A', text: '汽车刹车时人向前倾', isCorrect: true },
          { id: 'B', text: '苹果从树上掉落', isCorrect: false },
          { id: 'C', text: '水往低处流', isCorrect: false },
        ],
        explanation: '汽车刹车时，人的身体由于惯性继续保持向前运动，所以会向前倾。',
      },
    ],
  },
  '化学反应': {
    explanation: '化学反应是物质发生变化，生成新物质的过程。反应前后原子的种类和数量不变，但分子的组合方式改变。',
    interactiveType: 'dragdrop',
    component: 'DragDrop',
    props: {
      items: [
        { id: '1', text: '氢气', imageUrl: '💨' },
        { id: '2', text: '氧气', imageUrl: '🌬️' },
        { id: '3', text: '水', imageUrl: '💧' },
      ],
      targets: [
        { id: 'reactant', text: '反应物', acceptedIds: ['1', '2'] },
        { id: 'product', text: '生成物', acceptedIds: ['3'] },
      ],
    },
    questions: [
      {
        id: '1',
        question: '氢气和氧气反应生成水，这个反应中水是什么？',
        options: [
          { id: 'A', text: '反应物', isCorrect: false },
          { id: 'B', text: '生成物', isCorrect: true },
          { id: 'C', text: '催化剂', isCorrect: false },
        ],
        explanation: '水是氢气和氧气反应后生成的新物质，所以是生成物。',
      },
    ],
  },
  '细胞结构': {
    explanation: '细胞是生物体的基本结构和功能单位。动物细胞和植物细胞都有细胞膜、细胞质、细胞核，但植物细胞还有细胞壁和叶绿体。',
    interactiveType: 'dragdrop',
    component: 'DragDrop',
    props: {
      items: [
        { id: '1', text: '细胞核', imageUrl: '🔵' },
        { id: '2', text: '细胞膜', imageUrl: '⭕' },
        { id: '3', text: '细胞质', imageUrl: '🟡' },
      ],
      targets: [
        { id: 'nucleus', text: '控制中心', acceptedIds: ['1'] },
        { id: 'membrane', text: '保护边界', acceptedIds: ['2'] },
        { id: 'cytoplasm', text: '代谢场所', acceptedIds: ['3'] },
      ],
    },
    questions: [
      {
        id: '1',
        question: '细胞的"控制中心"是哪个结构？',
        options: [
          { id: 'A', text: '细胞膜', isCorrect: false },
          { id: 'B', text: '细胞核', isCorrect: true },
          { id: 'C', text: '细胞质', isCorrect: false },
        ],
        explanation: '细胞核含有遗传物质DNA，控制细胞的生命活动，是细胞的"控制中心"。',
      },
    ],
  },
  '乘法口诀': {
    explanation: '乘法口诀（九九乘法表）是学习乘法的基础。例如：三七二十一，表示3×7=21。掌握乘法口诀可以快速计算乘法。',
    interactiveType: 'quiz',
    component: 'Quiz',
    props: {
      question: '根据乘法口诀，3×7等于多少？',
      options: [
        { id: 'A', text: '18', isCorrect: false },
        { id: 'B', text: '21', isCorrect: true },
        { id: 'C', text: '24', isCorrect: false },
      ],
    },
    questions: [
      {
        id: '1',
        question: '根据乘法口诀，4×8等于多少？',
        options: [
          { id: 'A', text: '28', isCorrect: false },
          { id: 'B', text: '32', isCorrect: true },
          { id: 'C', text: '36', isCorrect: false },
        ],
        explanation: '四八三十二，所以4×8=32',
      },
      {
        id: '2',
        question: '根据乘法口诀，6×9等于多少？',
        options: [
          { id: 'A', text: '45', isCorrect: false },
          { id: 'B', text: '54', isCorrect: true },
          { id: 'C', text: '56', isCorrect: false },
        ],
        explanation: '六九五十四，所以6×9=54',
      },
    ],
  },
  '正方形面积': {
    explanation: '正方形的面积公式是：面积 = 边长 × 边长（S = a²）。正方形四条边都相等，所以面积就是边长的平方。',
    interactiveType: 'slider',
    component: 'SliderInteract',
    props: {
      min: 1,
      max: 15,
      step: 1,
      defaultValue: 5,
      label: '边长',
      formula: '边长²',
      unit: 'cm²',
    },
    questions: [
      {
        id: '1',
        question: '一个正方形的边长是7cm，面积是多少？',
        options: [
          { id: 'A', text: '14cm²', isCorrect: false },
          { id: 'B', text: '49cm²', isCorrect: true },
          { id: 'C', text: '28cm²', isCorrect: false },
        ],
        explanation: '面积 = 7 × 7 = 49cm²',
      },
    ],
  },
  '速度公式': {
    explanation: '速度公式：速度 = 路程 ÷ 时间（v = s ÷ t）。速度表示物体运动的快慢，单位是米/秒（m/s）或千米/小时（km/h）。',
    interactiveType: 'quiz',
    component: 'Quiz',
    props: {
      question: '一辆汽车行驶了120公里，用了2小时，它的平均速度是多少？',
      options: [
        { id: 'A', text: '40km/h', isCorrect: false },
        { id: 'B', text: '60km/h', isCorrect: true },
        { id: 'C', text: '240km/h', isCorrect: false },
      ],
    },
    questions: [
      {
        id: '1',
        question: '小明跑了100米，用了20秒，他的速度是多少？',
        options: [
          { id: 'A', text: '5m/s', isCorrect: true },
          { id: 'B', text: '20m/s', isCorrect: false },
          { id: 'C', text: '2000m/s', isCorrect: false },
        ],
        explanation: '速度 = 100 ÷ 20 = 5m/s',
      },
    ],
  },
  '密度公式': {
    explanation: '密度公式：密度 = 质量 ÷ 体积（ρ = m ÷ V）。密度表示物质的紧密程度，单位是千克/立方米（kg/m³）或克/立方厘米（g/cm³）。',
    interactiveType: 'quiz',
    component: 'Quiz',
    props: {
      question: '一块铁的质量是780g，体积是100cm³，它的密度是多少？',
      options: [
        { id: 'A', text: '7.8g/cm³', isCorrect: true },
        { id: 'B', text: '78g/cm³', isCorrect: false },
        { id: 'C', text: '0.78g/cm³', isCorrect: false },
      ],
    },
    questions: [
      {
        id: '1',
        question: '水的密度是1g/cm³，500cm³的水质量是多少？',
        options: [
          { id: 'A', text: '50g', isCorrect: false },
          { id: 'B', text: '500g', isCorrect: true },
          { id: 'C', text: '5000g', isCorrect: false },
        ],
        explanation: '质量 = 密度 × 体积 = 1 × 500 = 500g',
      },
    ],
  },
  '勾股定理': {
    explanation: '勾股定理：直角三角形中，两条直角边的平方和等于斜边的平方（a² + b² = c²）。这是几何学中最重要的定理之一。',
    interactiveType: 'quiz',
    component: 'Quiz',
    props: {
      question: '一个直角三角形的两条直角边分别是3和4，斜边是多少？',
      options: [
        { id: 'A', text: '5', isCorrect: true },
        { id: 'B', text: '7', isCorrect: false },
        { id: 'C', text: '12', isCorrect: false },
      ],
    },
    questions: [
      {
        id: '1',
        question: '一个直角三角形的斜边是13，一条直角边是5，另一条直角边是多少？',
        options: [
          { id: 'A', text: '8', isCorrect: false },
          { id: 'B', text: '12', isCorrect: true },
          { id: 'C', text: '18', isCorrect: false },
        ],
        explanation: '根据勾股定理：5² + b² = 13²，所以 b² = 169 - 25 = 144，b = 12',
      },
    ],
  },
  '欧姆定律': {
    explanation: '欧姆定律：电流 = 电压 ÷ 电阻（I = U ÷ R）。电压推动电流流动，电阻阻碍电流流动。',
    interactiveType: 'slider',
    component: 'SliderInteract',
    props: {
      min: 1,
      max: 20,
      step: 1,
      defaultValue: 10,
      label: '电压(V)',
      formula: 'U ÷ R',
      unit: 'A',
    },
    questions: [
      {
        id: '1',
        question: '电压是12V，电阻是4Ω，电流是多少？',
        options: [
          { id: 'A', text: '3A', isCorrect: true },
          { id: 'B', text: '8A', isCorrect: false },
          { id: 'C', text: '48A', isCorrect: false },
        ],
        explanation: '电流 = 12 ÷ 4 = 3A',
      },
    ],
  },
  '元素周期表': {
    explanation: '元素周期表是按原子序数排列的化学元素表格。前20号元素：氢氦锂铍硼，碳氮氧氟氖，钠镁铝硅磷，硫氯氩钾钙。',
    interactiveType: 'dragdrop',
    component: 'DragDrop',
    props: {
      items: [
        { id: '1', text: 'H', imageUrl: '1️⃣' },
        { id: '2', text: 'O', imageUrl: '8️⃣' },
        { id: '3', text: 'Fe', imageUrl: '2️⃣6️⃣' },
      ],
      targets: [
        { id: 'nonmetal', text: '非金属', acceptedIds: ['1', '2'] },
        { id: 'metal', text: '金属', acceptedIds: ['3'] },
      ],
    },
    questions: [
      {
        id: '1',
        question: '以下哪个元素是金属？',
        options: [
          { id: 'A', text: '氧(O)', isCorrect: false },
          { id: 'B', text: '铁(Fe)', isCorrect: true },
          { id: 'C', text: '氮(N)', isCorrect: false },
        ],
        explanation: '铁(Fe)是金属元素，氧和氮是非金属元素。',
      },
    ],
  },
  '三角形': {
    explanation: '三角形是由三条边和三个角组成的几何图形。三角形的内角和为180°。根据边长和角度，三角形可以分为等边三角形、等腰三角形、不等边三角形等。',
    interactiveType: 'slider',
    component: 'GeometryCanvas',
    props: {
      shapeType: 'triangle',
      videoUrl: 'https://www.youtube.com/watch?v=example',
      videoMarkers: [
        { time: 30, title: '三角形定义', description: '什么是三角形' },
        { time: 90, title: '三角形分类', description: '不同类型的三角形' },
        { time: 150, title: '三角形性质', description: '三角形的重要性质' },
      ],
    },
    questions: [
      {
        id: '1',
        question: '三角形的内角和是多少度？',
        options: [
          { id: 'A', text: '90°', isCorrect: false },
          { id: 'B', text: '180°', isCorrect: true },
          { id: 'C', text: '360°', isCorrect: false },
        ],
        explanation: '三角形的内角和总是180°，这是三角形的基本性质。',
      },
    ],
  },
  '矩形': {
    explanation: '矩形是四个角都是直角的四边形。矩形的对边相等且平行，对角线相等。矩形的面积 = 长 × 宽，周长 = 2 × (长 + 宽)。',
    interactiveType: 'slider',
    component: 'GeometryCanvas',
    props: {
      shapeType: 'rectangle',
      videoUrl: 'https://www.youtube.com/watch?v=example2',
      videoQuestions: [
        {
          time: 60,
          question: '矩形有几个直角？',
          options: [
            { id: 'A', text: '2个', isCorrect: false },
            { id: 'B', text: '4个', isCorrect: true },
            { id: 'C', text: '0个', isCorrect: false },
          ],
          explanation: '矩形的四个角都是直角（90°）。',
        },
      ],
    },
    questions: [
      {
        id: '1',
        question: '一个矩形的长是8cm，宽是5cm，面积是多少？',
        options: [
          { id: 'A', text: '13cm²', isCorrect: false },
          { id: 'B', text: '26cm²', isCorrect: false },
          { id: 'C', text: '40cm²', isCorrect: true },
        ],
        explanation: '矩形面积 = 长 × 宽 = 8 × 5 = 40cm²',
      },
    ],
  },
  '圆形': {
    explanation: '圆形是平面上到定点距离相等的所有点组成的图形。定点称为圆心，距离称为半径。圆的面积 = π × 半径²，周长 = 2 × π × 半径。',
    interactiveType: 'slider',
    component: 'GeometryCanvas',
    props: {
      shapeType: 'circle',
      videoUrl: 'https://www.youtube.com/watch?v=example3',
      videoMarkers: [
        { time: 20, title: '圆的定义', description: '什么是圆' },
        { time: 60, title: '半径和直径', description: '半径与直径的关系' },
        { time: 120, title: '圆周率π', description: '神奇的圆周率' },
      ],
    },
    questions: [
      {
        id: '1',
        question: '圆的面积公式是什么？',
        options: [
          { id: 'A', text: 'π × r', isCorrect: false },
          { id: 'B', text: 'π × r²', isCorrect: true },
          { id: 'C', text: '2 × π × r', isCorrect: false },
        ],
        explanation: '圆的面积公式是 π × 半径²（πr²）。',
      },
    ],
  },
  '多边形': {
    explanation: '多边形是由三条或三条以上的线段首尾相连组成的封闭图形。常见的多边形有三角形、四边形、五边形、六边形等。多边形的内角和 = (n-2) × 180°，其中n是边数。',
    interactiveType: 'slider',
    component: 'GeometryCanvas',
    props: {
      shapeType: 'polygon',
      videoUrl: 'https://www.youtube.com/watch?v=example4',
    },
    questions: [
      {
        id: '1',
        question: '五边形的内角和是多少度？',
        options: [
          { id: 'A', text: '360°', isCorrect: false },
          { id: 'B', text: '540°', isCorrect: true },
          { id: 'C', text: '720°', isCorrect: false },
        ],
        explanation: '五边形内角和 = (5-2) × 180° = 3 × 180° = 540°',
      },
    ],
  },
  '人体器官': {
    explanation: '人体有多个重要器官系统，包括消化系统、呼吸系统、循环系统等。每个器官都有特定的功能，共同维持生命活动。',
    interactiveType: 'dragdrop',
    component: 'ImageExplainer',
    props: {
      imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/Human_organs.png/800px-Human_organs.png',
      title: '人体器官图解',
      description: '点击各个标注点了解不同器官的功能',
      annotations: [
        { id: '1', x: 50, y: 15, title: '大脑', description: '控制全身活动，处理信息和思考', icon: '🧠' },
        { id: '2', x: 50, y: 30, title: '心脏', description: '泵血器官，将血液输送到全身', icon: '❤️' },
        { id: '3', x: 50, y: 45, title: '肺', description: '呼吸器官，进行气体交换', icon: '🫁' },
        { id: '4', x: 50, y: 60, title: '胃', description: '消化器官，分解食物', icon: '🫀' },
        { id: '5', x: 50, y: 75, title: '肝脏', description: '解毒和代谢器官', icon: '🫀' },
      ],
    },
    questions: [
      {
        id: '1',
        question: '以下哪个器官负责泵血？',
        options: [
          { id: 'A', text: '肺', isCorrect: false },
          { id: 'B', text: '心脏', isCorrect: true },
          { id: 'C', text: '肝脏', isCorrect: false },
        ],
        explanation: '心脏是循环系统的中心，负责将血液泵送到全身。',
      },
    ],
  },
  '太阳系': {
    explanation: '太阳系由太阳和围绕它运行的八大行星组成。按距离太阳从近到远依次是：水星、金星、地球、火星、木星、土星、天王星、海王星。',
    interactiveType: 'dragdrop',
    component: 'ImageExplainer',
    props: {
      imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Solar_sys8.jpg/800px-Solar_sys8.jpg',
      title: '太阳系结构',
      description: '探索太阳系的八大行星',
      annotations: [
        { id: '1', x: 50, y: 50, title: '太阳', description: '太阳系的中心，占太阳系总质量的99.86%', icon: '☀️' },
        { id: '2', x: 35, y: 50, title: '水星', description: '离太阳最近的行星，也是最小的行星', icon: '1️⃣' },
        { id: '3', x: 30, y: 45, title: '金星', description: '最热的行星，表面温度可达465°C', icon: '2️⃣' },
        { id: '4', x: 25, y: 50, title: '地球', description: '我们居住的星球，唯一已知有生命的行星', icon: '🌍' },
        { id: '5', x: 20, y: 55, title: '火星', description: '红色行星，有太阳系最高的山峰', icon: '4️⃣' },
      ],
      steps: [
        { id: '1', title: '认识太阳', description: '太阳是太阳系的中心，是一颗恒星，为地球提供光和热。', highlightArea: { x: 40, y: 40, width: 20, height: 20 } },
        { id: '2', title: '内行星', description: '水星、金星、地球、火星是内行星，也叫类地行星，主要由岩石组成。', highlightArea: { x: 15, y: 35, width: 30, height: 30 } },
        { id: '3', title: '外行星', description: '木星、土星、天王星、海王星是外行星，也叫类木行星，主要由气体组成。', highlightArea: { x: 55, y: 35, width: 35, height: 30 } },
      ],
    },
    questions: [
      {
        id: '1',
        question: '太阳系中最大的行星是哪个？',
        options: [
          { id: 'A', text: '地球', isCorrect: false },
          { id: 'B', text: '木星', isCorrect: true },
          { id: 'C', text: '土星', isCorrect: false },
        ],
        explanation: '木星是太阳系中最大的行星，质量是其他所有行星总和的2.5倍。',
      },
    ],
  },
  '植物细胞': {
    explanation: '植物细胞是植物体的基本结构单位。与动物细胞相比，植物细胞有细胞壁、液泡和叶绿体等特殊结构。',
    interactiveType: 'dragdrop',
    component: 'ImageExplainer',
    props: {
      imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/Plant_cell_structure_svg.svg/800px-Plant_cell_structure_svg.svg.png',
      title: '植物细胞结构',
      description: '了解植物细胞的各个组成部分',
      annotations: [
        { id: '1', x: 50, y: 50, title: '细胞核', description: '含有遗传物质DNA，控制细胞活动', icon: '🔵' },
        { id: '2', x: 30, y: 30, title: '叶绿体', description: '进行光合作用的场所，含有叶绿素', icon: '🟢' },
        { id: '3', x: 70, y: 70, title: '液泡', description: '储存水分和营养物质，维持细胞形态', icon: '💧' },
        { id: '4', x: 50, y: 20, title: '细胞壁', description: '保护和支持细胞，由纤维素组成', icon: '⭕' },
        { id: '5', x: 50, y: 80, title: '细胞质', description: '进行新陈代谢的主要场所', icon: '🟡' },
      ],
      steps: [
        { id: '1', title: '细胞壁', description: '细胞壁是植物细胞特有的结构，位于细胞膜外侧，由纤维素组成，起到保护和支持作用。', highlightArea: { x: 20, y: 10, width: 60, height: 80 } },
        { id: '2', title: '叶绿体', description: '叶绿体是进行光合作用的场所，含有叶绿素，能将光能转化为化学能。', highlightArea: { x: 20, y: 20, width: 20, height: 20 } },
        { id: '3', title: '细胞核', description: '细胞核含有遗传物质DNA，控制细胞的生长、发育和遗传。', highlightArea: { x: 40, y: 40, width: 20, height: 20 } },
      ],
    },
    questions: [
      {
        id: '1',
        question: '植物细胞进行光合作用的场所是？',
        options: [
          { id: 'A', text: '细胞核', isCorrect: false },
          { id: 'B', text: '叶绿体', isCorrect: true },
          { id: 'C', text: '液泡', isCorrect: false },
        ],
        explanation: '叶绿体含有叶绿素，是进行光合作用的场所。',
      },
    ],
  },
}

/**
 * 查找最匹配的预置内容
 */
function findBestMatch(input: string): GenerateResponse['data'] | null {
  // 精确匹配
  if (DEMO_CONTENT[input]) {
    return DEMO_CONTENT[input]
  }

  // 模糊匹配
  for (const [key, value] of Object.entries(DEMO_CONTENT)) {
    if (input.includes(key) || key.includes(input)) {
      return value
    }
  }

  // 关键词匹配
  const keywords: Record<string, string> = {
    '圆': '圆形',
    '面积': '圆的面积公式',
    '分数': '分数的加减法',
    '通分': '分数的加减法',
    '浮力': '浮力原理',
    '浮沉': '浮力原理',
    '光合': '光合作用',
    '植物': '光合作用',
    '三态': '水的三态变化',
    '冰': '水的三态变化',
    '水蒸气': '水的三态变化',
    '周长': '长方形周长',
    '长方形': '矩形',
    '矩形': '矩形',
    '三角形': '三角形',
    '多边形': '多边形',
    '五边形': '多边形',
    '六边形': '多边形',
    '牛顿': '牛顿第一定律',
    '惯性': '牛顿第一定律',
    '化学': '化学反应',
    '反应': '化学反应',
    '细胞': '细胞结构',
    '乘法': '乘法口诀',
    '九九': '乘法口诀',
    '口诀': '乘法口诀',
    '正方形': '正方形面积',
    '速度': '速度公式',
    '路程': '速度公式',
    '密度': '密度公式',
    '质量': '密度公式',
    '勾股': '勾股定理',
    '直角三角形': '勾股定理',
    '欧姆': '欧姆定律',
    '电压': '欧姆定律',
    '电阻': '欧姆定律',
    '电流': '欧姆定律',
    '元素': '元素周期表',
    '周期表': '元素周期表',
    '器官': '人体器官',
    '心脏': '人体器官',
    '肺': '人体器官',
    '胃': '人体器官',
    '太阳系': '太阳系',
    '行星': '太阳系',
    '地球': '太阳系',
    '火星': '太阳系',
    '植物细胞': '植物细胞',
    '叶绿体': '植物细胞',
    '细胞壁': '植物细胞',
  }

  for (const [keyword, demoKey] of Object.entries(keywords)) {
    if (input.includes(keyword)) {
      return DEMO_CONTENT[demoKey]
    }
  }

  return null
}

export async function POST(request: NextRequest) {
  try {
    const body: GenerateRequest = await request.json()
    const { knowledgePoint, userContext, forceRegenerate } = body

    if (!knowledgePoint || !knowledgePoint.trim()) {
      return NextResponse.json(
        { success: false, error: '请输入知识点' },
        { status: 400 }
      )
    }

    // 1. 检查缓存（除非强制重新生成）
    if (!forceRegenerate) {
      const cached = getCachedContent(knowledgePoint)
      if (cached) {
        console.log(`命中缓存: ${knowledgePoint}`)
        return NextResponse.json({
          success: true,
          data: cached.content,
          fromCache: true,
          cacheInfo: {
            createdAt: cached.createdAt,
            hitCount: cached.hitCount,
          },
        })
      }
    }

    // 2. 检查预置内容
    const matchedContent = findBestMatch(knowledgePoint)
    if (matchedContent) {
      // 保存预置内容到缓存
      saveToCache(knowledgePoint, matchedContent)
      
      const response: GenerateResponse = {
        success: true,
        data: matchedContent,
        fromCache: false,
      }
      return NextResponse.json(response)
    }

    // 3. 当配置了 AI API Key 时，调用真实 AI 生成
    const CLAUDE_API_KEY = process.env.CLAUDE_API_KEY || process.env.NEXT_PUBLIC_CLAUDE_API_KEY
    const OPENAI_API_KEY = process.env.OPENAI_API_KEY || process.env.NEXT_PUBLIC_OPENAI_API_KEY
    
    if (CLAUDE_API_KEY || OPENAI_API_KEY) {
      console.log('使用 AI API 生成内容...')
      const aiResult = await generateLearningContent({
        knowledgePoint,
        userContext
      })
      
      if (aiResult.success && aiResult.data) {
        // 保存 AI 生成的内容到缓存
        saveToCache(knowledgePoint, aiResult.data)
        
        return NextResponse.json({
          ...aiResult,
          fromCache: false,
        })
      }
      
      // AI 生成失败，降级到默认内容
      console.log('AI 生成失败，使用默认内容')
    }

    // 4. 返回默认内容
    const defaultContent = {
      explanation: `关于"${knowledgePoint}"的知识讲解正在开发中。请尝试以下预置知识点：圆的面积公式、分数的加减法、浮力原理、光合作用、水的三态变化、三角形、矩形、圆形等。`,
      interactiveType: 'quiz' as const,
      component: 'Quiz' as const,
      props: {
        question: `以下哪个是你想学习的知识点？`,
        options: [
          { id: 'A', text: '圆的面积公式', isCorrect: true },
          { id: 'B', text: '分数的加减法', isCorrect: true },
          { id: 'C', text: '浮力原理', isCorrect: true },
        ],
      },
      questions: [],
    }

    const defaultResponse: GenerateResponse = {
      success: true,
      data: defaultContent,
      fromCache: false,
    }

    return NextResponse.json(defaultResponse)
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json(
      { success: false, error: '服务器内部错误，请稍后重试' },
      { status: 500 }
    )
  }
}
