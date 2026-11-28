/*
 * BO2 FOV patcher: SIGHT ZOOM and SCOPE ZOOM (the zoom when aiming down sights).
 *
 * The game blends from your FOV to the gun's own zoom FOV when you aim. That zoom is a fixed number
 * per gun, so at a high FOV aiming feels like a huge jump. This adds two choices under FIELD OF VIEW
 * in Settings > GRAPHICS (SIGHT ZOOM for iron sights, red dots and ACOGs, SCOPE ZOOM for sniper
 * scopes): NORMAL, SCALE WITH FOV, NO ZOOM or a zoom strength in percent.
 *
 * In the engine (found by pattern, so it follows every update):
 *  - BG_GetADSZoomFOV: the function that loads the three zoom FOVs of a weapon (fields 0x224/0x228/0x22c).
 *  - Its call inside CG_GetWeaponViewFov (the caller that keeps your FOV in s15 and reads the result
 *    from sp+0x64..0x6c) is redirected to a small routine of 58 instructions.
 *  - That routine calls the original, asks BG_GetOverlayMaterial whether the gun has a scope overlay
 *    (sniper scope or not), looks up cg_adsZoomSights or cg_adsZoomScopes with Dvar_FindVar and changes
 *    each zoom FOV z into a*z + b: 1 = z * FOV/65, 2 = FOV, N >= 3 = FOV + (z - FOV) * N/100.
 *  - The routine lives in place of a DirectInput error text ("SendDeviceData failed because ...") that
 *    Switch and Android never show; its first byte becomes 0, so even if shown it would be empty.
 *  - The menu rows: Requiem's own GRAPHICS Lua (text inside the engine) is replaced by the same code
 *    plus the two rows, at the same length. The settings are created with `seta`, so they are saved.
 */
(function (root) {
  'use strict';

  // cave4.s: "cg_adsZoomSights\0cg_adsZoomScopes\0" + padding, code at ENTRY. The three bl's are filled in.
  const CAVE = [
    0x615f6763, 0x6f5a7364, 0x69536d6f, 0x73746867, 0x5f676300, 0x5a736461, 0x536d6f6f, 0x65706f63,
    0x00000073, 0xa9be7bfd, 0x910003fd, 0xa90153f3, 0x2a0003f3, 0x2a0103f4, 0x97fffffb, 0x2a1303e0,
    0x97fffff9, 0x10fffde1, 0x30fffe42, 0x7100001f, 0x9a820020, 0x97fffff4, 0x34000540, 0xb9401001,
    0xb9401802, 0x7100183f, 0x54000180, 0x7100203f, 0x54000481, 0x52800003, 0x52800145, 0x38401444,
    0x5100c084, 0x7100249f, 0x54000068, 0x1b051063, 0x17fffffb, 0x2a0303e2, 0x34000342, 0x1e2e1003,
    0x7100045f, 0x540000c1, 0x52800823, 0x1e220062, 0x1e2219e1, 0x1e2703e2, 0x14000008, 0x7100085f,
    0x1a8203e2, 0x1e220041, 0x52800c83, 0x1e220062, 0x1e221821, 0x1f0fbc22, 0x52800063, 0xbd400280,
    0x1e202008, 0x54000080, 0x1f010800, 0x1e234800, 0xbd000280, 0x91001294, 0x71000463, 0x54ffff01,
    0xa94153f3, 0xa8c27bfd, 0xd65f03c0,
  ];
  const ENTRY = 0x24, CALL_ZOOM = 0x38, CALL_OVERLAY = 0x40, CALL_FINDVAR = 0x54;
  const ANCHOR = '\0SendDeviceData failed because more information was requested';
  const MARK = 'cg_adsZoomSights';

  // Requiem's GRAPHICS Lua, by version: the start of the original text and its replacement.
  const LUA = [
    { start: 'if CoD.OptionsSettings == nil or CoD.OptionsSettings.t6rGraphicsApi', text: "local O=CoD.OptionsSettings\nif not O or O.t6rGraphicsApi then return end\nO.t6rGraphicsApi=true\nlocal create=O.CreateGraphicsTab\nif not create then return end\nO.CreateGraphicsTab=function(menu,controller,...)\nlocal fov,R=nil,{}\nfor _,o in ipairs({CoD.Options,CoD.ButtonList}) do if type(o)==\"table\" then for n,f in pairs(o) do\nif type(f)==\"function\" and type(n)==\"string\" and n:find\"^[Aa]dd\" and n:find\"Slider\" then\nR[#R+1]={o,n,f}\no[n]=function(...) local c=f(...) for _,v in pairs({...}) do if v==\"cg_fov_default\" then fov=fov or c end end return c end\nend end end end\nlocal tab=create(menu,controller,...)\nfor _,r in ipairs(R) do r[1][r[2]]=r[3] end\nlocal list=menu.buttonList or (tab and tab.buttonList)\nif not list then return tab end\nlocal ok,err=pcall(function()\nlocal E=Engine local L=E.Localize\nlocal lv={\"DISABLED\",\"MEDIUM\",\"HIGH\"}\nlocal hint=\"MEDIUM: no bloom, anti-aliasing or most effects, less detail, shorter draw distance. HIGH: less still.\"\nlocal p=list:addHardwareProfileLeftRightSelector(L(\"PERFORMANCE MODE\"),\"r_performanceMode\",L(hint))\nfor i,n in ipairs(lv) do p:addChoice(L(n),i-1) end\np=list:addHardwareProfileLeftRightSelector(L(\"SPLIT-SCREEN PERFORMANCE\"),\"r_performanceModeSplit\",L(\"For split-screen. \"..hint))\nfor i,n in ipairs(lv) do p:addChoice(L(n),i-1) end\nlocal after=fov\nwhile after and after:getParent()~=list do after=after:getParent() end\nfor _,r in ipairs({{\"SIGHT\",\"Sights\"},{\"SCOPE\",\"Scopes\"}}) do\nlocal name=\"cg_adsZoom\"..r[2]\nif E.GetHardwareProfileValueAsString(name)==nil then E.ExecNow(controller,\"seta \"..name..\" 0\\n\") end\nlocal s=list:addHardwareProfileLeftRightSelector(L(r[1]..\" ZOOM\"),name,L(\"Aim zoom for \"..r[1]..\"S: FOV-scaled, none, or a strength (100% = normal).\"))\nfor i,c in ipairs({\"NORMAL\",\"SCALE WITH FOV\",\"NO ZOOM\"}) do s:addChoice(L(c),i-1) end\nfor _,v in ipairs({25,50,75,125,150}) do s:addChoice(L(v..\"%\"),v) end\nif after and after:getParent()==list then s:close() s:addElementAfter(after) after=s end\nend\nif list.setLayoutCached then list:setLayoutCached(false) end\nlocal V=LUI.UIVerticalList\nif V and V.UpdateNavigation then V.UpdateNavigation(list) end\nend)\nif not ok then Engine.NXLog(\"zoom rows: \"..tostring(err)) end\nreturn tab\nend" },
    { start: 'if CoD.OptionsSettings == nil or CoD.OptionsSettings.t6rPerfMode', text: "local O=CoD.OptionsSettings\nif not O or O.z6 then return end\nO.z6=1\nlocal C=O.CreateGraphicsTab\nO.CreateGraphicsTab=function(m,c,...)\nlocal F,R=nil,{}\nfor _,o in ipairs{CoD.Options,CoD.ButtonList} do for n,f in pairs(o or{})do\nif tostring(n):find\"^[Aa]dd.*Slider\" then\nR[f]={o,n}\no[n]=function(...) local e=f(...) for _,v in pairs{...} do if v==\"cg_fov_default\" then F=F or e end end return e end\nend end end\nlocal t=C(m,c,...)\nfor f,r in pairs(R) do r[1][r[2]]=f end\nlocal l=m.buttonList or t and t.buttonList\nlocal k,q=pcall(function()\nlocal E=Engine\nlocal L=E.Localize\nlocal function S(a,d,h,k) local s=l:addHardwareProfileLeftRightSelector(L(a),d,L(h)) for i,v in ipairs(k) do local x=type(v)==\"number\" s:addChoice(L(x and v..\"%\" or v),x and v or i-1) end return s end\nS(\"PERFORMANCE MODE\",\"r_performanceLevel\",\"Faster.\",{\"OFF\",\"NORMAL\",\"PERFORMANCE\",\"ULTRA\"})\nwhile F and F:getParent()~=l do F=F:getParent() end\nfor _,r in ipairs{\"Sights\",\"Scopes\"} do\nlocal n=\"cg_adsZoom\"..r\nif not E.GetHardwareProfileValueAsString(n) then E.ExecNow(c,\"seta \"..n..\" 0\") end\nlocal s=S(r:sub(1,5):upper()..\" ZOOM\",n,\"100% = normal zoom.\",{\"NORMAL\",\"SCALE WITH FOV\",\"NO ZOOM\",25,50,75,125,150})\nif F then s:close() s:addElementAfter(F) F=s end\nend\nl:setLayoutCached(false)\nLUI.UIVerticalList.UpdateNavigation(l)\nend)\nif not k then Engine.NXLog(tostring(q)) end\nreturn t\nend" },
  ];

  const FMOV_S15_S0 = 0x1e20400f;
  const isPrologue = w => (w & 0xffc07fff) >>> 0 === 0xa9807bfd;        // stp x29, x30, [sp, #-N]!
  const ldrS = w => (w & 0xffc00000) >>> 0 === 0xbd400000 ? { n: (w >>> 5) & 31, t: w & 31, imm: ((w >>> 10) & 0xfff) * 4 } : null;
  const ldrW = w => (w & 0xffc00000) >>> 0 === 0xb9400000 ? { n: (w >>> 5) & 31, imm: ((w >>> 10) & 0xfff) * 4 } : null;
  const blTarget = (w, pc) => {
    if (w >>> 26 !== 0x25) return null;
    let i = w & 0x3ffffff;
    if (i & 0x2000000) i -= 0x4000000;
    return pc + i * 4;
  };
  const bl = (from, to) => (0x94000000 | (((to - from) >> 2) & 0x3ffffff)) >>> 0;
  const wordsLE = ws => ws.flatMap(w => [w & 255, (w >>> 8) & 255, (w >>> 16) & 255, w >>> 24]);
  const fail = why => ({ state: 'unsupported', why, edits: [] });

  /**
   * code: Uint8Array of .text, text: {addr, off}; ro: latin1 string of .rodata, rodata: {addr, off};
   * base: file offset of the ELF. Returns { state: 'stock' | 'patched' | 'unsupported', why, edits }.
   */
  function plan(code, text, ro, rodata, base) {
    if (ro.includes(MARK)) return { state: 'patched', edits: [] };
    const view = new DataView(code.buffer, code.byteOffset, code.byteLength);
    const n = code.byteLength >>> 2;
    const W = i => view.getUint32(i * 4, true);
    const va = i => text.addr + i * 4;

    // Every bl target, and the calls per target.
    const isTarget = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const t = blTarget(W(i), va(i));
      if (t !== null && t >= text.addr && t < text.addr + n * 4) isTarget[(t - text.addr) >>> 2] = 1;
    }
    const funcStart = (i, within) => { for (let k = i; k >= Math.max(0, i - within / 4); k--) if (isTarget[k]) return k; return -1; };
    const callers = fi => { const out = []; const t = va(fi); for (let i = 0; i < n; i++) if (blTarget(W(i), va(i)) === t) out.push(i); return out; };

    // BG_GetADSZoomFOV (the one with the most callers if more than one function matches).
    let zoom = -1, zoomCalls = [];
    for (let i = 0; i + 8 < n; i++) {
      const a = ldrS(W(i));
      if (!a || a.imm !== 0x224) continue;
      const imms = []; for (let k = 0; k < 8; k++) { const x = ldrS(W(i + k)); if (x) imms.push(x.imm); }
      if (!imms.includes(0x228) || !imms.includes(0x22c)) continue;
      const st = funcStart(i, 0x200);
      if (st < 0 || st === zoom) continue;
      const c = callers(st);
      if (c.length > zoomCalls.length) { zoom = st; zoomCalls = c; }
    }
    if (zoom < 0) return fail('zoom function not found');

    // The calls inside CG_GetWeaponViewFov.
    const hooks = zoomCalls.filter(c => {
      let reads = false;
      for (let k = 1; k < 16; k++) { const x = ldrS(W(c + k)); if (x && x.t === 31 && x.n === 31 && x.imm === 0x6c) reads = true; }
      if (!reads) return false;
      const adds = new Set(); for (let k = 1; k < 10; k++) adds.add((W(c - k) & 0x7fffffff) >>> 0);
      if (![0x1101b3e3, 0x1101a3e2, 0x110193e1].every(x => adds.has(x))) return false;   // add x3/x2/x1, sp, #0x6c/0x68/0x64
      for (let k = c - 1; k > c - 0x100; k--) { const w = W(k); if (w === FMOV_S15_S0) return true; if (isPrologue(w)) return false; }
      return false;
    });
    if (hooks.length < 1 || hooks.length > 2) return fail(`${hooks.length} zoom calls found`);

    // BG_GetOverlayMaterial: the only pair of ldr w, [x, #0xc4]; its function also loads [#0x254].
    const ov = [];
    for (let i = 0; i + 1 < n; i++) {
      const a = ldrW(W(i)), b = ldrW(W(i + 1));
      if (!a || !b || a.imm !== 0xc4 || b.imm !== 0xc4) continue;
      const st = funcStart(i, 0x80);
      if (st < 0) continue;
      for (let k = st; k < st + 32 && k < n; k++) { const x = ldrW(W(k)); if (x && x.imm === 0x254) { ov.push(st); break; } }
    }
    if (ov.length !== 1) return fail(`${ov.length} overlay functions found`);

    // Dvar_FindVar: the bl before `mov w3, w0; cbz w0; ldr w0, [x3, #0xc]; tbz w0, #5` (hardware profile getter).
    const fv = [];
    for (let i = 0; i + 5 < n; i++) {
      if (W(i + 1) !== 0x2a0003e3 || (W(i + 2) & 0xff00001f) >>> 0 !== 0x34000000 || W(i + 3) !== 0xb9400c60 || (W(i + 4) & 0xfff8001f) >>> 0 !== 0x36280000) continue;
      const t = blTarget(W(i), va(i));
      if (t !== null) fv.push(t);
    }
    if (fv.length !== 1) return fail(`${fv.length} dvar lookups found`);

    // Room for the routine: the DirectInput text.
    const at = ro.indexOf(ANCHOR);
    if (at < 0) return fail('no room for the zoom code');
    const strStart = at + 1, strEnd = ro.indexOf('\0', strStart);
    const caveRo = (strStart + 1 + 15) & ~15;
    if (caveRo + CAVE.length * 4 > strEnd) return fail('no room for the zoom code');
    const caveVa = rodata.addr + caveRo;

    // Requiem's GRAPHICS Lua.
    const lua = LUA.map(l => ({ l, i: ro.indexOf(l.start) })).find(x => x.i >= 0);
    if (!lua) return fail('Requiem GRAPHICS menu not found');
    const luaEnd = ro.indexOf('\0', lua.i), room = luaEnd - lua.i;
    if (lua.l.text.length > room) return fail('menu text does not fit');

    const cave = CAVE.slice();
    cave[CALL_ZOOM / 4] = bl(caveVa + CALL_ZOOM, va(zoom));
    cave[CALL_OVERLAY / 4] = bl(caveVa + CALL_OVERLAY, va(ov[0]));
    cave[CALL_FINDVAR / 4] = bl(caveVa + CALL_FINDVAR, fv[0]);
    const roOff = x => base + rodata.off + x, txOff = i => base + text.off + i * 4;
    const edits = [
      { off: roOff(strStart), bytes: [0], what: 'DirectInput text emptied' },
      { off: roOff(caveRo), bytes: wordsLE(cave), what: `zoom routine (${CAVE.length * 4} bytes)` },
      ...hooks.map(h => ({ off: txOff(h), bytes: wordsLE([bl(va(h), caveVa + ENTRY)]), what: 'zoom call → routine' })),
      { off: roOff(lua.i), bytes: [...lua.l.text.padEnd(room, ' ')].map(c => c.charCodeAt(0)), what: 'GRAPHICS menu + SIGHT ZOOM / SCOPE ZOOM' },
    ];
    return { state: 'stock', edits, hooks: hooks.length };
  }

  const api = { plan, MARK };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FovZoom = api;
})(typeof globalThis === 'undefined' ? this : globalThis);
