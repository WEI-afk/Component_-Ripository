# Focus Mode

A family of ten interface components built for a controller: one thing is in focus at a time, and its ring carries the state.

IXD-404 Advanced Interface, Fall 2026. Final collection.

## Concept

Every piece is designed for a controller first: four directions and two buttons. That removes the cursor, so the focus state has to do the work that hover, cursors and spinners usually do. The collection is held together by that one constraint and by one tone, Dramatic: a dark stage, a single light, and commits that land like a cut.

## The rules every piece shares

1. **One focus.** Exactly one thing is lit. The D-pad, the arrow keys or the pointer move the light. Hover is focus.
2. **The ring is the signal.** Steady means focused. A running light means working. A filling ring means holding. White means done or chosen. The loading bar and the topic selected on the wheel carry the same ring; the ruler of ticks is only the wheel's dial.
3. **Two buttons.** Cross acts and Circle backs out. A press is Cross held down.
4. **Staged, not decorated.** What is not in focus steps back, and every commit lands like a cut.
5. **An icon moves only when it has something to say.** How far (the bin's lid follows the hold, Wi-Fi comes up an arc at a time), which way (undo winds back, redo winds on, the send arrow leaves with the note), what the control will do next (the plus becomes the cross that closes its menu), or that something arrived (the bell swings when its badge lands, and a finished save drops its arrow into the tray). A control whose own mark already moves, a row that only takes you somewhere, and an icon that is a label are left still. A button whose icon becomes a check when pressed makes that change in one motion, and has no second one.
6. **One press, one pulse.** The thud under Cross is the hand's answer to a press, and what the press does is not said a second time. A second beat is kept for something that finishes later than the press that began it: a hold reaching its end, a file that has loaded.

Visual language: near-black stage (`#090A10`), one focus color (`#8EA2FF`), white for done and chosen, system sans with monospace for small labels, 2 px ring set 4 px outside the element.

## Component inventory

| # | Component | Brief | What it covers |
|---|-----------|-------|----------------|
| – | Loading | Week 1 | A loading page on first landing: the page itself carries the ring every control has, as a frame just inside the edges of the screen. It has two kinds that take turns on every refresh: the ring only runs (indeterminate), or it fills round the screen with a percentage (determinate). Either way it turns white (completed) before the page shows, with the controller drawn in two views and what each button does |
| 01 | Navigation | Week 9 | Quick-access deck that folds to a rail; tab bar; headers; badge, icon or shortcut slot; selected; accent color submenu |
| 02 | Progress | Week 1 | Loading: a file tile opens with a running ring (indeterminate), finishes on its own and turns white, while the other files wait. Holding: hold Cross to fill the ring with a percentage (determinate); let go early and it drains, hold through and it confirms |
| 03 | Badges and tooltips | Week 2 | Dot, number, text and icon badges; plain tooltip and rich tooltip with an action; the two buttons they belong to turn on and off and stay marked |
| 04 | Selectors | Week 3 | Switch, checkbox, radio in labelled lists |
| 05 | Sliders | Week 4 | Stepped and continuous (the continuous one is the page's own volume); hover, pressed, drag; value always shown |
| 06 | List | Week 5 | Leading icon, avatar, thumbnail or none; one or two lines; trailing text, icon or both; go deeper; expand; rows with a choice of values, stepped with left and right; rows that act where they stand (set a player away, favourite, check for an update, load a save), each leaving a mark you can see |
| 07 | Menu | Week 6 | Leading icon, trailing icon, shortcut, badge, sections, submenu |
| 08 | Toolbar | Week 7 | Left, center and right groups; icon, text, and icon with text buttons |
| 09 | Buttons | Week 8 | Three levels of emphasis; icon and text, text, icon; disabled; a lasting pressed state, where the icon becomes a check in one motion (the plus turns into it stroke for stroke) and is never swapped; button group; hold to delete, where the bin's lid lifts as the ring fills and drops shut when it lands |
| 10 | Text input | Week 10 | Hint text; add image or link; attachments shown in the field; one to six lines; model selector; an on-screen keyboard when the field is opened with a controller |

The page itself is driven by the controller. On a wide screen it does not scroll: a wheel at the left edge, a curved ruler with one tick per component, is the knob the page turns on. The wheel opens on Focus Mode's own section, ahead of the ten components and not numbered with them: the name, a few lines on what it is, and a hint whose arrow keeps travelling downward to say roll down. Cross, a click or right rolls on to the first component. One component at a time takes the space beside it, scaled to fill it, and every card is mounted on the wheel, so rolling it swings the next one up into the middle while the one before swings on up and off the screen. A card is never faded: it is in view for the whole of its swing and leaves by going off the edge. Up and down, the right stick, or a mouse wheel roll it; Cross (or right) steps into the card and Circle steps back out. Stepping in changes who leads: the wheel stays on the page but shrinks towards the left edge and steps back, and the card, at the same size, pushes in beside it by the room the wheel gave up. Stepping back out returns both; a pointer hovering inside a card does not do this. Being in the middle is all that marks a card as selected. On a narrow screen the same list lies flat across the top and the cards scroll.

## The scenario

The second page puts all ten components to work on one screen: a console's save data. Nothing on it is a new component, and each one acts on the same list of files.

- **Navigation** chooses which files are shown (all, autosaves, favorites), and its **badges** count them as they change.
- The **toolbar** undoes and redoes anything done on the screen, switches the list between rows and tiles, and makes a new file. Its icon buttons carry **tooltips**.
- **Text input** finds a file as you type and renames the selected one; with a controller the on-screen keyboard comes up for either field.
- **Selectors** sort the list (radio), switch cloud sync (switch) and lock a file (checkbox).
- The **slider** sets how often it auto-saves.
- The **list** is the files. Right from a row goes to its panel, and Circle in the panel comes back to the row.
- **Buttons** load and share the selected file. Loading runs the **progress** ring on the button and on the file's row; deleting is a hold that fills the ring, and a locked file will not start one.
- The **menu** holds the file's other actions (rename, duplicate, favorite, delete) and hands each on to the part that does it.

It is one screen, not a set of cards, so the focus walks straight from one part to the next. Up and down stay in their own column, and the right stick jumps a whole part at a time.

## Controls

The controller is a PS5 one. The hints along the foot of the page are the one light surface on it, white with dark words, so they are found at a glance. Every hint shows the controller's symbols, and the drawing in the corner and on the loading page is that controller. In the code the four face buttons keep the names of their places: A is Cross, B is Circle, X is Square and Y is Triangle.

| | Keyboard | PS5 controller | Pointer |
|---|---|---|---|
| Roll the wheel, move focus | Arrow keys | D-pad or left stick | Hover, scroll, or click a name on the wheel |
| Step into a card, or act | Enter or Space | Cross | Click or press |
| Undo, close, or step out of the card | Esc | Circle | |
| Right stick: next or previous component, from anywhere | Page Down and Page Up | Right stick down and up | Click a name on the wheel |
| Change the page | Q and E | L1 and R1 | Click a page name at the top |
| Shortcuts in the menu | X, Y | Square, Triangle | |
| Sound on or off | M | Options | Click the speaker at the top |

Typing in a text field takes over the keyboard; Esc hands it back.

With a controller the page also answers through the hands: a tick when the focus moves, a notch as the wheel turns a topic, a thud under A, a rumble that grows while a hold fills, a firm beat when something that took time is done, and a heavy bump at an edge. A lighter one never cuts a heavier one short. Each kind of element also has its own sound, chosen for what it is: a switch clacks over, a checkbox takes a tick of the pen, a radio pops, a new badge rings like a notification, a stepped slider clicks into each stop while the volume slider plays one steady note, louder or quieter, and really sets how loud the page is, undo winds down and redo winds up, each accent colour is a different note, and the keyboard's keys, space and delete each sound like themselves. The sounds are made in the browser with the Web Audio API as they happen, with no audio file; they start at the first press, since a page may not make sound before that.

For a room that is watching and not holding the pad, a drawing of the controller sits in the bottom right corner. Whatever is pressed turns white and steps forward for as long as it is down, whether it came from the pad or from the key or click that stands in for it, and a stick's cap leans the way it is pushed. Every vibration is drawn on it too, with or without a pad connected: the body shakes and each grip lights with arcs for its own motor, the heavy one on the left and the light one on the right, with more arcs for more force. It is hidden on a phone.

## Tools and technical plan

- Starts in Figma Design, then built in plain HTML, CSS and JavaScript. No build step and no libraries. One web font, Big Shoulders Display, is used for the name only and comes from Google Fonts; everything else is in the visitor's system font.
- `index.html` holds the four pages (the ten components; a scenario, described below; a one-screen page that shows the shared language and the tools; and a one-screen design system page that says why the page answers through focus, motion, sound and vibration, with rows you can press to try each one), `styles.css` the shared language, `app.js` the controller engine (focus, spatial navigation, A and B, gamepad) and each component's behaviour.
- Publish as a static site, for example GitHub Pages from the `main` branch root.

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 5186
```

The page opens on the loading page. Its two kinds take turns each time the page is refreshed (the browser remembers which came last); add `?load=run` or `?load=fill` to the address to ask for one. Add `?noload` to skip it while working.
