/// <reference types="vite/client" />

// 让 TypeScript 认识 .less 导入（样式文件没有类型，声明为任意模块即可）
declare module '*.less' {
  const classes: { readonly [key: string]: string }
  export default classes
}

declare module '*.css' {
  const classes: { readonly [key: string]: string }
  export default classes
}
