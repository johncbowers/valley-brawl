# Playing Valley Brawlers with Switch controllers on a Mac

## Original Switch Pro Controller or Joy-Con

Try the original Pro Controller over Bluetooth first. A pair of original Joy-Con is also worth trying. Chromium routes Nintendo input through a [dedicated Mac path](https://chromium.googlesource.com/chromium/src/+/main/device/gamepad/gamepad_platform_data_fetcher_mac.mm) and implements [Bluetooth, USB Pro and combined Joy-Con support](https://chromium.googlesource.com/chromium/src/+/main/device/gamepad/nintendo_controller.h). Pair the left and right Joy-Con separately. Check whether Chrome shows a single combined controller before setting seats. A single sideways Joy-Con may have a different mapping.

1. Put the controller in discovery mode with its SYNC button. Open System Settings → Bluetooth on the Mac and click Connect. [Apple pairing guide](https://support.apple.com/guide/games/connect-a-game-controller-devf8cec167c/mac)
2. Open Valley Brawlers.html in Chrome, click Controls and press an ordinary face button. Browser access can start only after interaction with the controller while the page has focus. [W3C Gamepad specification](https://www.w3.org/TR/gamepad/)
3. Check the live readout at the bottom. Move left and right, then test each action. A raw layout may map differently. If no device appears, click back in the tab, press another button and reconnect the controller. For the original Pro you can also try a USB data cable.
4. Close Controls. A newly recognized pad takes the first computer or empty slot in setup. Against a CPU from the default lineup, press the top face button once to take P1. The left face button cycles the level when there's one CPU. For two humans, leave P1 on WASD and play P2 on the pad. You can also assign a pad from any seat menu.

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

Chrome testing used a simulated standard gamepad on macOS. Physical devices, third-party bridges, and Safari remain untested.
