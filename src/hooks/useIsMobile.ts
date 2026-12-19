import { Grid } from 'antd'

/**
 * True below antd's `md` breakpoint (< 768px): phones and small tablets in
 * portrait. Use it for layout decisions CSS can't make on its own — Drawer vs
 * Sider, `width` props on Modal/Drawer, Descriptions/Row column counts,
 * hiding secondary table columns, compact buttons.
 *
 * On the very first render useBreakpoint() is still empty; we treat that as
 * "not mobile" only if the window is actually wide, so phones never flash the
 * desktop layout.
 */
export function useIsMobile(): boolean {
  const screens = Grid.useBreakpoint()
  if (screens.md === undefined) {
    return typeof window !== 'undefined' && window.innerWidth < 768
  }
  return !screens.md
}

/** Width for a Modal/Drawer: the desktop width, or the full screen on phones. */
export function responsiveWidth(isMobile: boolean, desktop: number | string): number | string {
  return isMobile ? '100%' : desktop
}
