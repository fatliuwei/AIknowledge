'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import soundManager from '@/lib/sounds'

interface Point {
  x: number
  y: number
}

interface GeometryCanvasProps {
  shapeType: 'triangle' | 'rectangle' | 'circle' | 'polygon'
  onShapeChange?: (properties: Record<string, number>) => void
  onComplete?: () => void
}

export default function GeometryCanvas({
  shapeType,
  onShapeChange,
  onComplete,
}: GeometryCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragPoint, setDragPoint] = useState<number | null>(null)
  const [shape, setShape] = useState<Point[]>([])
  const [properties, setProperties] = useState<Record<string, number>>({})
  const [showLabels, setShowLabels] = useState(true)
  const [animationProgress, setAnimationProgress] = useState(0)

  // 初始化形状
  useEffect(() => {
    initializeShape()
  }, [shapeType])

  // 绘制画布
  useEffect(() => {
    drawCanvas()
  }, [shape, showLabels, animationProgress])

  const initializeShape = () => {
    let initialShape: Point[] = []
    let initialProps: Record<string, number> = {}

    switch (shapeType) {
      case 'triangle':
        initialShape = [
          { x: 200, y: 100 },
          { x: 100, y: 300 },
          { x: 300, y: 300 },
        ]
        initialProps = {
          sideA: 223.6,
          sideB: 223.6,
          sideC: 200,
          angleA: 53.1,
          angleB: 53.1,
          angleC: 73.8,
          area: 20000,
          perimeter: 647.2,
        }
        break
      case 'rectangle':
        initialShape = [
          { x: 100, y: 100 },
          { x: 300, y: 100 },
          { x: 300, y: 250 },
          { x: 100, y: 250 },
        ]
        initialProps = {
          width: 200,
          height: 150,
          area: 30000,
          perimeter: 700,
          diagonal: 250,
        }
        break
      case 'circle':
        initialShape = [{ x: 200, y: 200 }]
        initialProps = {
          radius: 100,
          diameter: 200,
          area: 31415.9,
          circumference: 628.3,
        }
        break
      case 'polygon':
        // 五边形
        const centerX = 200
        const centerY = 200
        const radius = 120
        initialShape = Array.from({ length: 5 }, (_, i) => {
          const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2
          return {
            x: centerX + radius * Math.cos(angle),
            y: centerY + radius * Math.sin(angle),
          }
        })
        initialProps = {
          sides: 5,
          sideLength: 141.4,
          area: 34409.5,
          perimeter: 707.1,
          interiorAngle: 108,
        }
        break
    }

    setShape(initialShape)
    setProperties(initialProps)
    onShapeChange?.(initialProps)

    // 动画进度
    setAnimationProgress(0)
    const interval = setInterval(() => {
      setAnimationProgress(prev => {
        if (prev >= 1) {
          clearInterval(interval)
          return 1
        }
        return prev + 0.02
      })
    }, 16)
  }

  const drawCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // 绘制网格背景
    drawGrid(ctx)

    // 绘制形状
    if (shape.length === 0) return

    ctx.save()
    ctx.globalAlpha = animationProgress

    switch (shapeType) {
      case 'triangle':
        drawTriangle(ctx)
        break
      case 'rectangle':
        drawRectangle(ctx)
        break
      case 'circle':
        drawCircle(ctx)
        break
      case 'polygon':
        drawPolygon(ctx)
        break
    }

    ctx.restore()

    // 绘制控制点
    if (animationProgress >= 1) {
      drawControlPoints(ctx)
    }
  }

  const drawGrid = (ctx: CanvasRenderingContext2D) => {
    ctx.strokeStyle = '#f0f0f0'
    ctx.lineWidth = 1

    // 垂直线
    for (let x = 0; x <= 400; x += 20) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, 400)
      ctx.stroke()
    }

    // 水平线
    for (let y = 0; y <= 400; y += 20) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(400, y)
      ctx.stroke()
    }
  }

  const drawTriangle = (ctx: CanvasRenderingContext2D) => {
    if (shape.length < 3) return

    // 绘制填充
    ctx.fillStyle = 'rgba(139, 92, 246, 0.2)'
    ctx.beginPath()
    ctx.moveTo(shape[0].x, shape[0].y)
    ctx.lineTo(shape[1].x, shape[1].y)
    ctx.lineTo(shape[2].x, shape[2].y)
    ctx.closePath()
    ctx.fill()

    // 绘制边
    ctx.strokeStyle = '#8b5cf6'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(shape[0].x, shape[0].y)
    ctx.lineTo(shape[1].x, shape[1].y)
    ctx.lineTo(shape[2].x, shape[2].y)
    ctx.closePath()
    ctx.stroke()

    // 绘制标签
    if (showLabels) {
      ctx.fillStyle = '#6b7280'
      ctx.font = '14px Arial'
      ctx.textAlign = 'center'

      // 边长标签
      const midAB = {
        x: (shape[0].x + shape[1].x) / 2,
        y: (shape[0].y + shape[1].y) / 2,
      }
      const midBC = {
        x: (shape[1].x + shape[2].x) / 2,
        y: (shape[1].y + shape[2].y) / 2,
      }
      const midCA = {
        x: (shape[2].x + shape[0].x) / 2,
        y: (shape[2].y + shape[0].y) / 2,
      }

      ctx.fillText(`${properties.sideA?.toFixed(1)}`, midAB.x - 20, midAB.y)
      ctx.fillText(`${properties.sideB?.toFixed(1)}`, midBC.x, midBC.y + 20)
      ctx.fillText(`${properties.sideC?.toFixed(1)}`, midCA.x + 20, midCA.y)

      // 角度标签
      ctx.fillStyle = '#ef4444'
      ctx.fillText(`${properties.angleA?.toFixed(1)}°`, shape[0].x, shape[0].y - 10)
      ctx.fillText(`${properties.angleB?.toFixed(1)}°`, shape[1].x - 20, shape[1].y + 20)
      ctx.fillText(`${properties.angleC?.toFixed(1)}°`, shape[2].x + 20, shape[2].y + 20)
    }
  }

  const drawRectangle = (ctx: CanvasRenderingContext2D) => {
    if (shape.length < 4) return

    // 绘制填充
    ctx.fillStyle = 'rgba(236, 72, 153, 0.2)'
    ctx.fillRect(shape[0].x, shape[0].y, shape[1].x - shape[0].x, shape[2].y - shape[1].y)

    // 绘制边
    ctx.strokeStyle = '#ec4899'
    ctx.lineWidth = 3
    ctx.strokeRect(shape[0].x, shape[0].y, shape[1].x - shape[0].x, shape[2].y - shape[1].y)

    // 绘制对角线
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.5)'
    ctx.lineWidth = 2
    ctx.setLineDash([5, 5])
    ctx.beginPath()
    ctx.moveTo(shape[0].x, shape[0].y)
    ctx.lineTo(shape[2].x, shape[2].y)
    ctx.stroke()
    ctx.setLineDash([])

    // 绘制标签
    if (showLabels) {
      ctx.fillStyle = '#6b7280'
      ctx.font = '14px Arial'
      ctx.textAlign = 'center'

      // 宽度标签
      const widthY = shape[0].y - 15
      ctx.fillText(`宽: ${properties.width}`, (shape[0].x + shape[1].x) / 2, widthY)

      // 高度标签
      const heightX = shape[1].x + 25
      ctx.fillText(`高: ${properties.height}`, heightX, (shape[0].y + shape[2].y) / 2)

      // 面积标签
      ctx.fillStyle = '#8b5cf6'
      ctx.font = 'bold 16px Arial'
      ctx.fillText(`面积: ${properties.area}`, (shape[0].x + shape[2].x) / 2, (shape[0].y + shape[2].y) / 2)
    }
  }

  const drawCircle = (ctx: CanvasRenderingContext2D) => {
    if (shape.length < 1) return

    const center = shape[0]
    const radius = properties.radius || 100

    // 绘制填充
    ctx.fillStyle = 'rgba(34, 197, 94, 0.2)'
    ctx.beginPath()
    ctx.arc(center.x, center.y, radius, 0, Math.PI * 2)
    ctx.fill()

    // 绘制圆
    ctx.strokeStyle = '#22c55e'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(center.x, center.y, radius, 0, Math.PI * 2)
    ctx.stroke()

    // 绘制半径线
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.7)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(center.x, center.y)
    ctx.lineTo(center.x + radius, center.y)
    ctx.stroke()

    // 绘制直径线
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.4)'
    ctx.setLineDash([5, 5])
    ctx.beginPath()
    ctx.moveTo(center.x - radius, center.y)
    ctx.lineTo(center.x + radius, center.y)
    ctx.stroke()
    ctx.setLineDash([])

    // 绘制标签
    if (showLabels) {
      ctx.fillStyle = '#6b7280'
      ctx.font = '14px Arial'
      ctx.textAlign = 'center'

      // 半径标签
      ctx.fillText(`r = ${radius}`, center.x + radius / 2, center.y - 10)

      // 直径标签
      ctx.fillText(`d = ${properties.diameter}`, center.x, center.y + radius + 20)

      // 面积标签
      ctx.fillStyle = '#22c55e'
      ctx.font = 'bold 16px Arial'
      ctx.fillText(`面积 = ${properties.area?.toFixed(1)}`, center.x, center.y + 10)
    }
  }

  const drawPolygon = (ctx: CanvasRenderingContext2D) => {
    if (shape.length < 3) return

    // 绘制填充
    ctx.fillStyle = 'rgba(245, 158, 11, 0.2)'
    ctx.beginPath()
    ctx.moveTo(shape[0].x, shape[0].y)
    for (let i = 1; i < shape.length; i++) {
      ctx.lineTo(shape[i].x, shape[i].y)
    }
    ctx.closePath()
    ctx.fill()

    // 绘制边
    ctx.strokeStyle = '#f59e0b'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(shape[0].x, shape[0].y)
    for (let i = 1; i < shape.length; i++) {
      ctx.lineTo(shape[i].x, shape[i].y)
    }
    ctx.closePath()
    ctx.stroke()

    // 绘制中心点
    const center = {
      x: shape.reduce((sum, p) => sum + p.x, 0) / shape.length,
      y: shape.reduce((sum, p) => sum + p.y, 0) / shape.length,
    }

    ctx.fillStyle = '#f59e0b'
    ctx.beginPath()
    ctx.arc(center.x, center.y, 5, 0, Math.PI * 2)
    ctx.fill()

    // 绘制标签
    if (showLabels) {
      ctx.fillStyle = '#6b7280'
      ctx.font = '14px Arial'
      ctx.textAlign = 'center'

      // 边数标签
      ctx.fillText(`${properties.sides}边形`, center.x, center.y - 20)

      // 面积标签
      ctx.fillStyle = '#f59e0b'
      ctx.font = 'bold 16px Arial'
      ctx.fillText(`面积 = ${properties.area?.toFixed(1)}`, center.x, center.y + 10)
    }
  }

  const drawControlPoints = (ctx: CanvasRenderingContext2D) => {
    shape.forEach((point, index) => {
      ctx.fillStyle = dragPoint === index ? '#ef4444' : '#8b5cf6'
      ctx.beginPath()
      ctx.arc(point.x, point.y, 8, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = 'white'
      ctx.lineWidth = 2
      ctx.stroke()
    })
  }

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    // 检查是否点击了控制点
    for (let i = 0; i < shape.length; i++) {
      const point = shape[i]
      const distance = Math.sqrt((x - point.x) ** 2 + (y - point.y) ** 2)
      if (distance <= 15) {
        setIsDragging(true)
        setDragPoint(i)
        soundManager.playSound('click')
        return
      }
    }
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging || dragPoint === null) return

    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const x = Math.max(20, Math.min(380, e.clientX - rect.left))
    const y = Math.max(20, Math.min(380, e.clientY - rect.top))

    const newShape = [...shape]
    newShape[dragPoint] = { x, y }
    setShape(newShape)

    // 重新计算属性
    recalculateProperties(newShape)
  }

  const handleMouseUp = () => {
    if (isDragging) {
      setIsDragging(false)
      setDragPoint(null)
      soundManager.playSound('correct')
    }
  }

  const recalculateProperties = (newShape: Point[]) => {
    let newProps: Record<string, number> = {}

    switch (shapeType) {
      case 'triangle':
        if (newShape.length >= 3) {
          const [a, b, c] = newShape
          const sideA = Math.sqrt((b.x - a.x) ** 2 + (b.y - a.y) ** 2)
          const sideB = Math.sqrt((c.x - b.x) ** 2 + (c.y - b.y) ** 2)
          const sideC = Math.sqrt((a.x - c.x) ** 2 + (a.y - c.y) ** 2)

          // 使用余弦定理计算角度
          const angleA = Math.acos((sideB ** 2 + sideC ** 2 - sideA ** 2) / (2 * sideB * sideC)) * (180 / Math.PI)
          const angleB = Math.acos((sideA ** 2 + sideC ** 2 - sideB ** 2) / (2 * sideA * sideC)) * (180 / Math.PI)
          const angleC = 180 - angleA - angleB

          // 使用海伦公式计算面积
          const s = (sideA + sideB + sideC) / 2
          const area = Math.sqrt(s * (s - sideA) * (s - sideB) * (s - sideC))

          newProps = {
            sideA,
            sideB,
            sideC,
            angleA,
            angleB,
            angleC,
            area,
            perimeter: sideA + sideB + sideC,
          }
        }
        break
      case 'rectangle':
        if (newShape.length >= 4) {
          const width = Math.abs(newShape[1].x - newShape[0].x)
          const height = Math.abs(newShape[2].y - newShape[1].y)
          const diagonal = Math.sqrt(width ** 2 + height ** 2)

          newProps = {
            width,
            height,
            area: width * height,
            perimeter: 2 * (width + height),
            diagonal,
          }
        }
        break
      case 'circle':
        if (newShape.length >= 1) {
          const center = newShape[0]
          const radius = properties.radius || 100

          newProps = {
            radius,
            diameter: radius * 2,
            area: Math.PI * radius ** 2,
            circumference: 2 * Math.PI * radius,
          }
        }
        break
      case 'polygon':
        if (newShape.length >= 3) {
          const n = newShape.length
          const center = {
            x: newShape.reduce((sum, p) => sum + p.x, 0) / n,
            y: newShape.reduce((sum, p) => sum + p.y, 0) / n,
          }

          // 计算边长
          let perimeter = 0
          for (let i = 0; i < n; i++) {
            const next = (i + 1) % n
            perimeter += Math.sqrt(
              (newShape[next].x - newShape[i].x) ** 2 +
              (newShape[next].y - newShape[i].y) ** 2
            )
          }

          // 使用鞋带公式计算面积
          let area = 0
          for (let i = 0; i < n; i++) {
            const next = (i + 1) % n
            area += newShape[i].x * newShape[next].y
            area -= newShape[next].x * newShape[i].y
          }
          area = Math.abs(area) / 2

          newProps = {
            sides: n,
            sideLength: perimeter / n,
            area,
            perimeter,
            interiorAngle: ((n - 2) * 180) / n,
          }
        }
        break
    }

    setProperties(newProps)
    onShapeChange?.(newProps)
  }

  const handleReset = () => {
    initializeShape()
    soundManager.playSound('click')
  }

  const toggleLabels = () => {
    setShowLabels(!showLabels)
    soundManager.playSound('click')
  }

  const getShapeName = () => {
    switch (shapeType) {
      case 'triangle':
        return '三角形'
      case 'rectangle':
        return '矩形'
      case 'circle':
        return '圆形'
      case 'polygon':
        return `${properties.sides || 5}边形`
      default:
        return '图形'
    }
  }

  return (
    <div className="space-y-6">
      {/* 标题和控制 */}
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold text-gray-800">
          互动{getShapeName()}
        </h3>
        <div className="flex gap-2">
          <button
            onClick={toggleLabels}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
              showLabels
                ? 'bg-purple-100 text-purple-700'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            {showLabels ? '🏷️ 隐藏标签' : '🏷️ 显示标签'}
          </button>
          <button
            onClick={handleReset}
            className="px-4 py-2 bg-gray-100 text-gray-600 rounded-full text-sm font-medium hover:bg-gray-200 transition-all"
          >
            🔄 重置
          </button>
        </div>
      </div>

      {/* 画布 */}
      <div className="relative bg-white rounded-2xl shadow-lg overflow-hidden">
        <canvas
          ref={canvasRef}
          width={400}
          height={400}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className="w-full cursor-pointer"
        />

        {/* 操作提示 */}
        <div className="absolute bottom-4 left-4 right-4 bg-black/50 backdrop-blur-sm rounded-xl p-3 text-white text-sm">
          <p className="flex items-center gap-2">
            <span className="text-yellow-300">💡</span>
            拖动{getShapeName()}的顶点来改变形状，观察属性变化
          </p>
        </div>
      </div>

      {/* 属性面板 */}
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <span>📊</span>
          <span>{getShapeName()}属性</span>
        </h4>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {Object.entries(properties).map(([key, value]) => (
            <motion.div
              key={key}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gray-50 rounded-xl p-4"
            >
              <div className="text-sm text-gray-500 mb-1">
                {getPropertyLabel(key)}
              </div>
              <div className="text-xl font-bold text-gray-800">
                {typeof value === 'number' ? value.toFixed(2) : value}
                {getPropertyUnit(key)}
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* 公式展示 */}
      <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-2xl p-6">
        <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <span>📐</span>
          <span>相关公式</span>
        </h4>

        <div className="space-y-3">
          {getFormulas().map((formula, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="flex items-center gap-3 p-3 bg-white rounded-xl shadow-sm"
            >
              <span className="text-2xl">{formula.icon}</span>
              <div>
                <div className="font-medium text-gray-800">{formula.name}</div>
                <div className="text-sm text-gray-600">{formula.formula}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}

// 辅助函数
function getPropertyLabel(key: string): string {
  const labels: Record<string, string> = {
    sideA: '边长 a',
    sideB: '边长 b',
    sideC: '边长 c',
    angleA: '角度 A',
    angleB: '角度 B',
    angleC: '角度 C',
    area: '面积',
    perimeter: '周长',
    width: '宽度',
    height: '高度',
    diagonal: '对角线',
    radius: '半径',
    diameter: '直径',
    circumference: '周长',
    sides: '边数',
    sideLength: '边长',
    interiorAngle: '内角',
  }
  return labels[key] || key
}

function getPropertyUnit(key: string): string {
  const units: Record<string, string> = {
    sideA: 'px',
    sideB: 'px',
    sideC: 'px',
    angleA: '°',
    angleB: '°',
    angleC: '°',
    area: 'px²',
    perimeter: 'px',
    width: 'px',
    height: 'px',
    diagonal: 'px',
    radius: 'px',
    diameter: 'px',
    circumference: 'px',
    sideLength: 'px',
    interiorAngle: '°',
  }
  return units[key] || ''
}

function getFormulas() {
  return [
    {
      icon: '📏',
      name: '周长',
      formula: '所有边长之和',
    },
    {
      icon: '📐',
      name: '面积',
      formula: '根据形状不同使用不同公式',
    },
    {
      icon: '🔄',
      name: '内角和',
      formula: '(n-2) × 180°',
    },
  ]
}