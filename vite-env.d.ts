@import "tailwindcss";

:root {
  --cc-green: #00d26a;
  --cc-green-dark: #00a854;
  --cc-black: #0a0a0a;
  --cc-black-soft: #121212;
  --cc-black-light: #1a1a1a;
  --cc-white: #f5f5f5;
  --cc-gray: #9ca3af;
  --cc-border: #27272a;
}

* {
  box-sizing: border-box;
}

html, body, #root {
  height: 100%;
  width: 100%;
  margin: 0;
  padding: 0;
}

body {
  background-color: var(--cc-black);
  color: var(--cc-white);
  font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  overflow: hidden;
}

::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: var(--cc-black-soft);
}

::-webkit-scrollbar-thumb {
  background: #2a2a2a;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: var(--cc-green-dark);
}

::selection {
  background: rgba(0, 210, 106, 0.3);
  color: #fff;
}
