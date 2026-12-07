import * as React from "react"

// Keep the fixed desktop sidebar for layouts with enough room for both columns.
const MOBILE_BREAKPOINT = 1024

export function useIsMobile(onBreakpointChange?: () => void) {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    const onChange = () => {
      setIsMobile(mql.matches)
      onBreakpointChange?.()
    }
    mql.addEventListener("change", onChange)
    setIsMobile(mql.matches)
    return () => mql.removeEventListener("change", onChange)
  }, [onBreakpointChange])

  return !!isMobile
}
