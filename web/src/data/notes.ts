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
  "yair-rodriguez-vs-steve-garcia-2027-01-16": {
    en: `Rodriguez has always been a very solid fighter in the standup. This fight in particular is a good matchup for him in the striking department, but I fear his inactivity will get the better of him in this fight. Garcia, on the other hand, although knocked out in his last fight against Lopes, was on a very good winning streak before that. I'll give the edge to Garcia in this fight by decision. `,
    es: `Rodriguez siempre ha sido un peleador muy sólido en el striking. Esta pelea en particular es un buen enfrentamiento para él en el departamento de striking, pero temo que su inactividad le pase factura en esta pelea. Garcia, por otro lado, aunque fue noqueado en su última pelea contra Lopes, estaba en una muy buena racha de victorias antes de eso. Le daré la ventaja a Garcia en esta pelea por decisión.`,
  }
};
