import { Component } from "react";
import type { ReactNode } from "react";
import { checkForUpdate } from "../update";

/** If drawing the game ever fails, say so and offer a way out instead of an empty screen. */
export class Oops extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <div className="shade centre">
        <section className="panel card">
          <p className="kicker">Something went wrong</p>
          <p className="note">Your progress is saved.</p>
          <button className="wide go" onClick={() => location.reload()}>Open the game again</button>
          <button className="wide" onClick={() => void checkForUpdate()}>Check for update</button>
        </section>
      </div>
    );
  }
}
