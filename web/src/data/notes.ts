import type { Note } from "@/lib/data";

// Your own comments on fights. A fight with a note shows it on its page and on its card.
//
// To add one, copy the address of the fight's page and write between the backticks:
//
//   "kyler-phillips-vs-ethyn-ewing-2026-12-12": {
//     en: `Your note in English.`,
//     es: `Tu nota en español.`,
//   },
//
// - The whole address works too: "http://localhost:3000/fights/kyler-phillips-vs-ethyn-ewing-2026-12-12"
// - One language is enough. Both versions of the site show the one you wrote.
// - An empty line starts a new paragraph.
// - Notes go online when you commit and push. The weekly job never touches this file.
export const notes: Record<string, Note> = {
  "kyler-phillips-vs-ethyn-ewing-2026-12-12": {
    en: `I don't really agree with this.`,
    es: `Tu nota en español.`,
  },
};
