# Veilcrest · Guardian Duel

## Deployment

Both players get a 12 × 12 board, 1 Solarius, 3 Frostfangs and 2 each of Nightveil, Stormhorn, Thornscale and Emberwing. Use the default layout or select and move/swap within the nearest five rows. The two middle ranks are neutral. Save, load and reset are device-local. Red sets up from the opposite perspective. The online server checks coordinates, accepts each layout once, withholds the rival coordinates until both sides lock, and serializes simultaneous locks by version. On one device, the players pass the device for sequential private placement. Vesper starts with the default layout.

## Turns and outcomes

Blue opens with 2 AP. Every subsequent turn has 3 AP. Moves, direct attacks and linked travel cost 1 AP each. Movement and attacking are available once per unit per turn. The first trap and first ward per turn are independently free even after spending all AP. Each additional formation costs 1 AP. Turns end manually without a clock. Defeat a Guardian to win, or draw if only both Guardians survive. Voluntary resignation awards a win to the other side. No stalemate loss.

## Formations

Pick 3–12 distinct friendly creatures in perimeter order. Link lengths are Euclidean and must not exceed five squares. No edge crossings, collinear consecutive corners, or enemies on edges. Effects apply to square centers strictly inside. An ally on an edge does not block it. Corners can attack and join other formations but cannot move. A push or defeat breaks all shapes using that corner.

Each trap immediately hits every enclosed foe for 50 plus 10 per extra corner before ward mitigation. Distinct traps can stack. The same set of creatures can only trap once in a turn. Survivors can move inside, attack, or build counter-formations with outside allies. A move or leap cannot escape any enclosing trap. Release occurs when the formation breaks or at the start of the caster’s next turn, without another hit.

Wards require at least one enclosed ally. They grant 20% protection plus 5 percentage points per additional corner. Damage multipliers from different wards multiply. An individual attacker inside bypasses that specific ward. Traps do not use elemental multipliers. Wards persist until voluntarily dissolved or broken, including by an enemy landing on a connection. A ground mover must stop on an intervening ward edge square. Flyers and jumpers can clear it.

An ally starting inside a friendly formation gets one extra square of reach, without stacking. A knight leap keeps its pattern. Each friendly formation supplies one free one-square step per turn, shared by interior allies. Use Active formations to select the source. Ward travel spends the regular move and 1 AP. The destination must be an empty interior square in a directly linked ward. No Guardian, corner movement, chained travel or trap escape.

## Creature abilities

The roster in app/engine.ts is authoritative. Direct damage uses 1.5× advantage, 0.75× in reverse, otherwise 1×. Fire beats Ice, Ice beats Nature, Nature beats Storm, Storm beats Fire. Light and Shadow both have advantage against each other. Round once after ward reductions with a minimum of 1. Ice slows next-turn movement by one square with a minimum reach of one. Shadow jumps ignore slow. Nature regenerates 10 HP in an allied ward at turn start, once regardless of overlaps. Storm pushes non-Guardians one empty square. Guardians are immune to displacement.

## Checks and limits

Run node tests/engine.mjs, node tests/rooms.mjs and node node_modules/typescript/bin/tsc --noEmit with Node 24. Room checks use the actual route and a temporary SQLite adapter. The local preview also supports two-tab tests against its own D1 database. The computer and suggestions search triangles and quadrilaterals. Human players may draw larger shapes. Version 1 saves remain under their old storage key. Start a new room for version 2.

To repeat a local trap test, use the default layouts. Move Blue F5 to F7 and end. Move Red G8 to G5 and end. Select F7 and choose Trap, D4, I4, Cast trap. Check immediate damage at G5. Choose Ward, Clear, D1, H1, E3, Cast ward. All 3 AP should remain with the Guardian protected. End to check the surviving target can move to E5 and F5 only.

## Artwork

The six original portraits in public/art/creatures.webp are independent of the rules. For an individual replacement, put a square illustration you have rights to use in public/art and set the corresponding value in app/art.ts. Tokens, detail panel and creature guide share a portrait component.
