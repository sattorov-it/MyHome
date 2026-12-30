import * as react from 'react/jsx-dev-runtime'
import { translateProps } from './index.js'

export const Fragment = react.Fragment
export const jsxDEV = (type, props, ...rest) => react.jsxDEV(type, translateProps(props), ...rest)
