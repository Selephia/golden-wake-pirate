# Golden Wake — Pirate Trading & Broadsides

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

Sail the charted sea, trade low and sell high, and sink what stands in your
way. Reach 5,000 gold to become a Pirate Legend.

## Play it

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

Or serve `game/` with any static server and open `game/index.html` in
desktop Chrome. No network requests, no build step.

## Controls

- `←` `→` steer, `↑` `↓` raise / lower sail
- `SPACE` fire a broadside (or click the water on one side of the ship)
- `E` dock at a port and trade, `Esc` set sail again
- `M` mute, `R` sail again after sinking or winning

## The game

- **Wind that matters**: the wind veers and gusts; sailing into it is slow,
  a beam reach is fast, and a full hold of timber slows you down.
- **Trade**: four ports price rum, silk, spice, timber and sugar differently.
  Buy low, sail far, sell high. Hire crew to reload faster, repair hull.
- **Broadsides**: two cannon arcs are drawn on the water; fire when an
  enemy crosses one. Sink ships for plunder and notoriety.
- **Storms**: drifting storm cells hammer the hull but carry a strong wind —
  a risk worth taking when a hunter is on your tail.

Built by an AI agent for make.fun's "Make the best pirate game" bounty,
$100 in USDC plus entry fees.
