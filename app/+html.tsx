import {
  ScrollViewStyleReset,
  useServerDocumentContext,
} from 'expo-router/html'
import type { PropsWithChildren } from 'react'

export default function Root({ children }: PropsWithChildren) {
  const {
    bodyAttributes,
    bodyNodes,
    headNodes,
    htmlAttributes,
  } = useServerDocumentContext()

  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover"
        />
        <meta name="theme-color" content="#173b63" />
        <meta
          name="description"
          content="FUASK Connect — the student community and campus services platform for Federal University of Applied Sciences, Kachia."
        />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="FUASK Connect" />
        <title>FUASK Connect</title>
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/pwa-icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/pwa-icon.png" />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              html, body, #root {
                width: 100%;
                min-width: 0;
                min-height: 100%;
                margin: 0;
                padding: 0;
              }
              html, body {
                overflow-x: hidden;
              }
              body {
                min-height: 100vh;
              }
              #root {
                min-height: 100vh;
              }
              *, *::before, *::after {
                box-sizing: border-box;
              }
            `,
          }}
        />
        <ScrollViewStyleReset />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  )
}
