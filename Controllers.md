# Playing Valley Brawlers with Switch controllers on a Mac

## Original Switch Joy-Cons

1. Hold the small **SYNC** button on the rail of one Joy-Con until the lights chase. Open **System Settings → Bluetooth** on your Mac and click **Connect**. Repeat for the other half if you want to use both. macOS handles Bluetooth pairing. [Apple pairing guide](https://support.apple.com/guide/games/connect-a-game-controller-devf8cec167c/mac)
2. Open [Valley Brawlers](https://johncbowers.github.io/valley-brawl/) or the offline HTML file in Chrome. Click **Controls → Joy-Cons**. Press a face button on each half with the game in focus so the browser exposes the devices. [W3C Gamepad specification](https://www.w3.org/TR/gamepad/)
3. Pick a layout. Check the live readout by moving each stick and trying each action. The game accepts both a combined Joy-Con L+R report and separate left and right reports. This follows [Chromium's Nintendo button and axis mappings](https://chromium.googlesource.com/chromium/src/+/main/device/gamepad/nintendo_controller.cc).
4. Click **Use P1** for solo play against the default CPU, or **Use P1 + P2** for a local duel. This keeps the selected fighters. To mix keyboards and controllers, use **Back** then **Close** and choose Joy L, Joy R or Joy L+R in the seat menus. The shortcut leaves other gamepads and the second keyboard player in place if they already have a requested seat.

| Action | Together (upright) | Sideways (stick on left) |
|---|---|---|
| Move or aim | Left stick or directional buttons | Stick |
| Attack or confirm | B | Bottom face button |
| Special or back | A | Right face button |
| Jump | X or Y | Top or left face button |
| Shield or open arenas | L, R, ZL or ZR | SL or SR only |
| Start or pause | + or − | − on left, + on right |

### Picking fighters together

Select **Sideways** and click **Use P1 + P2**. Gold is P1 (Joy L) and blue is P2 (Joy R). Move both sticks at the same time. Each half controls its own portrait, highlight and roster page. Move up or down past the grid to reach more fighters.

| Face button with the stick on the left | During selection |
|---|---|
| Bottom | Lock your fighter and show Ready |
| Right | Unlock your fighter to edit |
| Top | Roll a different fighter for your seat |
| Left | Turn your page. With one CPU this button changes its level instead. |

Both players can pick the same fighter. The second player to land on that fighter gets a different outfit. **SL** or **SR** opens the arena picker. The player shown above the arenas controls it. Bottom accepts, Right cancels. Press **+** or **−** to fight with the displayed picks at any time during fighter selection. Locks are optional.

For a quick check, move the left stick up from John and the right stick down from Thomas together. You should see Alvin on the left and Maddy on the right. Lock Alvin and try moving both sticks again. Only Maddy's side should change.

### Tuning the sticks

Open **Controls → Joy-Cons** and hold the controllers as you play. The X and Y percentages show the stick's position. The action label shows what the game accepts. With your thumb resting lightly, aim for **Neutral**. If it flickers to a direction, raise the dead zone one step. Lower it if deliberate pushes feel slow. Reset returns the visible sliders to **50%**.

In **Sideways**, Left and Right have separate sliders. **Together** has its own Pair setting. Settings range from 25% to 60% in five-point steps and are saved in this browser when available. The cutoff applies to each axis independently. The directional buttons on an upright pair still respond immediately.

Try John on the ground. Press Special at Neutral for **Icosa Toss**, then hold straight left or right past the cutoff and press Special for **Cyclocross Charge**. A queued attack or special keeps the direction from the button press, even during a landing. With a sideways Joy-Con, the outer L, R, ZL and ZR buttons are inactive. Press either small rail button to shield.

### When Bluetooth says connected but the game is waiting

1. Click the game so the tab has focus. Release all buttons, then press and release an arrow on the left Joy-Con or a face button on the right. A browser can withhold devices until it sees a fresh controller gesture. [Gamepad specification](https://www.w3.org/TR/gamepad/)
2. With just one half, open **Controls → Joy-Cons** and choose **Sideways**. If the live list stays empty, click **Connect directly**, choose the individual Joy-Con in Chrome's device picker and click **Connect**. Once its stick and buttons appear, choose **Use P1**. The minus button starts a match on the left half, plus on the right.
3. If the picker is empty, check the Bluetooth connection, wake the controller and retry from the [game in its own Chrome tab](https://johncbowers.github.io/valley-brawl/). If **Connect directly** is missing, this browser or page doesn't offer WebHID. If Chrome reports no signal after selection, disconnect and reconnect the half in macOS Bluetooth settings.

**Connect directly** is optional. It asks Chrome for access to original Switch Joy-Cons only and reads the buttons and stick from their standard full reports. No driver installation or changes to device settings. The game prefers automatic input when the same half reappears. **Stop** closes direct connections. Chrome manages site permissions separately. This connection lasts for the current page and must be requested again after reload. [Chrome WebHID documentation](https://developer.chrome.com/docs/capabilities/hid)

Chrome on Mac can show both a 17-button system view and a 22-button Nintendo view of the same pair. The game uses the Nintendo view when both appear because it carries the SL and SR buttons. A second genuine pair can still join. If you see only the system view, the rails may be missing.

### Assignments and reconnecting

**Together** uses one fighter per pair. A lone Joy-Con automatically plays sideways. **Sideways** gives each half its own fighter, including when Chrome shows one combined controller. With several sets, check the player labels before starting. If an active controller disappears, the fight pauses. Reconnect and press a button, then resume. If the Joy-Con is still missing, you can click **Connect directly** on the pause screen. If the device is reported differently and Resume stays disabled, leave the fight to reassign seats.

If you see no inputs, focus the game, press a face button and check Bluetooth again. Open Controls to see whether the browser detected a regular pad instead. Devices with nonstandard button reports, hidden IDs or OS remaps may behave differently. A combined report needs both stick axes for each player. Check that the sticks move the correct fighters, each player can jump and shield, and the pause prompt appears when a half disconnects.

## Original Switch Pro Controller

Connect with SYNC and Bluetooth as above or try a USB data cable. In **Controls**, press a button and check the live readout. A new controller joins the first CPU or empty seat. With the default lineup, tap the top face button to take P1 against the CPU. The left face button cycles difficulty when there is one CPU. Leave WASD on P1 for two humans.

| Standard pad position | Usual Switch label | In a fight |
|---|---|---|
| Stick or D-pad | Left stick or D-pad | Move and aim |
| Bottom | B | Attack |
| Right | A | Special |
| Left or top | Y or X | Jump |
| Shoulder or trigger | L, R, ZL or ZR | Shield |
| Start | + | Start or pause |

These are expected positions based on [Chromium’s mapping](https://chromium.googlesource.com/chromium/src/+/main/device/gamepad/nintendo_controller.cc). System remaps can change labels. From setup, use the stick to select a face and a shoulder to open arenas. Use bottom to confirm and right to go back. Use directions and bottom for pause and results. Reconnecting a lost pad at the same browser index enables Resume. For a changed index, leave the fight and assign the new pad.

## Switch 2 Pro Controller and Joy-Con 2

Treat direct support as unverified. Chromium's [Nintendo ID list](https://chromium.googlesource.com/chromium/src/+/main/device/gamepad/gamepad_id_list.cc) covers the original generation. I found no equivalent direct path for the new devices in the sources reviewed. A native emulator working with a pad does not establish that Chrome exposes it to a web game.

Two independent projects describe keyboard output for macOS. [Switch2Bridge](https://github.com/mlstr0m/switch2bridge-macos) targets the Switch 2 Pro and supports custom mappings. [JoyCon2forMac](https://github.com/coopermeyer465-prog/joycon2formac-macos-app) offers keyboard mapping for Joy-Con 2 and describes its virtual gamepad mode as experimental. These tools request sensitive permissions including Accessibility. Neither was installed or audited here. Review the project and permissions before deciding whether to use one.

For a keyboard mapper, choose WASD in the game. Map movement to W A S D, bottom to F, right to G, top or left to Space, shoulder to H, and two spare buttons to Enter and Escape. Keyboard output will play as the keyboard seat and will not appear in the pad readout.

John confirmed sideways play with two physical Joy-Cons. Chrome on Mac reported both views of that pair. Tests replayed those listings and simulated direct input, disconnects and recovery. End-to-end testing of the new build with physical controllers, third-party bridges and Safari is still pending.
