import { buildLabel, checkForUpdate } from "../update";
import { Panel } from "./Panel";
import { useState } from "react";
import type { GameState } from "../game/engine";

const UPDATE = { current: "Up to date", offline: "Can't reach the website. Try again when online.", reloading: "Updating…" } as const;

export function Settings(props: { state: GameState; sfx: boolean; music: boolean; onSfx: (v: boolean) => void; onMusic: (v: boolean) => void; onRestart: () => void; onClose: () => void; unsaved: boolean; /** Level of the bistro erased last time, if it was kept. */ earlier: number; onEarlier: () => void }) {
  const [message, setMessage] = useState("");
  const [sure, setSure] = useState(false);
  const { level } = props.state;
  return (
    <Panel title="Settings" onClose={props.onClose}>
      <label className="switch"><span>Sound effects</span><input type="checkbox" checked={props.sfx} onChange={e => props.onSfx(e.target.checked)} /><i /></label>
      <label className="switch"><span>Music</span><input type="checkbox" checked={props.music} onChange={e => props.onMusic(e.target.checked)} /><i /></label>
      <h3>Your bistro</h3>
      {!sure ? <button className="wide" onClick={() => setSure(true)}>Start over at level 1</button> : (
        <div className="sure" role="group" aria-label="Start over?">
          <p><b>Start over at level 1?</b> {props.earlier > level ? `Your level ${props.earlier} bistro stays saved here, but this level ${level} one will be gone.` : `Your level ${level} bistro is kept here in Settings, so you can go back to it.${props.earlier ? ` It replaces the level ${props.earlier} one there.` : ""}`}</p>
          <div><button className="wide" onClick={() => setSure(false)}>Keep playing</button><button className="wide reset" onClick={props.onRestart}>Start over</button></div>
        </div>
      )}
      {props.earlier > 0 && !sure && <button className="wide" onClick={props.onEarlier}>Go back to your level {props.earlier} bistro</button>}
      <h3>How to play</h3>
      <ul className="help">
        <li>Tap a stall for ingredients, or hold it for a steady stream. Each one takes one energy. To get only one kind, tap the stall, then a picture at the bottom of the screen. The stall remembers it.</li>
        <li>Energy comes back by itself, one every two minutes. Every finished level, puzzle, regular's dish and quick game gives more: tap the energy counter to see them.</li>
        <li>Each level has a set number of customers, shown by the dots. Serve them all and the doors close until you open them for the next level.</li>
        <li>Drag matching ingredients together to merge them. Split undoes a merge.</li>
        <li>Dough is mixed in a bowl. Tap a bottle of milk to empty it; two empty bottles merge into a bowl. Drop in flour, milk and an egg. Each bowl makes one dough.</li>
        <li>Two empty bowls merge into a cake stand. Put the parts of a cheesecake or another fancy cake on it in any order. It goes out with the cake.</li>
        <li>Drop food on equipment to cook it. Good targets glow while you drag.</li>
        <li>The prep station chops and puts things together: salads, sandwiches, burgers, and coffees with milk, syrup or ice. Drop everything on it in any order.</li>
        <li>No dish takes more than four steps. Cook each part, then put the parts together.</li>
        <li>Put the first ingredient in, then tap the equipment: it takes the rest from the board and from storage. The orange plus shows when. If it could make several dishes, choose one at the bottom of the screen.</li>
        <li>When what is in there could be a dish already, or the start of a bigger one, it shows a play button. Tap it to make what you have, or add more.</li>
        <li>Tap equipment that is cooking to finish at once.</li>
        <li>A gold dot marks food that a waiting order needs. A green tick marks a finished dish.</li>
        <li>Tap a customer to see the steps, or to serve them when their card turns green. Food in storage counts.</li>
        <li>People you serve often ask for a dish of their own. Work out its recipe in the recipe book, under Regulars.</li>
        <li>A customer with a question mark describes a craving. Choose the dish that fits best; there can be several right answers.</li>
        <li>A board puzzle opens at each level, in the recipe book under Puzzles. Solving it earns a new recipe.</li>
      </ul>
      {props.unsaved && <p className="note centre">Progress can't be saved on this device right now. Its storage may be full.</p>}
      <p className="note centre">{props.state.served} {props.state.served === 1 ? "customer" : "customers"} served</p>
      <button className="wide" onClick={async () => { setMessage("Checking…"); setMessage(UPDATE[await checkForUpdate()]); }}>Check for update</button>
      <p className="note centre" aria-live="polite">{message || buildLabel()}</p>
    </Panel>
  );
}
