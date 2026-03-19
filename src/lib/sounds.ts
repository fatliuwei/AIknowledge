/**
 * 音效管理工具
 * 使用 Web Audio API 生成音效，无需外部音频文件
 */

// 音效类型
export type SoundType = 'correct' | 'wrong' | 'click' | 'success' | 'hover'

class SoundManager {
  private audioContext: AudioContext | null = null

  constructor() {
    if (typeof window !== 'undefined') {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    }
  }

  // 播放音效
  playSound(type: SoundType) {
    if (!this.audioContext) return

    const now = this.audioContext.currentTime

    switch (type) {
      case 'correct':
        this.playCorrectSound(now)
        break
      case 'wrong':
        this.playWrongSound(now)
        break
      case 'click':
        this.playClickSound(now)
        break
      case 'success':
        this.playSuccessSound(now)
        break
      case 'hover':
        this.playHoverSound(now)
        break
    }
  }

  // 答对音效：欢快的叮声
  private playCorrectSound(now: number) {
    const oscillator = this.audioContext!.createOscillator()
    const gainNode = this.audioContext!.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(this.audioContext!.destination)

    oscillator.frequency.setValueAtTime(523.25, now) // C5
    oscillator.frequency.setValueAtTime(659.25, now + 0.1) // E5
    oscillator.frequency.setValueAtTime(783.99, now + 0.2) // G5

    gainNode.gain.setValueAtTime(0.3, now)
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.4)

    oscillator.type = 'sine'
    oscillator.start(now)
    oscillator.stop(now + 0.4)
  }

  // 答错音效：低沉的嗡声
  private playWrongSound(now: number) {
    const oscillator = this.audioContext!.createOscillator()
    const gainNode = this.audioContext!.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(this.audioContext!.destination)

    oscillator.frequency.setValueAtTime(150, now)
    oscillator.frequency.linearRampToValueAtTime(100, now + 0.2)

    gainNode.gain.setValueAtTime(0.2, now)
    gainNode.gain.linearRampToValueAtTime(0.01, now + 0.3)

    oscillator.type = 'sawtooth'
    oscillator.start(now)
    oscillator.stop(now + 0.3)
  }

  // 点击音效：短促的滴声
  private playClickSound(now: number) {
    const oscillator = this.audioContext!.createOscillator()
    const gainNode = this.audioContext!.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(this.audioContext!.destination)

    oscillator.frequency.setValueAtTime(800, now)

    gainNode.gain.setValueAtTime(0.1, now)
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.05)

    oscillator.type = 'sine'
    oscillator.start(now)
    oscillator.stop(now + 0.05)
  }

  // 成功音效：升调的庆祝声
  private playSuccessSound(now: number) {
    const notes = [523.25, 659.25, 783.99, 1046.5] // C5, E5, G5, C6

    notes.forEach((freq, index) => {
      const oscillator = this.audioContext!.createOscillator()
      const gainNode = this.audioContext!.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(this.audioContext!.destination)

      const startTime = now + index * 0.08

      oscillator.frequency.setValueAtTime(freq, startTime)
      gainNode.gain.setValueAtTime(0.2, startTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + 0.2)

      oscillator.type = 'sine'
      oscillator.start(startTime)
      oscillator.stop(startTime + 0.2)
    })
  }

  // 悬停音效：轻微的提示音
  private playHoverSound(now: number) {
    const oscillator = this.audioContext!.createOscillator()
    const gainNode = this.audioContext!.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(this.audioContext!.destination)

    oscillator.frequency.setValueAtTime(400, now)

    gainNode.gain.setValueAtTime(0.05, now)
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.05)

    oscillator.type = 'sine'
    oscillator.start(now)
    oscillator.stop(now + 0.05)
  }
}

// 单例模式
const soundManager = new SoundManager()

export default soundManager
