# Prompt by Demonstration
https://prompt-by-demonstration.vercel.app/
A local visual prompt-engineering workspace. You mark regions on a reference image, describe what should happen in each one, and the app writes a prompt from those marks.

The prompt is produced in the browser by rules in `src/lib/generatePrompt.ts`. There is no account, database, or API key.

## Run it

```bash
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173).

Other scripts:

- `npm run build` checks TypeScript and writes a production build to `dist/`
- `npm run preview` serves that build
- `npm run lint` runs oxlint

## Use it

1. Choose an image, drop one onto the left panel, or click **Sample image**.
2. Drag on the picture to mark a region. Drag a mark to move it, or a corner to resize it.
3. Pick an operation (restyle, replace, remove, emphasize, or preserve) and write what should happen.
4. Read the prompt, edit it if you want, then copy or download it.

Undo (Ctrl+Z) covers marks and their instructions. The scene note is separate. Replacing the image clears the marks after you confirm.

## Where things live

- `src/App.tsx` lays out the page and connects the panels
- `src/hooks/useWorkspace.ts` holds the image, marks, history, and prompt text
- `src/components/` has the upload, canvas, instruction, prompt, and toolbar panels
- `src/lib/generatePrompt.ts` is the rule-based prompt writer
