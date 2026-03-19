'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import soundManager from '@/lib/sounds'

interface VideoMarker {
  time: number
  title: string
  description?: string
}

interface InteractiveQuestion {
  time: number
  question: string
  options: { id: string; text: string; isCorrect: boolean }[]
  explanation?: string
}

interface VideoPlayerProps {
  url: string
  title?: string
  markers?: VideoMarker[]
  interactiveQuestions?: InteractiveQuestion[]
  onProgress?: (progress: number) => void
  onComplete?: () => void
  onQuestionAnswer?: (questionIndex: number, isCorrect: boolean) => void
}

export default function VideoPlayer({
  url,
  title,
  markers = [],
  interactiveQuestions = [],
  onProgress,
  onComplete,
  onQuestionAnswer,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [showControls, setShowControls] = useState(true)
  const [activeQuestion, setActiveQuestion] = useState<InteractiveQuestion | null>(null)
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null)
  const [showExplanation, setShowExplanation] = useState(false)
  const [showMarkers, setShowMarkers] = useState(false)
  const [buffered, setBuffered] = useState(0)

  // 检查视频源类型
  const isYouTube = url.includes('youtube.com') || url.includes('youtu.be')
  const isBilibili = url.includes('bilibili.com')
  const isExternal = isYouTube || isBilibili

  // 提取YouTube视频ID
  const getYouTubeId = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
    const match = url.match(regExp)
    return match && match[2].length === 11 ? match[2] : null
  }

  // 提取Bilibili视频ID
  const getBilibiliId = (url: string) => {
    const regExp = /\/video\/(BV[a-zA-Z0-9]+)/
    const match = url.match(regExp)
    return match ? match[1] : null
  }

  useEffect(() => {
    const video = videoRef.current
    if (!video || isExternal) return

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime)
      onProgress?.(video.currentTime / video.duration)

      // 检查是否有互动问题
      const question = interactiveQuestions.find(
        q => Math.abs(q.time - video.currentTime) < 0.5 && !selectedAnswer
      )
      if (question && !activeQuestion) {
        video.pause()
        setIsPlaying(false)
        setActiveQuestion(question)
        soundManager.playSound('click')
      }
    }

    const handleLoadedMetadata = () => {
      setDuration(video.duration)
    }

    const handleEnded = () => {
      setIsPlaying(false)
      onComplete?.()
      soundManager.playSound('success')
    }

    const handleProgress = () => {
      if (video.buffered.length > 0) {
        setBuffered(video.buffered.end(video.buffered.length - 1))
      }
    }

    video.addEventListener('timeupdate', handleTimeUpdate)
    video.addEventListener('loadedmetadata', handleLoadedMetadata)
    video.addEventListener('ended', handleEnded)
    video.addEventListener('progress', handleProgress)

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate)
      video.removeEventListener('loadedmetadata', handleLoadedMetadata)
      video.removeEventListener('ended', handleEnded)
      video.removeEventListener('progress', handleProgress)
    }
  }, [interactiveQuestions, activeQuestion, selectedAnswer, isExternal, onProgress, onComplete])

  const togglePlay = () => {
    const video = videoRef.current
    if (!video || isExternal) return

    if (isPlaying) {
      video.pause()
    } else {
      video.play()
    }
    setIsPlaying(!isPlaying)
    soundManager.playSound('click')
  }

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current
    if (!video || isExternal) return

    const time = parseFloat(e.target.value)
    video.currentTime = time
    setCurrentTime(time)
  }

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current
    if (!video || isExternal) return

    const vol = parseFloat(e.target.value)
    video.volume = vol
    setVolume(vol)
    setIsMuted(vol === 0)
  }

  const toggleMute = () => {
    const video = videoRef.current
    if (!video || isExternal) return

    if (isMuted) {
      video.volume = volume || 1
      setIsMuted(false)
    } else {
      video.volume = 0
      setIsMuted(true)
    }
    soundManager.playSound('click')
  }

  const changePlaybackRate = (rate: number) => {
    const video = videoRef.current
    if (!video || isExternal) return

    video.playbackRate = rate
    setPlaybackRate(rate)
    soundManager.playSound('click')
  }

  const skip = (seconds: number) => {
    const video = videoRef.current
    if (!video || isExternal) return

    video.currentTime = Math.max(0, Math.min(duration, video.currentTime + seconds))
    soundManager.playSound('click')
  }

  const jumpToMarker = (time: number) => {
    const video = videoRef.current
    if (!video || isExternal) return

    video.currentTime = time
    setShowMarkers(false)
    soundManager.playSound('click')
  }

  const handleAnswerSelect = (optionId: string, isCorrect: boolean) => {
    setSelectedAnswer(optionId)
    setShowExplanation(true)
    onQuestionAnswer?.(interactiveQuestions.indexOf(activeQuestion!), isCorrect)
    soundManager.playSound(isCorrect ? 'correct' : 'wrong')
  }

  const closeQuestion = () => {
    setActiveQuestion(null)
    setSelectedAnswer(null)
    setShowExplanation(false)
    const video = videoRef.current
    if (video) {
      video.play()
      setIsPlaying(true)
    }
  }

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60)
    const seconds = Math.floor(time % 60)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0
  const bufferedProgress = duration > 0 ? (buffered / duration) * 100 : 0

  // 渲染外部视频（YouTube/Bilibili）
  if (isExternal) {
    let embedUrl = ''
    if (isYouTube) {
      const videoId = getYouTubeId(url)
      embedUrl = `https://www.youtube.com/embed/${videoId}?enablejsapi=1`
    } else if (isBilibili) {
      const videoId = getBilibiliId(url)
      embedUrl = `https://player.bilibili.com/player.html?bvid=${videoId}&high_quality=1`
    }

    return (
      <div className="space-y-4">
        {title && (
          <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <span>🎬</span>
            <span>{title}</span>
          </h3>
        )}

        <div className="relative bg-black rounded-2xl overflow-hidden shadow-xl">
          <div className="aspect-video">
            <iframe
              src={embedUrl}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>

        {/* 标记点 */}
        {markers.length > 0 && (
          <div className="bg-white rounded-2xl shadow-lg p-4">
            <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
              <span>📍</span>
              <span>视频标记点</span>
            </h4>
            <div className="space-y-2">
              {markers.map((marker, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                  onClick={() => {
                    // 对于外部视频，我们只能提示用户
                    alert(`请在视频中跳转到 ${formatTime(marker.time)}`)
                  }}
                >
                  <span className="text-purple-600 font-mono text-sm">
                    {formatTime(marker.time)}
                  </span>
                  <span className="text-gray-700">{marker.title}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 互动问题提示 */}
        {interactiveQuestions.length > 0 && (
          <div className="bg-yellow-50 border-2 border-yellow-200 rounded-2xl p-4">
            <p className="text-yellow-800 flex items-center gap-2">
              <span>💡</span>
              <span>此视频包含 {interactiveQuestions.length} 个互动问题，请在观看时注意暂停回答</span>
            </p>
          </div>
        )}
      </div>
    )
  }

  // 渲染本地视频
  return (
    <div className="space-y-4">
      {title && (
        <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <span>🎬</span>
          <span>{title}</span>
        </h3>
      )}

      <div
        className="relative bg-black rounded-2xl overflow-hidden shadow-xl group"
        onMouseEnter={() => setShowControls(true)}
        onMouseLeave={() => setShowControls(false)}
      >
        <video
          ref={videoRef}
          src={url}
          className="w-full aspect-video"
          onClick={togglePlay}
        />

        {/* 播放按钮覆盖层 */}
        <AnimatePresence>
          {!isPlaying && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center bg-black/30"
            >
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={togglePlay}
                className="w-20 h-20 bg-white/90 rounded-full flex items-center justify-center shadow-xl"
              >
                <span className="text-4xl ml-1">▶️</span>
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 控制栏 */}
        <AnimatePresence>
          {showControls && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4"
            >
              {/* 进度条 */}
              <div className="mb-3">
                <div className="relative h-2 bg-white/30 rounded-full overflow-hidden">
                  {/* 缓冲进度 */}
                  <div
                    className="absolute h-full bg-white/50"
                    style={{ width: `${bufferedProgress}%` }}
                  />
                  {/* 播放进度 */}
                  <div
                    className="absolute h-full bg-purple-500"
                    style={{ width: `${progress}%` }}
                  />
                  {/* 标记点 */}
                  {markers.map((marker, index) => (
                    <div
                      key={index}
                      className="absolute top-0 w-1 h-full bg-yellow-400"
                      style={{ left: `${(marker.time / duration) * 100}%` }}
                      title={marker.title}
                    />
                  ))}
                </div>
                <input
                  type="range"
                  min={0}
                  max={duration}
                  value={currentTime}
                  onChange={handleSeek}
                  className="absolute w-full h-2 opacity-0 cursor-pointer"
                  style={{ bottom: '60px' }}
                />
              </div>

              {/* 控制按钮 */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {/* 播放/暂停 */}
                  <button
                    onClick={togglePlay}
                    className="text-white hover:text-purple-300 transition-colors"
                  >
                    {isPlaying ? '⏸️' : '▶️'}
                  </button>

                  {/* 快进/快退 */}
                  <button
                    onClick={() => skip(-10)}
                    className="text-white hover:text-purple-300 transition-colors"
                  >
                    ⏪
                  </button>
                  <button
                    onClick={() => skip(10)}
                    className="text-white hover:text-purple-300 transition-colors"
                  >
                    ⏩
                  </button>

                  {/* 音量 */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={toggleMute}
                      className="text-white hover:text-purple-300 transition-colors"
                    >
                      {isMuted ? '🔇' : '🔊'}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.1}
                      value={isMuted ? 0 : volume}
                      onChange={handleVolumeChange}
                      className="w-20 h-1 bg-white/30 rounded-full appearance-none cursor-pointer"
                    />
                  </div>

                  {/* 时间显示 */}
                  <span className="text-white text-sm font-mono">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {/* 标记点 */}
                  {markers.length > 0 && (
                    <div className="relative">
                      <button
                        onClick={() => setShowMarkers(!showMarkers)}
                        className="text-white hover:text-purple-300 transition-colors"
                      >
                        📍
                      </button>
                      <AnimatePresence>
                        {showMarkers && (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            className="absolute bottom-full right-0 mb-2 bg-white rounded-xl shadow-xl p-3 min-w-48"
                          >
                            <div className="text-sm font-bold text-gray-800 mb-2">
                              视频标记
                            </div>
                            <div className="space-y-1 max-h-48 overflow-y-auto">
                              {markers.map((marker, index) => (
                                <button
                                  key={index}
                                  onClick={() => jumpToMarker(marker.time)}
                                  className="w-full text-left p-2 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                  <div className="text-purple-600 font-mono text-xs">
                                    {formatTime(marker.time)}
                                  </div>
                                  <div className="text-gray-700 text-sm">
                                    {marker.title}
                                  </div>
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}

                  {/* 播放速度 */}
                  <div className="relative group">
                    <button className="text-white hover:text-purple-300 transition-colors text-sm">
                      {playbackRate}x
                    </button>
                    <div className="absolute bottom-full right-0 mb-2 bg-white rounded-xl shadow-xl p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {[0.5, 0.75, 1, 1.25, 1.5, 2].map(rate => (
                        <button
                          key={rate}
                          onClick={() => changePlaybackRate(rate)}
                          className={`block w-full text-left px-3 py-1 rounded-lg text-sm ${
                            playbackRate === rate
                              ? 'bg-purple-100 text-purple-700'
                              : 'text-gray-700 hover:bg-gray-100'
                          }`}
                        >
                          {rate}x
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 互动问题弹窗 */}
      <AnimatePresence>
        {activeQuestion && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6"
            >
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <span>❓</span>
                <span>视频问答</span>
              </h3>

              <p className="text-lg text-gray-700 mb-6">
                {activeQuestion.question}
              </p>

              <div className="space-y-3 mb-6">
                {activeQuestion.options.map(option => (
                  <button
                    key={option.id}
                    onClick={() => handleAnswerSelect(option.id, option.isCorrect)}
                    disabled={selectedAnswer !== null}
                    className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                      selectedAnswer === option.id
                        ? option.isCorrect
                          ? 'border-green-500 bg-green-50'
                          : 'border-red-500 bg-red-50'
                        : 'border-gray-200 hover:border-purple-300 hover:bg-purple-50'
                    }`}
                  >
                    <span className="font-medium">{option.text}</span>
                  </button>
                ))}
              </div>

              <AnimatePresence>
                {showExplanation && activeQuestion.explanation && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-6 p-4 bg-blue-50 rounded-xl"
                  >
                    <p className="text-blue-800">{activeQuestion.explanation}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                onClick={closeQuestion}
                className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-xl hover:opacity-90 transition-all"
              >
                继续观看
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}