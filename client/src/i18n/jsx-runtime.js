// Все тексты из JSX проходят здесь и переводятся на выбранный язык
import * as react from 'react/jsx-runtime'
import { translateProps } from './index.js'

export const Fragment = react.Fragment
export const jsx = (type, props, key) => react.jsx(type, translateProps(props), key)
export const jsxs = (type, props, key) => react.jsxs(type, translateProps(props), key)
