'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { SliderInteractProps } from '@/types'

export default function SliderInteract({
  config,
  onValueChange,
}: SliderInteractProps) {
  const [value, setValue] = useState(config.defaultValue)
  const [showFormula, setShowFormula] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = parseFloat(e.target.value)
    setValue(newValue)
    onValueChange(newValue)
  }

  // 计算结果显示
  const calculateResult = () => {
    if (config.formula === 'π × r²') {
      return (Math.PI * value * value).toFixed(2)
    }
    if (config.formula === 'r² × π') {
      return (value * value * 3.14).toFixed(2)
    }
    return value
  }

  const result = calculateResult()
  const percentage = ((value - config.min) / (config.max - config.min)) * 100

  return (
    <div className="space-y-6">
      {/* 圆形可视化 */}
      <div className="flex justify-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="relative"
        >
          {/* 圆形 */}
          <motion.div
            animate={{
              width: `${value * 30}px`,
              height: `${value * 30}px`,
            }}
            className="bg-gradient-to-br from-purple-400 to-pink-400 rounded-full shadow-2xl"
            transition={{ duration: 0.3 }}
          />

          {/* 半径指示线 */}
          <motion.div
            animate={{
              width: `${(value * 30) / 2 + 40}px`,
            }}
            className="absolute top-1/2 -left-10 h-0.5 bg-purple-300 -translate-y-1/2 flex items-center"
            transition={{ duration: 0.3 }}
          >
            <span className="text-purple-600 font-bold ml-2 text-lg">r = {value}</span>
          </motion.div>

          {/* 面积标注 */}
          <motion.div
            animate={{ top: '-40px', left: '50%', x: '-50%' }}
            className="absolute text-lg font-bold text-purple-700 whitespace-nowrap"
          >
            面积 = {result}{config.unit}
          </motion.div>
        </motion.div>
      </div>

      {/* 滑块控制 */}
      <div className="bg-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <span className="text-gray-600 font-medium">{config.label}</span>
          <motion.span
            key={value}
            animate={{ scale: [1, 1.1, 1] }}
            className="text-3xl font-bold text-purple-600"
          >
            {value}
          </motion.span>
        </div>

        {/* 滑块 */}
        <div className="relative h-3 bg-purple-100 rounded-full">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            className="absolute h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"
            transition={{ duration: 0.3 }}
          />
          <input
            type="range"
            min={config.min}
            max={config.max}
            step={config.step}
            value={value}
            onChange={handleChange}
            onMouseEnter={() => setShowFormula(true)}
            onMouseLeave={() => setShowFormula(false)}
            className="absolute w-full h-full opacity-0 cursor-pointer"
          />
          {/* 滑块拇指 */}
          <motion.div
            animate={{ left: `${percentage}%` }}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 bg-white rounded-full shadow-lg border-2 border-purple-500 cursor-pointer"
            transition={{ duration: 0.3 }}
          />
        </div>

        {/* 数值范围 */}
        <div className="flex justify-between mt-3 text-sm text-gray-500">
          <span>{config.min}</span>
          <span>{config.max}</span>
        </div>

        {/* 公式显示 */}
        <AnimatePresence>
          {showFormula && config.formula && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mt-4 p-3 bg-purple-50 rounded-xl text-center text-purple-700 font-medium"
            >
              公式：{config.formula} = {result}{config.unit}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
