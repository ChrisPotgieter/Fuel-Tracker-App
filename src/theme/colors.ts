/**
 * FRSM Brand Colors
 * Primary palette for Fuel Rebate Solution Management app
 */

export const Colors = {
  primary: '#022A67',
  secondary: '#84C44E',
  white: '#FFFFFF',
  
  primaryLight: '#0C4A7D',
  primaryDark: '#011A42',
  secondaryLight: '#9AD460',
  secondaryDark: '#6BA43E',
  
  background: {
    default: '#FFFFFF',
    subtle: '#F5F7FA',
  },
  surface: '#F5F7FA',
  
  text: {
    primary: '#1A1A1A',
    secondary: '#6B7280',
    light: '#9CA3AF',
    inverse: '#FFFFFF',
  },
  
  border: {
    light: '#E5E7EB',
    default: '#D1D5DB',
    focus: '#022A67',
  },
  
  status: {
    error: '#DC2626',
    success: '#16A34A',
    warning: '#F59E0B',
    info: '#3B82F6',
  },
  
  overlay: 'rgba(0, 0, 0, 0.5)',
} as const;

export type ColorKey = keyof typeof Colors;
