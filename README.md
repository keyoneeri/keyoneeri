<img src="banner.svg" width="100%" alt="keyone, written in gothic letters on a black notebook. A tall figure with a lantern stands in front of the moon.">

Things I made, and a dungeon I can't get out of without you.

## The descent

There is a black notebook at the bottom of this page, four floors down. Everyone who visits shares one hero and one lamp.

**Click an arrow, then press Create on the page that opens.** The hero moves for everyone, and this map redraws in about half a minute.

<!-- descent:start -->
<img src="game/map-1-4.svg" width="100%" alt="Dungeon map. Floor 1 of 4. The hero has 10 of 14 health and 2 apples. In sight: a lamp moth to the east, stairs down to the east.">

<table align="center">
  <tr><td></td><td><a href="https://github.com/keyoneeri/keyoneeri/issues/new?title=descent%3A%20north&body=Press%20Create%20and%20the%20hero%20moves%2C%20for%20everyone%2C%20in%20about%20half%20a%20minute.%20You%20can%20leave%20this%20text%20as%20it%20is."><img src="game/ui/north.svg" width="73.60000000000001" alt="Go north"></a></td><td></td></tr>
  <tr><td><a href="https://github.com/keyoneeri/keyoneeri/issues/new?title=descent%3A%20west&body=Press%20Create%20and%20the%20hero%20moves%2C%20for%20everyone%2C%20in%20about%20half%20a%20minute.%20You%20can%20leave%20this%20text%20as%20it%20is."><img src="game/ui/west.svg" width="73.60000000000001" alt="Go west"></a></td><td><img src="game/ui/wall.svg" width="73.60000000000001" alt="A wall to the south"></td><td><a href="https://github.com/keyoneeri/keyoneeri/issues/new?title=descent%3A%20east&body=Press%20Create%20and%20the%20hero%20moves%2C%20for%20everyone%2C%20in%20about%20half%20a%20minute.%20You%20can%20leave%20this%20text%20as%20it%20is."><img src="game/ui/east.svg" width="73.60000000000001" alt="Go east"></a></td></tr>
</table>

<p align="center">
  <a href="https://github.com/keyoneeri/keyoneeri/issues/new?title=descent%3A%20bite&body=Press%20Create%20and%20the%20hero%20moves%2C%20for%20everyone%2C%20in%20about%20half%20a%20minute.%20You%20can%20leave%20this%20text%20as%20it%20is."><img src="game/ui/bite.svg" width="147" alt="Eat an apple"></a>
  <a href="https://github.com/keyoneeri/keyoneeri/issues/new?title=descent%3A%20wait&body=Press%20Create%20and%20the%20hero%20moves%2C%20for%20everyone%2C%20in%20about%20half%20a%20minute.%20You%20can%20leave%20this%20text%20as%20it%20is."><img src="game/ui/wait.svg" width="80" alt="Wait"></a>
</p>

**Lately**

- [keyoneeri](https://github.com/keyoneeri) picked up a red apple, and a lamp moth hit back for 4.
- [keyoneeri](https://github.com/keyoneeri) walked east.
- [keyoneeri](https://github.com/keyoneeri) walked north.
- [keyoneeri](https://github.com/keyoneeri) walked north.

| Who came down | Moves | Defeated | Notebooks |
| --- | --: | --: | --: |
| [keyoneeri](https://github.com/keyoneeri) | 4 | 0 | 0 |

<!-- descent:end -->

## Things I made

| | |
| --- | --- |
| **[Commit Garden](https://github.com/keyoneeri/commit-garden)** | Write a GitHub name and its repositories grow as a night garden. The neglected ones die. [Open it](https://keyoneeri.github.io/commit-garden/) |
| **[Code Symphony](https://github.com/keyoneeri/code-symphony)** | Paste in code and hear it as a requiem. Mistakes sound like mistakes. [Open it](https://keyoneeri.github.io/code-symphony/) |
| **[Tiny Town](https://github.com/keyoneeri/tiny-town)** | Ten pixel people who live on your clock and gossip while you are away. [Open it](https://keyoneeri.github.io/tiny-town/) |
| **[Museum of Lost Websites](https://github.com/keyoneeri/museum-of-lost-websites)** | A walkable gallery of websites that never existed. All of them work. [Open it](https://keyoneeri.github.io/museum-of-lost-websites/) |

They all live in [one notebook](https://keyoneeri.github.io).

<details>
<summary>How the dungeon works</summary>

Each arrow opens an issue with the move already written in its title. A GitHub Action reads it, plays the move, redraws the map, saves everything back to this repository and closes the issue. There is no server.

The rules are in [`game/engine.js`](game/engine.js), the map is drawn by [`game/draw.js`](game/draw.js), and the banner by [`banner.js`](banner.js). The look is a nod to *Death Note*. All artwork is original.

</details>
