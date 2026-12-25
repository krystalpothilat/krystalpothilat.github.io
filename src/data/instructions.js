// Guided tour shown on arrival and from the Instructions button.
// `target` matches a data-tour attribute on the element to circle;
// steps without one (or whose target isn't on screen) show a centered card.
export const INSTRUCTION_STEPS = [
  {
    id: "welcome",
    title: "Hi, I'm Krystal!",
    text: "Welcome to my website. It's my portfolio, hidden inside a puzzle. Want a quick look around?",
    next: "Show me around",
  },
  {
    id: "explore",
    target: "me",
    title: "Click pieces with words",
    text: "Each one opens something:",
    items: [
      { name: "Purple", tone: "plum", text: "is about me" },
      { name: "Green", tone: "leaf", text: "takes you to another section" },
      {
        name: "Pink",
        tone: "tulip",
        text: "opens a job, project or activity",
      },
    ],
  },
  {
    id: "solve",
    target: "loose",
    title: "Drag the loose pieces",
    text: "Tilted pieces are loose. Drop one close to where it belongs and it snaps into place.",
  },
  {
    id: "modes",
    target: "modes",
    title: "Just want to browse?",
    text: "Pick View and the puzzle finishes itself. Pick Play to solve it on your own.",
  },
  {
    id: "buttons",
    target: "buttons",
    title: "What the buttons do",
    items: [
      { name: "Full Puzzle", text: "zooms out to the whole picture" },
      { name: "Hide Labels", text: "leaves just the art and the puzzle" },
      { name: "Reset", text: "scatters the pieces again" },
      { name: "Sections", text: "jumps straight to any section" },
    ],
  },
  {
    id: "done",
    target: "instructions",
    title: "That's it, have fun!",
    text: "If you get stuck, click Instructions to see this again.",
    next: "Start exploring",
  },
];
