import { TextStyle } from 'react-native';

export const typography = {
  heading: {
    fontFamily: 'Inter_700Bold',
    fontSize: 32,
    fontWeight: '700',
    lineHeight: 38,
    color: '#000000',
  } as TextStyle,
  body: {
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 22,
    color: '#000000',
  } as TextStyle,
  small: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    fontWeight: '400',
    lineHeight: 18,
    color: '#6B6B6B',
  } as TextStyle,
  label: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: '#6B6B6B',
  } as TextStyle,
  buttonText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
    color: '#FFFFFF',
  } as TextStyle,
  cardTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    color: '#000000',
  } as TextStyle,
  cardSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
    color: '#6B6B6B',
  } as TextStyle,
};
