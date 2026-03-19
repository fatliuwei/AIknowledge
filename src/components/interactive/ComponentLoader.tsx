'use client'

import type { ComponentType } from '@/types'
import Quiz from './Quiz'
import SliderInteract from './SliderInteract'
import DragDrop from './DragDrop'
import AnimationDemo from './AnimationDemo'
import GeometryCanvas from './GeometryCanvas'
import VideoPlayer from './VideoPlayer'
import ImageExplainer from './ImageExplainer'

/**
 * 动态组件加载器
 * 根据组件类型动态加载对应的交互组件
 */

interface ComponentLoaderProps {
  componentType: ComponentType
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  props: Record<string, any>
  onAnswer?: (isCorrect: boolean) => void
  onMatch?: (itemId: string, targetId: string) => void
  onComplete?: () => void
  onValueChange?: (value: number) => void
}

export default function ComponentLoader({ componentType, props, onAnswer, onMatch, onComplete, onValueChange }: ComponentLoaderProps) {
  switch (componentType) {
    case 'Quiz':
      return (
        <Quiz
          question={props.question || ''}
          options={props.options || []}
          onAnswer={onAnswer || (() => {})}
          explanation={props.explanation}
        />
      )
    case 'SliderInteract':
      return (
        <SliderInteract
          config={{
            min: props.min ?? props.config?.min ?? 1,
            max: props.max ?? props.config?.max ?? 10,
            step: props.step ?? props.config?.step ?? 1,
            defaultValue: props.defaultValue ?? props.config?.defaultValue ?? 5,
            label: props.label ?? props.config?.label ?? '数值',
            formula: props.formula ?? props.config?.formula,
            unit: props.unit ?? props.config?.unit,
          }}
          onValueChange={onValueChange || (() => {})}
        />
      )
    case 'DragDrop':
      return (
        <DragDrop
          items={props.items || []}
          targets={props.targets || []}
          onMatch={onMatch || (() => {})}
          onComplete={onComplete || (() => {})}
        />
      )
    case 'AnimationDemo':
      return (
        <AnimationDemo
          explanation={props.explanation || ''}
          animationType={props.animationType || 'default'}
          onComplete={onComplete || (() => {})}
        />
      )
    case 'GeometryCanvas':
      return (
        <GeometryCanvas
          shapeType={props.shapeType || 'triangle'}
          onShapeChange={() => {}}
          onComplete={onComplete || (() => {})}
        />
      )
    case 'VideoPlayer':
      return (
        <VideoPlayer
          url={props.url || props.videoUrl || ''}
          title={props.title}
          markers={props.markers || props.videoMarkers || []}
          interactiveQuestions={props.interactiveQuestions || props.videoQuestions || []}
          onComplete={onComplete || (() => {})}
          onQuestionAnswer={(index, isCorrect) => {
            if (isCorrect) onAnswer?.(true)
          }}
        />
      )
    case 'ImageExplainer':
      return (
        <ImageExplainer
          imageUrl={props.imageUrl || ''}
          title={props.title}
          description={props.description}
          annotations={props.annotations || []}
          steps={props.steps || []}
          onComplete={onComplete || (() => {})}
        />
      )
    default:
      return (
        <div className="text-center p-8 bg-gray-100 rounded-2xl">
          <p className="text-gray-500">未知组件类型：{componentType}</p>
        </div>
      )
  }
}
