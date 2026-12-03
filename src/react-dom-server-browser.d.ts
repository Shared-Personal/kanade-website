// @types/react-dom declares the web-streams renderer only under 'react-dom/server'.
declare module 'react-dom/server.browser' {
  export { renderToReadableStream } from 'react-dom/server'
}
