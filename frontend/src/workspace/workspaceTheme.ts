import type { Theme } from '@mui/material/styles'
import { type DockviewTheme, themeLightSpaced } from 'dockview-react'

const WORKSPACE_THEME_CLASS = 'mogi-workspace-theme'
const WORKSPACE_THEME_SELECTOR = `.${themeLightSpaced.className}.${WORKSPACE_THEME_CLASS}`
const WORKSPACE_GAP_PX = 8
const TAB_BAR_HEIGHT_PX = 36
const FLOATING_GROUP_ELEVATION = 8
const SASH_HIT_AREA_OVERHANG_PX = 4
const SASH_GRIP_LENGTH_PX = 32
const SASH_HIGHLIGHT_DELAY = '0.1s'

const HORIZONTAL_SASH = '.dv-split-view-container.dv-horizontal > .dv-sash-container > .dv-sash'
const VERTICAL_SASH = '.dv-split-view-container.dv-vertical > .dv-sash-container > .dv-sash'
const RESIZABLE_SASH = '.dv-sash-container > .dv-sash:not(.dv-disabled)'

export const workspaceTheme: DockviewTheme = {
  ...themeLightSpaced,
  name: 'mogi',
  className: `${themeLightSpaced.className} ${WORKSPACE_THEME_CLASS}`,
  gap: WORKSPACE_GAP_PX,
}

export function workspaceThemeStyles(theme: Theme) {
  return {
    [WORKSPACE_THEME_SELECTOR]: {
      colorScheme: 'inherit',
      ...workspaceSizing(theme),
      ...workspaceColors(theme),
      ...tabBarStyles(theme),
      ...sashStyles(theme),
    },
  }
}

function workspaceSizing(theme: Theme) {
  return {
    '--dv-spacing-padding': `${WORKSPACE_GAP_PX}px`,
    '--dv-border-radius': `${theme.shape.borderRadius}px`,
    '--dv-tabs-and-actions-container-height': `${TAB_BAR_HEIGHT_PX}px`,
    '--dv-tab-font-size': '13px',
    '--dv-tab-border-radius': '0',
    '--dv-tab-margin': '0',
    '--dv-tab-margin-block': '0',
    '--dv-tab-margin-inline': '0',
  }
}

function workspaceColors(theme: Theme) {
  const { palette } = theme.vars
  return {
    '--dv-group-view-background-color': palette.background.default,
    '--dv-tabs-and-actions-container-background-color': palette.background.paper,
    '--dv-activegroup-visiblepanel-tab-background-color': 'transparent',
    '--dv-activegroup-hiddenpanel-tab-background-color': 'transparent',
    '--dv-inactivegroup-visiblepanel-tab-background-color': 'transparent',
    '--dv-inactivegroup-hiddenpanel-tab-background-color': 'transparent',
    '--dv-activegroup-visiblepanel-tab-color': palette.text.primary,
    '--dv-activegroup-hiddenpanel-tab-color': palette.text.secondary,
    '--dv-inactivegroup-visiblepanel-tab-color': palette.text.primary,
    '--dv-inactivegroup-hiddenpanel-tab-color': palette.text.disabled,
    '--dv-tab-divider-color': 'transparent',
    '--dv-separator-border': 'transparent',
    '--dv-paneview-header-border-color': palette.divider,
    '--dv-paneview-active-outline-color': palette.primary.main,
    '--dv-edge-dock-indicator-color': palette.primary.main,
    '--dv-drag-over-background-color': theme.alpha(palette.primary.main, 0.08),
    '--dv-icon-hover-background-color': palette.action.hover,
    '--dv-scrollbar-background-color': palette.text.disabled,
    '--dv-tabs-container-scrollbar-color': palette.text.disabled,
    '--dv-context-menu-background-color': palette.background.paper,
    '--dv-context-menu-color': palette.text.primary,
    '--dv-floating-border': `1px solid ${palette.divider}`,
    '--dv-floating-group-border': `1px solid ${palette.divider}`,
    '--dv-floating-box-shadow': theme.shadows[FLOATING_GROUP_ELEVATION],
  }
}

function tabBarStyles(theme: Theme) {
  return {
    '.dv-groupview > .dv-tabs-and-actions-container': {
      padding: 0,
      boxShadow: `inset 0 -1px 0 ${theme.vars.palette.divider}`,
    },
    '.dv-tabs-container > .dv-tab': {
      padding: 0,
    },
  }
}

function sashStyles(theme: Theme) {
  const { palette } = theme.vars
  return {
    '--dv-active-sash-color': palette.primary.main,
    '--dv-active-sash-transition-delay': SASH_HIGHLIGHT_DELAY,
    [`${RESIZABLE_SASH}::before, ${RESIZABLE_SASH}::after`]: {
      content: '""',
      position: 'absolute',
    },
    [`${RESIZABLE_SASH}::after`]: {
      borderRadius: 'inherit',
      backgroundColor: palette.action.disabled,
      transition: theme.transitions.create('background-color', {
        duration: theme.transitions.duration.shortest,
      }),
    },
    [`${RESIZABLE_SASH}:hover::after, ${RESIZABLE_SASH}:active::after`]: {
      backgroundColor: 'var(--dv-active-sash-color)',
      transitionDelay: SASH_HIGHLIGHT_DELAY,
    },
    '@media (pointer: fine)': {
      [`${HORIZONTAL_SASH}::before`]: {
        insetBlock: 0,
        insetInline: -SASH_HIT_AREA_OVERHANG_PX,
      },
      [`${VERTICAL_SASH}::before`]: {
        insetInline: 0,
        insetBlock: -SASH_HIT_AREA_OVERHANG_PX,
      },
    },
    [`${HORIZONTAL_SASH}::after`]: {
      insetInline: 0,
      top: '50%',
      height: SASH_GRIP_LENGTH_PX,
      transform: 'translateY(-50%)',
    },
    [`${VERTICAL_SASH}::after`]: {
      insetBlock: 0,
      left: '50%',
      width: SASH_GRIP_LENGTH_PX,
      transform: 'translateX(-50%)',
    },
  }
}
