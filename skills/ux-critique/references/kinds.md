# What to look for, by what it is

Read the section that fits, or two when the product mixes them (a store has pages for deciding and a tool for ordering). Most defects that matter are failures at the thing the person came for, and that changes with the kind.

## A tool for a job (system, dashboard, admin, internal app)

- It is used many times a day, often with someone waiting. Count the steps of the most repeated task and ask which ones the product could do alone with data it already has.
- The first view should answer "what needs me now". Finished, cancelled and future items mixed with today's work hide it.
- For the record at the centre of the work, list what the person needs to complete it outside the screen (deliver, call, charge, sign). Whatever is missing sends them to paper or chat.
- What happens when reality changes: correct a wrong record, cancel it, reopen it, split it. A record that can be created and not corrected is a finding.
- Everything urgent, coloured or badged alike is nothing urgent.
- A window that covers the record or list needed to fill it in sends people back and forth.

## A page for deciding (site, landing page, store, pricing, proposal)

- With only the first screen, can a stranger say what this is, whom it is for, and what to do next?
- List the questions a careful buyer asks before saying yes (total cost, what is included, what is not, when, what if I give up, who is behind it, can I trust it) and find where each is answered. Unanswered, or answered only after giving personal data, is a finding.
- Write down each fact that decides (price, deadline, condition, quantity, address, phone) and every place it appears, calculators, forms and messages included. Two versions of one fact cost the sale or start a dispute.
- Follow the promise that brought the person until it is seen working, counting pages and fields. Arrive also by a deep link, from a search, with no context.
- After the main action: what was agreed, what happens next, when, and how to change or cancel it.
- Nothing may press or trick: a cost shown late, a refusal written to shame, a box already ticked, a countdown that restarts.

## A phone app

- Use the installed app when you can: `adb exec-out screencap -p > s.png` to see, `adb shell input tap X Y` and `adb shell input keyevent KEYCODE_BACK` to act, `adb shell uiautomator dump` for names and positions. Without a device or emulator, work from the source and the screenshots in the project and say so in the report.
- Interrupt it: leave halfway and come back, close it for good (`adb shell am force-stop <package>`), rotate, lose the network, receive a call. Was what the person had typed or done kept, and does the screen say what is still pending?
- System back, by button and by edge gesture, from every place, including with the keyboard, a sheet or a dialog open: it closes the top layer first and never throws work away.
- Nothing under the notch, the system bars or the keyboard; landscape, split screen, dark theme, and text at the largest system setting (`adb shell settings put system font_scale 1.5`; put it back after).
- Each permission refused: the app still works and says how to allow it later. A permission asked before its reason is understood gets refused for good.
- Main action within the thumb's reach; dangerous ones out of the way of a passing thumb; targets of about 48 dp with space between them.

## A desktop program

- An Electron program opens for a browser script when started with `--remote-debugging-port=9222` (Playwright `chromium.connectOverCDP`). For the others, use whatever controls the screen here, or work from screenshots and say so.
- Smallest and largest window, a second monitor, system scale at 150%, light and dark theme.
- Close with unsaved work, open twice, open a file that moved, lose the network, wake the computer from sleep.
- Every action by keyboard and by menu, with the shortcuts people already know from the system.

## Something else (lesson, report, kiosk, game, printed page)

Say in one sentence what the person should have, know or be able to do when they close it. Then test that sentence: reach the end in the best way and in the worst way, and check that what it tells the person about the result is true in both. Whatever makes them believe they got there when they did not, or the reverse, is severe. Do not remove effort that is the reason they came.
