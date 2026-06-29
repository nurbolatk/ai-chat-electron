## Electron + React + TypeScript + Vite

How to start working on this project:

1. `npm i` to install deps
2. `npm run dev` to start the dev server

## How is the project wired up?

1. the react app is located inside `src/react` folder. In dev mode, the dev server must be spawned at `localhost:5173`.
2. the electron app's source code is located in `src/electron`, it is in typescript, so it must be first transpiled to js by running `npm run transpile:electron` and it will be put into `dist-electron` folder
3. in dev mode the transpiled electron app loads the react app using `loadURL('localhost:5173')`
4. Instead of doing each step manually, you can just run `npm run dev`
5. the pocketbase server is hosted to the cloud
6. The react app cannot communicate with the pocketbase server directly. It must call electron, which sends the requests and handles the responses. The preload script is located in `src/electron/preload`

## Build

Building right now is not supported, but it can be easily implemented by adding [electron-builder](https://www.electron.build/).

- the transpiled electron files are located in `dist-electron`. In production, it will load the built react project.
- the build react project is inside `dist-react` project
