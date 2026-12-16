import { createTheme } from '@mui/material/styles'
import type { CSSProperties } from 'react'

declare module '@mui/material/styles' {
  interface CssThemeVariables {
    enabled: true
  }

  interface TypeText {
    /** Quieter than `secondary`, but still legible: encoded bytes, leading zeros, hints. */
    faint: string
  }

  interface TypeBackground {
    /** Sits on top of `paper`: hovered rows, inline JIR, window title bars. */
    raised: string
  }

  interface Palette {
    row: RowColors
    syntax: SyntaxColors
  }

  interface PaletteOptions {
    row?: RowColors
    syntax?: SyntaxColors
  }

  interface TypographyVariants {
    mono: CSSProperties
  }

  interface TypographyVariantsOptions {
    mono?: CSSProperties
  }
}

declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides {
    mono: true
  }
}

interface RowColors {
  selected: string
  live: string
  fault: string
}

interface SyntaxColors {
  register: string
  number: string
  mnemonic: string
}

const sansFontFamily =
  '"Inter Variable", system-ui, -apple-system, "Segoe UI", sans-serif'
const monoFontFamily =
  '"DejaVu Sans Mono", "Source Code Pro", ui-monospace, Menlo, Consolas, monospace'

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: '#5b5bd6' },
        warning: { main: '#8f5600' },
        error: { main: '#c22f3b' },
        text: { secondary: '#525d70', faint: '#6b7588' },
        background: { default: '#f6f7f9', paper: '#ffffff', raised: '#f3f4f8' },
        divider: 'rgba(15, 23, 42, 0.09)',
        row: {
          selected: 'rgba(91, 91, 214, 0.13)',
          live: 'rgba(240, 170, 40, 0.2)',
          fault: 'rgba(194, 47, 59, 0.15)',
        },
        syntax: { register: '#17658f', number: '#0f6d54', mnemonic: '#5a3fb0' },
      },
    },
    dark: {
      palette: {
        primary: { main: '#9394f9' },
        warning: { main: '#ffce76' },
        error: { main: '#ff8089' },
        text: { secondary: '#a3adc0', faint: '#7f899c' },
        background: { default: '#0c0d11', paper: '#14161c', raised: '#1b1e27' },
        divider: 'rgba(148, 163, 184, 0.14)',
        row: {
          selected: 'rgba(147, 148, 249, 0.17)',
          live: 'rgba(255, 190, 90, 0.15)',
          fault: 'rgba(255, 128, 137, 0.15)',
        },
        syntax: { register: '#9bd1f4', number: '#95dfc8', mnemonic: '#d3cbff' },
      },
    },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: sansFontFamily,
    h4: { fontWeight: 700, letterSpacing: '-0.02em' },
    h6: { fontWeight: 600, letterSpacing: '-0.01em' },
    button: { textTransform: 'none', fontWeight: 600 },
    mono: { fontFamily: monoFontFamily, fontSize: 12, lineHeight: 1.35 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: ({ vars }) => ({
        // Without a color, Firefox draws white scrollbars in dark mode.
        html: { scrollbarColor: `${vars.palette.text.faint} transparent` },
        '*': { scrollbarWidth: 'thin' },
      }),
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
    },
    MuiChip: {
      styleOverrides: { root: { fontWeight: 600 } },
    },
    MuiDialog: {
      styleOverrides: { paper: { backgroundImage: 'none' } },
    },
    MuiTooltip: {
      // Otherwise an open tooltip covers the controls around it.
      defaultProps: { arrow: true, disableInteractive: true },
    },
  },
})
