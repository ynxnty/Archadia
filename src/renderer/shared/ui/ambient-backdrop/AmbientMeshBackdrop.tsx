import { useUIEnv } from '@/shared/config'

export interface AmbientMeshBackdropProps {
  isPrImpactActive?: boolean
}

export function AmbientMeshBackdrop({ isPrImpactActive = false }: AmbientMeshBackdropProps) {
  const { isDark, motionEnabled } = useUIEnv()
  const colorTransition = motionEnabled ? 'transition-colors duration-700' : ''
  const opacityTransition = motionEnabled ? 'transition-opacity duration-700' : ''

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
      {isDark ? (
        <>
          <div
            className={`absolute inset-0 ${opacityTransition}`}
            style={{
              background: isPrImpactActive
                ? 'radial-gradient(ellipse 80% 52% at 15% 108%, rgba(245,158,11,0.22) 0%, rgba(249,115,22,0.09) 40%, rgba(3,5,8,0) 72%), radial-gradient(ellipse 72% 54% at 90% 98%, rgba(36,61,120,0.40) 0%, rgba(3,5,8,0) 70%)'
                : 'radial-gradient(ellipse 80% 52% at 12% 108%, rgba(187,233,244,0.18) 0%, rgba(43,139,132,0.24) 36%, rgba(3,5,8,0) 72%), radial-gradient(ellipse 72% 56% at 92% 98%, rgba(36,61,120,0.44) 0%, rgba(3,5,8,0) 70%)',
            }}
          />
          <div
            className={`absolute -bottom-24 left-12 w-80 h-60 rounded-full blur-3xl ${colorTransition} ${
              motionEnabled ? 'animate-aurora-slow' : ''
            }`}
            style={{
              background: isPrImpactActive
                ? 'radial-gradient(circle, rgba(245,158,11,0.18), rgba(244,63,94,0.06), transparent 70%)'
                : 'radial-gradient(circle, rgba(43,139,132,0.26), rgba(187,233,244,0.10), transparent 70%)',
            }}
          />
        </>
      ) : (
        <>
          <div
            className={`absolute -top-24 -left-20 w-80 h-80 rounded-full blur-3xl ${colorTransition} ${
              motionEnabled ? 'animate-aurora-slow' : ''
            } ${
              isPrImpactActive
                ? 'bg-gradient-to-br from-amber-300/40 via-orange-200/25 to-rose-200/20'
                : 'bg-gradient-to-br from-[#BBE9F4]/55 via-[#2B8B84]/20 to-[#243D78]/15'
            }`}
          />
          <div
            className={`absolute -bottom-24 -right-16 w-80 h-80 rounded-full blur-3xl ${colorTransition} ${
              motionEnabled ? 'animate-aurora-reverse' : ''
            } ${
              isPrImpactActive
                ? 'bg-gradient-to-tr from-rose-300/30 via-amber-200/25 to-orange-100/20'
                : 'bg-gradient-to-tr from-[#243D78]/20 via-[#2B8B84]/20 to-[#BBE9F4]/40'
            }`}
          />
        </>
      )}
    </div>
  )
}
