# Requiem FOV Patcher

A small web page that unlocks a higher field of view (up to 160) in
[BO2 Requiem NX](https://github.com/HDErick/BO2-Requiem-NX), the Nintendo Switch port of
Black Ops II, and in [T6Requiem](https://github.com/SoldadoGhost/T6Requiem-APK) on Android
(see [Android](#android-t6requiem)), for both **Zombies** and **Multiplayer**, and makes the FOV slider in the game's
options menu go just as high. It also adds **SIGHT ZOOM** and **SCOPE ZOOM** to the game's
GRAPHICS settings, so the zoom when you aim down sights can scale with your FOV
(see [Aim zoom](#aim-zoom-sight-zoom--scope-zoom)).

The page is in English, Português (Brasil) and Español: it asks on a full screen on your first visit, and the
🌐 button at the top changes it later.

The page patches your own game files (`t6zm.nro` / `t6mp.nro` on the Switch, the engine inside
`T6Requiem.apk` on Android) and menu files (`patch_zm.ff` / `patch_mp.ff`) locally in your
browser. Your files are never uploaded anywhere, and this repository does not contain or
distribute any Requiem, T6Requiem or game files.

**Use it here:** https://holyjoey.github.io/Requiem-FOV-Patcher/

Works in any modern browser, on desktop and on phones.

## How to use (Switch)

On Android? See [Android](#android-t6requiem) below.

1. Download Requiem from the [official releases](https://github.com/HDErick/BO2-Requiem-NX/releases)
   and set it up as usual. **Updating?** See [After a Requiem update](#after-a-requiem-update).
2. Copy these files from your SD card to your PC or phone. Keep a backup of the originals.
   - `t6zm.nro` (Zombies) and/or `t6mp.nro` (Multiplayer) from `/switch/t6game/` (needed).
   - `patch_zm.ff` and/or `patch_mp.ff` from `/switch/t6game/zone/all/` (recommended: without
     them the FOV slider in the game's menu stops at 90).
3. Open the page and pick your FOV first (use the slider or type a value from 65 to 160). This
   is the highest value the FOV slider in the game will go to.
4. Drop the files in (or tap to choose them on a phone). You can add up to 4 files at once. The
   page recognises each file from its contents and patches it. Change the FOV afterwards and the
   menu files are updated. Open *Technical details* under a result to see exactly what changes.
5. Download **everything as one zip** and unzip it onto the root of your SD card (the folder
   with the `switch` folder in it), replacing the existing files. The zip has the SD card's
   folder layout, so every file lands in the right place. Or download the files one by one and
   put each back where it came from, with the same name, replacing the one there:

   | File | Folder on the SD card |
   |---|---|
   | `t6zm.nro`, `t6mp.nro` | `/switch/t6game/` |
   | `patch_zm.ff`, `patch_mp.ff` | `/switch/t6game/zone/all/` |

6. Set your FOV:
   - **Patched the menu files too?** Nothing else to do. Set your FOV in the game under
     *Settings → GRAPHICS → FIELD OF VIEW*; the game saves it in its config by itself. Right under
     it are **SIGHT ZOOM** and **SCOPE ZOOM** (see [Aim zoom](#aim-zoom-sight-zoom--scope-zoom)).
   - **Only patched the `.nro`?** The slider in the game still stops at 90, so copy the config
     lines from the page into `/switch/t6game/players/config_zm.cfg` or `config_mp.cfg`, and
     don't touch the slider in the game afterwards. For 120 the lines look like this:

   ```
   seta cg_fov "120"
   seta cg_fov_default "120"
   ```

To undo it, put your original files back. Lost your backup? Drop the patched file into the page:
for a `.nro` it gives you the original back when it knows that build's original bytes, for a
`.ff` a copy with the normal slider (up to 90).

## Android (T6Requiem)

[T6Requiem](https://github.com/SoldadoGhost/T6Requiem-APK) runs the same engine on Android, packed
inside the app as `assets/guest/t6zm_guest.elf` and `t6mp_guest.elf`. The APK itself is **not**
changed (it stays signed, and auto-updates keep working):

1. Drop `T6Requiem.apk` on the page. It unpacks both engines in the browser, checks their CRC-32,
   finds the FOV code the same way as in a Switch `.nro` and patches it. You get
   `t6zm_guest_fov.elf` and `t6mp_guest_fov.elf`.
2. Put them in your game folder on the phone (the folder with `zone` and `main` in it).
3. In the T6Requiem launcher, tap **MENU** → **Graphics**, scroll down to **Environment variables**
   and tap **OPEN**. Tap **ADD** and fill in **Name** and **Value** (you enter where the file is,
   not the file itself), once for each mode:

   | Name | Value |
   |---|---|
   | `T6_GUEST_ELF_ZM` | `/storage/emulated/0/<your game folder>/t6zm_guest_fov.elf` |
   | `T6_GUEST_ELF_MP` | `/storage/emulated/0/<your game folder>/t6mp_guest_fov.elf` |

   The Value is the full path to the file: your game folder + `/` + the file name. Replace
   `<your game folder>` with where your game is (for example `Download/t6game`, but yours can be
   different). The file names always stay the same. The Value starts with `/storage/`. Only the
   folder, or a path without the `/` at the start, won't work. If the game won't start,
   `cannot read guest image` in `t6requiem_log.txt` means the path is wrong.

   Tap **SAVE**, then close T6Requiem completely (swipe it away from your recent apps) and start it
   again. The app then loads the patched engine instead of its own.
4. The menu slider works the same as on the Switch: patch `patch_zm.ff` / `patch_mp.ff` from
   `zone/all/` in your game folder.

To undo, switch the variables off and tap **SAVE**.

## After a Requiem update

The page finds the right spots in each new version by itself (see below), so you can always patch
the newest one. What an update means for your patched files:

| | After updating |
|---|---|
| **Switch:** `t6zm.nro`, `t6mp.nro` | The update replaces them, so the patch is gone. Patch the new ones again. Copy the whole new release first, including `t6game.nro`, otherwise the game says it's out of date. |
| **Android:** `t6zm_guest_fov.elf`, `t6mp_guest_fov.elf` | These are still the old game. Patch the new `T6Requiem.apk` and replace them (same names, same place). Until you do, T6Requiem starts the old patched game, which doesn't fit the new app and can send you back to the launcher. |
| **Android:** Environment Variables | Kept. Nothing to do. |
| `patch_zm.ff`, `patch_mp.ff` | Not part of Requiem or the app, so updates leave them alone. Nothing to do. |
| Your FOV and zoom settings | Kept. |

## How it finds the right bytes

The page doesn't use a fixed list of versions. Each Requiem update shifts the code, so the page
finds the FOV and zoom code in your own file every time: it finds the embedded engine, the `cg_fov` and
`cg_fov_default` strings, the code that registers them and the instruction that loads the
maximum. So it grabs the right bytes on every update by itself. It only patches when it finds
exactly that pattern, once for each setting. If the pattern isn't found, the file is refused and
nothing gets changed.

Is your file refused? Use *Copy details* or *Report on GitHub* on the page, which opens an
issue with the file size, the Requiem version found in it and the reason.

## What the patch changes

The engine clamps `cg_fov` and `cg_fov_default` to a maximum of 90. When the game registers
these settings, it loads that maximum with one instruction. The patch replaces that 4-byte
instruction with `movz w0, #0x4320, lsl #16`, which sets the maximum to 160.0. The file size
stays the same, nothing else is touched, and the change only affects your own view.

The 160 limit is a deliberate choice, not an engine limit. It leaves room above 120 while
staying well clear of 180, where the view projection breaks down. The lower limit of 65 comes
from the game itself.

To find the two offsets the page reads the engine's code (about 8 MB), which takes a second or
so. It then builds the patched file from pieces of your original and checks the result before you can
download it, so even the 84 MB Multiplayer file never has to be loaded into memory whole.

### Aim zoom (SIGHT ZOOM / SCOPE ZOOM)

When you aim, the game blends from your FOV to a fixed zoom FOV per gun, so at a high FOV aiming
feels like a big jump. The patch adds two settings right under FIELD OF VIEW in
Settings → GRAPHICS: **SIGHT ZOOM** (iron sights, red dots, ACOGs) and **SCOPE ZOOM** (sniper
scopes), each with NORMAL, SCALE WITH FOV (zoom FOV × your FOV / 65), NO ZOOM (aiming keeps your
FOV) or a zoom strength of 25% to 150% (100% is normal). They are saved like any other setting.

How it's done, all found by pattern like the FOV limit:

- The call to the function that loads a gun's three zoom FOVs (`BG_GetADSZoomFOV`, the one that
  reads fields `0x224`, `0x228` and `0x22c`) inside `CG_GetWeaponViewFov` is redirected to a
  small added routine (58 instructions).
- The routine calls the original, asks `BG_GetOverlayMaterial` whether the gun has a scope
  overlay, looks up `cg_adsZoomSights` or `cg_adsZoomScopes` with the engine's `Dvar_FindVar`
  and adjusts each zoom FOV.
- It is placed where a DirectInput error text was ("SendDeviceData failed because…"), which the
  Switch and Android never show. Its first byte becomes 0, so it would show as empty anyway.
- The menu rows go into Requiem's own GRAPHICS menu code, which is Lua text inside the engine.
  That text is replaced by the same code plus the two rows at the same length (its PERFORMANCE
  MODE description is shorter to make room). The rows are placed right after the FOV slider.

Older Requiem builds without that GRAPHICS menu code only get the FOV patch. This part is in
[`zoom.js`](zoom.js).

### The menu slider (`patch_zm.ff` / `patch_mp.ff`)

The NRO patch raises the engine limit, but the options menu has its own range for the slider.
The menu is Lua code compiled into `patch_zm.ff` and `patch_mp.ff`, which come from your own BO2
PC game data (Requiem doesn't ship them). It creates the slider with
`addHardwareProfileLeftRightSlider(..., "cg_fov_default", 65, 90, ...)`, and the patch changes that
90 into the FOV you pick (a 32-bit float, at most 160).

These fastfiles are split into chunks of at most 32 KB over 4 streams. Each chunk is
deflate-compressed and then Salsa20-encrypted, with an IV that depends on the zone name and on
the SHA-1 of the earlier chunks of the same stream (the scheme
[OpenAssetTools](https://github.com/Laupetin/OpenAssetTools) documents). The page decrypts and
unpacks the file, requires exactly one match of the slider's constants
(`"cg_fov_default"`, 65, then the max), changes the max, compresses that one chunk again and
encrypts the whole chain again. It then reads its own output back to check the result.

The stock files are signed by Treyarch (`TAff0100`). A changed file can't keep that signature,
so it's written as an unsigned zone (`TAffu100`), the format mod fastfiles use, which the game
loads without a signature check.

The detection and patching code is in [`patcher.js`](patcher.js) (the `.nro` and the Android engine) and
[`fastfile.js`](fastfile.js) (the menu), reading the APK in [`apk.js`](apk.js), the zip download in
[`zip.js`](zip.js), and the page is
[`index.html`](index.html).

## Credits

- **[HDErick](https://github.com/HDErick)** for [BO2 Requiem NX](https://github.com/HDErick/BO2-Requiem-NX),
  the Switch port.
- **[SoldadoGhost](https://github.com/SoldadoGhost)** for [T6Requiem](https://github.com/SoldadoGhost/T6Requiem-APK),
  the Android port.
- All credit for the ports goes to them and to the people credited in their projects. This
  patcher is a separate, unofficial tool and is not part of either project.

## License

The code in this repository (the patcher page) is released under the [MIT License](LICENSE).
That license covers only this repository, not Requiem, T6Requiem, Black Ops II or any game files.
